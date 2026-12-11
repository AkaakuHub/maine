import Button from "../../ui/Button";
import { Input } from "../../ui/Input";
import { SelectField } from "../../ui/SelectField";
import { Switch } from "../../../components/ui/Switch";
import {
	SCHEDULE_INTERVAL_LABELS,
	SCHEDULE_SETTINGS_CONSTRAINTS,
	type ScanScheduleSettings,
	WEEKDAY_LABELS,
} from "../../../types/scanScheduleSettings";
import { formatTime } from "../utils/timeFormatters";

interface ScheduleSettingsProps {
	settings: ScanScheduleSettings;
	updateSetting: <K extends keyof ScanScheduleSettings>(
		key: K,
		value: ScanScheduleSettings[K],
	) => void;
}

export function ScheduleSettings({
	settings,
	updateSetting,
}: ScheduleSettingsProps) {
	return (
		<div className="space-y-8">
			{/* 基本設定 */}
			<div className="bg-surface-elevated rounded-xl border border-border/50">
				<div className="px-3 py-4 sm:px-6 border-b border-border/30 bg-gradient-to-r from-surface-elevated to-surface">
					<h4 className="font-semibold text-text">基本設定</h4>
				</div>
				<div className="p-3 sm:p-6">
					{/* 有効/無効切り替え */}
					<div className="flex items-center justify-between p-4 bg-surface rounded-lg border border-border/20">
						<label htmlFor="schedule-enabled" className="font-medium text-text">
							定期走査
						</label>
						<Switch
							id="schedule-enabled"
							checked={settings.enabled}
							onCheckedChange={(checked) => updateSetting("enabled", checked)}
						/>
					</div>

					{/* スケジュール設定フォーム */}
					{settings.enabled && (
						<div className="mt-6 space-y-6">
							{/* 実行間隔 */}
							<div className="space-y-3">
								<label
									htmlFor="interval-select"
									className="block font-medium text-text"
								>
									実行間隔
								</label>
								<SelectField
									id="interval-select"
									value={settings.interval}
									onChange={(value) =>
										updateSetting(
											"interval",
											value as ScanScheduleSettings["interval"],
										)
									}
									options={Object.entries(SCHEDULE_INTERVAL_LABELS).map(
										([value, label]) => ({ value, label }),
									)}
									className="w-full"
								/>
							</div>

							{settings.interval !== "custom" && (
								<div className="space-y-2">
									<span className="text-sm font-medium text-text">
										実行時刻
									</span>
									<div className="flex flex-wrap items-center gap-2">
										<label htmlFor="execution-hour" className="sr-only">
											時
										</label>
										<Input
											id="execution-hour"
											className="w-16 min-w-0"
											type="number"
											value={settings.executionTime.hour}
											onChange={(e) =>
												updateSetting("executionTime", {
													...settings.executionTime,
													hour: Math.max(
														0,
														Math.min(23, Number(e.target.value)),
													),
												})
											}
											min={0}
											max={23}
											aria-label="実行時刻（時）"
										/>
										<span className="text-text-secondary">時</span>
										<label htmlFor="execution-minute" className="sr-only">
											分
										</label>
										<Input
											id="execution-minute"
											className="w-16 min-w-0"
											type="number"
											value={settings.executionTime.minute}
											onChange={(e) =>
												updateSetting("executionTime", {
													...settings.executionTime,
													minute: Math.max(
														0,
														Math.min(59, Number(e.target.value)),
													),
												})
											}
											min={0}
											max={59}
											aria-label="実行時刻（分）"
										/>
										<span className="text-text-secondary">分</span>
										<div className="text-sm text-text-muted">
											{formatTime(
												settings.executionTime.hour,
												settings.executionTime.minute,
											)}
										</div>
									</div>
								</div>
							)}

							{/* 週次設定 */}
							{settings.interval === "weekly" && (
								<div className="space-y-2">
									<span className="text-sm font-medium text-text">
										実行する曜日
									</span>
									<div className="grid grid-cols-7 gap-1">
										{WEEKDAY_LABELS.map((day, index) => (
											<Button
												key={day}
												type="button"
												aria-pressed={settings.weeklyDays.includes(index)}
												disabled={
													settings.weeklyDays.length === 1 &&
													settings.weeklyDays[0] === index
												}
												onClick={() => {
													const newDays = settings.weeklyDays.includes(index)
														? settings.weeklyDays.filter((d) => d !== index)
														: [...settings.weeklyDays, index].sort();
													updateSetting("weeklyDays", newDays);
												}}
												variant={
													settings.weeklyDays.includes(index)
														? "primary"
														: "secondary"
												}
												size="sm"
												className="min-w-0 px-0"
												aria-label={day}
											>
												{day.charAt(0)}
											</Button>
										))}
									</div>
								</div>
							)}

							{/* 月次設定 */}
							{settings.interval === "monthly" && (
								<div className="space-y-2">
									<label
										htmlFor="monthly-day"
										className="text-sm font-medium text-text"
									>
										実行日
									</label>
									<div className="flex items-center gap-2">
										<Input
											id="monthly-day"
											type="number"
											value={settings.monthlyDay}
											onChange={(e) =>
												updateSetting(
													"monthlyDay",
													Math.max(1, Math.min(31, Number(e.target.value))),
												)
											}
											min={1}
											max={31}
										/>
										<span className="text-text-secondary">日</span>
									</div>
								</div>
							)}

							{/* カスタム間隔設定 */}
							{settings.interval === "custom" && (
								<div className="space-y-2">
									<label
										htmlFor="custom-interval"
										className="text-sm font-medium text-text"
									>
										実行間隔（時間）
									</label>
									<div className="flex items-center gap-2">
										<Input
											id="custom-interval"
											type="number"
											value={settings.intervalHours}
											onChange={(e) =>
												updateSetting(
													"intervalHours",
													Math.max(1, Math.min(672, Number(e.target.value))),
												)
											}
											min={1}
											max={672}
											className="w-20"
										/>
										<span className="text-text-secondary">時間ごと</span>
									</div>
								</div>
							)}
						</div>
					)}
				</div>
			</div>

			{/* 詳細設定 */}
			{settings.enabled && (
				<div>
					<h4 className="text-base font-medium text-text mb-3 border-b border-border pb-2">
						詳細設定
					</h4>
					<div className="space-y-4">
						<div className="flex items-center justify-between">
							<label
								htmlFor="schedule-skip-running"
								className="text-sm font-medium text-text"
							>
								手動走査中はスキップ
							</label>
							<Switch
								id="schedule-skip-running"
								checked={settings.skipIfRunning}
								onCheckedChange={(checked) =>
									updateSetting("skipIfRunning", checked)
								}
							/>
						</div>

						<div className="space-y-2">
							<label
								htmlFor="max-execution-time"
								className="text-sm font-medium text-text"
							>
								最大実行時間
							</label>
							<div className="flex items-center gap-2">
								<Input
									id="max-execution-time"
									type="number"
									value={settings.maxExecutionTimeMinutes}
									onChange={(e) =>
										updateSetting(
											"maxExecutionTimeMinutes",
											Math.max(30, Math.min(720, Number(e.target.value))),
										)
									}
									min={
										SCHEDULE_SETTINGS_CONSTRAINTS.maxExecutionTimeMinutes.min
									}
									max={
										SCHEDULE_SETTINGS_CONSTRAINTS.maxExecutionTimeMinutes.max
									}
									className="w-20"
								/>
								<span className="text-text-secondary">分</span>
								<div className="text-xs text-text-muted ml-2">
									この時間を超えると自動的にタイムアウトします
								</div>
							</div>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
