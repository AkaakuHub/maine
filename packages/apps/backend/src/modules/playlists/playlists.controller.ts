import {
	Controller,
	Get,
	Param,
	HttpException,
	HttpStatus,
} from "@nestjs/common";
import { createAppLogger } from "../../common/logger";
import { ApiTags, ApiParam, ApiResponse } from "@nestjs/swagger";
import { VideoAccessService } from "../media/video-access.service";
import { readLocalMediaFile } from "../media/local-media-file";
import { MEDIA } from "../../utils/constants";
import { CurrentUserId } from "../../auth/decorators/current-user-id.decorator";
import { PrismaService } from "../../common/database/prisma.service";
import * as path from "node:path";
import { getPlaylistTimestamp } from "./playlistTimestamp";

@ApiTags("playlists")
@Controller("playlists")
export class PlaylistsController {
	private readonly logger = createAppLogger(PlaylistsController.name);

	constructor(
		private readonly access: VideoAccessService,
		private readonly prisma: PrismaService,
	) {}

	private async getVideoTimestamp(video: {
		filePath: string;
		lastModified: Date;
	}): Promise<number> {
		const { dir, name } = path.parse(video.filePath);
		try {
			const content = await readLocalMediaFile(
				path.join(dir, `${name}.info.json`),
				MEDIA.MAX_SIDECAR_BYTES,
			);
			const info: unknown = JSON.parse(content.toString("utf8"));
			return getPlaylistTimestamp(info, video.lastModified);
		} catch (error) {
			if (!(
				error instanceof HttpException &&
				error.getStatus() === HttpStatus.NOT_FOUND
			)) {
				this.logger.warn(
					`Failed to read playlist timestamp for ${video.filePath}`,
					error,
				);
			}
			return video.lastModified.getTime();
		}
	}
	@Get()
	@ApiResponse({ status: 200, description: "プレイリスト一覧取得成功" })
	@ApiResponse({ status: 401, description: "認証が必要" })
	@ApiResponse({ status: 403, description: "アクセス権限なし" })
	async getPlaylists(@CurrentUserId() userId: string) {
		try {
			const playlists = await this.prisma.playlist.findMany({
				where: { isActive: true },
				orderBy: { name: "asc" },
				include: {
					videos: {
						include: {
							video: {
								select: {
									id: true,
									filePath: true,
									fileName: true,
									title: true,
									duration: true,
									thumbnail_path: true,
								},
							},
						},
						orderBy: {
							addedAt: "asc",
						},
					},
				},
			});

			const readable = await this.access.readablePaths(
				userId,
				playlists.flatMap((playlist) =>
					playlist.videos.map(({ video }) => video.filePath),
				),
			);
			const accessiblePlaylists = playlists.flatMap(
				({ videos, ...playlist }) => {
					const accessible = videos.filter(({ video }) =>
						readable.has(video.filePath),
					);
					if (accessible.length === 0) return [];
					return [
						{
							...playlist,
							videoCount: accessible.length,
							totalDuration: accessible.reduce(
								(sum, { video }) => sum + (video.duration ?? 0),
								0,
							),
							videos: accessible.map(
								({ video: { thumbnail_path, ...video } }) => ({
									...video,
									thumbnailPath: thumbnail_path,
								}),
							),
						},
					];
				},
			);

			return { success: true, playlists: accessiblePlaylists };
		} catch (error) {
			this.logger.error("Failed to get playlists:", error);
			throw new HttpException(
				"プレイリストの取得に失敗しました",
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}
	}

	@Get(":id/videos")
	@ApiParam({ name: "id", description: "プレイリストID" })
	@ApiResponse({ status: 200, description: "プレイリスト動画一覧取得成功" })
	@ApiResponse({ status: 401, description: "認証が必要" })
	@ApiResponse({ status: 403, description: "アクセス権限なし" })
	@ApiResponse({ status: 404, description: "プレイリストが見つからない" })
	async getPlaylistVideos(
		@Param("id") playlistId: string,
		@CurrentUserId() userId: string,
	) {
		try {
			// プレイリストの存在確認
			const playlist = await this.prisma.playlist.findUnique({
				where: { id: playlistId },
				include: {
					videos: {
						include: {
							video: true,
						},
						orderBy: {
							addedAt: "asc",
						},
					},
				},
			});

			if (!playlist) {
				throw new HttpException(
					"プレイリストが見つかりません",
					HttpStatus.NOT_FOUND,
				);
			}

			const readable = await this.access.readablePaths(
				userId,
				playlist.videos.map(({ video }) => video.filePath),
			);
			const accessibleVideos = [];
			for (const { video, addedAt } of playlist.videos) {
				if (!readable.has(video.filePath)) continue;
				accessibleVideos.push({
					id: video.id,
					filePath: video.filePath,
					fileName: video.fileName,
					title: video.title,
					duration: video.duration,
					episode: video.episode,
					year: video.year,
					thumbnailPath: video.thumbnail_path,
					addedAt,
					timestamp: await this.getVideoTimestamp(video),
				});
			}
			// タイムスタンプでソート（古い順）
			accessibleVideos.sort((a, b) => a.timestamp - b.timestamp);

			return {
				success: true,
				playlist: {
					id: playlist.id,
					name: playlist.name,
					path: playlist.path,
					description: playlist.description,
					videoCount: accessibleVideos.length,
					totalDuration: accessibleVideos.reduce(
						(sum, v) => sum + (v.duration || 0),
						0,
					),
					createdAt: playlist.createdAt,
					updatedAt: playlist.updatedAt,
				},
				videos: accessibleVideos,
			};
		} catch (error) {
			if (error instanceof HttpException) {
				throw error;
			}

			this.logger.error(
				`Failed to get playlist videos for ${playlistId}:`,
				error,
			);
			throw new HttpException(
				"プレイリスト動画の取得に失敗しました",
				HttpStatus.INTERNAL_SERVER_ERROR,
			);
		}
	}
}
