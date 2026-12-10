import {
	useCallback,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import type { HTMLVideoElementWithFullscreen } from "../types";
import { getResumePosition } from "../resumePosition";

interface UseVideoElementProps {
	videoRef: React.RefObject<HTMLVideoElementWithFullscreen | null>;
	initialTime: number;
	volume: number;
	playbackRate: number;
	isMuted: boolean;
	onTimeUpdate?: (currentTime: number, duration: number) => void;
	onVideoEnd?: () => void;
}

interface VideoElementState {
	isPlaying: boolean;
	currentTime: number;
	duration: number;
	isBuffering: boolean;
	isSeeking: boolean;
	togglePlay: () => void;
	handleSeek: (e: React.ChangeEvent<HTMLInputElement>) => void;
	handleSeekStart: () => void;
	handleSeekEnd: (time: number) => void;
	getSeekStep: () => number;
}

export function useVideoElement({
	videoRef,
	initialTime,
	volume,
	playbackRate,
	isMuted,
	onTimeUpdate,
	onVideoEnd,
}: UseVideoElementProps): VideoElementState {
	const [isPlaying, setIsPlaying] = useState(false);
	const [currentTime, setCurrentTime] = useState(0);
	const [duration, setDuration] = useState(0);
	const [isBuffering, setIsBuffering] = useState(false);
	const [isSeeking, setIsSeeking] = useState(false);
	const [wasPlayingBeforeSeek, setWasPlayingBeforeSeek] = useState(false);

	// 再生/一時停止
	const togglePlay = useCallback(() => {
		if (!videoRef.current) return;

		if (videoRef.current.paused) {
			void videoRef.current.play().catch(() => {
				// Playback can be rejected by the browser.
			});
		} else {
			videoRef.current.pause();
		}
	}, [videoRef]);

	// シーク開始
	const handleSeekStart = useCallback(() => {
		if (!videoRef.current) return;

		setIsSeeking(true);
		// 再生中だった場合、一時停止して黒い暗転を防ぐ
		if (isPlaying) {
			setWasPlayingBeforeSeek(true);
			videoRef.current.pause();
		} else {
			setWasPlayingBeforeSeek(false);
		}
	}, [videoRef, isPlaying]);

	// シーク中（プレビュー表示のみ）
	const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
		const time = Number.parseFloat(e.target.value);
		// シーク中は表示用の時間だけ更新
		setCurrentTime(time);
	}, []);

	// シーク終了（実際の動画位置を更新）
	const handleSeekEnd = useCallback(
		(time: number) => {
			if (!videoRef.current) return;

			// 実際に動画の再生位置を更新
			videoRef.current.currentTime = time;
			setIsSeeking(false);

			// シーク前に再生していた場合は再開
			if (wasPlayingBeforeSeek) {
				videoRef.current.play().catch(() => {
					// ブラウザの自動再生ポリシーにより失敗する場合があります
				});
				setWasPlayingBeforeSeek(false);
			}
		},
		[videoRef, wasPlayingBeforeSeek],
	);

	// 動画の長さに応じてシークバーのstep値を計算
	const getSeekStep = useCallback(() => {
		if (duration === 0) return 0.01;

		if (duration <= 10) return 0.01;
		if (duration <= 30) return 0.1;
		if (duration <= 60) return 0.25;
		if (duration <= 300) return 0.5;
		if (duration <= 600) return 1;
		if (duration <= 1800) return 2;
		return 5;
	}, [duration]);

	const restoredPosition = useRef(false);
	const restorePosition = useCallback(
		(video: HTMLVideoElement) => {
			if (restoredPosition.current || !Number.isFinite(video.duration)) return;
			const time = getResumePosition(
				initialTime,
				video.currentTime,
				video.duration,
			);
			if (time === null) return;
			restoredPosition.current = true;
			video.currentTime = time;
			setCurrentTime(time);
		},
		[initialTime],
	);

	useEffect(() => {
		const video = videoRef.current;
		if (!video) return;
		video.volume = volume;
		video.muted = isMuted;
		video.playbackRate = playbackRate;
	}, [videoRef, volume, isMuted, playbackRate]);

	useEffect(() => {
		if (videoRef.current) restorePosition(videoRef.current);
	}, [videoRef, restorePosition]);

	const reportTime = useEffectEvent((video: HTMLVideoElement) => {
		if (!isSeeking) setCurrentTime(video.currentTime);
		if (Number.isFinite(video.duration) && video.duration > 0) {
			onTimeUpdate?.(video.currentTime, video.duration);
		}
	});
	const reportEnd = useEffectEvent(() => onVideoEnd?.());
	const startPlayback = useEffectEvent((video: HTMLVideoElement) => {
		setDuration(Number.isFinite(video.duration) ? video.duration : 0);
		restorePosition(video);
		void video.play().catch(() => {
			// The play control remains available when autoplay is blocked.
		});
	});

	useEffect(() => {
		const video = videoRef.current;
		if (!video) return;

		const controller = new AbortController();
		const { signal } = controller;
		video.addEventListener("timeupdate", () => reportTime(video), { signal });
		video.addEventListener("loadedmetadata", () => startPlayback(video), {
			signal,
			once: true,
		});
		video.addEventListener("play", () => setIsPlaying(true), { signal });
		video.addEventListener("pause", () => setIsPlaying(false), { signal });
		video.addEventListener("waiting", () => setIsBuffering(true), { signal });
		video.addEventListener("canplay", () => setIsBuffering(false), { signal });
		video.addEventListener(
			"ended",
			() => {
				setIsPlaying(false);
				reportEnd();
			},
			{ signal },
		);

		setIsPlaying(!video.paused && !video.ended);
		if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
			startPlayback(video);
		}
		return () => controller.abort();
	}, [videoRef]);

	return {
		isPlaying,
		currentTime,
		duration,
		isBuffering,
		isSeeking,
		togglePlay,
		handleSeek,
		handleSeekStart,
		handleSeekEnd,
		getSeekStep,
	};
}
