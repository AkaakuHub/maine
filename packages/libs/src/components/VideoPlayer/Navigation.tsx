import { ArrowLeft, Home } from "lucide-react";
import Button from "../ui/Button";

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
				<Button type="button" onClick={onGoBack} variant="ghost">
					<ArrowLeft className="size-4" aria-hidden="true" />
					戻る
				</Button>
				<Button type="button" onClick={onGoHome} variant="ghost">
					<Home className="size-4" aria-hidden="true" />
					ホーム
				</Button>
			</div>
		</nav>
	);
}
