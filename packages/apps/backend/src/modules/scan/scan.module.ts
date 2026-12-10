import { Module } from "@nestjs/common";
import { ScanControlController } from "./scan-control.controller";
import { SseController } from "./scan-events.controller";
import { ScanSettingsController } from "./scan-settings.controller";
import { ScanStartController } from "./scan-start.controller";

@Module({
	controllers: [
		ScanStartController,
		ScanSettingsController,
		ScanControlController,
		SseController,
	],
})
export class ScanModule {}
