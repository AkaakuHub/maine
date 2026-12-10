import { useCallback, useMemo } from "react";
import type { VideoProgressData } from "../types/progress";
import { createPlaybackAutosave } from "./playbackAutosave";
import { resolvePlaybackResume } from "./playbackResume";
import { useBeforeUnload } from "./useBeforeUnload";
import { useProgress } from "./useProgress";

export function useVideoProgress({ filePath }: { filePath: string }) {
	const { updateProgress, getProgress } = useProgress();
	const { updateProgressData, saveProgress, restoreFromBackup } =
		useBeforeUnload();

	const autoSaveProgress = useMemo(
		() => createPlaybackAutosave(saveProgress),
		[saveProgress],
	);

	const handleTimeUpdate = useCallback(
		(currentTime: number, duration: number) => {
			if (!filePath || !Number.isFinite(currentTime) || duration <= 0) return;
			const progress: VideoProgressData = {
				filePath,
				watchTime: currentTime,
				watchProgress: Math.min(
					100,
					Math.max(0, (currentTime / duration) * 100),
				),
			};
			updateProgressData(progress);
			void autoSaveProgress(progress, performance.now()).catch(
				(error: unknown) => {
					console.error("Failed to save playback progress:", error);
				},
			);
		},
		[filePath, updateProgressData, autoSaveProgress],
	);

	const updateLikeStatus = useCallback(
		async (isLiked: boolean) =>
			Boolean(await updateProgress({ filePath, isLiked })),
		[filePath, updateProgress],
	);

	const loadInitialProgress = useCallback(
		async (signal: AbortSignal) => {
			const progress = await getProgress(filePath, signal);
			if (signal.aborted) return null;
			return resolvePlaybackResume(
				filePath,
				progress,
				restoreFromBackup(),
				Date.now(),
			);
		},
		[filePath, getProgress, restoreFromBackup],
	);

	return { handleTimeUpdate, updateLikeStatus, loadInitialProgress };
}
