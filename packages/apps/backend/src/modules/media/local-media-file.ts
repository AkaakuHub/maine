import { open, realpath } from "node:fs/promises";
import { resolve } from "node:path";
import { NotFoundException } from "@nestjs/common";

function comparablePath(path: string): string {
	const absolute = resolve(path);
	return process.platform === "win32" ? absolute.toLowerCase() : absolute;
}

export async function resolveLocalMediaFile(path: string): Promise<string> {
	try {
		const canonical = await realpath(path);
		if (comparablePath(canonical) === comparablePath(path)) return canonical;
	} catch (error) {
		const code =
			error instanceof Error && "code" in error ? error.code : undefined;
		if (
			code !== "ENOENT" &&
			code !== "ENOTDIR" &&
			code !== "EACCES" &&
			code !== "EPERM"
		)
			throw error;
	}
	throw new NotFoundException("ファイルが見つかりません");
}

export async function readLocalMediaFile(
	path: string,
	maxBytes: number,
): Promise<Buffer> {
	const file = await open(await resolveLocalMediaFile(path), "r");
	try {
		const info = await file.stat();
		if (!info.isFile() || info.size > maxBytes)
			throw new NotFoundException("配信できるファイルがありません");
		const buffer = Buffer.alloc(info.size);
		let offset = 0;
		while (offset < buffer.length) {
			const { bytesRead } = await file.read(
				buffer,
				offset,
				buffer.length - offset,
				offset,
			);
			if (bytesRead === 0) break;
			offset += bytesRead;
		}
		return buffer.subarray(0, offset);
	} finally {
		await file.close();
	}
}
