import { Module } from "@nestjs/common";
import { AuthModule } from "../../auth/auth.module";
import { VideoController } from "./video.controller";
import { VideosController } from "./videos.controller";
import { VideoInfoController } from "./video-info.controller";
import { VideosService } from "./videos.service";

@Module({
	imports: [AuthModule],
	controllers: [VideosController, VideoController, VideoInfoController],
	providers: [VideosService],
	exports: [VideosService],
})
export class VideosModule {}
