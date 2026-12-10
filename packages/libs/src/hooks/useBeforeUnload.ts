import { useCallback, useEffect, useRef } from "react";
import { AuthAPI } from "../api/auth";
import type { VideoProgressData } from "../types/progress";
import { createApiUrl } from "../utils/api";
import { VIDEO_PLAYER } from "../utils/constants";

const BACKUP_KEY = "video-progress-backup";

export function useBeforeUnload() {
	const pending = useRef<VideoProgressData | null>(null);
	const lastBackupAt = useRef(0);
	const backup = useRef<string | null>(null);
	const sending = useRef(false);

	const persistBackup = useCallback(
		(progress: VideoProgressData, timestamp: number) => {
			try {
				const serialized = JSON.stringify({ ...progress, timestamp });
				localStorage.setItem(BACKUP_KEY, serialized);
				backup.current = serialized;
				lastBackupAt.current = timestamp;
			} catch (error) {
				console.warn("Failed to back up playback progress:", error);
			}
		},
		[],
	);

	const updateProgressData = useCallback(
		(progress: VideoProgressData) => {
			pending.current = progress;
			const now = Date.now();
			if (
				now - lastBackupAt.current >=
				VIDEO_PLAYER.PROGRESS_BACKUP_INTERVAL_MS
			) {
				persistBackup(progress, now);
			}
		},
		[persistBackup],
	);

	const markAsSaved = useCallback((progress: VideoProgressData) => {
		if (pending.current !== progress) return;
		pending.current = null;
		try {
			if (
				backup.current &&
				localStorage.getItem(BACKUP_KEY) === backup.current
			) {
				localStorage.removeItem(BACKUP_KEY);
			}
			backup.current = null;
		} catch (error) {
			console.warn("Failed to clear playback progress backup:", error);
		}
	}, []);

	const sendProgressWithFetch = useCallback(async (data: VideoProgressData) => {
		try {
			const response = await fetch(createApiUrl("/progress"), {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					...AuthAPI.getAuthHeaders(),
				},
				body: JSON.stringify(data),
				keepalive: true,
			});
			return response.ok;
		} catch (error) {
			console.error("Failed to send playback progress:", error);
			return false;
		}
	}, []);

	const restoreFromBackup = useCallback((): VideoProgressData | null => {
		try {
			const serialized = localStorage.getItem(BACKUP_KEY);
			if (!serialized) return null;
			const {
				timestamp,
				filePath,
				watchTime,
				watchProgress,
				isLiked,
			}: VideoProgressData & { timestamp: number } = JSON.parse(serialized);
			if (Date.now() - timestamp > VIDEO_PLAYER.PROGRESS_BACKUP_MAX_AGE_MS) {
				localStorage.removeItem(BACKUP_KEY);
				return null;
			}
			return { filePath, watchTime, watchProgress, isLiked };
		} catch (error) {
			console.warn("Failed to restore playback progress:", error);
			return null;
		}
	}, []);

	const saveProgress = useCallback(
		async (progress: VideoProgressData) => {
			if (sending.current) return;
			sending.current = true;
			try {
				if (await sendProgressWithFetch(progress)) markAsSaved(progress);
			} finally {
				sending.current = false;
			}
		},
		[markAsSaved, sendProgressWithFetch],
	);

	useEffect(() => {
		const flush = () => {
			const progress = pending.current;
			if (!progress) return;
			persistBackup(progress, Date.now());
			void saveProgress(progress);
		};
		const saveWhenHidden = () => {
			if (document.visibilityState === "hidden") void flush();
		};

		window.addEventListener("pagehide", flush);
		document.addEventListener("visibilitychange", saveWhenHidden);
		return () => {
			window.removeEventListener("pagehide", flush);
			document.removeEventListener("visibilitychange", saveWhenHidden);
			void flush();
		};
	}, [persistBackup, saveProgress]);

	return {
		updateProgressData,
		saveProgress,
		restoreFromBackup,
		sendProgressWithFetch,
	};
}
