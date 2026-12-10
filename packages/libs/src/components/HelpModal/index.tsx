import { Keyboard } from "lucide-react";
import { Modal } from "../ui/Modal";

const keyboardShortcuts = [
	["Space", "再生・一時停止"],
	["← / →", "スキップ"],
	["↑ / ↓", "音量"],
	["F", "フルスクリーン"],
	["M", "ミュート"],
	["S", "スクリーンショット"],
	["?", "ヘルプを開く"],
	["Esc", "閉じる"],
];

export default function HelpModal({
	isOpen,
	onClose,
}: {
	isOpen: boolean;
	onClose: () => void;
}) {
	return (
		<Modal
			isOpen={isOpen}
			onClose={onClose}
			title={
				<>
					<Keyboard
						className="size-5 shrink-0 text-primary"
						aria-hidden="true"
					/>
					キーボードショートカット
				</>
			}
		>
			<dl className="grid gap-3 text-sm sm:grid-cols-2">
				{keyboardShortcuts.map(([key, label]) => (
					<div key={key} className="flex items-center gap-2">
						<dt>
							<kbd className="inline-block min-w-12 rounded-md bg-surface-elevated px-2 py-1 text-center text-xs">
								{key}
							</kbd>
						</dt>
						<dd>{label}</dd>
					</div>
				))}
			</dl>
			<section className="space-y-2 border-t border-border pt-3 text-sm">
				<h3 className="font-semibold">マウス操作</h3>
				<ul className="list-disc space-y-1 pl-5 text-text-secondary">
					<li>クリックで再生・一時停止</li>
					<li>左側をダブルクリックで後退</li>
					<li>右側をダブルクリックで前進</li>
				</ul>
			</section>
		</Modal>
	);
}
