import { useEffect, useEffectEvent } from "react";
import { AuthAPI } from "../../../api/auth";
import { createApiUrl } from "../../../utils/api";
import type { HTMLVideoElementWithFullscreen } from "../types";

interface UseMediaSessionProps {
	title?: string;
	src: string;
	thumbnailPath?: string;
	duration: number;
	currentTime: number;
	playbackRate: number;
	videoRef: React.RefObject<HTMLVideoElementWithFullscreen | null>;
	togglePlay: () => void;
	skipBackward: () => void;
	skipForward: () => void;
	isPlaying: boolean;
}

const defaultArtwork = [
	{ src: "/favicon.ico", sizes: "96x96", type: "image/x-icon" },
];

export function useMediaSession({
	title,
	src,
	thumbnailPath,
	duration,
	currentTime,
	playbackRate,
	videoRef,
	togglePlay,
	skipBackward,
	skipForward,
	isPlaying,
}: UseMediaSessionProps): void {
	const onPlay = useEffectEvent(() => {
		if (videoRef.current?.paused) togglePlay();
	});
	const onPause = useEffectEvent(() => {
		if (videoRef.current && !videoRef.current.paused) togglePlay();
	});
	const onBackward = useEffectEvent(skipBackward);
	const onForward = useEffectEvent(skipForward);

	useEffect(() => {
		const session = navigator.mediaSession;
		if (!session) return;
		const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
			["play", () => onPlay()],
			["pause", () => onPause()],
			["seekbackward", () => onBackward()],
			["seekforward", () => onForward()],
		];
		for (const [action, handler] of handlers) {
			try {
				session.setActionHandler(action, handler);
			} catch {
				// Browsers can support only a subset of media actions.
			}
		}
		return () => {
			for (const [action] of handlers) {
				try {
					session.setActionHandler(action, null);
				} catch {
					// Unsupported actions have no handler to remove.
				}
			}
		};
	}, []);

	useEffect(() => {
		const videoTitle =
			title || src.split("/").pop()?.split(".")[0] || "無題の動画";
		const previousTitle = document.title;
		document.title = `${videoTitle} - Maine`;
		const session = navigator.mediaSession;
		const controller = new AbortController();
		const { signal } = controller;

		if (session && typeof MediaMetadata === "function") {
			const metadata = {
				title: videoTitle,
				artist: "Maine",
				album: "ビデオ動画",
			};
			session.metadata = new MediaMetadata({
				...metadata,
				artwork: defaultArtwork,
			});
			if (thumbnailPath) {
				void (async () => {
					try {
						const response = await fetch(
							createApiUrl(`/thumbnails/${thumbnailPath}`),
							{
								headers: AuthAPI.getAuthHeaders(),
								credentials: "include",
								signal,
							},
						);
						if (!response.ok) return;
						const thumbnail = await response.blob();
						const artwork = await new Promise<string>((resolve, reject) => {
							const reader = new FileReader();
							reader.onload = () => {
								if (typeof reader.result === "string") resolve(reader.result);
								else reject(new Error("Media artwork data URL is unavailable"));
							};
							reader.onerror = () => reject(reader.error);
							reader.readAsDataURL(thumbnail);
						});
						if (signal.aborted) return;
						session.metadata = new MediaMetadata({
							...metadata,
							artwork: [{ src: artwork, type: thumbnail.type }],
						});
					} catch (error) {
						if (!signal.aborted)
							console.warn("Media artwork could not be loaded:", error);
					}
				})();
			}
		}

		return () => {
			controller.abort();
			if (session) session.metadata = null;
			document.title = previousTitle;
		};
	}, [src, thumbnailPath, title]);

	useEffect(() => {
		if (navigator.mediaSession) {
			navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
		}
	}, [isPlaying]);

	useEffect(() => {
		if (
			!Number.isFinite(duration) ||
			duration <= 0 ||
			!Number.isFinite(currentTime) ||
			!Number.isFinite(playbackRate) ||
			playbackRate <= 0
		)
			return;
		navigator.mediaSession?.setPositionState?.({
			duration,
			playbackRate,
			position: Math.max(0, Math.min(currentTime, duration)),
		});
	}, [duration, currentTime, playbackRate]);
}
