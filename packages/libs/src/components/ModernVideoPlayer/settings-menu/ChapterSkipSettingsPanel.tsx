import { SkipForward } from "lucide-react";
import { ChapterSkipRules } from "../../settings/ChapterSkipRules";
import { SectionHeader } from "./ui";

export function ChapterSkipSettingsPanel({ onBack }: { onBack: () => void }) {
	return (
		<>
			<SectionHeader
				icon={SkipForward}
				title="チャプタースキップ"
				onBack={onBack}
				iconClassName="text-primary"
			/>
			<div className="px-4 pb-3">
				<ChapterSkipRules />
			</div>
		</>
	);
}
