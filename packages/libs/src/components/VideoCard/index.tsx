import { ImageOff, Radio } from "lucide-react";
import { useMemo } from "react";
import { cn, formatFileSize } from "../../libs/utils";
import type { VideoFileData } from "../../type";
import { createApiUrl } from "../../utils/api";
import { formatDuration } from "../../utils/constants";
import { parseVideoFileName } from "../../utils/videoFileNameParser";

interface VideoCardProps {
	video: VideoFileData;
	className?: string;
	onPlay?: (id: string) => void;
}

const VideoCard = ({ video, className, onPlay }: VideoCardProps) => {
	const watchProgress = video.watchProgress ?? 0;

	// ファイル名から番組情報をパース
	const parsedInfo = useMemo(() => {
		const fileName = video.filePath.split(/[/\\]/).pop() || video.filePath;
		return parseVideoFileName(fileName);
	}, [video.filePath]);

	return (
		<div
			className={cn(
				"group relative overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-primary/50",
				className,
			)}
		>
			<button
				type="button"
				onClick={() => onPlay?.(video.id)}
				aria-label={parsedInfo.cleanTitle || video.title}
				className="absolute inset-0 z-10 w-full cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2"
			/>
			<div>
				{/* サムネイル */}
				<div className="relative aspect-video overflow-hidden bg-surface-variant">
					{video.thumbnailPath ? (
						<img
							src={createApiUrl(`/thumbnails/${video.thumbnailPath}`)}
							alt=""
							crossOrigin="use-credentials"
							className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
							loading="lazy"
							decoding="async"
						/>
					) : (
						<div className="grid h-full place-items-center text-text-muted">
							<ImageOff className="size-7" aria-hidden="true" />
						</div>
					)}
					{/* エピソード番号 */}
					{video.episode && (
						<div className="absolute left-3 top-3">
							<div className="rounded-md bg-media-label/90 px-2 text-text-on-media">
								<span className="text-xs font-semibold">{video.episode}話</span>
							</div>
						</div>
					)}
					{/* 動画時間 */}
					{video.duration && (
						<div className="absolute bottom-3 right-3">
							<div className="rounded-md bg-media-label/90 px-2 py-1 text-xs font-medium text-text-on-media">
								{formatDuration(video.duration)}
							</div>
						</div>
					)}

					{watchProgress > 0 && (
						<div className="absolute bottom-0 left-0 right-0 h-1 bg-surface-elevated/90">
							<div
								className="h-full bg-primary"
								style={{
									width: `${Math.min(100, Math.max(0, watchProgress))}%`,
								}}
							/>
						</div>
					)}
				</div>

				{/* コンテンツ */}
				<div className="space-y-2 px-3 py-3 sm:px-4">
					<h3 className="line-clamp-2 break-all text-sm font-semibold leading-snug sm:text-base text-text">
						{parsedInfo.cleanTitle || video.title}
					</h3>

					{/* 放送局情報 */}
					{parsedInfo.broadcastStation && (
						<div className="flex flex-wrap items-center gap-2">
							<div className="flex items-center gap-1">
								<div className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-elevated">
									<Radio className="h-3 w-3 text-text-secondary" />
								</div>
								<span className="text-sm text-text-secondary font-medium">
									{parsedInfo.broadcastStation}
								</span>
							</div>
							{parsedInfo.weeklySchedule && (
								<span className="text-xs text-text-muted">
									{parsedInfo.weeklySchedule}
								</span>
							)}
						</div>
					)}
					{/* メタデータ */}
					<div className="flex items-center gap-3 text-xs text-text-secondary">
						{parsedInfo.broadcastDate ? (
							<span>
								{parsedInfo.broadcastDate.getFullYear()}/
								{(parsedInfo.broadcastDate.getMonth() + 1)
									.toString()
									.padStart(2, "0")}
								/
								{parsedInfo.broadcastDate.getDate().toString().padStart(2, "0")}
							</span>
						) : video.fileModifiedAt ? (
							<span>
								{new Date(video.fileModifiedAt).getFullYear()}/
								{(new Date(video.fileModifiedAt).getMonth() + 1)
									.toString()
									.padStart(2, "0")}
								/
								{new Date(video.fileModifiedAt)
									.getDate()
									.toString()
									.padStart(2, "0")}
							</span>
						) : null}

						<span>{formatFileSize(video.fileSize)}</span>
					</div>
				</div>
			</div>
		</div>
	);
};

export default VideoCard;
