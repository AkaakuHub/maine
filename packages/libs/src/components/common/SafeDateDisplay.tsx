import { formatSafeDate } from "../../utils/safeDateFormat";

interface SafeDateDisplayProps {
	date: Date | string | null;
	format?: "date" | "time" | "datetime";
	fallback?: string;
	className?: string;
}

export function SafeDateDisplay({
	date,
	format = "datetime",
	fallback = "---",
	className,
}: SafeDateDisplayProps) {
	return (
		<span className={className}>{formatSafeDate(date, fallback, format)}</span>
	);
}
