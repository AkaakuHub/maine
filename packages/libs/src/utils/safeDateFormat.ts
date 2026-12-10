type DateStyle = "date" | "time" | "datetime";

export function formatSafeDate(
	value: Date | string | null,
	fallback: string,
	style: DateStyle,
): string {
	if (!value) return fallback;
	const date = typeof value === "string" ? new Date(value) : value;
	if (Number.isNaN(date.getTime())) return fallback;
	if (style === "date") return date.toLocaleDateString("ja-JP");
	if (style === "time") return date.toLocaleTimeString("ja-JP");
	return date.toLocaleString("ja-JP");
}

export function formatCurrentTime(): string {
	return new Date().toLocaleTimeString("ja-JP");
}
