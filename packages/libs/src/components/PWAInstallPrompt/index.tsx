import { Download } from "lucide-react";
import { useEffect, useState } from "react";
import Button from "../ui/Button";

interface BeforeInstallPromptEvent extends Event {
	prompt(): Promise<void>;
}

export default function PWAInstallPrompt() {
	const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);

	useEffect(() => {
		const handleBeforeInstallPrompt = (event: Event) => {
			event.preventDefault();
			setPrompt(event as BeforeInstallPromptEvent);
		};
		const handleInstalled = () => setPrompt(null);

		window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
		window.addEventListener("appinstalled", handleInstalled);
		return () => {
			window.removeEventListener(
				"beforeinstallprompt",
				handleBeforeInstallPrompt,
			);
			window.removeEventListener("appinstalled", handleInstalled);
		};
	}, []);

	if (!prompt) return null;
	return (
		<Button
			type="button"
			variant="ghost"
			onClick={() => {
				setPrompt(null);
				void prompt.prompt().catch(() => setPrompt(prompt));
			}}
			size="icon"
			title="アプリをインストール"
			aria-label="アプリをインストール"
		>
			<Download />
		</Button>
	);
}
