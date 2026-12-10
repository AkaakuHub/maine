import { Module } from "@nestjs/common";
import { ScanSchedulerService } from "./scan-scheduler.service";
import { ScheduleController } from "./schedule.controller";
import { ScheduleRepository } from "./schedule.repository";

@Module({
	controllers: [ScheduleController],
	providers: [ScanSchedulerService, ScheduleRepository],
})
export class ScheduleModule {}
