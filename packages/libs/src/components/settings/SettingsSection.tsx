import { Badge, Card } from "@radix-ui/themes";
import { ChevronDown } from "lucide-react";
import { Collapsible } from "radix-ui";
import type { ComponentType, ReactNode } from "react";
import Button from "../ui/Button";

interface SettingsSectionProps {
	icon: ComponentType<{ className?: string }>;
	title: string;
	badge?: string;
	children: ReactNode;
	isExpanded: boolean;
	onToggle: () => void;
}

export function SettingsSection({
	icon: Icon,
	title,
	badge,
	children,
	isExpanded,
	onToggle,
}: SettingsSectionProps) {
	return (
		<Collapsible.Root open={isExpanded} onOpenChange={onToggle}>
			<Card size="1">
				<Collapsible.Trigger asChild>
					<Button
						variant="ghost"
						className="h-auto w-full min-w-0 justify-between gap-2 whitespace-normal py-2 text-left text-text"
					>
						<span className="flex min-w-0 flex-wrap items-center gap-2">
							<Icon className="size-5 shrink-0 text-primary" />
							<span className="font-semibold [overflow-wrap:anywhere]">
								{title}
							</span>
							{badge && <Badge>{badge}</Badge>}
						</span>
						<ChevronDown
							className={
								isExpanded ? "size-4 shrink-0 rotate-180" : "size-4 shrink-0"
							}
							aria-hidden="true"
						/>
					</Button>
				</Collapsible.Trigger>
				<Collapsible.Content className="mt-2 min-w-0 border-t border-border px-1 pt-3">
					{children}
				</Collapsible.Content>
			</Card>
		</Collapsible.Root>
	);
}
