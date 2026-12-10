import { Play } from "lucide-react";

export function Brand() {
	return (
		<span className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-text">
			<span className="grid size-9 place-items-center rounded-lg bg-primary text-text-inverse">
				<Play className="size-4 fill-current" aria-hidden="true" />
			</span>
			Maine
		</span>
	);
}
