import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { JwtSignOptions } from "@nestjs/jwt";
import { PrismaService } from "../common/database/prisma.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { FirstUserDto } from "./dto/first-user.dto";
import { createAppLogger } from "../common/logger";
import * as bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { LOGIN_CHALLENGE_AUDIENCE } from "./token-claims";
import {
	challengeCryptoConfig,
	computeChallengeResponse,
	generateAuthSalt,
	safeCompareHex,
} from "./password.utils";

interface ChallengeTokenPayload {
	sub: string;
	username: string;
	challenge: string;
	version: number;
	iat?: number;
	exp?: number;
}

interface ChallengeValidationOptions {
	expectedUsername?: string;
	expectedUserId?: string;
}

interface ValidatedUser {
	id: string;
	username: string;
	email: string | null;
	role: string;
}

@Injectable()
export class AuthService {
	private readonly logger = createAppLogger(AuthService.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly jwtService: JwtService,
	) {}

	async register(registerDto: RegisterDto) {
		const { username, email, passwordSalt, passwordVerifier } = registerDto;

		// ユーザー名の重複チェック
		const existingUser = await this.prisma.user.findFirst({
			where: {
				OR: [{ username }, { email }],
			},
		});

		if (existingUser) {
			throw new UnauthorizedException(
				"ユーザー名またはメールアドレスは既に使用されています",
			);
		}

		// パスワードのハッシュ化
		const hashedPassword = await bcrypt.hash(passwordVerifier, 10);

		// ユーザーの作成
		const user = await this.prisma.user.create({
			data: {
				username,
				email,
				passwordHash: hashedPassword,
				passwordVerifier,
				authSalt: passwordSalt,
				role: "USER",
			},
		});

		// JWTトークンの生成
		const payload = { sub: user.id, username: user.username, role: user.role };
		const access_token = this.jwtService.sign(payload);

		return {
			access_token,
			user: {
				id: user.id,
				username: user.username,
				email: user.email,
				role: user.role,
			},
		};
	}

	private async consumeChallenge(
		challengeToken: string,
		response: string,
		options?: ChallengeValidationOptions,
	): Promise<ValidatedUser> {
		let challengePayload: ChallengeTokenPayload;
		try {
			challengePayload = this.jwtService.verify<ChallengeTokenPayload>(
				challengeToken,
				{ audience: LOGIN_CHALLENGE_AUDIENCE, algorithms: ["HS256"] },
			);
		} catch {
			throw new UnauthorizedException("チャレンジが無効または期限切れです");
		}

		if (
			options?.expectedUsername &&
			challengePayload.username !== options.expectedUsername
		) {
			throw new UnauthorizedException("チャレンジとユーザーが一致しません");
		}

		if (
			options?.expectedUserId &&
			challengePayload.sub !== options.expectedUserId
		) {
			throw new UnauthorizedException("チャレンジとユーザーが一致しません");
		}

		const user = await this.prisma.user.findUnique({
			where: { username: challengePayload.username },
			select: {
				id: true,
				username: true,
				email: true,
				role: true,
				passwordVerifier: true,
				isActive: true,
				challengeVersion: true,
			},
		});

		if (!user || !user.passwordVerifier || !user.isActive) {
			throw new UnauthorizedException(
				"ユーザー名またはパスワードが正しくありません",
			);
		}

		if (
			challengePayload.sub !== "anonymous" &&
			challengePayload.sub !== user.id
		) {
			throw new UnauthorizedException("チャレンジが無効です");
		}

		if (user.challengeVersion !== challengePayload.version) {
			throw new UnauthorizedException("このチャレンジは失効しています");
		}

		const expectedResponse = computeChallengeResponse(
			user.passwordVerifier,
			challengePayload.challenge,
		);

		if (!safeCompareHex(expectedResponse, response)) {
			throw new UnauthorizedException(
				"ユーザー名またはパスワードが正しくありません",
			);
		}

		const versionUpdate = await this.prisma.user.updateMany({
			where: {
				id: user.id,
				challengeVersion: challengePayload.version,
			},
			data: {
				challengeVersion: challengePayload.version + 1,
			},
		});

		if (versionUpdate.count === 0) {
			throw new UnauthorizedException("このチャレンジは既に使用済みです");
		}

		return {
			id: user.id,
			username: user.username,
			email: user.email,
			role: user.role,
		};
	}

	async verifyChallengeResponse(
		challengeToken: string,
		response: string,
		options?: ChallengeValidationOptions,
	): Promise<ValidatedUser> {
		return this.consumeChallenge(challengeToken, response, options);
	}

	async login(loginDto: LoginDto) {
		const { username, challengeToken, response } = loginDto;
		const user = await this.verifyChallengeResponse(challengeToken, response, {
			expectedUsername: username,
		});

		const payload = { sub: user.id, username: user.username, role: user.role };
		const access_token = this.jwtService.sign(payload);

		return {
			access_token,
			user: {
				id: user.id,
				username: user.username,
				email: user.email,
				role: user.role,
			},
		};
	}

	async createLoginChallenge(username: string) {
		const user = await this.prisma.user.findUnique({
			where: { username },
			select: {
				id: true,
				authSalt: true,
				passwordVerifier: true,
				challengeVersion: true,
			},
		});

		const challenge = randomBytes(32).toString("hex");
		let salt = user?.authSalt ?? generateAuthSalt();
		if (user && !user.passwordVerifier) {
			throw new UnauthorizedException(
				"このアカウントはパスワードの再設定が必要です。管理者に連絡してください。",
			);
		}
		if (user && !user.authSalt) {
			const written = await this.prisma.user.updateMany({
				where: { id: user.id, authSalt: null },
				data: { authSalt: salt },
			});
			if (!written.count) {
				const current = await this.prisma.user.findUnique({
					where: { id: user.id },
					select: { authSalt: true },
				});
				if (!current?.authSalt)
					throw new UnauthorizedException("認証データが見つかりません");
				salt = current.authSalt;
			}
		}

		const challengeToken = this.jwtService.sign(
			{
				sub: user?.id ?? "anonymous",
				username,
				challenge,
				version: user?.challengeVersion ?? 0,
			},
			{
				expiresIn: challengeCryptoConfig.tokenExpiry,
				audience: LOGIN_CHALLENGE_AUDIENCE,
			} as JwtSignOptions,
		);

		return {
			challenge,
			challengeToken,
			salt,
			iterations: challengeCryptoConfig.iterations,
			keyLength: challengeCryptoConfig.keyLength,
			digest: challengeCryptoConfig.webDigest,
		};
	}

	async hasExistingUsers(): Promise<boolean> {
		return (await this.prisma.user.count()) > 0;
	}

	async registerFirstUser(firstUserDto: FirstUserDto) {
		const { username, passwordSalt, passwordVerifier } = firstUserDto;

		const hashedPassword = await bcrypt.hash(passwordVerifier, 10);
		const user = await this.prisma.$transaction(async (tx) => {
			if (await tx.user.count())
				throw new UnauthorizedException("既にユーザーが存在します");
			return tx.user.create({
				data: {
					username,
					email: `${username}@maine.local`,
					passwordHash: hashedPassword,
					passwordVerifier,
					authSalt: passwordSalt,
					role: "ADMIN",
				},
			});
		});

		// JWTトークンの生成
		const payload = { sub: user.id, username: user.username, role: user.role };
		const access_token = this.jwtService.sign(payload);

		return {
			access_token,
			user: {
				id: user.id,
				username: user.username,
				email: user.email,
				role: user.role,
			},
		};
	}
}
