import { PAGINATION } from "../../utils";
import { Injectable } from "@nestjs/common";
import { createAppLogger } from "../../common/logger";
import { Prisma, type VideoMetadata } from "@prisma/client";
import { PrismaService } from "../../common/database/prisma.service";
import * as fs from "node:fs";
import { VideoAccessService } from "../media/video-access.service";
import type { SearchVideosDto } from "./dto/search-videos.dto";

export interface VideoData {
	id: string;
	title: string;
	filePath: string;
	fileName: string;
	fileSize: number;
	duration: number | null;
	episode: number | null;
	year: string | null;
	lastModified: Date;
	scannedAt: Date;
	thumbnailPath: string | undefined | null;
	metadataExtractedAt: Date | null;
	playlistId?: string | null; // プレイリストID
	playlistName?: string | null; // プレイリスト名
	watchProgress?: number;
}

type SqliteDate = Date | string | number | bigint;
type VideoListRow = Omit<
	VideoMetadata,
	"lastModified" | "scannedAt" | "metadata_extracted_at"
> & {
	lastModified: SqliteDate;
	scannedAt: SqliteDate;
	metadata_extracted_at: SqliteDate | null;
	watchProgress: number;
	watchTime: number | null;
	lastWatched: SqliteDate | null;
};

const sortColumns = {
	title: Prisma.sql`v.title`,
	fileName: Prisma.sql`v.fileName`,
	createdAt: Prisma.sql`v.scannedAt`,
	updatedAt: Prisma.sql`v.lastModified`,
	duration: Prisma.sql`v.duration`,
	year: Prisma.sql`v.year`,
	episode: Prisma.sql`v.episode`,
};

function asDate(value: SqliteDate): Date {
	return new Date(typeof value === "bigint" ? Number(value) : value);
}

function mapListVideo(row: VideoListRow) {
	return {
		id: row.id,
		title: row.title,
		fileName: row.fileName,
		filePath: row.filePath,
		fileSize: Number(row.fileSize),
		lastModified: asDate(row.lastModified),
		episode: row.episode,
		year: row.year?.toString() ?? null,
		duration: row.duration,
		scannedAt: asDate(row.scannedAt),
		thumbnailPath: row.thumbnail_path,
		metadataExtractedAt:
			row.metadata_extracted_at === null
				? null
				: asDate(row.metadata_extracted_at),
		watchTime: row.watchTime ?? 0,
		watchProgress: row.watchProgress,
		lastWatched: row.lastWatched === null ? null : asDate(row.lastWatched),
	};
}

@Injectable()
export class VideosService {
	private readonly logger = createAppLogger(VideosService.name);

	constructor(
		private readonly prisma: PrismaService,
		private readonly access: VideoAccessService,
	) {}

	private async listVideos(
		userId: string,
		query: SearchVideosDto,
		continueWatching: boolean,
	) {
		const access = await this.access.listingFilter(userId);
		const term = query.search?.trim();
		const search = !term
			? Prisma.empty
			: query.exactMatch
				? Prisma.sql`AND v.filePath = ${query.search}`
				: Prisma.sql`AND (${Prisma.join(
						[
							Prisma.sql`instr(lower(v.title), lower(${term})) > 0`,
							Prisma.sql`instr(lower(v.filePath), lower(${term})) > 0`,
							Prisma.sql`instr(lower(v.fileName), lower(${term})) > 0`,
						],
						" OR ",
					)})`;
		const direction =
			query.sortOrder === "desc" ? Prisma.sql`DESC` : Prisma.sql`ASC`;
		const ordering = continueWatching
			? Prisma.sql`p.lastWatched DESC, p.updatedAt DESC`
			: Prisma.sql`${sortColumns[query.sortBy ?? "title"]} ${direction}, v.scannedAt DESC`;
		const join = continueWatching
			? Prisma.sql`JOIN video_progress AS p ON p.filePath = v.filePath AND p.user_id = ${userId}`
			: Prisma.sql`LEFT JOIN video_progress AS p ON p.filePath = v.filePath AND p.user_id = ${userId}`;
		const criteria = Prisma.sql`FROM video_metadata AS v ${join} WHERE ${access} ${search}
			${continueWatching ? Prisma.sql`AND (p.watchTime > 0 OR p.watchProgress > 0)` : Prisma.empty}`;
		const page = query.page ?? PAGINATION.DEFAULT_PAGE;
		const limit = query.limit ?? PAGINATION.DEFAULT_LIMIT;
		const [counts, rows] = await this.prisma.$transaction([
			this.prisma.$queryRaw<
				{ total: bigint }[]
			>`SELECT COUNT(*) AS total ${criteria}`,
			this.prisma.$queryRaw<VideoListRow[]>`
				SELECT v.*, CAST(coalesce(p.watchProgress, 0) AS REAL) AS watchProgress, p.watchTime, p.lastWatched
				${criteria} ORDER BY ${ordering}, v.id ASC LIMIT ${limit} OFFSET ${(page - 1) * limit}
			`,
		]);
		const total = Number(counts[0]?.total ?? 0);
		const videos = rows.map(mapListVideo);
		return {
			success: true,
			videos,
			totalFound: videos.length,
			message: `${videos.length}件の動画が見つかりました`,
			pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
		};
	}

	searchVideos(userId: string, query: SearchVideosDto) {
		return this.listVideos(userId, query, false);
	}

	getContinueWatchingVideos(
		userId: string,
		query: { page?: number; limit?: number },
	) {
		return this.listVideos(userId, query, true);
	}

