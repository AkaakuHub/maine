import { Controller, Get, Query, Res } from "@nestjs/common";
import type { Response } from "express";
import { CurrentUserId } from "../../auth/decorators/current-user-id.decorator";
import { resolveLocalMediaFile } from "../media/local-media-file";
import { VideoAccessService } from "../media/video-access.service";
import { ChaptersService } from "./chapters.service";

@Controller("chapters")
export class ChaptersController {
	constructor(
		private readonly service: ChaptersService,
		private readonly access: VideoAccessService,
	) {}

	@Get()
	async getVideoChapters(
		@Query("id") id: string,
		@CurrentUserId() userId: string,
		@Query("format") format: string | undefined,
		@Res({ passthrough: true }) response: Response,
	) {
		const video = await this.access.requireVideo(userId, "id", id);
		const chapters = await this.service.extractVideoChapters(
			await resolveLocalMediaFile(video.filePath),
		);
		response.set("Cache-Control", "private, no-store");
		if (format === "webvtt") {
			response.type("text/vtt");
			return this.service.convertChaptersToWebVTT(chapters);
		}
		return { success: true, chapters, hasChapters: chapters.length > 0 };
	}
}
