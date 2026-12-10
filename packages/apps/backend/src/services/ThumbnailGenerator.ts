import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { copyFile, mkdir, rename, rm, stat } from "node:fs/promises";
import { join, parse } from "node:path";
import { promisify } from "node:util";
import { createAppLogger } from "../common/logger";
import { FFPROBE } from "../utils/constants";
import type { VideoMetadata } from "./FFprobeMetadataExtractor";

const execFileAsync = promisify(execFile);

function isMissing(error: unknown): boolean {
	return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export class ThumbnailGenerator {
	private readonly logger = createAppLogger(ThumbnailGenerator.name);

	constructor(private readonly thumbnailBaseDir: string) {}

	async generateThumbnail(
		metadata: VideoMetadata,
		videoId: string,
	): Promise<string | null> {
		const name = `${videoId}.webp`;
		const destination = join(this.thumbnailBaseDir, name);
		let existing: string | null = null;
		let temporary: string | undefined;
		try {
			const cached = await stat(destination).catch((error: unknown) => {
				if (isMissing(error)) return null;
				throw error;
			});
			if (cached?.isFile() && cached.size > 0) {
				existing = name;
				if (cached.mtime >= metadata.lastModified) return name;
			}

			await mkdir(this.thumbnailBaseDir, { recursive: true });
			temporary = join(
				this.thumbnailBaseDir,
				`${videoId}-${randomUUID()}.partial`,
			);
			const { dir, name: baseName } = parse(metadata.filePath);
			const copied = await copyFile(join(dir, `${baseName}.webp`), temporary)
				.then(() => true)
				.catch((error: unknown) => {
					if (isMissing(error)) return false;
					throw error;
				});
			if (!copied) await this.renderThumbnail(metadata, temporary);

			if ((await stat(temporary)).size === 0)
				throw new Error("Empty thumbnail");
			await rename(temporary, destination);
			temporary = undefined;
			return name;
		} catch (error) {
			this.logger.error(
				`Thumbnail generation failed for: ${metadata.filePath}`,
				error,
			);
			return existing;
		} finally {
			if (temporary) {
				await rm(temporary, { force: true }).catch((error: unknown) => {
					this.logger.warn(
						`Failed to remove temporary thumbnail: ${temporary}`,
						error,
					);
				});
			}
		}
	}

	private async renderThumbnail(
		metadata: VideoMetadata,
		destination: string,
	): Promise<void> {
		const seek = Math.max(
			0,
			(metadata.duration ?? 0) * FFPROBE.THUMBNAIL_SEEK_FRACTION,
		);
		await execFileAsync(
			process.env.FFMPEG_PATH ?? "ffmpeg",
			[
				"-nostdin",
				"-v",
				"error",
				"-y",
				"-ss",
				String(seek),
				"-i",
				metadata.filePath,
				"-vf",
				`scale=${FFPROBE.DEFAULT_THUMBNAIL_WIDTH}:-2`,
				"-frames:v",
				"1",
				"-f",
				"webp",
				"-quality",
				String(FFPROBE.DEFAULT_THUMBNAIL_QUALITY),
				destination,
			],
			{ windowsHide: true, timeout: FFPROBE.FFMPEG_TIMEOUT_MS },
		);
	}

	async deleteThumbnailById(videoId: string): Promise<void> {
		try {
			await rm(join(this.thumbnailBaseDir, `${videoId}.webp`), { force: true });
		} catch (error) {
			this.logger.warn(`Failed to delete thumbnail for id=${videoId}`, error);
		}
	}
}
