import { VIDEO_PLAYER } from "../../utils/constants";

export function getResumePosition(
	savedTime: number,
	currentTime: number,
	duration: number,
) {
	if (
		!Number.isFinite(savedTime) ||
		!Number.isFinite(duration) ||
		savedTime <= currentTime ||
		savedTime >= duration
	) {
		return null;
	}
	return currentTime <= VIDEO_PLAYER.RESUME_WINDOW_SECONDS ? savedTime : null;
}
