import { open } from "node:fs/promises";
import { extname } from "node:path";
import { pipeline } from "node:stream/promises";
import {
	Controller,
	ForbiddenException,
	Get,
	Headers,
	HttpException,
	NotFoundException,
	Param,
	Query,
	Res,
} from "@nestjs/common";
import { ApiParam, ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { PermissionsService } from "../../auth/permissions.service";
import { AllowCookieAuth } from "../../auth/decorators/allow-cookie-auth.decorator";
import { CurrentUserId } from "../../auth/decorators/current-user-id.decorator";
import { createAppLogger } from "../../common/logger";
import { isInVideoDirectory } from "../../libs/fileUtils";
import { VIDEO_MIME_TYPES } from "../../utils/constants";
import { parseVideoRange } from "./videoRange";
import { VideosService } from "./videos.service";

@ApiTags("video")
@Controller("video")
export class VideoController {
	private readonly logger = createAppLogger(VideoController.name);

	constructor(
		private readonly videosService: VideosService,
		private readonly permissionsService: PermissionsService,
	) {}

	@Get(":id")
	@AllowCookieAuth()
	@ApiParam({ name: "id", description: "動画ID" })
	@ApiQuery({ name: "download", required: false })
	@ApiResponse({ status: 200, description: "動画配信" })
	@ApiResponse({ status: 206, description: "部分配信" })
	@ApiResponse({ status: 416, description: "無効な範囲指定" })
	async streamVideoById(
		@Param("id") id: string,
		@Res() res: Response,
		@Headers("range") range: string | undefined,
		@CurrentUserId() userId: string,
		@Query("download") isDownload?: string,
	): Promise<void> {
		const video = await this.videosService.getVideoStreamSource(id);
		if (!video || !isInVideoDirectory(video.filePath)) {
			throw new NotFoundException("動画が見つかりません");
		}
		if (
			!(await this.permissionsService.checkFileAccess(userId, video.filePath))
		) {
			throw new ForbiddenException("この動画にアクセスする権限がありません");
		}

		try {
			const file = await open(video.filePath, "r");
			try {
				const { size } = await file.stat();
				const partial =
					range === undefined ? null : parseVideoRange(range, size);
				res.set({
					"Cache-Control": "private, no-store",
					"Accept-Ranges": "bytes",
				});
				if (range !== undefined && !partial) {
					res.status(416).set("Content-Range", `bytes */${size}`).end();
					return;
				}

				const start = partial?.start ?? 0;
				const end = partial?.end ?? size - 1;
				res.status(partial ? 206 : 200).set({
					"Content-Type":
						VIDEO_MIME_TYPES[extname(video.filePath).toLowerCase()] ??
						"application/octet-stream",
					"Content-Length": String(end - start + 1),
				});
				if (partial) res.set("Content-Range", `bytes ${start}-${end}/${size}`);
				if (isDownload === "true") {
					res.set(
						"Content-Disposition",
						`attachment; filename*=UTF-8''${encodeURIComponent(video.fileName)}`,
					);
				}

				if (size === 0 || res.req.method === "HEAD") {
					res.end();
					return;
				}
				await pipeline(
					file.createReadStream({ start, end, autoClose: false }),
					res,
				);
			} finally {
				await file.close();
			}
		} catch (error) {
			const code =
				error instanceof Error && "code" in error ? error.code : undefined;
			if (code === "ERR_STREAM_PREMATURE_CLOSE" || code === "ECONNRESET")
				return;
			if (
				!res.headersSent &&
				!res.destroyed &&
				(code === "ENOENT" ||
					code === "EACCES" ||
					code === "EPERM" ||
					code === "ENOTDIR")
			) {
				throw new NotFoundException("動画ファイルを開けません");
			}
			this.logger.error("Video streaming error", error);
			if (!res.headersSent && !res.destroyed)
				throw new HttpException("動画を取得できませんでした", 500);
			if (!res.destroyed) res.destroy();
		}
	}
}
