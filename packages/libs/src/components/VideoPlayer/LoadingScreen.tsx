import { Loader2 } from "lucide-react";

export function LoadingScreen() {
	return (
		<main className="app-center">
			<div
				role="status"
				className="flex items-center gap-2 text-text-secondary"
			>
				<Loader2 className="size-5 animate-spin" aria-hidden="true" />
				動画を読み込み中...
			</div>
		</main>
	);
}
