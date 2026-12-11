import { SegmentedControl } from "@radix-ui/themes";
import { Palette, Settings, SkipForward } from "lucide-react";
import { useState } from "react";
import { SettingsSection } from "../../components/settings/SettingsSection";
import { SkipRuleForm } from "../../components/settings/SkipRuleForm";
import { SkipRuleItem } from "../../components/settings/SkipRuleItem";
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
				<SkipRuleForm
					onAdd={chapterSkipStore.addRule}
					isLoading={chapterSkipStore.isLoading}
				/>

				{/* エラー表示 */}
				{chapterSkipStore.error && (
					<div
						role="alert"
						className="mb-4 p-3 bg-error/20 border border-error/50 rounded-lg text-sm text-error"
					>
						{chapterSkipStore.error}
					</div>
				)}

				{/* 既存ルール一覧 */}
				<div>
					<h3 className="text-sm font-medium text-text mb-3">
						スキップパターン一覧
					</h3>
					{chapterSkipStore.isLoading ? (
						<div className="text-center text-text-secondary text-sm py-8">
							読み込み中...
						</div>
					) : chapterSkipStore.rules.length === 0 ? (
						<div className="text-center text-text-secondary text-sm py-8">
							スキップパターンがありません
						</div>
					) : (
						<div className="space-y-2">
							{chapterSkipStore.rules.map((rule) => (
								<SkipRuleItem
									key={rule.id}
									rule={rule}
									onToggle={chapterSkipStore.toggleRule}
									onUpdate={chapterSkipStore.updateRule}
									onDelete={chapterSkipStore.deleteRule}
								/>
							))}
						</div>
					)}
				</div>
			</SettingsSection>
		</Modal>
	);
}
