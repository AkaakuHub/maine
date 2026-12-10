"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigationRefresh } from "../contexts/NavigationRefreshContext";
import type { VideoFileData } from "../type";
import type { VideoInfoType } from "../types/VideoInfo";
import { createApiUrl } from "../utils/api";
import { useVideoProgress } from "./useVideoProgress";
import { AuthAPI } from "../api/auth";
import { usePlaylistVideos } from "./usePlaylists";

export function useVideoPlayer({
	id,
	onGoBack,
	onGoHome,
}: {
	id?: string;
	onGoBack?: () => void;
	onGoHome?: () => void;
} = {}) {
	const { triggerVideoRefresh } = useNavigationRefresh();

	const [videoData, setVideoData] = useState<VideoFileData | null>(null);
	const [description, setDescription] = useState<string>();
	const [initialTime, setInitialTime] = useState(0);
	const [isLoading, setIsLoading] = useState<boolean>(true);
	const [showDescription, setShowDescription] = useState<boolean>(false);
	const [isLiked, setIsLiked] = useState<boolean>(false);
	const [isInWatchlist, setIsInWatchlist] = useState<boolean>(false);
	const [error, setError] = useState<string | null>(null);

	const { playlist, videos: playlistVideos } = usePlaylistVideos(
		videoData?.playlistId ?? "",
	);
	const { handleTimeUpdate, loadInitialProgress, updateLikeStatus } =
		useVideoProgress({ filePath: videoData?.filePath ?? "" });

	useEffect(() => {
		if (!id) {
			setError("Video not found");
			setIsLoading(false);
			return;
		}
		const controller = new AbortController();
		const { signal } = controller;
		const loadVideo = async () => {
			try {
				const response = await fetch(createApiUrl(`/videos/by-id/${id}`), {
					headers: AuthAPI.getAuthHeaders(),
					signal,
				});
				if (signal.aborted) return;
				if (!response.ok) {
					const message: Record<number, string> = {
						401: "認証が必要です",
						403: "この動画にアクセスする権限がありません",
						404: "Video not found",
					};
					throw new Error(
						message[response.status] ?? "動画を読み込めませんでした",
					);
				}
				const result:
					| { success: true; video: VideoFileData }
					| { success: false; error: string } = await response.json();
				if (!result.success) throw new Error(result.error);
				if (!signal.aborted) setVideoData(result.video);
			} catch (error) {
				if (!signal.aborted) {
					setError(
						error instanceof Error
							? error.message
							: "動画を読み込めませんでした",
					);
				}
			} finally {
				if (!signal.aborted) setIsLoading(false);
			}
		};
		void loadVideo();
		return () => controller.abort();
	}, [id]);

	const filePath = videoData?.filePath;
	useEffect(() => {
		if (!filePath || !showDescription || description !== undefined) return;
		const controller = new AbortController();
		const { signal } = controller;
		const loadDescription = async () => {
			try {
				const response = await fetch(
					createApiUrl(`/programInfo?filePath=${encodeURIComponent(filePath)}`),
					{
						headers: AuthAPI.getAuthHeaders(),
						signal,
					},
				);
				if (!response.ok) return;
				const result: { success: boolean; programInfo?: string } =
					await response.json();
				if (!signal.aborted && result.success)
					setDescription(result.programInfo ?? "");
			} catch (error) {
				if (!signal.aborted)
					console.error("Failed to load video description:", error);
			}
		};
		void loadDescription();
		return () => controller.abort();
	}, [description, filePath, showDescription]);

	useEffect(() => {
		if (!filePath) return;
		const controller = new AbortController();
		const { signal } = controller;
		void loadInitialProgress(signal).then((progress) => {
			if (!signal.aborted && progress) {
				setInitialTime(progress.watchTime ?? 0);
				setIsLiked(progress.isLiked ?? false);
			}
		});
		return () => controller.abort();
	}, [filePath, loadInitialProgress]);

	const videoSrc = videoData ? createApiUrl(`/video/${videoData.id}`) : "";
	const videoInfo = useMemo<VideoInfoType>(
		() => ({
			title: videoData?.title ?? "",
			episode: videoData?.episode?.toString() ?? "",
			fullTitle: videoData?.title ?? "",
			filePath: videoData?.filePath ?? "",
			id: videoData?.id ?? "",
			description,
			genre: videoData?.genre ?? "動画",
			year: videoData?.year?.toString() ?? "不明",
			duration: videoData?.duration ? `${videoData.duration}秒` : "不明",
		}),
		[description, videoData],
	);

	const handleGoBack = () => {
		triggerVideoRefresh();
		onGoBack?.();
	};

	const handleGoHome = () => {
		triggerVideoRefresh();
		onGoHome?.();
	};

	const handleShare = async () => {
		if (navigator.share) {
			try {
				await navigator.share({
					title: videoInfo.fullTitle,
					url: window.location.href,
				});
			} catch {
				// 共有がキャンセルされました
			}
		} else {
			// フォールバック: クリップボードにコピー
			if (navigator.clipboard?.writeText && window.isSecureContext) {
				navigator.clipboard.writeText(window.location.href);
				alert("URLがクリップボードにコピーされました！");
			} else {
				console.warn(
					"クリップボードAPIが使用できません（HTTPS接続またはlocalhostでのみ利用可能）",
				);
				alert("クリップボード機能はHTTPS接続またはlocalhostでのみ利用可能です");
			}
		}
	};

	const toggleLike = async () => {
		if (!videoData) return;

		const newLikeStatus = !isLiked;
		setIsLiked(newLikeStatus); // 楽観的更新

		try {
			const success = await updateLikeStatus(newLikeStatus);
			if (!success) {
				// 失敗時は元に戻す
				setIsLiked(!newLikeStatus);
				console.error("Failed to update like status");
			}
		} catch (error) {
			// エラー時は元に戻す
			setIsLiked(!newLikeStatus);
			console.error("Failed to update like status:", error);
		}
	};

	const toggleWatchlist = () => {
		setIsInWatchlist(!isInWatchlist);
	};

	const toggleDescription = () => {
		setShowDescription(!showDescription);
	};

	const handleDownload = useCallback(async () => {
		if (!videoData?.id) {
			console.error("No video data or id available");
			return;
		}

		try {
			const downloadUrl = createApiUrl(`/video/${videoData.id}?download=true`);
			const link = document.createElement("a");
			link.href = downloadUrl;
			link.download = videoData.fileName || "video.mp4";
			link.target = "_blank";

			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
		} catch (error) {
			console.error("Failed to download video:", error);
		}
	}, [videoData]);

	return {
		videoData,
		videoInfo,
		videoSrc,
		isLoading,
		error,
		showDescription,
		isLiked,
		isInWatchlist,
		handleGoBack,
		handleGoHome,
		handleShare,
		handleDownload,
		toggleLike,
		toggleWatchlist,
		toggleDescription,
		handleTimeUpdate,
		initialTime,
		playlist,
		playlistVideos,
	};
}
