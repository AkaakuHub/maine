import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vite-plus/test";
import { prisma } from "../../common/database/prisma.service";
import { videoCacheService } from "../../services/videoCacheService";
import { DEFAULT_SCHEDULE_SETTINGS } from "../../types/scanScheduleSettings";
import { SCAN } from "../../utils/constants";
import { createSchedule, parseSchedule } from "./scan-schedule";
import { ScanSchedulerService } from "./scan-scheduler.service";
import { ScheduleRepository } from "./schedule.repository";

const anchor = new Date("2026-12-05T17:59:00Z");
const scheduledAt = new Date("2026-12-05T18:00:00Z");
const enabled = { ...DEFAULT_SCHEDULE_SETTINGS, enabled: true };

describe("走査予定", () => {
	it("週次走査を日本時間で計算する", () => {
		const next = createSchedule(enabled, anchor);
		expect(next(anchor)).toEqual(scheduledAt);
		expect(next(scheduledAt)).toEqual(new Date("2026-12-12T18:00:00Z"));
	});

	it("24時間を超える間隔も保存日時を基準に維持する", () => {
		const next = createSchedule(
			{ ...enabled, interval: "custom", intervalHours: 168 },
			anchor,
		);
		expect(next(new Date("2026-12-20T18:00:00Z"))).toEqual(
			new Date("2026-12-26T17:59:00Z"),
		);
	});

	it.each([
		{ weeklyDays: [] },
		{ intervalHours: 1.5 },
		{ executionTime: { hour: 24, minute: 0 } },
	])("不正な入力を保存前に拒否する", (changes) => {
		expect(() => parseSchedule({ ...enabled, ...changes })).toThrow();
	});
});

describe("定期走査", () => {
	let scheduler: ScanSchedulerService;
	let repository: ScheduleRepository;

	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(anchor);
		repository = new ScheduleRepository(prisma);
		vi.spyOn(repository, "load").mockResolvedValue({
			settings: enabled,
			anchor,
		});
		scheduler = new ScanSchedulerService(repository);
	});

	afterEach(async () => {
		await scheduler.onModuleDestroy();
		vi.restoreAllMocks();
		vi.useRealTimers();
	});

	it("画面のアクセスなしで起動時に復元し、走査エラーを失敗として記録する", async () => {
		const scan = vi
			.spyOn(videoCacheService, "manualRefresh")
			.mockResolvedValue({
				success: false,
				outcome: "failed",
				message: "走査に失敗しました",
			});
		await scheduler.onApplicationBootstrap();
		expect(scheduler.getStatus().nextExecution).toEqual(scheduledAt);

		await vi.advanceTimersByTimeAsync(SCAN.MINUTE_MS);
		expect(scan).toHaveBeenCalledTimes(1);
		expect(scheduler.getStatus()).toMatchObject({
			isRunning: false,
			lastExecution: scheduledAt,
			lastExecutionStatus: "failed",
		});
	});

	it("保存失敗時は既存の予定を維持し、無効化を保存できた時点で取り消す", async () => {
		const scan = vi.spyOn(videoCacheService, "manualRefresh");
		const save = vi
			.spyOn(repository, "save")
			.mockRejectedValueOnce(new Error("database"))
			.mockResolvedValueOnce(anchor);
		await scheduler.onApplicationBootstrap();
		await expect(scheduler.disable()).rejects.toThrow();
		expect(scheduler.getStatus().nextExecution).toEqual(scheduledAt);

		await scheduler.disable();
		expect(save).toHaveBeenLastCalledWith({ ...enabled, enabled: false });
		await vi.advanceTimersByTimeAsync(SCAN.MINUTE_MS);
		expect(scan).not.toHaveBeenCalled();
		expect(scheduler.getStatus().nextExecution).toBeNull();
	});

	it("手動走査中は設定に従って定期実行を見送る", async () => {
		const scan = vi.spyOn(videoCacheService, "manualRefresh");
		vi.spyOn(videoCacheService, "getUpdateStatus").mockReturnValue({
			isUpdating: true,
			progress: 20,
			message: "",
		});
		await scheduler.onApplicationBootstrap();

		await vi.advanceTimersByTimeAsync(SCAN.MINUTE_MS);
		expect(scan).not.toHaveBeenCalled();
		expect(scheduler.getStatus().nextExecution).toEqual(
			new Date("2026-12-12T18:00:00Z"),
		);
	});

	it("制限時間を過ぎると中止を通知し、走査が終了してから実行枠を解放する", async () => {
		let signal: AbortSignal | undefined;
		vi.spyOn(videoCacheService, "manualRefresh").mockImplementation((value) => {
			signal = value;
			return new Promise((resolve) => {
				value?.addEventListener(
					"abort",
					() => {
						setTimeout(
							() =>
								resolve({ success: false, outcome: "cancelled", message: "" }),
							1,
						);
					},
					{ once: true },
				);
			});
		});
		await scheduler.onApplicationBootstrap();
		await vi.advanceTimersByTimeAsync(SCAN.MINUTE_MS);
		try {
			await vi.advanceTimersByTimeAsync(
				enabled.maxExecutionTimeMinutes * SCAN.MINUTE_MS,
			);
			expect(signal?.aborted).toBe(true);
			expect(scheduler.getStatus().isRunning).toBe(true);
		} finally {
			await vi.advanceTimersByTimeAsync(1);
		}
		expect(scheduler.getStatus()).toMatchObject({
			isRunning: false,
			lastExecutionStatus: "timeout",
		});
	});
});
