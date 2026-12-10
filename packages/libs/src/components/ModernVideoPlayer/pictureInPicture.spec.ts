import { describe, expect, it, vi } from "vite-plus/test";
import { createPictureInPictureSession } from "./pictureInPicture";

function setup() {
	const page = {
		pictureInPictureElement: null as object | null,
		exitPictureInPicture: vi.fn(async () => {
			page.pictureInPictureElement = null;
		}),
	};
	const video = {
		pause: vi.fn(),
		requestPictureInPicture: vi.fn(async () => {
			page.pictureInPictureElement = video;
		}),
	};
	return { page, video, session: createPictureInPictureSession(video, page) };
}

describe("picture-in-picture playback", () => {
	it("closes the old PiP window and pauses the video on navigation", async () => {
		const { page, video, session } = setup();
		await session.toggle();
		expect(page.pictureInPictureElement).toBe(video);

		await session.dispose();

		expect(video.pause).toHaveBeenCalledOnce();
		expect(page.pictureInPictureElement).toBeNull();
	});

	it("closes an entry that completes after navigation", async () => {
		const { page, video, session } = setup();
		let finishEntry = () => {};
		const pending = new Promise<void>((resolve) => {
			finishEntry = resolve;
		});
		video.requestPictureInPicture.mockImplementation(async () => {
			await pending;
			page.pictureInPictureElement = video;
		});

		const entering = session.toggle();
		await session.dispose();
		finishEntry();
		await entering;

		expect(page.exitPictureInPicture).toHaveBeenCalledOnce();
		expect(page.pictureInPictureElement).toBeNull();
	});

	it("leaves the next video's PiP window alone during old-player cleanup", async () => {
		const { page, session } = setup();
		const nextVideo = {};
		page.pictureInPictureElement = nextVideo;

		await session.dispose();

		expect(page.exitPictureInPicture).not.toHaveBeenCalled();
		expect(page.pictureInPictureElement).toBe(nextVideo);
	});

	it("returns a WebKit PiP video to inline playback on navigation", async () => {
		const video = {
			pause: vi.fn(),
			webkitPresentationMode: "picture-in-picture",
			webkitSetPresentationMode: vi.fn(),
		};
		const session = createPictureInPictureSession(video, {});

		await session.dispose();

		expect(video.webkitSetPresentationMode).toHaveBeenCalledOnce();
		expect(video.webkitSetPresentationMode).toHaveBeenCalledWith("inline");
	});
});
