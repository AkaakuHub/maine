import {
	BadRequestException,
	ForbiddenException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { isAbsolute, resolve, sep } from "node:path";
import { PermissionsService } from "../../auth/permissions.service";
import { PrismaService } from "../../common/database/prisma.service";
import { getVideoDirectories, isInVideoDirectory } from "../../libs/fileUtils";

function filePathStartsWith(
	directories: string[],
	caseInsensitive = false,
): Prisma.Sql {
	if (directories.length === 0) return Prisma.sql`0 = 1`;
	const collation = caseInsensitive
		? Prisma.sql`COLLATE NOCASE`
		: Prisma.sql`COLLATE BINARY`;
	const prefixes = directories.map((directory) => {
		const delimiter = directory.includes("\\") ? "\\" : "/";
		return directory.endsWith(delimiter) ? directory : directory + delimiter;
	});
	return Prisma.sql`EXISTS (
		SELECT 1 FROM json_each(${JSON.stringify(prefixes)}) AS directory
		WHERE substr(v.filePath, 1, length(directory.value)) = directory.value ${collation}
	)`;
}

@Injectable()
export class VideoAccessService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly permissions: PermissionsService,
	) {}

	async authorise(
		userId: string,
		video: { filePath: string } | null,
	): Promise<void> {
		if (!video || !isInVideoDirectory(video.filePath))
			throw new NotFoundException("動画が見つかりません");
		if (!(await this.permissions.checkFileAccess(userId, video.filePath))) {
			throw new ForbiddenException("この動画にアクセスする権限がありません");
		}
	}

	async requireVideo(userId: string, key: "id" | "filePath", value: unknown) {
		if (typeof value !== "string" || !value)
			throw new BadRequestException("動画を指定してください");
		const where: Prisma.VideoMetadataWhereUniqueInput =
			key === "id" ? { id: value } : { filePath: value };
		const video = await this.prisma.videoMetadata.findUnique({
			where,
			select: {
				id: true,
				filePath: true,
				fileName: true,
				thumbnail_path: true,
			},
		});
		if (!video) throw new NotFoundException("動画が見つかりません");
		await this.authorise(userId, video);
		return video;
	}

	async readablePaths(
		userId: string,
		filePaths: string[],
	): Promise<Set<string>> {
		return this.permissions.getReadableFilePaths(
			userId,
			filePaths.filter(isInVideoDirectory),
		);
	}

	async listingFilter(userId: string): Promise<Prisma.Sql> {
		const roots = getVideoDirectories().map((root) => {
			const absolute = resolve(root);
			return absolute.endsWith(sep) ? absolute : absolute + sep;
		});
		const managed = filePathStartsWith(roots, process.platform === "win32");
		const grant = await this.permissions.getReadGrant(userId);
		if (grant.isAdmin) return managed;
		const readable = filePathStartsWith(grant.directories.filter(isAbsolute));
		return Prisma.sql`${managed} AND ${readable}`;
	}
}
