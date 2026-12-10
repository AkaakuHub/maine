import { describe, expect, it } from "vite-plus/test";
import { resolvePlaybackResume } from "./playbackResume";

const now = Date.parse("2026-12-11T01:00:00Z");
const filePath = "D:/video.mp4";
const progress = {
	filePath,
	watchTime: 60,
	watchProgress: 30,
	isLiked: true,
	lastWatched: new Date(now - 10_000).toISOString(),
};

describe("再生の再開位置", () => {
	it("新しいバックアップの位置とサーバーの評価を使う", () => {
		expect(
			resolvePlaybackResume(
				filePath,
				progress,
				{ filePath, watchTime: 80, timestamp: now - 1_000 },
				now,
			),
		).toEqual({ watchTime: 80, isLiked: true });
	});

	it("サーバーより古いバックアップを採用しない", () => {
		expect(
			resolvePlaybackResume(
				filePath,
				progress,
				{ filePath, watchTime: 45, timestamp: now - 20_000 },
				now,
			),
		).toEqual({ watchTime: 60, isLiked: true });
	});

	it("別動画のバックアップを使わない", () => {
		expect(
			resolvePlaybackResume(
				filePath,
				null,
				{ filePath: "D:/other.mp4", watchTime: 12, timestamp: now - 1_000 },
				now,
			),
		).toEqual({ watchTime: 0, isLiked: false });
	});
});
