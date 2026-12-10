import type { VideoProgressData } from "../types/progress";
import { VIDEO_PLAYER } from "../utils/constants";

export function createPlaybackAutosave(
	save: (progress: VideoProgressData) => Promise<void>,
) {
	let lastAttempt: number | undefined;
	let saving = false;

	return async (progress: VideoProgressData, now: number) => {
		if (lastAttempt === undefined) {
			lastAttempt = now;
			return;
		}
		if (saving || now - lastAttempt < VIDEO_PLAYER.PROGRESS_SAVE_INTERVAL_MS)
			return;
		lastAttempt = now;
		saving = true;
		try {
			await save(progress);
		} finally {
			saving = false;
		}
	};
}
