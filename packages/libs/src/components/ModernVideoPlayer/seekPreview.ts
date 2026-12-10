export function getSeekPreview(
	position: number,
	width: number,
	duration: number,
	step: number,
) {
	if (!Number.isFinite(duration) || duration <= 0 || width <= 0) return null;
	const fraction = Math.min(1, Math.max(0, position / width));
	const time = fraction * duration;
	const snapped = step > 0 ? Math.round(time / step) * step : time;
	return {
		percent: fraction * 100,
		time: Math.min(duration, snapped),
	};
}
