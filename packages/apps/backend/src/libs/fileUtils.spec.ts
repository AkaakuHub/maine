import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { isInVideoDirectory, PlaylistDetector } from "./fileUtils";

afterEach(() => vi.unstubAllEnvs());

describe("configured video roots", () => {
	it("allows configured descendants and rejects sibling prefixes and escaping paths", () => {
		const root = resolve("videos");
		vi.stubEnv("VIDEO_DIRECTORY", root);

		expect(isInVideoDirectory(resolve(root, "series", "episode.mp4"))).toBe(
			true,
		);
		expect(isInVideoDirectory(resolve("videos-other", "episode.mp4"))).toBe(
			false,
		);
		expect(isInVideoDirectory(resolve(root, "..", "episode.mp4"))).toBe(false);
	});

	it("assigns playlist entries to the matching root when names share a prefix", () => {
		const firstRoot = resolve("videos");
		const secondRoot = resolve("videos-other");
		const file = resolve(secondRoot, "series", "episode.mp4");
		vi.stubEnv("VIDEO_DIRECTORY", [firstRoot, secondRoot].join(","));

		const detector = new PlaylistDetector();
		const playlists = detector.detectPlaylists([firstRoot, secondRoot], [file]);

		expect(playlists).toHaveLength(1);
		expect(detector.assignPlaylist(file, playlists)).toEqual(playlists[0]);
	});
});
