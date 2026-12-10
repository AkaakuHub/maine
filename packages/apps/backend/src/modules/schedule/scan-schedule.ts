import { BadRequestException } from "@nestjs/common";
import { CronTime } from "cron";
import type { ScanScheduleSettings } from "../../types/scanScheduleSettings";
import { SCAN } from "../../utils/constants";

const intervals = ["daily", "weekly", "monthly", "custom"] as const;

function readObject(value: unknown): Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new BadRequestException("走査スケジュールの設定形式が無効です");
	}
	return Object.fromEntries(Object.entries(value));
}

function readInteger(
	value: unknown,
	min: number,
	max: number,
	name: string,
): number {
	if (
		typeof value !== "number" ||
		!Number.isInteger(value) ||
		value < min ||
		value > max
	) {
		throw new BadRequestException(
			`${name}は${min}から${max}までの整数を指定してください`,
		);
	}
	return value;
}

export function parseSchedule(value: unknown): ScanScheduleSettings {
	const settings = readObject(value);
	const interval = intervals.find((item) => item === settings.interval);
	if (
		!interval ||
		typeof settings.enabled !== "boolean" ||
		typeof settings.skipIfRunning !== "boolean"
	) {
		throw new BadRequestException("走査スケジュールの実行条件が無効です");
	}
	const executionTime = readObject(settings.executionTime);
	const rawDays: unknown = settings.weeklyDays;
	if (
		!Array.isArray(rawDays) ||
		(interval === "weekly" && rawDays.length === 0) ||
		rawDays.length > 7
	) {
		throw new BadRequestException("週次走査の曜日を指定してください");
	}
	const weeklyDays = [
		...new Set(rawDays.map((day: unknown) => readInteger(day, 0, 6, "曜日"))),
	].sort((a, b) => a - b);
	return {
		enabled: settings.enabled,
		interval,
		intervalHours: readInteger(
			settings.intervalHours,
			1,
			SCAN.MAX_SCHEDULE_INTERVAL_HOURS,
			"実行間隔",
		),
		executionTime: {
			hour: readInteger(executionTime.hour, 0, 23, "時"),
			minute: readInteger(executionTime.minute, 0, 59, "分"),
		},
		weeklyDays,
		monthlyDay: readInteger(settings.monthlyDay, 1, 31, "実行日"),
		skipIfRunning: settings.skipIfRunning,
		maxExecutionTimeMinutes: readInteger(
			settings.maxExecutionTimeMinutes,
			SCAN.MIN_EXECUTION_TIME_MINUTES,
			SCAN.MAX_EXECUTION_TIME_MINUTES,
			"最大実行時間",
		),
	};
}

export function createSchedule(
	settings: ScanScheduleSettings,
	anchor: Date,
): (after: Date) => Date {
	if (settings.interval === "custom") {
		const interval = settings.intervalHours * SCAN.HOUR_MS;
		return (after) => {
			const cycles = Math.max(
				1,
				Math.floor((after.getTime() - anchor.getTime()) / interval) + 1,
			);
			return new Date(anchor.getTime() + cycles * interval);
		};
	}

	const { hour, minute } = settings.executionTime;
	const day = settings.interval === "monthly" ? settings.monthlyDay : "*";
	const weekdays =
		settings.interval === "weekly" ? settings.weeklyDays.join(",") : "*";
	const time = new CronTime(
		`${minute} ${hour} ${day} * ${weekdays}`,
		SCAN.SCHEDULE_TIME_ZONE,
	);
	return (after) =>
		time.getNextDateFrom(after, SCAN.SCHEDULE_TIME_ZONE).toJSDate();
}
