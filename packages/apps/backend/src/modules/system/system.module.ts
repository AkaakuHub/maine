import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { ProgramInfoController } from "./program-info.controller";
import { ProgramInfoService } from "./program-info.service";

@Module({
	imports: [MediaModule],
	controllers: [ProgramInfoController],
	providers: [ProgramInfoService],
	exports: [ProgramInfoService],
})
export class SystemModule {}
