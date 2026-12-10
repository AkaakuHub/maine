import { useCallback, useEffect, useMemo } from "react";
import type { VideoProgressData } from "../types/progress";
import { createPlaybackAutosave } from "./playbackAutosave";
import { useBeforeUnload } from "./useBeforeUnload";
import { useProgress } from "./useProgress";

export function useVideoProgress({ filePath }: { filePath: string }) {
	const { updateProgress, getProgress } = useProgress();
	const {
		updateProgressData,
		saveProgress,
		restoreFromBackup,
		sendProgressWithFetch,
	} = useBeforeUnload();

	// 初期化時にバックアップを復元して送信
	useEffect(() => {
		const restoreAndSendBackup = async () => {
			const backupData = restoreFromBackup();
			if (backupData && backupData.filePath === filePath) {
				try {
					await sendProgressWithFetch(backupData);
				} catch (error) {
					console.error("Error sending backup progress:", error);
				}
			}
		};

		restoreAndSendBackup();
	}, [filePath, restoreFromBackup, sendProgressWithFetch]);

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

	// 初回進捗読み込み関数
	const loadInitialProgress = useCallback(
		async (signal?: AbortSignal): Promise<VideoProgressData | null> => {
			if (!filePath) return null;
			try {
				const progressData = await getProgress(filePath, signal);
				if (progressData && !signal?.aborted) {
					// VideoProgressData型に変換
					const videoProgressData: VideoProgressData = {
						filePath: progressData.filePath,
						watchTime: progressData.watchTime ?? 0,
						watchProgress: progressData.watchProgress,
						isLiked: progressData.isLiked,
					};

					return videoProgressData;
				}
			} catch (error) {
				console.error("Failed to load initial progress:", error);
			}
			return null;
		},
		[filePath, getProgress],
	);

	return { handleTimeUpdate, updateLikeStatus, loadInitialProgress };
}
