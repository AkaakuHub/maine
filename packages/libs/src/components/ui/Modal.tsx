import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import Button from "./Button";

export function Modal({
	isOpen,
	onClose,
	title,
	children,
}: {
	isOpen: boolean;
	onClose: () => void;
	title: ReactNode;
	children: ReactNode;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!isOpen || !dialog) return;

		dialog.showModal();
		return () => dialog.close();
	}, [isOpen]);

	if (!isOpen) return null;

	return (
		<dialog
			ref={dialogRef}
			aria-labelledby={titleId}
			className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-2xl border border-border bg-surface text-text shadow-lg backdrop:bg-overlay"
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
		>
			<div className="flex max-h-[calc(100dvh-2rem)] flex-col">
				<header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
					<h2
						id={titleId}
						className="flex items-center gap-2 text-lg font-bold tracking-tight"
					>
						{title}
					</h2>
					<Button
						type="button"
						variant="ghost"
						className="size-10 shrink-0 p-0"
						onClick={onClose}
						aria-label="閉じる"
					>
						<X className="size-5" />
					</Button>
				</header>
				<div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-4 sm:p-6">
					{children}
				</div>
			</div>
		</dialog>
	);
}
