import { Injectable } from "@nestjs/common";
import * as path from "node:path";
import { PrismaService } from "../common/database/prisma.service";

@Injectable()
export class PermissionsService {
	constructor(private readonly prisma: PrismaService) {}

	private getPathModule(
		targetPath: string,
	): typeof path.posix | typeof path.win32 {
		return targetPath.includes("\\") ? path.win32 : path.posix;
	}

	private getDirectoryPathFromFilePath(filePath: string): string {
		const pathModule = this.getPathModule(filePath);
		return pathModule.dirname(filePath);
	}

	async checkFileAccess(userId: string, filePath: string): Promise<boolean> {
		const directoryPath = this.getDirectoryPathFromFilePath(filePath);
		return this.checkDirectoryAccess(userId, directoryPath);
	}

	async checkDirectoryAccess(
		userId: string,
		directoryPath: string,
	): Promise<boolean> {
		const readable = await this.getReadableDirectories(userId, [directoryPath]);
		return readable.has(directoryPath);
	}

	async getReadableFilePaths(
		userId: string,
		filePaths: string[],
	): Promise<Set<string>> {
		const directories = new Map(
			filePaths.map((filePath) => [
				filePath,
				this.getDirectoryPathFromFilePath(filePath),
			]),
		);
		const readable = await this.getReadableDirectories(userId, [
			...new Set(directories.values()),
		]);
		return new Set(
			filePaths.filter((filePath) => {
				const directory = directories.get(filePath);
				return directory !== undefined && readable.has(directory);
			}),
		);
	}

	private async getReadableDirectories(
		userId: string,
		directories: string[],
	): Promise<Set<string>> {
		if (directories.length === 0) return new Set();

		const grant = await this.getReadGrant(userId);
		if (grant.isAdmin) return new Set(directories);
		const granted = new Set(grant.directories);

		return new Set(
			directories.filter(
				(directory) =>
					granted.has(directory) ||
					this.getParentDirectories(directory).some((parent) =>
						granted.has(parent),
					),
			),
		);
	}

	async getReadGrant(
		userId: string,
	): Promise<{ isAdmin: boolean; directories: string[] }> {
		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: { role: true },
		});

		if (user?.role === "ADMIN") {
			return { isAdmin: true, directories: [] };
		}
		const permissions = await this.prisma.permission.findMany({
			where: {
				userId,
				canRead: true,
			},
			select: { directoryPath: true },
		});

		return {
			isAdmin: false,
			directories: permissions.map((permission) => permission.directoryPath),
		};
	}

	/**
	 * ディレクトリパスの親ディレクトリを全て取得
	 * 例: /Users/akaaku/Movies/yt-dlp-data -> ["/Users/akaaku/Movies", "/Users/akaaku", "/Users", "/"]
	 */
	private getParentDirectories(directoryPath: string): string[] {
		const pathModule = this.getPathModule(directoryPath);
		const rootPath = pathModule.parse(directoryPath).root || pathModule.sep;
		const parents: string[] = [];
		let currentPath = directoryPath;

		while (currentPath !== rootPath) {
			const parent = pathModule.dirname(currentPath);
			if (parent === currentPath) break;
			currentPath = parent;
			parents.push(currentPath);
		}

		return parents;
	}

	async grantPermission(userId: string, directoryPath: string, canRead = true) {
		return this.prisma.permission.upsert({
			where: {
				userId_directoryPath: {
					userId,
					directoryPath,
				},
			},
			update: {
				canRead,
			},
			create: {
				userId,
				directoryPath,
				canRead,
			},
		});
	}

	async revokePermission(userId: string, directoryPath: string) {
		return this.prisma.permission.delete({
			where: {
				userId_directoryPath: {
					userId,
					directoryPath,
				},
			},
		});
	}

	async getUserPermissions(userId: string) {
		return this.prisma.permission.findMany({
			where: { userId },
			include: {
				user: {
					select: {
						id: true,
						username: true,
						email: true,
					},
				},
			},
			orderBy: {
				directoryPath: "asc",
			},
		});
	}

	async getAllUsersWithPermissions() {
		return this.prisma.user.findMany({
			include: {
				permissions: {
					orderBy: {
						directoryPath: "asc",
					},
				},
				_count: {
					select: {
						permissions: true,
					},
				},
			},
			orderBy: {
				username: "asc",
			},
		});
	}

	async initializeUserPermissions(userId: string) {
		// 新規ユーザーのデフォルト権限（ルートディレクトリへの読み取り権限）
		return this.grantPermission(userId, "/", true);
	}
}
