const byteRange = /^bytes=(\d*)-(\d*)$/i;

export function parseVideoRange(
	value: string,
	size: number,
): { start: number; end: number } | null {
	const parts = byteRange.exec(value);
	if (!parts || size <= 0 || (!parts[1] && !parts[2])) return null;

	const lastByte = size - 1;
	if (!parts[1]) {
		const length = Number(parts[2]);
		return length > 0
			? { start: Math.max(0, size - length), end: lastByte }
			: null;
	}

	const start = Number(parts[1]);
	const end = parts[2] ? Math.min(Number(parts[2]), lastByte) : lastByte;
	return start <= end ? { start, end } : null;
}
