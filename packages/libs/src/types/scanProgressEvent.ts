export interface ScanProgressEvent {
	type:
		| "progress"
		| "phase"
		| "complete"
		| "error"
		| "connected"
		| "heartbeat"
		| "control_pause"
		| "control_resume"
		| "control_cancel"
		| "scan_stats" // 差分スキャン統計
		| "scheduler_status"; // スケジューラー状態
	scanId?: string;
	phase?: "discovery" | "metadata" | "database";
	progress?: number; // 0-100
	processedFiles?: number;
	totalFiles?: number;
	currentFile?: string;
	message?: string;
	error?: string;
	timestamp?: string;
	connectionId?: string;
	activeConnections?: number;
	processingSpeed?: number;
	estimatedTimeRemaining?: number;
	phaseStartTime?: string;
	totalElapsedTime?: number;
	currentPhaseElapsed?: number;
	// スキップ統計情報
	skipStats?: {
		totalFiles: number;
		newFiles: number;
		changedFiles: number;
		unchangedFiles: number; // スキップされたファイル数
		deletedFiles: number; // 削除されたファイル数
		unchangedPercentage: number;
	};
}
