import { ChevronDown, ChevronUp } from "lucide-react";
import { useId } from "react";

interface SettingsSectionProps {
	icon: React.ComponentType<{ className?: string }>;
	title: string;
	badge?: string;
	children: React.ReactNode;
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
	const contentId = useId();
	return (
		<div className="rounded-xl border border-border bg-surface">
			<button
				type="button"
				onClick={onToggle}
				aria-expanded={isExpanded}
				aria-controls={contentId}
				className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-3 text-left transition-colors hover:bg-surface-hover sm:px-4"
			>
				<div className="flex flex-wrap items-center gap-2">
					<Icon className="h-5 w-5 text-primary" />
					<span className="text-sm font-semibold text-text sm:text-base">
						{title}
					</span>
					{badge && (
						<div className="bg-primary/20 text-primary px-2 py-1 rounded text-xs">
							{badge}
						</div>
					)}
				</div>
				{isExpanded ? (
					<ChevronUp className="h-5 w-5 text-text-secondary" />
				) : (
					<ChevronDown className="h-5 w-5 text-text-secondary" />
				)}
			</button>

			<div
				id={contentId}
				hidden={!isExpanded}
				className="border-t border-border p-3 sm:p-4"
			>
				{isExpanded && children}
			</div>
		</div>
	);
}
