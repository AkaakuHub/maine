import { MILLISECONDS_PER_SECOND } from "../../utils/constants";

export function getPlaylistTimestamp(
	info: unknown,
	lastModified: Date,
): number {
	if (typeof info !== "object" || info === null || !("timestamp" in info)) {
		return lastModified.getTime();
	}
	const { timestamp } = info;
	let time = Number.NaN;
	if (typeof timestamp === "number") time = timestamp * MILLISECONDS_PER_SECOND;
	if (typeof timestamp === "string") time = Date.parse(timestamp);
	return Number.isFinite(time) ? time : lastModified.getTime();
}
