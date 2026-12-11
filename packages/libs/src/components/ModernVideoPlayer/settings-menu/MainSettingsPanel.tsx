import { Camera, Clock, Play, Settings, SkipForward } from "lucide-react";
import type { PointerEventHandler } from "react";
import type { SettingsView } from "../types";
import { MenuRow, MenuSwitch, SheetHeader, SheetSection } from "./ui";

interface MainSettingsPanelProps {
	skipSeconds: number;
	playbackRate: number;
	autoDownloadScreenshot: boolean;
	isPlaylistAutoplayEnabled: boolean;
	enabledChapterSkipCount: number;
	onDragStart: PointerEventHandler<HTMLButtonElement>;
	onOpenView: (view: SettingsView) => void;
	onPlaylistAutoplayChange: (enabled: boolean) => void;
}

export function MainSettingsPanel({
	skipSeconds,
	playbackRate,
	autoDownloadScreenshot,
	isPlaylistAutoplayEnabled,
	enabledChapterSkipCount,
	onDragStart,
	onOpenView,
	onPlaylistAutoplayChange,
}: MainSettingsPanelProps) {
	return (
		<>
			<SheetHeader icon={Settings} title="設定" onDragStart={onDragStart} />
			<SheetSection>
				<MenuRow
					icon={Clock}
					label="スキップ秒数"
					value={`${skipSeconds}秒`}
					onClick={() => onOpenView("skip")}
				/>
				<MenuRow
					icon={Play}
					label="再生速度"
					value={`${playbackRate}x`}
					onClick={() => onOpenView("playback")}
				/>
				<MenuRow
					icon={Camera}
					label="スクリーンショット"
					value={autoDownloadScreenshot ? "自動DL" : "コピーのみ"}
					onClick={() => onOpenView("screenshot")}
				/>
				<MenuRow
					icon={SkipForward}
					label="チャプタースキップ"
					value={`${enabledChapterSkipCount}個`}
					onClick={() => onOpenView("chapter-skip")}
				/>
				<MenuSwitch
					icon={Play}
					label="プレイリスト自動再生"
					checked={isPlaylistAutoplayEnabled}
					onCheckedChange={onPlaylistAutoplayChange}
				/>
			</SheetSection>
		</>
	);
}
