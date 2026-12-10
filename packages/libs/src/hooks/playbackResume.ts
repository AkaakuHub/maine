import type { PlaybackBackup, ProgressData } from "../types/progress";
import { VIDEO_PLAYER } from "../utils/constants";

export function resolvePlaybackResume(
	filePath: string,
	progress: ProgressData | null,
	backup: PlaybackBackup | null,
	now: number,
) {
	const serverTime = progress?.lastWatched
		? Date.parse(progress.lastWatched)
		: 0;
	const freshBackup =
		backup?.filePath === filePath &&
		Number.isFinite(backup.timestamp) &&
		backup.timestamp <= now &&
		now - backup.timestamp <= VIDEO_PLAYER.PROGRESS_BACKUP_MAX_AGE_MS &&
		backup.timestamp > (Number.isFinite(serverTime) ? serverTime : 0) &&
		typeof backup.watchTime === "number" &&
		Number.isFinite(backup.watchTime) &&
		backup.watchTime >= 0;
	return {
		watchTime: (freshBackup ? backup.watchTime : progress?.watchTime) ?? 0,
		isLiked: progress?.isLiked ?? false,
	};
}
