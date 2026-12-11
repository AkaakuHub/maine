import { IconButton } from "@radix-ui/themes";
import { Pause, Play, Square } from "lucide-react";
import { useState } from "react";
import type { useScanProgress } from "../../hooks/useScanProgress";
import { cn } from "../../libs/utils";

interface ScanControlButtonsProps {
	scanProgress: ReturnType<typeof useScanProgress>;
	className?: string;
	size?: "sm" | "md" | "lg";
	showLabels?: boolean;
}

/**
 * スキャン制御ボタンコンポーネント
 *
 * pause/resume/cancel機能を提供
 */
export function ScanControlButtons({
	scanProgress,
	className,
	size = "md",
	showLabels = true,
}: ScanControlButtonsProps) {
	const [loading, setLoading] = useState<"pause" | "resume" | "cancel" | null>(
		null,
	);
	const buttonSize = { sm: "2", md: "3", lg: "4" } as const;

	// ボタンサイズのスタイル
	const iconSizeStyles = {
		sm: "h-4 w-4",
		md: "h-5 w-5",
		lg: "h-6 w-6",
	};

	// ボタン操作ハンドラー
	const handlePause = async () => {
		setLoading("pause");
		try {
			await scanProgress.pauseScan();
		} finally {
			setLoading(null);
		}
	};

	const handleResume = async () => {
		setLoading("resume");
		try {
			await scanProgress.resumeScan();
		} finally {
			setLoading(null);
		}
	};

	const handleCancel = async () => {
		setLoading("cancel");
		try {
			await scanProgress.cancelScan();
		} finally {
			setLoading(null);
		}
	};

	// スキャンが実行されていない場合は表示しない
	if (!scanProgress.isScanning && !scanProgress.isPaused) {
		return null;
	}

	return (
		<div className={cn("flex items-center gap-2", className)}>
			{/* 一時停止/再開ボタン */}
			{scanProgress.isPaused ? (
				<IconButton
					type="button"
					onClick={handleResume}
					disabled={!scanProgress.canResume || loading !== null}
					loading={loading === "resume"}
					variant="solid"
					size={buttonSize[size]}
					aria-label="スキャンを再開"
					title="スキャンを再開"
				>
					<Play className={iconSizeStyles[size]} />
				</IconButton>
			) : (
				<IconButton
					type="button"
					onClick={handlePause}
					disabled={!scanProgress.canPause || loading !== null}
					loading={loading === "pause"}
					variant="soft"
					size={buttonSize[size]}
					aria-label="スキャンを一時停止"
					title="スキャンを一時停止"
				>
					<Pause className={iconSizeStyles[size]} />
				</IconButton>
			)}

			{/* キャンセルボタン */}
			<IconButton
				type="button"
				onClick={handleCancel}
				disabled={!scanProgress.canCancel || loading !== null}
				loading={loading === "cancel"}
				variant="soft"
				size={buttonSize[size]}
				aria-label="スキャンをキャンセル"
				title="スキャンをキャンセル"
				color="ruby"
			>
				<Square className={iconSizeStyles[size]} />
			</IconButton>

			{/* ラベル表示 */}
			{showLabels && (
				<div className="text-sm text-text-secondary ml-2">
					{scanProgress.isPaused ? (
						<span className="text-warning">一時停止中</span>
					) : (
						<span className="text-primary">実行中</span>
					)}
				</div>
			)}
		</div>
	);
}
