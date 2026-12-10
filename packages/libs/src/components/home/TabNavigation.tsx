import { Clock3, Grid, List, Video } from "lucide-react";
import type { HomeTab, ViewMode } from "../../stores/appStateStore";
import { cn } from "../../libs/utils";
import Button from "../ui/Button";

interface TabNavigationProps {
	activeTab: HomeTab;
	onTabChange: (tab: HomeTab) => void;
	viewMode: ViewMode;
	onViewModeChange: (mode: ViewMode) => void;
}

const tabs = [
	{ id: "streaming", label: "動画一覧", Icon: Video },
	{ id: "continue", label: "続きから視聴", Icon: Clock3 },
] as const;

const modes = [
	{ id: "grid", label: "グリッド表示", Icon: Grid },
	{ id: "list", label: "リスト表示", Icon: List },
] as const;

export function TabNavigation({
	activeTab,
	onTabChange,
	viewMode,
	onViewModeChange,
}: TabNavigationProps) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-x-2 border-b border-border">
			<nav aria-label="ライブラリ" className="flex gap-3 sm:gap-5">
				{tabs.map(({ id, label, Icon }) => (
					<button
						type="button"
						key={id}
						onClick={() => onTabChange(id)}
						aria-current={activeTab === id ? "true" : undefined}
						className={cn(
							"flex min-h-12 items-center gap-1.5 whitespace-nowrap border-b-2 px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-border-focus",
							activeTab === id
								? "border-primary text-text"
								: "border-transparent text-text-secondary hover:text-text",
						)}
					>
						<Icon className="size-4" aria-hidden="true" />
						{label}
					</button>
				))}
			</nav>
			<div
				role="group"
				aria-label="表示形式"
				className="my-1 flex gap-1 rounded-lg bg-surface-elevated/50 p-1"
			>
				{modes.map(({ id, label, Icon }) => (
					<Button
						key={id}
						type="button"
						variant="ghost"
						size="sm"
						onClick={() => onViewModeChange(id)}
						title={label}
						aria-label={label}
						aria-pressed={viewMode === id}
						className={cn(
							"size-9 p-0",
							viewMode === id && "bg-surface shadow-sm",
						)}
					>
						<Icon className="size-4" />
					</Button>
				))}
			</div>
		</div>
	);
}
