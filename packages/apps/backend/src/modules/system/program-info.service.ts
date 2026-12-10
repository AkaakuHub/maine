import { Injectable, NotFoundException } from "@nestjs/common";
import { join, parse } from "node:path";
import iconv from "iconv-lite";
import { MEDIA } from "../../utils/constants";
import { readLocalMediaFile } from "../media/local-media-file";

@Injectable()
export class ProgramInfoService {
	private async readDescription(path: string): Promise<Buffer | null> {
		try {
			return await readLocalMediaFile(path, MEDIA.MAX_SIDECAR_BYTES);
		} catch (error) {
			if (error instanceof NotFoundException) return null;
			throw error;
		}
	}

	async getProgramInfo(filePath: string) {
		const { dir, name } = parse(filePath);
		const text = await this.readDescription(
			join(dir, `${name}.ts.program.txt`),
		);
		if (text)
			return {
				success: true,
				programInfo: iconv.decode(text, "shift_jis").trim(),
			};
		const json = await this.readDescription(join(dir, `${name}.info.json`));
		if (json) {
			try {
				const info: unknown = JSON.parse(json.toString("utf8"));
				if (
					typeof info === "object" &&
					info !== null &&
					"description" in info &&
					typeof info.description === "string"
				) {
					return { success: true, programInfo: info.description.trim() };
				}
			} catch (error) {
				if (!(error instanceof SyntaxError)) throw error;
			}
		}
		return { success: false, programInfo: null };
	}
}
