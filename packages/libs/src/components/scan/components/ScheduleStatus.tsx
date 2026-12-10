import { Loader2 } from "lucide-react";
import type { SchedulerStatus } from "../../../types/scanScheduleSettings";

const timeFormat = new Intl.DateTimeFormat("ja-JP", {
	dateStyle: "medium",
	timeStyle: "short",
	timeZone: "Asia/Tokyo",
});

const resultLabels = {
	completed: "完了",
	failed: "失敗",
	timeout: "タイムアウト",
	cancelled: "キャンセル",
} satisfies Record<NonNullable<SchedulerStatus["lastExecutionStatus"]>, string>;

export function ScheduleStatus({ status }: { status: SchedulerStatus }) {
	return (
		<div
			className="mb-6 rounded-xl border border-border bg-surface-elevated p-4"
			aria-live="polite"
		>
			<dl className="grid gap-3">
				<div className="flex items-center justify-between gap-3">
					<dt className="text-sm text-text-secondary">次回走査（日本時間）</dt>
					<dd>
						{status.nextExecution ? (
							<time dateTime={status.nextExecution.toISOString()}>
								{timeFormat.format(status.nextExecution)}
							</time>
						) : status.isEnabled ? (
							"予定なし"
						) : (
							"無効"
						)}
					</dd>
				</div>
				{status.isRunning && (
					<div className="flex items-center justify-between gap-3">
						<dt className="text-sm text-text-secondary">現在の走査</dt>
						<dd className="flex items-center gap-2">
							<Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
							実行中
						</dd>
					</div>
				)}
				{status.lastExecution && status.lastExecutionStatus && (
					<div className="flex items-center justify-between gap-3">
						<dt className="text-sm text-text-secondary">前回の走査</dt>
						<dd className="flex items-center gap-2">
							<time dateTime={status.lastExecution.toISOString()}>
								{timeFormat.format(status.lastExecution)}
							</time>
							<span>{resultLabels[status.lastExecutionStatus]}</span>
						</dd>
					</div>
				)}
			</dl>
		</div>
	);
}
