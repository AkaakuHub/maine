import { ArrowLeft, Home } from "lucide-react";

interface NavigationProps {
	onGoBack: () => void;
	onGoHome: () => void;
}

export function Navigation({ onGoBack, onGoHome }: NavigationProps) {
	return (
		<nav
			aria-label="再生ページのナビゲーション"
			className="border-b border-border bg-surface"
		>
			<div className="app-container flex min-h-16 items-center gap-2">
				<button type="button" onClick={onGoBack} className="app-link">
					<ArrowLeft className="size-4" aria-hidden="true" />
					戻る
				</button>
				<button type="button" onClick={onGoHome} className="app-link">
					<Home className="size-4" aria-hidden="true" />
					ホーム
				</button>
			</div>
		</nav>
	);
}
