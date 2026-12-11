import { Check, Edit, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Card, Checkbox, IconButton } from "@radix-ui/themes";
import { Input } from "../ui/Input";
import { cn } from "../../libs/utils";
import type { ChapterSkipRule } from "../../types/Settings";

interface SkipRuleItemProps {
	rule: ChapterSkipRule;
	onToggle: (id: string) => void;
	onUpdate: (id: string, data: { pattern: string }) => Promise<void>;
	onDelete: (id: string) => void;
}

export function SkipRuleItem({
	rule,
	onToggle,
	onUpdate,
	onDelete,
}: SkipRuleItemProps) {
	const [isEditing, setIsEditing] = useState(false);
	const [editPattern, setEditPattern] = useState("");

	const startEditing = () => {
		setIsEditing(true);
		setEditPattern(rule.pattern);
	};

	const cancelEditing = () => {
		setIsEditing(false);
		setEditPattern("");
	};

	const saveEdit = async () => {
		if (editPattern.trim()) {
			try {
				await onUpdate(rule.id, { pattern: editPattern.trim() });
				setIsEditing(false);
				setEditPattern("");
			} catch {
				// エラーハンドリングは親コンポーネントで管理
			}
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229) {
			e.preventDefault();
			saveEdit();
		} else if (e.key === "Escape") {
			cancelEditing();
		}
	};

	return (
		<Card size="1" className="flex min-w-0 items-center gap-2">
			{isEditing ? (
				<>
					<Input
						type="text"
						value={editPattern}
						onChange={(e) => setEditPattern(e.target.value)}
						className="min-w-0 flex-1"
						size="2"
						aria-label="スキップパターンを編集"
						onKeyDown={handleKeyDown}
					/>
					<IconButton
						type="button"
						onClick={saveEdit}
						size="2"
						variant="soft"
						color="gray"
						aria-label="保存"
					>
						<Check className="w-4 h-4" />
					</IconButton>
					<IconButton
						type="button"
						onClick={cancelEditing}
						size="2"
						variant="soft"
						color="gray"
						aria-label="キャンセル"
					>
						<X className="w-4 h-4" />
					</IconButton>
				</>
			) : (
				<>
					<Checkbox
						checked={rule.enabled}
						onCheckedChange={() => onToggle(rule.id)}
						aria-label={`${rule.pattern}のスキップ`}
					/>
					<span
						className={cn(
							"min-w-0 flex-1 text-sm [overflow-wrap:anywhere]",
							rule.enabled ? "text-text" : "text-text-secondary line-through",
						)}
					>
						{rule.pattern}
					</span>
					<IconButton
						type="button"
						onClick={startEditing}
						size="2"
						variant="soft"
						color="gray"
						aria-label="編集"
					>
						<Edit className="h-4 w-4" />
					</IconButton>
					<IconButton
						type="button"
						onClick={() => onDelete(rule.id)}
						size="2"
						variant="soft"
						color="ruby"
						aria-label="削除"
					>
						<Trash2 className="h-4 w-4" />
					</IconButton>
				</>
			)}
		</Card>
	);
}
