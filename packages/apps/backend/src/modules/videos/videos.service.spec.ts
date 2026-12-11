import { mkdtempDisposableSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Prisma } from "@prisma/client";
import { expect, it, vi } from "vite-plus/test";
import { PermissionsService } from "../../auth/permissions.service";
import { PrismaService } from "../../common/database/prisma.service";
import { VideoAccessService } from "../media/video-access.service";
import { VideosService } from "./videos.service";

it("未視聴と小数の視聴進捗が混在する一覧を返す", async () => {
	using databaseDir = mkdtempDisposableSync(join(tmpdir(), "maine-catalog-"));
	const db = new PrismaService({
		datasourceUrl: `file:${join(databaseDir.path, "catalog.sqlite")}`,
	});
	try {
		await db.$executeRaw`
			CREATE TABLE video_metadata (
				id TEXT, title TEXT, fileName TEXT, filePath TEXT, fileSize BIGINT,
				episode INTEGER, year INTEGER, duration INTEGER, lastModified DATETIME,
				scannedAt DATETIME, thumbnail_path TEXT, metadata_extracted_at DATETIME
			)
		`;
		await db.$executeRaw`
			CREATE TABLE video_progress (
				filePath TEXT, user_id TEXT, watchProgress REAL, watchTime REAL,
				lastWatched DATETIME, updatedAt DATETIME
			)
		`;
		await db.$executeRaw`
			INSERT INTO video_metadata (id, title, fileName, filePath, fileSize, lastModified, scannedAt)
			VALUES ('new', 'A', 'a.mp4', '/videos/a.mp4', 1, 0, 0),
			       ('started', 'B', 'b.mp4', '/videos/b.mp4', 1, 0, 0)
		`;
		await db.$executeRaw`
			INSERT INTO video_progress
			VALUES ('/videos/b.mp4', 'viewer', 35.56, 71.12, 1000, 1000)
		`;

		const access = new VideoAccessService(db, new PermissionsService(db));
		vi.spyOn(access, "listingFilter").mockResolvedValue(Prisma.sql`1 = 1`);
		const service = new VideosService(db, access);

		const list = await service.searchVideos("viewer", {});
		expect(list.videos).toMatchObject([
			{ id: "new", watchProgress: 0, watchTime: 0 },
			{ id: "started", watchProgress: 35.56, watchTime: 71.12 },
		]);
		const continued = await service.getContinueWatchingVideos("viewer", {});
		expect(continued.videos).toMatchObject([
			{ id: "started", watchProgress: 35.56, watchTime: 71.12 },
		]);
	} finally {
		await db.$disconnect();
	}
});
