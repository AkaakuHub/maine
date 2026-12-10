import { Module } from "@nestjs/common";
import { AuthModule } from "../../auth/auth.module";
import { ThumbnailsController } from "./thumbnails.controller";
import { VideoAccessService } from "./video-access.service";

@Module({
	imports: [AuthModule],
	controllers: [ThumbnailsController],
	providers: [VideoAccessService],
	exports: [VideoAccessService],
})
export class MediaModule {}
