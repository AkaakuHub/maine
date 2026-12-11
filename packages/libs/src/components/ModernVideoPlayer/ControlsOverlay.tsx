import { Slider } from "@radix-ui/themes";
import {
	ArrowLeft,
	Camera,
	Home,
	List,
	Maximize,
	Minimize,
	Pause,
	PanelRightClose,
	PanelRightOpen,
	PictureInPicture2,
	Play,
	RotateCcw,
	RotateCw,
	Settings,
	Share2,
	SkipBack,
	SkipForward,
	Volume2,
	VolumeX,
} from "lucide-react";
import { useState } from "react";
import { cn, formatDuration } from "../../libs/utils";
import type { VideoChapter } from "../../services/chapterService";
import { PlayerButton } from "./PlayerButton";
import ChapterProgressBar from "./ChapterProgressBar";
import type { SettingsView } from "./types";

interface ControlsOverlayProps {
	variant?: "desktop" | "mobile";
	show: boolean;
	duration: number;
	currentTime: number;
	predictedTime: number | null;
	isPlaying: boolean;
	skipSeconds: number;
	isMuted: boolean;
	volume: number;
	isShowRestTime: boolean;
	isFullscreen: boolean;
	showSettings: boolean;
	settingsButtonRef: React.RefObject<HTMLButtonElement | null>;
	chapters: VideoChapter[];
	getSeekStep: () => number;
	onSeek: (time: number) => void;
	onSeekStart: () => void;
	onSeekEnd: (time: number) => void;
	isSeeking?: boolean;
	onSeekToTime: (time: number) => void;
	onTogglePlay: () => void;
	onSkipBackward: () => void;
	onSkipForward: () => void;
	onToggleMute: () => void;
	onVolumeChange: (volume: number) => void;
	onSetIsShowRestTime: (fn: (c: boolean) => boolean) => void;
	onSetShowSettings: (show: boolean) => void;
	onSetSettingsView: (view: SettingsView) => void;
	onTakeScreenshot: () => void;
	onTogglePictureInPicture: () => void;
	onToggleFullscreen: () => void;
	onBack?: () => void;
	onHome?: () => void;
	onShare?: () => void;
	onOpenAppSettings?: () => void;
	isSidebarOpen?: boolean;
	onToggleSidebar?: () => void;
}

