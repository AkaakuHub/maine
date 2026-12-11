import { Slider } from "radix-ui";
import { useRef, useState, type PointerEvent } from "react";
import { cn, formatDuration } from "../../libs/utils";
import type { VideoChapter } from "../../services/chapterService";
import { getSeekPreview } from "./seekPreview";

interface ChapterProgressBarProps {
	duration: number;
	currentTime: number;
	chapters: VideoChapter[];
	onSeek: (time: number) => void;
	onSeekStart: () => void;
	onSeekEnd: (time: number) => void;
	getSeekStep: () => number;
	isSeeking?: boolean;
	className?: string;
}

export default function ChapterProgressBar({
	duration,
	currentTime,
	chapters,
	onSeek,
	onSeekStart,
	onSeekEnd,
	getSeekStep,
	isSeeking,
	className,
}: ChapterProgressBarProps) {
	const [preview, setPreview] =
		useState<ReturnType<typeof getSeekPreview>>(null);
	const pointerSeek = useRef<{ start: number; time: number } | null>(null);
	const length = Number.isFinite(duration) ? Math.max(0, duration) : 0;
	const position = Math.min(length, Math.max(0, currentTime));
	const percent = (time: number) => (length > 0 ? (time / length) * 100 : 0);
	const step = getSeekStep();
	const chapterAt = (time: number) =>
		chapters.find(
			(chapter) => time >= chapter.startTime && time < chapter.endTime,
		);
	const currentChapter = chapterAt(position);
	const hoveredChapter = preview ? chapterAt(preview.time) : undefined;
	const updatePreview = (event: PointerEvent<HTMLSpanElement>) => {
		if (event.pointerType === "touch") return;
		const rect = event.currentTarget.getBoundingClientRect();
		setPreview(
			getSeekPreview(event.clientX - rect.left, rect.width, length, step),
		);
	};

	return (
		<div className={cn("mb-3", className)}>
			{currentChapter && (
				<div className="mb-1 text-xs text-text">{currentChapter.title}</div>
			)}
			<div className="relative flex h-3 w-full items-center rounded-full focus-within:ring-2 focus-within:ring-border-focus">
				{chapters.length > 0 ? (
					chapters.map((chapter) => {
						const span = Math.min(chapter.endTime, length) - chapter.startTime;
						if (span <= 0) return null;
						const filled = Math.min(
							1,
							Math.max(0, (position - chapter.startTime) / span),
						);
						const hovered = hoveredChapter?.id === chapter.id;
						return (
							<div
								key={chapter.id}
								className={cn(
									"pointer-events-none absolute overflow-hidden rounded-sm bg-surface-hover",
									hovered ? "h-2 bg-surface-elevated" : "h-1",
								)}
								style={{
									left: `${percent(chapter.startTime)}%`,
									width: `${percent(span)}%`,
								}}
							>
								<div
									className="h-full bg-primary"
									style={{ width: `${filled * 100}%` }}
								/>
							</div>
						);
					})
				) : (
					<div
						className={cn(
							"pointer-events-none absolute w-full overflow-hidden rounded-full bg-surface-hover",
							preview ? "h-2" : "h-1",
						)}
					>
						<div
							className="h-full bg-primary"
							style={{ width: `${percent(position)}%` }}
						/>
					</div>
				)}

				<div
					className={cn(
						"pointer-events-none absolute z-20 -translate-x-1/2 rounded-full bg-primary",
						isSeeking || preview ? "h-5 w-5" : "h-3 w-3",
					)}
					style={{ left: `${percent(position)}%` }}
				/>

				{preview && length > 0 && (
					<span
						aria-hidden="true"
						className="pointer-events-none absolute bottom-full z-40 mb-2 -translate-x-1/2 rounded-md border border-border bg-surface px-2 py-1 font-mono text-xs tabular-nums text-text"
						style={{
							left: `clamp(2.25rem, ${preview.percent}%, calc(100% - 2.25rem))`,
						}}
					>
						{formatDuration(preview.time)}
					</span>
				)}

				<Slider.Root
					min={0}
					max={length}
					step={step}
					value={[position]}
					disabled={length === 0}
					onValueChange={([time]) => {
						if (pointerSeek.current) {
							pointerSeek.current.time = time;
							onSeek(time);
						} else {
							onSeekEnd(time);
						}
					}}
					onPointerDown={(event) => {
						if (!event.isPrimary || event.button !== 0) {
							event.preventDefault();
							return;
						}
						pointerSeek.current = { start: position, time: position };
						onSeekStart();
					}}
					onPointerUp={() => {
						const seek = pointerSeek.current;
						pointerSeek.current = null;
						if (seek) onSeekEnd(seek.time);
					}}
					onPointerCancel={() => {
						const seek = pointerSeek.current;
						pointerSeek.current = null;
						setPreview(null);
						if (seek) onSeekEnd(seek.start);
					}}
					onPointerEnter={updatePreview}
					onPointerMove={updatePreview}
					onPointerLeave={() => setPreview(null)}
					className="absolute inset-0 z-30 flex h-3 w-full touch-none cursor-pointer select-none opacity-0"
				>
					<Slider.Track className="w-full" />
					<Slider.Thumb
						aria-label="再生位置"
						aria-valuetext={formatDuration(position)}
					/>
				</Slider.Root>
			</div>
		</div>
	);
}
