import { Body, Controller, Get, Post, Put, Query } from "@nestjs/common";
import { CurrentUserId } from "../../auth/decorators/current-user-id.decorator";
import { VideoAccessService } from "../media/video-access.service";
import { UpdateProgressDto } from "./dto/update-progress.dto";
import { ProgressService } from "./progress.service";

@Controller("progress")
export class ProgressController {
	constructor(
		private readonly progress: ProgressService,
		private readonly access: VideoAccessService,
	) {}

	@Get()
	async getVideoProgress(
		@Query("filePath") filePath: string,
		@CurrentUserId() userId: string,
	) {
		const video = await this.access.requireVideo(userId, "filePath", filePath);
		return this.progress.getVideoProgress(video.filePath, userId);
	}

	@Put()
	async updateVideoProgress(
		@Body() updateData: UpdateProgressDto,
		@CurrentUserId() userId: string,
	) {
		const video = await this.access.requireVideo(
			userId,
			"filePath",
			updateData.filePath,
		);
		return this.progress.updateVideoProgress(
			{ ...updateData, filePath: video.filePath },
			userId,
		);
	}

	@Post()
	postVideoProgress(
		@Body() updateData: UpdateProgressDto,
		@CurrentUserId() userId: string,
	) {
		return this.updateVideoProgress(updateData, userId);
	}
}
