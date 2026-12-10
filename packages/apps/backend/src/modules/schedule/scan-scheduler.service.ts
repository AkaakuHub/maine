import {
	Injectable,
	type OnApplicationBootstrap,
	type OnModuleDestroy,
} from "@nestjs/common";
import { createAppLogger } from "../../common/logger";
import { sseStore } from "../../common/sse/sse-connection.store";
import { videoCacheService } from "../../services/videoCacheService";
import {
	DEFAULT_SCHEDULE_SETTINGS,
	type ScanScheduleSettings,
	type SchedulerStatus,
} from "../../types/scanScheduleSettings";
import { SCAN } from "../../utils/constants";
import { createSchedule } from "./scan-schedule";
import { ScheduleRepository } from "./schedule.repository";

@Injectable()
export class ScanSchedulerService
	implements OnApplicationBootstrap, OnModuleDestroy
{
	private readonly logger = createAppLogger(ScanSchedulerService.name);
	private readonly shutdown = new AbortController();
	private settings = DEFAULT_SCHEDULE_SETTINGS;
	private timer: ReturnType<typeof setTimeout> | undefined;
	private nextExecution: Date | null = null;
	private lastExecution: Date | null = null;
	private lastExecutionStatus: SchedulerStatus["lastExecutionStatus"] = null;
	private currentExecutionStartTime: Date | null = null;
	private activeRun: Promise<void> | undefined;
	private queuedRun: AbortController | undefined;
	private updates = Promise.resolve();
	private revision = 0;

	constructor(private readonly repository: ScheduleRepository) {}

	async onApplicationBootstrap(): Promise<void> {
		const { settings, anchor } = await this.repository.load();
		this.applySettings(settings, anchor);
	}

	async onModuleDestroy(): Promise<void> {
		this.shutdown.abort();
		clearTimeout(this.timer);
		await this.activeRun;
		await this.updates;
	}

	updateSettings(settings: ScanScheduleSettings): Promise<void> {
		return this.save(() => settings);
	}

	disable(): Promise<void> {
		return this.save(() => ({ ...this.settings, enabled: false }));
	}

	getSnapshot() {
		return { success: true, settings: this.settings, status: this.getStatus() };
	}

	getStatus(): SchedulerStatus {
		return {
			isEnabled: this.settings.enabled,
			isRunning: this.currentExecutionStartTime !== null,
			nextExecution: this.nextExecution,
			lastExecution: this.lastExecution,
			lastExecutionStatus: this.lastExecutionStatus,
			currentExecutionStartTime: this.currentExecutionStartTime,
		};
	}

	private save(getSettings: () => ScanScheduleSettings): Promise<void> {
		const update = this.updates.then(async () => {
			this.shutdown.signal.throwIfAborted();
			const settings = getSettings();
			createSchedule(settings, new Date());
			const anchor = await this.repository.save(settings);
			if (!this.shutdown.signal.aborted) this.applySettings(settings, anchor);
		});
		this.updates = update.catch(() => {});
		return update;
	}

	private applySettings(settings: ScanScheduleSettings, anchor: Date): void {
		clearTimeout(this.timer);
		this.queuedRun?.abort();
		this.nextExecution = null;
		this.settings = settings;
		const revision = ++this.revision;
		if (!settings.enabled) return;

		const next = createSchedule(settings, anchor);
		const arm = (due: Date) => {
			this.nextExecution = due;
			const wait = Math.min(
				SCAN.MAX_TIMER_DELAY_MS,
				Math.max(0, due.getTime() - Date.now()),
			);
			this.timer = setTimeout(() => {
				if (revision !== this.revision || this.shutdown.signal.aborted) return;
				const now = new Date();
				if (now < due) {
					arm(due);
					return;
				}
				arm(next(now));
				if (this.activeRun) return;
				this.activeRun = this.run(settings, revision)
					.catch((error: unknown) =>
						this.logger.error("定期走査に失敗しました", error),
					)
					.finally(() => {
						this.activeRun = undefined;
						this.notifyStatus();
					});
			}, wait);
			this.timer.unref();
		};
		arm(next(new Date()));
	}

	private async run(
		settings: ScanScheduleSettings,
		revision: number,
	): Promise<void> {
		if (videoCacheService.getUpdateStatus().isUpdating) {
			if (settings.skipIfRunning) return;
			const waiting = new AbortController();
			this.queuedRun = waiting;
			try {
				await videoCacheService.waitForIdle(
					AbortSignal.any([waiting.signal, this.shutdown.signal]),
				);
			} finally {
				this.queuedRun = undefined;
			}
			if (waiting.signal.aborted) return;
		}
		if (this.shutdown.signal.aborted || this.revision !== revision) return;

		const timer = new AbortController();
		const timeout = setTimeout(
			() => timer.abort(),
			settings.maxExecutionTimeMinutes * SCAN.MINUTE_MS,
		);
		const signal = AbortSignal.any([timer.signal, this.shutdown.signal]);
		this.currentExecutionStartTime = new Date();
		this.notifyStatus();
		try {
			const result = await videoCacheService.manualRefresh(signal);
			this.lastExecutionStatus = timer.signal.aborted
				? "timeout"
				: result.outcome;
			if (result.outcome === "failed") this.logger.error(result.message);
		} catch (error) {
			this.lastExecutionStatus = timer.signal.aborted ? "timeout" : "failed";
			throw error;
		} finally {
			clearTimeout(timeout);
			this.lastExecution = this.currentExecutionStartTime;
			this.currentExecutionStartTime = null;
		}
	}

	private notifyStatus(): void {
		sseStore.broadcast({ type: "scheduler_status" });
	}
}
