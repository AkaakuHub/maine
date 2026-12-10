import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createAppLogger } from "../common/logger";
import { FFPROBE } from "../utils/constants";

const execFileAsync = promisify(execFile);
const logger = createAppLogger("FFprobeMetadataExtractor");

export interface VideoMetadata {
	filePath: string;
	fileName: string;
	fileSize: number;
	duration: number | null;
	lastModified: Date;
}

interface FFProbeFormat {
	duration?: string;
}

interface FFProbeOutput {
	format?: FFProbeFormat;
}

/**
 * FFprobeを使用した効率的なビデオメタデータ抽出クラス
 * 計画書で定義された最適コマンドを使用
 */
export class FFprobeMetadataExtractor {
	async extractMetadata(
		file: Omit<VideoMetadata, "duration">,
	): Promise<VideoMetadata> {
		const { duration } = await this.extractFFprobeMetadata(file.filePath);
		return { ...file, duration };
	}
	/**
	 * FFprobeコマンドを実行してメタデータを取得
	 * 計画書で定義された最適コマンドを使用
	 */
	private async extractFFprobeMetadata(filePath: string): Promise<{
		duration: number | null;
	}> {
		try {
			const { stdout } = await execFileAsync(
				process.env.FFPROBE_PATH ?? "ffprobe",
				[
					"-v",
					"quiet",
					"-of",
					"json",
					"-show_entries",
					"format=duration",
					filePath,
				],
				{ windowsHide: true, timeout: FFPROBE.FFPROBE_TIMEOUT_MS },
			);

			if (!stdout.trim()) {
				return { duration: null };
			}

			const ffprobeData: FFProbeOutput = JSON.parse(stdout);

			let duration: number | null = null;
			if (ffprobeData.format?.duration) {
				const durationFloat = Number.parseFloat(ffprobeData.format.duration);
				if (!Number.isNaN(durationFloat) && durationFloat > 0) {
					duration = Math.round(durationFloat); // 秒単位で整数に丸める
				}
			}

			return { duration };
		} catch (error) {
			logger.warn(`FFprobe command failed for: ${filePath}`, error);
			return { duration: null };
		}
	}
}
