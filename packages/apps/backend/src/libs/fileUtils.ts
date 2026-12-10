import * as path from "node:path";
import { promises as fs } from "node:fs";
import * as crypto from "node:crypto";

/**
 * クロスプラットフォーム対応のファイルパス正規化
 */
export function normalizePath(filePath: string): string {
	// Windows環境ではバックスラッシュを維持し、path.normalizeのみ適用
	return path.normalize(filePath);
}

/**
 * ファイルパスから拡張子を取得
 */
function getFileExtension(filePath: string): string {
	return path.extname(filePath).toLowerCase();
}

/**
 * 動画ファイルの拡張子かチェック
 */
export function isVideoFile(filePath: string): boolean {
	const videoExtensions = [
		".mp4",
		".mkv",
		".avi",
		".mov",
		".wmv",
		".flv",
		".webm",
		".m4v",
	];
	return videoExtensions.includes(getFileExtension(filePath));
}

/**
 * ファイルの存在確認
 */
async function fileExists(filePath: string): Promise<boolean> {
	try {
		const stats = await fs.stat(filePath);
		return stats.isFile();
	} catch {
		return false;
	}
}

/**
 * 相対パスを安全に処理（ディレクトリトラバーサル攻撃防止）
 */
function sanitizePath(userPath: string, basePath: string): string | null {
	const resolvedPath = path.resolve(basePath, userPath);
	return isInsideDirectory(basePath, resolvedPath) ? resolvedPath : null;
}

function isInsideDirectory(directory: string, filePath: string): boolean {
	const relativePath = path.relative(directory, filePath);
	return (
		Boolean(relativePath) &&
		relativePath !== ".." &&
		!relativePath.startsWith(`..${path.sep}`) &&
		!path.isAbsolute(relativePath)
	);
}

export function isInVideoDirectory(filePath: string): boolean {
	return getVideoDirectories().some((directory) =>
		isInsideDirectory(directory, filePath),
	);
}

/**
 * セキュアなファイルパス検証結果の型
 */
interface FilePathValidation {
	isValid: boolean;
	fullPath: string;
	exists: boolean;
	error?: string;
}

/**
 * 環境変数からビデオディレクトリのリストを取得
 */
export function getVideoDirectories(): string[] {
	const videoDirectories = process.env.VIDEO_DIRECTORY || "";

	if (!videoDirectories) {
		return [];
	}

	// カンマ区切りで分割し、空白をトリム
	// 引用符も削除する（Windowsパス対応）
	return videoDirectories
		.split(",")
		.map((dir) => dir.trim().replace(/^["']|["']$/g, "")) // 先頭と末尾の引用符を削除
		.filter((dir) => dir.length > 0);
}

/**
 * 複数のビデオディレクトリから指定されたファイルパスを検索
 */
export async function findFileInVideoDirectories(
	filePath: string,
): Promise<FilePathValidation> {
	const videoDirectories = getVideoDirectories();

	if (videoDirectories.length === 0) {
		return {
			isValid: false,
			fullPath: "",
			exists: false,
			error: "No video directories configured",
		};
	}

	// 各ディレクトリでファイルを検索
	for (const videoDirectory of videoDirectories) {
		// セキュリティチェック: パストラバーサル攻撃を防ぐ
		const fullPath = sanitizePath(filePath, videoDirectory);

		if (!fullPath) {
			continue; // 無効なパスはスキップ
		}

		// ファイルの存在確認
		const exists = await fileExists(fullPath);

		if (exists) {
			return {
				isValid: true,
				fullPath,
				exists: true,
			};
		}
	}

	return {
		isValid: false,
		fullPath: "",
		exists: false,
		error: "File not found in any configured video directory",
	};
}

/**
 * プレイリストデータの型定義
 */
export interface PlaylistData {
	id: string;
	name: string;
	path: string;
	description?: string;
	videoCount: number;
	totalDuration: number;
	createdAt: Date;
	updatedAt: Date;
	isActive: boolean;
}

/**
 * プレイリスト検出クラス
 */
export class PlaylistDetector {
	detectPlaylists(
		videoDirectories: string[],
		filePaths: string[],
	): PlaylistData[] {
		const playlists = new Map<string, PlaylistData>();
		const now = new Date();
		for (const baseDir of videoDirectories) {
			for (const filePath of filePaths) {
				const relativePath = path.relative(baseDir, filePath);
				if (
					path.isAbsolute(relativePath) ||
					relativePath.startsWith(`..${path.sep}`)
				) {
					continue;
				}

				const [name, subpath] = relativePath.split(path.sep);
				if (
					!subpath ||
					name.startsWith(".") ||
					name.startsWith("_") ||
					playlists.has(name)
				) {
					continue;
				}

				playlists.set(name, {
					id: this.generatePlaylistId(name),
					name,
					path: name,
					videoCount: 0,
					totalDuration: 0,
					createdAt: now,
					updatedAt: now,
					isActive: true,
				});
			}
		}
		return [...playlists.values()];
	}

	/**
	 * プレイリストIDを生成
	 */
	private generatePlaylistId(playlistPath: string): string {
		return crypto
			.createHash("sha256")
			.update(`playlist:${playlistPath}`)
			.digest("hex");
	}

	/**
	 * 動画ファイルからプレイリストを割り当て
	 */
	assignPlaylist(
		filePath: string,
		playlists: PlaylistData[],
	): PlaylistData | null {
		for (const baseDir of getVideoDirectories()) {
			const relativePath = path.relative(baseDir, filePath);
			if (
				path.isAbsolute(relativePath) ||
				relativePath.startsWith(`..${path.sep}`)
			) {
				continue;
			}
			const [firstDirectory, subpath] = relativePath.split(path.sep);
			if (subpath) {
				const playlist = playlists.find(
					(entry) => entry.path === firstDirectory,
				);
				if (playlist) return playlist;
			}
		}
		return null;
	}
}
