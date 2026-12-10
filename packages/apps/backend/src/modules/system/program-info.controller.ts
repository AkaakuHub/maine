import { Controller, Get, Query } from "@nestjs/common";
import { CurrentUserId } from "../../auth/decorators/current-user-id.decorator";
import { VideoAccessService } from "../media/video-access.service";
import { ProgramInfoService } from "./program-info.service";

@Controller("programInfo")
export class ProgramInfoController {
	constructor(
		private readonly service: ProgramInfoService,
		private readonly access: VideoAccessService,
	) {}

	@Get()
	async getProgramInfo(
		@Query("filePath") filePath: string,
		@CurrentUserId() userId: string,
	) {
		const video = await this.access.requireVideo(userId, "filePath", filePath);
		return this.service.getProgramInfo(video.filePath);
	}
}
