import { Module } from "@nestjs/common";
import { DatabaseModule } from "../../common/database/database.module";
import { ProgressController } from "./progress.controller";
import { ProgressService } from "./progress.service";
import { MediaModule } from "../media/media.module";

@Module({
	imports: [DatabaseModule, MediaModule],
	controllers: [ProgressController],
	providers: [ProgressService],
	exports: [ProgressService],
})
export class ProgressModule {}
