import { SegmentedControl } from "@radix-ui/themes";
import { Palette, Settings, SkipForward } from "lucide-react";
import { useState } from "react";
import { SettingsSection } from "../../components/settings/SettingsSection";
import { ChapterSkipRules } from "./ChapterSkipRules";
import { Modal } from "../ui/Modal";
import { useChapterSkipRules } from "../../hooks/useChapterSkipRules";
import { useAppTheme } from "../ThemeProvider";
import { useChapterSkipStore } from "../../stores/chapterSkipStore";
import { THEME } from "../../utils/constants";

interface SettingsModalProps {
	isOpen: boolean;
	onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
	const chapterSkipStore = useChapterSkipStore();
	const { theme, setTheme } = useAppTheme();
	const [expandedSection, setExpandedSection] = useState<string | null>(
		"appearance",
	);

	useChapterSkipRules({ enabled: isOpen });

	const toggleSection = (section: string) => {
		setExpandedSection(expandedSection === section ? null : section);
	};

	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title={
				<>
					<Settings className="size-5 text-primary" aria-hidden="true" />
					設定
				</>
			}
		>
			<SettingsSection
				icon={Palette}
				title="外観"
				isExpanded={expandedSection === "appearance"}
				onToggle={() => toggleSection("appearance")}
			>
				<SegmentedControl.Root
					value={theme}
					onValueChange={(value) => {
						if (
							value === THEME.MODES.SYSTEM ||
							value === THEME.MODES.LIGHT ||
							value === THEME.MODES.DARK
						)
							setTheme(value);
					}}
					aria-label="表示テーマ"
					className="w-full min-w-0"
				>
					<SegmentedControl.Item value={THEME.MODES.SYSTEM}>
						システム
					</SegmentedControl.Item>
					<SegmentedControl.Item value={THEME.MODES.LIGHT}>
						ライト
					</SegmentedControl.Item>
					<SegmentedControl.Item value={THEME.MODES.DARK}>
						ダーク
					</SegmentedControl.Item>
				</SegmentedControl.Root>
			</SettingsSection>

			<SettingsSection
				icon={SkipForward}
				title="チャプタースキップ"
				badge={`${chapterSkipStore.rules.filter((r) => r.enabled).length}個有効`}
				isExpanded={expandedSection === "chapter-skip"}
				onToggle={() => toggleSection("chapter-skip")}
			>
				<ChapterSkipRules />
			</SettingsSection>
		</Modal>
	);
}
