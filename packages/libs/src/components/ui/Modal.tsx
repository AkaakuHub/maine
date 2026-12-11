import { Dialog, Flex } from "@radix-ui/themes";
import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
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
	const opener = useRef<HTMLElement | null>(null);
	const fullscreen = isOpen ? document.fullscreenElement : null;

	return (
		<Dialog.Root
			open={isOpen}
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<Dialog.Content
				maxWidth="36rem"
				size="3"
				className="min-w-0"
				container={fullscreen ?? undefined}
				aria-describedby={undefined}
				onOpenAutoFocus={() => {
					opener.current =
						document.activeElement instanceof HTMLElement
							? document.activeElement
							: null;
				}}
				onCloseAutoFocus={(event) => {
					if (opener.current?.isConnected) {
						event.preventDefault();
						opener.current.focus();
					}
					opener.current = null;
				}}
			>
				<Flex align="center" justify="between" gap="3" mb="4">
					<Dialog.Title
						className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]"
						mb="0"
					>
						{title}
					</Dialog.Title>
					<Dialog.Close>
						<Button variant="ghost" size="icon" aria-label="閉じる">
							<X />
						</Button>
					</Dialog.Close>
				</Flex>
				<Flex direction="column" gap="3">
					{children}
				</Flex>
			</Dialog.Content>
		</Dialog.Root>
	);
}