export default function ControlsOverlay({
	variant = "desktop",
	show,
	duration,
	currentTime,
	predictedTime,
	isPlaying,
	skipSeconds,
	isMuted,
	volume,
	isShowRestTime,
	isFullscreen,
	showSettings,
	settingsButtonRef,
	chapters,
	getSeekStep,
	onSeek,
	onSeekStart,
	onSeekEnd,
	isSeeking,
	onSeekToTime,
	onTogglePlay,
	onSkipBackward,
	onSkipForward,
	onToggleMute,
	onVolumeChange,
	onSetIsShowRestTime,
	onSetShowSettings,
	onSetSettingsView,
	onTakeScreenshot,
	onTogglePictureInPicture,
	onToggleFullscreen,
	onBack,
	onHome,
	onShare,
	onOpenAppSettings,
	isSidebarOpen,
	onToggleSidebar,
}: ControlsOverlayProps) {
	const [showChapterList, setShowChapterList] = useState(false);
	const isMobileLayout = variant === "mobile";
	const shouldShowSidebarControl = !isMobileLayout && onToggleSidebar;
	const hasNavigationControls =
		onBack ||
		onHome ||
		onShare ||
		onOpenAppSettings ||
		shouldShowSidebarControl;

	const timeDisplayButton = (
		<PlayerButton
			type="button"
			onClick={() => {
				onSetIsShowRestTime((current) => !current);
			}}
			className="text-white text-sm font-mono flex gap-1" // tailwind-ignore
		>
			{isShowRestTime ? (
				<>
					<span>-</span>
					<span className={predictedTime !== null ? "text-primary" : ""}>
						{formatDuration(duration - (predictedTime ?? currentTime))}
					</span>
				</>
			) : (
				<>
					<span className={predictedTime !== null ? "text-primary" : ""}>
						{formatDuration(predictedTime ?? currentTime)}
					</span>
					<span>/</span>
					<span>{formatDuration(duration)}</span>
				</>
			)}
		</PlayerButton>
	);

	return (
		<>
			{hasNavigationControls ? (
				<div
					className={cn(
						"absolute inset-x-0 top-0 bg-gradient-to-b from-overlay/80 via-overlay/30 to-transparent transition-all duration-300 px-4 pt-4 pb-10",
						show
							? "opacity-100 visible"
							: "opacity-0 invisible pointer-events-none",
					)}
				>
					<div className="flex items-center justify-between gap-3">
						<div className="flex items-center gap-2">
							{onBack ? (
								<PlayerButton
									type="button"
									onClick={onBack}
									className="inline-flex h-10 w-10 items-center justify-center text-white hover:text-primary transition-colors" // tailwind-ignore
									aria-label="戻る"
									title="戻る"
								>
									<ArrowLeft className="h-5 w-5" />
								</PlayerButton>
							) : null}
							{onHome ? (
								<PlayerButton
									type="button"
									onClick={onHome}
									className="inline-flex h-10 w-10 items-center justify-center text-white hover:text-primary transition-colors" // tailwind-ignore
									aria-label="ホーム"
									title="ホーム"
								>
									<Home className="h-5 w-5" />
								</PlayerButton>
							) : null}
						</div>
						<div className="flex items-center gap-2">
							{onShare ? (
								<PlayerButton
									type="button"
									onClick={onShare}
									className="inline-flex h-10 w-10 items-center justify-center text-white hover:text-primary transition-colors" // tailwind-ignore
									aria-label="共有"
									title="共有"
								>
									<Share2 className="h-5 w-5" />
								</PlayerButton>
							) : null}
							{onOpenAppSettings ? (
								<PlayerButton
									type="button"
									onClick={onOpenAppSettings}
									className="inline-flex h-10 w-10 items-center justify-center text-white hover:text-primary transition-colors" // tailwind-ignore
									aria-label="アプリ設定"
									title="アプリ設定"
								>
									<Settings className="h-5 w-5" />
								</PlayerButton>
							) : null}
							{shouldShowSidebarControl ? (
								<PlayerButton
									type="button"
									onClick={onToggleSidebar}
									className="inline-flex h-10 w-10 items-center justify-center text-white hover:text-primary transition-colors" // tailwind-ignore
									aria-label={
										isSidebarOpen ? "サイドバーを閉じる" : "サイドバーを開く"
									}
									title={
										isSidebarOpen ? "サイドバーを閉じる" : "サイドバーを開く"
									}
								>
									{isSidebarOpen ? (
										<PanelRightClose className="h-5 w-5" />
									) : (
										<PanelRightOpen className="h-5 w-5" />
									)}
								</PlayerButton>
							) : null}
						</div>
					</div>
				</div>
			) : null}

			<div
				className={cn(
					"absolute inset-x-0 bottom-0 bg-gradient-to-t from-overlay via-overlay/50 to-transparent transition-all duration-300 p-4",
					show
						? "opacity-100 visible"
						: "opacity-0 invisible pointer-events-none",
				)}
			>
				{/* チャプター対応プログレスバー */}
				<ChapterProgressBar
					duration={duration}
					currentTime={currentTime}
					chapters={chapters}
					onSeek={onSeek}
					onSeekStart={onSeekStart}
					onSeekEnd={onSeekEnd}
					getSeekStep={getSeekStep}
					isSeeking={isSeeking}
				/>

				{/* 下部コントロール */}
				<div className="flex items-center justify-between gap-6">
					<div className="flex items-center gap-3 flex-1">
						{isMobileLayout ? null : (
							<PlayerButton
								type="button"
								onClick={onTogglePlay}
								aria-label={isPlaying ? "一時停止" : "再生"}
								className="text-white hover:text-primary transition-colors" // tailwind-ignore
							>
								{isPlaying ? (
									<Pause className="h-6 w-6" />
								) : (
									<Play className="h-6 w-6" />
								)}
							</PlayerButton>
						)}

						{!isMobileLayout && (
							<div className="flex items-center gap-2">
								<PlayerButton
									type="button"
									onClick={onSkipBackward}
									className="text-white hover:text-primary transition-colors flex items-center gap-1" // tailwind-ignore
									title={`${skipSeconds}秒戻す`}
								>
									<RotateCcw className="h-5 w-5" />
									<span className="text-xs w-6">{skipSeconds}s</span>
								</PlayerButton>

								<PlayerButton
									type="button"
									onClick={onSkipForward}
									className="text-white hover:text-primary transition-colors flex items-center gap-1" // tailwind-ignore
									title={`${skipSeconds}秒進む`}
								>
									<RotateCw className="h-5 w-5" />
									<span className="text-xs w-6">{skipSeconds}s</span>
								</PlayerButton>
							</div>
						)}

						{!isMobileLayout && chapters.length > 0 && (
							<div className="flex items-center gap-2">
								<PlayerButton
									type="button"
									onClick={() => {
										const currentChapter = chapters.find(
											(chapter) =>
												currentTime >= chapter.startTime &&
												currentTime <= chapter.endTime,
										);
										if (!currentChapter) return;

										if (currentTime - currentChapter.startTime < 3) {
											const prevChapterIndex =
												chapters.findIndex((c) => c.id === currentChapter.id) -
												1;
											if (prevChapterIndex >= 0) {
												onSeekToTime(chapters[prevChapterIndex].startTime);
											}
										} else {
											onSeekToTime(currentChapter.startTime);
										}
									}}
									className="text-white hover:text-primary transition-colors" // tailwind-ignore
									title="前のチャプター"
								>
									<SkipBack className="h-5 w-5" />
								</PlayerButton>

								<PlayerButton
									type="button"
									onClick={() => {
										const currentChapter = chapters.find(
											(chapter) =>
												currentTime >= chapter.startTime &&
												currentTime <= chapter.endTime,
										);
										if (!currentChapter) return;

										const nextChapterIndex =
											chapters.findIndex((c) => c.id === currentChapter.id) + 1;
										if (nextChapterIndex < chapters.length) {
											onSeekToTime(chapters[nextChapterIndex].startTime);
										}
									}}
									className="text-white hover:text-primary transition-colors" // tailwind-ignore
									title="次のチャプター"
								>
									<SkipForward className="h-5 w-5" />
								</PlayerButton>

								<PlayerButton
									type="button"
									onClick={() => setShowChapterList(!showChapterList)}
									className="text-white hover:text-primary transition-colors" // tailwind-ignore
									title="チャプター一覧"
								>
									<List className="h-5 w-5" />
								</PlayerButton>
							</div>
						)}

						{!isMobileLayout && (
							<div className="flex items-center gap-2">
								<PlayerButton
									type="button"
									onClick={onToggleMute}
									aria-label={isMuted ? "ミュートを解除" : "ミュート"}
									className="text-white hover:text-primary transition-colors" // tailwind-ignore
								>
									{isMuted ? (
										<VolumeX className="h-5 w-5" />
									) : (
										<Volume2 className="h-5 w-5" />
									)}
								</PlayerButton>
								<Slider
									aria-label="音量"
									min={0}
									max={1}
									step={0.1}
									value={[isMuted ? 0 : volume]}
									onValueChange={([value]) => onVolumeChange(value)}
									className="w-16"
								/>
							</div>
						)}

						<div
							className="flex items-center gap-2 text-white text-sm font-mono" // tailwind-ignore
						>
							{timeDisplayButton}
						</div>
					</div>

					<div className="flex items-center gap-3">
						{/* 設定メニュー */}
						<div className="relative">
							<PlayerButton
								ref={settingsButtonRef}
								aria-label="プレイヤー設定"
								aria-expanded={showSettings}
								type="button"
								onClick={() => {
									if (showSettings) {
										onSetShowSettings(false);
										onSetSettingsView("main"); // 閉じるときもメインビューにリセット
									} else {
										onSetShowSettings(true);
										onSetSettingsView("main"); // 設定を開くときはメインビューに
									}
								}}
								className="text-white hover:text-primary transition-colors relative top-[2.5px]" // tailwind-ignore
							>
								<Settings className="h-5 w-5" />
							</PlayerButton>
						</div>
						<PlayerButton
							type="button"
							onClick={onTakeScreenshot}
							className="text-white hover:text-primary transition-colors" // tailwind-ignore
							title="スクリーンショットを撮る"
						>
							<Camera className="h-5 w-5" />
						</PlayerButton>
						<PlayerButton
							type="button"
							onClick={onTogglePictureInPicture}
							aria-label="ピクチャーインピクチャー"
							className="text-white hover:text-primary transition-colors" // tailwind-ignore
						>
							<PictureInPicture2 className="h-5 w-5" />
						</PlayerButton>
						<PlayerButton
							type="button"
							aria-label={isFullscreen ? "全画面表示を終了" : "全画面表示"}
							onClick={(e) => {
								e.preventDefault();
								e.stopPropagation();
								onToggleFullscreen();
							}}
							className="text-white hover:text-primary transition-colors" // tailwind-ignore
						>
							{isFullscreen ? (
								<Minimize className="h-5 w-5" />
							) : (
								<Maximize className="h-5 w-5" />
							)}
						</PlayerButton>
					</div>
				</div>

				{/* チャプターリストオーバーレイ */}
				{showChapterList && chapters.length > 0 && (
					<div className="absolute bottom-16 left-0 right-0 bg-surface/90 rounded-lg p-4 max-h-60 overflow-y-auto z-50">
						<h3 className="text-text-secondary font-semibold mb-2">
							チャプター
						</h3>
						<div className="space-y-1">
							{chapters.map((chapter) => {
								const currentChapter = chapters.find(
									(ch) =>
										currentTime >= ch.startTime && currentTime <= ch.endTime,
								);
								const isActive = currentChapter?.id === chapter.id;
								const minutes = Math.floor(chapter.startTime / 60);
								const seconds = Math.floor(chapter.startTime % 60);

								return (
									<PlayerButton
										key={chapter.id}
										type="button"
										onClick={() => {
											onSeekToTime(chapter.startTime);
											setShowChapterList(false);
										}}
										className={cn(
											"w-full text-left flex items-center justify-between p-2 rounded transition-colors",
											isActive
												? "bg-primary text-text-inverse"
												: "text-text-secondary hover:bg-surface-elevated hover:text-white", // tailwind-ignore
										)}
									>
										<span className="flex-1">{chapter.title}</span>
										<span className="text-xs opacity-75">
											{minutes}:{seconds.toString().padStart(2, "0")}
										</span>
									</PlayerButton>
								);
							})}
						</div>
					</div>
				)}
			</div>
		</>
	);
}
