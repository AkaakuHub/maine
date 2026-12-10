import { Calendar, Loader2, Save } from "lucide-react";
import { cn } from "../../libs/utils";
import Button from "../ui/Button";
import { MessageDisplay } from "./components/MessageDisplay";
import { ScheduleSettings } from "./components/ScheduleSettings";
import { ScheduleStatus } from "./components/ScheduleStatus";
import { useScanSchedule } from "./hooks/useScanSchedule";
import type { ScanSchedulePanelProps } from "./types";

/**
 * スキャンスケジュール設定パネルコンポーネント
 */
export function ScanSchedulePanel({ className }: ScanSchedulePanelProps) {
	const {
		settings,
		status,
		isLoading,
		isSaving,
		message,
		saveSettings,
		updateSetting,
		reload,
	} = useScanSchedule();

	if (isLoading) {
		return (
			<div
				className={cn(
					"bg-surface rounded-lg border border-border p-6",
					className,
				)}
			>
				<div className="flex items-center justify-center py-8">
					<Loader2 className="h-6 w-6 animate-spin text-primary" />
					<span className="ml-2 text-text-secondary">
						スケジュール設定を読み込み中...
					</span>
				</div>
			</div>
		);
	}

	return (
		<div
			className={cn(
				"bg-surface rounded-lg border border-border p-6",
				className,
			)}
		>
			{/* ヘッダー */}
			<div className="flex items-center justify-between mb-6">
				<h3 className="text-lg font-semibold text-text-primary flex items-center gap-2">
					<Calendar className="h-5 w-5" />
					定期実行スケジュール
				</h3>

				<div className="flex items-center gap-2">
					<Button
						type="button"
						size="sm"
						loading={isSaving}
						onClick={saveSettings}
						disabled={
							isSaving ||
							!settings ||
							(settings.interval === "weekly" &&
								settings.weeklyDays.length === 0)
						}
						className="gap-2"
					>
						{!isSaving && <Save aria-hidden="true" className="h-3 w-3" />}
						保存
					</Button>
				</div>
			</div>

			{/* メッセージ表示 */}
			{message && <MessageDisplay message={message} />}

			{/* スケジュール状態表示 */}
			{status && <ScheduleStatus status={status} />}

			{/* 設定項目 */}
			{settings ? (
				<fieldset disabled={isSaving}>
					<ScheduleSettings settings={settings} updateSetting={updateSetting} />
				</fieldset>
			) : (
				<Button type="button" onClick={reload} variant="secondary" size="sm">
					再読み込み
				</Button>
			)}
		</div>
	);
}
