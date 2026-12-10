interface PictureInPictureVideo {
	pause: () => void;
	requestPictureInPicture?: () => Promise<unknown>;
	readonly webkitPresentationMode?: string;
	webkitSetPresentationMode?: (mode: "inline" | "picture-in-picture") => void;
}

interface PictureInPicturePage {
	readonly pictureInPictureElement?: object | null;
	exitPictureInPicture?: () => Promise<void>;
}

export function createPictureInPictureSession(
	video: PictureInPictureVideo,
	page: PictureInPicturePage,
) {
	let disposed = false;
	let toggling = false;

	const close = async () => {
		if (page.pictureInPictureElement === video) {
			await page.exitPictureInPicture?.();
		} else if (video.webkitPresentationMode === "picture-in-picture") {
			video.webkitSetPresentationMode?.("inline");
		}
	};

	return {
		async toggle() {
			if (disposed || toggling) return;
			toggling = true;
			try {
				if (
					page.pictureInPictureElement === video ||
					video.webkitPresentationMode === "picture-in-picture"
				) {
					await close();
				} else if (video.requestPictureInPicture) {
					await video.requestPictureInPicture();
				} else {
					video.webkitSetPresentationMode?.("picture-in-picture");
				}
			} finally {
				toggling = false;
				if (disposed) await close();
			}
		},
		async dispose() {
			disposed = true;
			video.pause();
			await close();
		},
	};
}
