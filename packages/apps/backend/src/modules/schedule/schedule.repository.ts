import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../common/database/prisma.service";
import {
	DEFAULT_SCHEDULE_SETTINGS,
	type ScanScheduleSettings,
} from "../../types/scanScheduleSettings";
import { parseSchedule } from "./scan-schedule";

const id = "scan_schedule_settings";

@Injectable()
export class ScheduleRepository {
	constructor(private readonly prisma: PrismaService) {}

	async load() {
		const row = await this.prisma.scanScheduleSettings.findUnique({
			where: { id },
		});
		if (!row)
			return { settings: DEFAULT_SCHEDULE_SETTINGS, anchor: new Date() };

		const weeklyDays: unknown = JSON.parse(row.weeklyDays);
		const settings = parseSchedule({
			...row,
			executionTime: {
				hour: row.executionTimeHour,
				minute: row.executionTimeMinute,
			},
			weeklyDays,
		});
		return { settings, anchor: row.updatedAt };
	}

	async save(settings: ScanScheduleSettings): Promise<Date> {
		const data = {
			enabled: settings.enabled,
			interval: settings.interval,
			intervalHours: settings.intervalHours,
			executionTimeHour: settings.executionTime.hour,
			executionTimeMinute: settings.executionTime.minute,
			weeklyDays: JSON.stringify(settings.weeklyDays),
			monthlyDay: settings.monthlyDay,
			skipIfRunning: settings.skipIfRunning,
			maxExecutionTimeMinutes: settings.maxExecutionTimeMinutes,
		};
		const row = await this.prisma.scanScheduleSettings.upsert({
			where: { id },
			update: data,
			create: { id, ...data },
			select: { updatedAt: true },
		});
		return row.updatedAt;
	}
}
