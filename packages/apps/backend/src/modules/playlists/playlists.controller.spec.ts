import { afterEach, expect, it, vi } from "vite-plus/test";
import { PermissionsService } from "../../auth/permissions.service";
import { prisma } from "../../common/database/prisma.service";
import { VideoAccessService } from "../media/video-access.service";
import { getPlaylistTimestamp } from "./playlistTimestamp";
import { PlaylistsController } from "./playlists.controller";

afterEach(() => vi.restoreAllMocks());

it("プレイリストの動画・件数・合計時間を閲覧権限で絞る", async () => {
	const permissions = new PermissionsService(prisma);
	const access = new VideoAccessService(prisma, permissions);
	const controller = new PlaylistsController(access, prisma);
	const date = new Date("2026-12-01T00:00:00Z");
	const publicVideo = {
		id: "visible",
		filePath: "D:/open/first.mp4",
		duration: 20,
	};
	const privateVideo = {
		id: "hidden",
		filePath: "D:/private/second.mp4",
		duration: 90,
	};
	const playlist = {
		id: "playlist",
		name: "My playlist",
		path: "playlist",
		description: null,
		isActive: true,
		createdAt: date,
		updatedAt: date,
		videos: [{ video: publicVideo }, { video: privateVideo }],
	};
	vi.spyOn(prisma.playlist, "findMany").mockResolvedValue([playlist]);
	const readable = vi
		.spyOn(access, "readablePaths")
		.mockResolvedValue(new Set([publicVideo.filePath]));

	const result = await controller.getPlaylists("viewer");
	expect(readable).toHaveBeenCalledExactlyOnceWith("viewer", [
		publicVideo.filePath,
		privateVideo.filePath,
	]);
	expect(result.playlists).toHaveLength(1);
	expect(result.playlists[0]).toMatchObject({
		videoCount: 1,
		totalDuration: 20,
		videos: [publicVideo],
	});
});

it("収録日時と更新日時を同じ単位で比較する", () => {
	const earlier = new Date("2026-12-01T00:00:00Z");
	const later = new Date("2026-12-02T00:00:00Z");
	expect(
		getPlaylistTimestamp({ timestamp: later.getTime() / 1_000 }, earlier),
	).toBeGreaterThan(getPlaylistTimestamp({}, earlier));
	expect(getPlaylistTimestamp({ timestamp: "invalid" }, earlier)).toBe(
		earlier.getTime(),
	);
});
