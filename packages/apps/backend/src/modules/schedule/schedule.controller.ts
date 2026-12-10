import { AdminOnly } from "../../auth/decorators/admin-only.decorator";
import { Body, Controller, Delete, Get, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { parseSchedule } from "./scan-schedule";
import { ScanSchedulerService } from "./scan-scheduler.service";

@ApiTags("schedule")
@Controller("scan/schedule")
@AdminOnly()
export class ScheduleController {
	constructor(private readonly scheduler: ScanSchedulerService) {}

	@Get()
	getSchedule() {
		return this.scheduler.getSnapshot();
	}

	@Get("status")
	getStatus() {
		return { success: true, status: this.scheduler.getStatus() };
	}

	@Post()
	async saveSchedule(@Body() body: unknown) {
		await this.scheduler.updateSettings(parseSchedule(body));
		return this.scheduler.getSnapshot();
	}

	@Delete()
	async disableSchedule() {
		await this.scheduler.disable();
		return this.scheduler.getSnapshot();
	}
}
