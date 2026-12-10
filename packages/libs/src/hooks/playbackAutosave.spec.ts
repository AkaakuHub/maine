import { describe, expect, it, vi } from "vite-plus/test";
import { VIDEO_PLAYER } from "../utils/constants";
import { createPlaybackAutosave } from "./playbackAutosave";

describe("playback autosave", () => {
	it("does not send frequent playback updates or jumps before the save interval", async () => {
		const save = vi.fn(async () => {});
		const update = createPlaybackAutosave(save);
		const interval = VIDEO_PLAYER.PROGRESS_SAVE_INTERVAL_MS;

		await update({ filePath: "video", watchTime: 0 }, 0);
		await update({ filePath: "video", watchTime: 600 }, interval - 1);
		expect(save).not.toHaveBeenCalled();

		await update({ filePath: "video", watchTime: 650 }, interval);
		expect(save).toHaveBeenCalledOnce();
	});

	it("keeps at most one progress save in flight", async () => {
		let finish = () => {};
		const pending = new Promise<void>((resolve) => {
			finish = resolve;
		});
		const save = vi.fn(() => pending);
		const update = createPlaybackAutosave(save);
		const progress = { filePath: "video", watchTime: 1 };
		const interval = VIDEO_PLAYER.PROGRESS_SAVE_INTERVAL_MS;

		await update(progress, 0);
		const initialSave = update(progress, interval);
		await update(progress, interval * 2);
		expect(save).toHaveBeenCalledOnce();
		finish();
		await initialSave;

		await update(progress, interval * 2);
		expect(save).toHaveBeenCalledTimes(2);
	});
});
