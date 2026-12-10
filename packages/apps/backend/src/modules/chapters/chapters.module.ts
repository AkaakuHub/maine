import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { ChaptersController } from "./chapters.controller";
import { ChaptersService } from "./chapters.service";

@Module({
	imports: [MediaModule],
	controllers: [ChaptersController],
	providers: [ChaptersService],
	exports: [ChaptersService],
})
export class ChaptersModule {}