	async getVideoByIdForApi(id: string) {
		try {
			this.logger.debug(`Getting video by id: ${id}`);

			const video = await this.prisma.videoMetadata.findUnique({
				where: { id },
				include: {
					playlists: {
						include: {
							playlist: {
								select: {
									id: true,
									name: true,
									path: true,
								},
							},
						},
						take: 1, // 最初のプレイリストのみ取得
					},
				},
			});

			if (!video) {
				return { success: false, error: "Video not found" };
			}

			// 最初のプレイリスト情報を取得
			const firstPlaylist =
				video.playlists.length > 0 ? video.playlists[0] : null;

			const videoData: VideoData = {
				id: video.id,
				title: video.title,
				fileName: video.fileName,
				filePath: video.filePath,
				fileSize: video.fileSize ? Number(video.fileSize) : 0,
				lastModified: video.lastModified,
				episode: video.episode,
				year: video.year ? video.year.toString() : null,
				duration: video.duration,
				scannedAt: video.scannedAt,
				thumbnailPath: video.thumbnail_path,
				metadataExtractedAt: video.metadata_extracted_at,
				playlistId: firstPlaylist?.playlist.id,
				playlistName: firstPlaylist?.playlist.name,
			};

			return { success: true, video: videoData };
		} catch (error) {
			this.logger.error("Error getting video by id:", error);
			return { success: false, error: "Internal server error" };
		}
	}

	async getVideo(filePath: string): Promise<VideoData | null> {
		try {
			this.logger.debug(`Getting video with path: ${filePath}`);

			const video = await this.prisma.videoMetadata.findUnique({
				where: { filePath },
				select: {
					id: true,
					title: true,
					fileName: true,
					filePath: true,
					fileSize: true,
					episode: true,
					year: true,
					lastModified: true,
					duration: true,
					scannedAt: true,
					thumbnail_path: true,
					metadata_extracted_at: true,
				},
			});

			if (!video) {
				return null;
			}

			return {
				id: video.id,
				title: video.title,
				fileName: video.fileName,
				filePath: video.filePath,
				fileSize: video.fileSize ? Number(video.fileSize) : 0,
				lastModified: video.lastModified,
				episode: video.episode,
				year: video.year ? video.year.toString() : null,
				duration: video.duration,
				scannedAt: video.scannedAt,
				thumbnailPath: video.thumbnail_path,
				metadataExtractedAt: video.metadata_extracted_at,
			};
		} catch (error) {
			this.logger.error("Error getting video:", error);
			throw error;
		}
	}

	// VIDEO_DIRECTORYからディレクトリ一覧を取得（読み込み権限のみ）
	async getDirectoriesFromVideoDirectory(
		videoDirectory: string,
	): Promise<string[]> {
		try {
			this.logger.debug(
				`Getting directories from VIDEO_DIRECTORY: ${videoDirectory}`,
			);

			const fsPromises = fs.promises;

			// ディレクトリが存在するか確認（読み取りアクセスのみ）
			try {
				await fsPromises.access(videoDirectory, fs.constants.R_OK);
			} catch {
				this.logger.warn(
					`VIDEO_DIRECTORY does not exist or no read access: ${videoDirectory}`,
				);
				return ["/"];
			}

			// VIDEO_DIRECTORY自身のみを返す
			const directories = [videoDirectory];
			this.logger.debug(`Returning VIDEO_DIRECTORY itself: ${videoDirectory}`);
			return directories;
		} catch (error) {
			this.logger.error(
				"Error getting directories from VIDEO_DIRECTORY:",
				error,
			);
			return ["/"];
		}
	}

	// 検索語で動画を検索（権限チェック用）
	async getVideoBySearchTerm(
		searchTerm: string,
	): Promise<{ filePath: string } | null> {
		try {
			// 空文字の場合はルートを返す
			if (!searchTerm.trim()) {
				return null;
			}

			const videos = await this.prisma.videoMetadata.findMany({
				where: {
					title: {
						contains: searchTerm,
					},
				},
				select: {
					filePath: true,
				},
				take: 1,
			});

			return videos.length > 0 ? videos[0] : null;
		} catch (error) {
			this.logger.error("Error searching video:", error);
			return null;
		}
	}

	// データベースからディレクトリ一覧を取得
	async getDirectories(): Promise<string[]> {
		try {
			this.logger.debug("Getting unique directories from database");

			// データベースからユニークなディレクトリパスを取得
			const videos = await this.prisma.videoMetadata.findMany({
				select: { filePath: true },
				where: {
					filePath: {
						not: "",
					},
				},
			});

			// ファイルパスからディレクトリパスを抽出
			const directories = new Set<string>();
			directories.add("/"); // ルートディレクトリを追加

			for (const video of videos) {
				if (video.filePath) {
					// ファイルパスからディレクトリパスを抽出
					const dirPath = video.filePath.substring(
						0,
						video.filePath.lastIndexOf("/"),
					);
					if (dirPath && dirPath !== "") {
						directories.add(dirPath);

						// 親ディレクトリも追加
						let currentPath = dirPath;
						while (currentPath !== "/" && currentPath.includes("/")) {
							currentPath = currentPath.substring(
								0,
								currentPath.lastIndexOf("/"),
							);
							if (currentPath === "" || currentPath === dirPath) break;
							directories.add(currentPath);
						}
					}
				}
			}

			const result = Array.from(directories).sort();
			this.logger.debug(`Found ${result.length} unique directories`);
			return result;
		} catch (error) {
			this.logger.error("Error getting directories:", error);
			throw error;
		}
	}
}
