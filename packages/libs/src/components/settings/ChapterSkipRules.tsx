import { Callout, Text } from "@radix-ui/themes";
import { CircleAlert } from "lucide-react";
import { useChapterSkipStore } from "../../stores/chapterSkipStore";
import { SkipRuleForm } from "./SkipRuleForm";
import { SkipRuleItem } from "./SkipRuleItem";

export function ChapterSkipRules() {
	const {
		rules,
		isLoading,
		error,
		addRule,
		toggleRule,
		updateRule,
		deleteRule,
	} = useChapterSkipStore();

	return (
		<div className="min-w-0 space-y-3">
			<SkipRuleForm onAdd={addRule} isLoading={isLoading} />
			{error && (
				<Callout.Root color="ruby" size="1" role="alert">
					<Callout.Icon>
						<CircleAlert className="size-4" />
					</Callout.Icon>
					<Callout.Text className="[overflow-wrap:anywhere]">
						{error}
					</Callout.Text>
				</Callout.Root>
			)}
			{rules.length > 0 ? (
				<div className="space-y-2">
					{rules.map((rule) => (
						<SkipRuleItem
							key={rule.id}
							rule={rule}
							onToggle={toggleRule}
							onUpdate={updateRule}
							onDelete={deleteRule}
						/>
					))}
				</div>
			) : (
				<Text as="p" size="2" color="gray" role="status">
					{isLoading ? "読み込み中..." : "スキップパターンがありません"}
				</Text>
			)}
		</div>
	);
}
