import { Controller, Get, NotFoundException, Param, Res } from "@nestjs/common";
import { join } from "node:path";
import type { Response } from "express";
import { AllowCookieAuth } from "../../auth/decorators/allow-cookie-auth.decorator";
import { CurrentUserId } from "../../auth/decorators/current-user-id.decorator";
import { MEDIA } from "../../utils/constants";
import { readLocalMediaFile } from "./local-media-file";
import { VideoAccessService } from "./video-access.service";

@Controller("thumbnails")
export class ThumbnailsController {
	constructor(private readonly access: VideoAccessService) {}

	@Get(":name")
	@AllowCookieAuth()
	async getThumbnail(
		@Param("name") name: string,
		@CurrentUserId() userId: string,
		@Res() response: Response,
	) {
		const match = /^([a-z0-9_-]+)\.webp$/i.exec(name);
		if (!match) throw new NotFoundException("サムネイルが見つかりません");
		const video = await this.access.requireVideo(userId, "id", match[1]);
		if (video.thumbnail_path !== name)
			throw new NotFoundException("サムネイルが見つかりません");

		const file = await readLocalMediaFile(
			join(process.cwd(), "data", "thumbnails", name),
			MEDIA.MAX_THUMBNAIL_BYTES,
		);
		response
			.set({
				"Content-Type": "image/webp",
				"Cache-Control": "private, no-store",
			})
			.send(file);
	}
}
