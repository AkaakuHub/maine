import { createReadStream } from "node:fs";
import { access, constants } from "node:fs/promises";
import {
	Controller,
	Get,
	Param,
	Query,
	Res,
	Headers,
	ForbiddenException,
} from "@nestjs/common";
import { ApiQuery, ApiResponse, ApiTags, ApiParam } from "@nestjs/swagger";
import type { Response } from "express";
import { VideosService } from "./videos.service";
import { getAllowedOrigins, isOriginAllowed } from "../../config/cors.config";
import { PermissionsService } from "../../auth/permissions.service";
import { CurrentUserId } from "../../auth/decorators/current-user-id.decorator";
import { AllowCookieAuth } from "../../auth/decorators/allow-cookie-auth.decorator";
import { createAppLogger } from "../../common/logger";
import { isInVideoDirectory } from "../../libs/fileUtils";

@ApiTags("video")
@Controller("video")
export class VideoController {
	private readonly logger = createAppLogger(VideoController.name);

	constructor(
		private readonly videosService: VideosService,
		private readonly permissionsService: PermissionsService,
	) {}

	private getCorsHeaders(requestOrigin?: string): Record<string, string> {
		const allowedOrigins = getAllowedOrigins();

		// リクエストのオリジンが許可リストにあるかチェック
		if (requestOrigin && isOriginAllowed(requestOrigin)) {
			return {
				"Access-Control-Allow-Origin": requestOrigin,
				"Access-Control-Allow-Credentials": "true",
			};
		}

		if (requestOrigin) {
			throw new ForbiddenException("Origin is not allowed");
		}

		const defaultOrigin = allowedOrigins[0];
		if (!defaultOrigin) {
			throw new ForbiddenException("Allowed origin is not configured");
		}

		return {
			"Access-Control-Allow-Origin": defaultOrigin,
			"Access-Control-Allow-Credentials": "true",
		};
	}

	private sanitizeHeaders(
		headers: Record<string, string>,
	): Record<string, string> {
		const sanitized: Record<string, string> = {};
		for (const [key, value] of Object.entries(headers)) {
			if (typeof value === "string") {
				sanitized[key] = value;
			}
		}
		return sanitized;
	}

	private buildContentDispositionHeader(fileName: string): string {
		const encodedFilename = encodeURIComponent(fileName);
		return `attachment; filename*=UTF-8''${encodedFilename}`;
	}

	@Get(":id")
	@AllowCookieAuth()
	@ApiParam({ name: "id", description: "動画ID" })
	@ApiQuery({
		name: "download",
		required: false,
		description: "ダウンロードモード (true/false)",
	})
	@ApiResponse({ status: 200, description: "動画配信" })
	@ApiResponse({ status: 206, description: "部分配信 (Rangeリクエスト)" })
	@ApiResponse({ status: 400, description: "無効なID" })
	@ApiResponse({ status: 401, description: "認証が必要" })
	@ApiResponse({ status: 403, description: "アクセス権限なし" })
	@ApiResponse({ status: 404, description: "動画が見つからない" })
	@ApiResponse({ status: 500, description: "サーバーエラー" })
	async streamVideoById(
		@Param("id") id: string,
		@Res() res: Response,
		@Headers() headers: Record<string, string>,
		@CurrentUserId() userId: string,
		@Query("download") isDownload?: string,
	) {
		try {
			const downloadMode = isDownload === "true";

			const result = await this.videosService.getVideoByIdForApi(id);
			const videoData = result.success ? result.video : null;

			if (!videoData || !isInVideoDirectory(videoData.filePath)) {
				res.status(404).json({
					error: "Video not found",
					status: 404,
				});
				return;
			}

			const hasAccess = await this.permissionsService.checkFileAccess(
				userId,
				videoData.filePath,
			);

			if (!hasAccess) {
				throw new ForbiddenException("この動画にアクセスする権限がありません");
			}

			// ファイル存在チェック
			try {
				await access(videoData.filePath, constants.R_OK);
			} catch (error) {
				this.logger.warn(
					`Video file not found on disk: ${videoData.filePath}`,
					error,
				);
				res.status(404).json({
					error: "Video file not found on disk",
					status: 404,
				});
				return;
			}

			const range = headers.range;
			const fileSize = videoData.fileSize;

			if (!range) {
				// レンジリクエストなし：ファイル全体を配信
				res.status(200);

				const responseHeaders: Record<string, string> = {
					"Content-Type": "video/mp4",
					"Content-Length": fileSize.toString(),
					"Cache-Control": "public, max-age=31536000",
					...this.getCorsHeaders(headers.origin),
				};

				// ダウンロードモードの場合はContent-Dispositionヘッダーを追加
				if (downloadMode) {
					const contentDisposition = this.buildContentDispositionHeader(
						videoData.fileName,
					);
					responseHeaders["Content-Disposition"] = contentDisposition;
				}

				// 循環参照を避けるためにヘッダーをサニタイズ
				const sanitizedHeaders = this.sanitizeHeaders(responseHeaders);
				res.set(sanitizedHeaders);

				const file = createReadStream(videoData.filePath);
				return file.pipe(res);
			}

			// Range リクエストの処理（動画ストリーミング用）
			this.logger.debug(`Range request received for id ${id}`, range);

			const parts = range.replace(/bytes=/, "").split("-");
			const start = Number.parseInt(parts[0], 10);
			const end =
				parts[1] && parts[1].trim() !== ""
					? Number.parseInt(parts[1], 10)
					: fileSize - 1;

			// レンジリクエストのバリデーション
			if (start >= fileSize || (end && end >= fileSize) || start > end) {
				res.status(416).json({
					error: "Requested Range Not Satisfiable",
					status: 416,
				});
				return;
			}

			const chunksize = end - start + 1;

			// レスポンスヘッダー設定
			const rangeHeaders: Record<string, string> = {
				"Content-Range": `bytes ${start}-${end}/${fileSize}`,
				"Accept-Ranges": "bytes",
				"Content-Length": chunksize.toString(),
				"Content-Type": "video/mp4",
				"Cache-Control": "public, max-age=31536000",
				...this.getCorsHeaders(headers.origin),
			};

			if (downloadMode) {
				rangeHeaders["Content-Disposition"] =
					this.buildContentDispositionHeader(videoData.fileName);
			}

			// 循環参照を避けるためにヘッダーをサニタイズ
			const sanitizedHeaders = this.sanitizeHeaders(rangeHeaders);
			res.writeHead(206, sanitizedHeaders);

			const file = createReadStream(videoData.filePath, { start, end });
			return file.pipe(res);
		} catch (error) {
			// ファイルシステム関連エラーをチェック
			if (error instanceof Error) {
				const errorMessage = error.message;

				// ENOENT (ファイルが見つからない) やアクセス権エラーは404を返す
				if (
					errorMessage.includes("ENOENT") ||
					errorMessage.includes("no such file") ||
					errorMessage.includes("permission denied") ||
					errorMessage.includes("EACCES")
				) {
					// 予期されるエラー（ファイルが存在しない） - 警告レベルでログ
					this.logger.warn(`Video file not found: ${errorMessage}`);
					res.status(404).json({
						error: "Video file not found or not accessible",
						status: 404,
					});
					return;
				}
			}

			// その他の予期せぬエラーのみエラーログ
			this.logger.error("Video streaming error", error);
			res.status(500).json({
				error: error instanceof Error ? error.message : "Internal server error",
				status: 500,
			});
		}
	}
}
