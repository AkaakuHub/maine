import { AuthAPI } from "../../../api/auth";
import { createApiUrl } from "../../../utils/api";
import { VIDEO_PLAYER } from "../../../utils/constants";

export async function loadThumbnailArtwork(
	path: string,
	signal: AbortSignal,
): Promise<MediaImage | undefined> {
	const response = await fetch(createApiUrl(`/thumbnails/${path}`), {
		headers: AuthAPI.getAuthHeaders(),
		credentials: "include",
		signal: AbortSignal.any([
			signal,
			AbortSignal.timeout(VIDEO_PLAYER.ARTWORK_FETCH_TIMEOUT_MS),
		]),
	});
	if (!response.ok) return;
	const image = await response.blob();
	if (!image.type.startsWith("image/") || image.size === 0) return;

	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () =>
			resolve(
				typeof reader.result === "string"
					? { src: reader.result, type: image.type }
					: undefined,
			);
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(image);
	});
}

export function captureDecodedArtwork(
	video: HTMLVideoElement,
	signal: AbortSignal,
	onArtwork: (artwork: MediaImage) => void,
): void {
	const listener = new AbortController();
	const options = { signal: AbortSignal.any([signal, listener.signal]) };

	const capture = () => {
		if (
			options.signal.aborted ||
			video.seeking ||
			video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
			!video.videoWidth ||
			!video.videoHeight
		) {
			return;
		}
		listener.abort();
		try {
			const canvas = document.createElement("canvas");
			const scale = Math.min(
				1,
				VIDEO_PLAYER.ARTWORK_MAX_DIMENSION /
					Math.max(video.videoWidth, video.videoHeight),
			);
			canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
			canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
			const context = canvas.getContext("2d");
			if (!context) return;
			context.drawImage(video, 0, 0, canvas.width, canvas.height);
			const src = canvas.toDataURL(
				"image/jpeg",
				VIDEO_PLAYER.ARTWORK_JPEG_QUALITY,
			);
			if (!src.startsWith("data:image/jpeg;")) return;
			onArtwork({
				src,
				sizes: `${canvas.width}x${canvas.height}`,
				type: "image/jpeg",
			});
		} catch {
			// CORSなどの制約でフレームを取り出せない環境ではアートワークを省略する。
		}
	};

	video.addEventListener("loadeddata", capture, options);
	video.addEventListener("seeked", capture, options);
	video.addEventListener("playing", capture, options);
	capture();
}
