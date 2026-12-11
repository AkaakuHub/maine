import { SegmentedControl } from "@radix-ui/themes";
import { Clock3, Grid, List, Video } from "lucide-react";
import type { HomeTab, ViewMode } from "../../stores/appStateStore";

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
		<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
			<SegmentedControl.Root
				size="3"
				value={activeTab}
				onValueChange={(value) => {
					const tab = tabs.find(({ id }) => id === value);
					if (tab) onTabChange(tab.id);
				}}
				aria-label="ライブラリ"
			>
				{tabs.map(({ id, label, Icon }) => (
					<SegmentedControl.Item key={id} value={id}>
						<span className="flex items-center gap-1.5">
							<Icon className="size-4" aria-hidden="true" />
							{label}
						</span>
					</SegmentedControl.Item>
				))}
			</SegmentedControl.Root>
			<SegmentedControl.Root
				size="3"
				value={viewMode}
				onValueChange={(value) => {
					const mode = modes.find(({ id }) => id === value);
					if (mode) onViewModeChange(mode.id);
				}}
				aria-label="表示形式"
			>
				{modes.map(({ id, label, Icon }) => (
					<SegmentedControl.Item
						key={id}
						value={id}
						title={label}
						aria-label={label}
					>
						<Icon className="size-5" aria-hidden="true" />
					</SegmentedControl.Item>
				))}
			</SegmentedControl.Root>
		</div>
	);
}
