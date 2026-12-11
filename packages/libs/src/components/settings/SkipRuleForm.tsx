import { Plus } from "lucide-react";
import { useId, useState } from "react";
import Button from "../ui/Button";
import { Input } from "../../components/ui/Input";

interface SkipRuleFormProps {
	onAdd: (pattern: string) => Promise<void>;
	isLoading: boolean;
}

export function SkipRuleForm({ onAdd, isLoading }: SkipRuleFormProps) {
	const patternId = useId();
	const [pattern, setPattern] = useState("");

	const handleSubmit = async () => {
		if (pattern.trim()) {
			try {
				await onAdd(pattern.trim());
				setPattern("");
			} catch {
				// エラーハンドリングは親コンポーネントで管理
			}
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent) => {
		if (
			e.key === "Enter" &&
			!e.nativeEvent.isComposing &&
			e.keyCode !== 229 &&
			pattern.trim()
		) {
			e.preventDefault();
			handleSubmit();
		}
	};

	return (
		<div className="mb-4">
			<label
				htmlFor={patternId}
				className="block text-sm font-medium text-text mb-2"
			>
				新しいスキップパターン
			</label>
			<div className="flex gap-2">
				<div className="min-w-0 flex-1">
					<Input
						id={patternId}
						value={pattern}
						onChange={(e) => setPattern(e.target.value)}
						placeholder="CM、OP、EDなど"
						onKeyDown={handleKeyDown}
					/>
				</div>
				<Button
					type="button"
					onClick={handleSubmit}
					disabled={!pattern.trim() || isLoading}
				>
					<Plus className="h-4 w-4" />
					追加
				</Button>
			</div>
		</div>
	);
}
