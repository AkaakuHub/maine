import { prisma } from "../../common/database/prisma.service";
import {
	DEFAULT_SCAN_SETTINGS,
	type ScanSettings,
} from "../../types/scanSettings";

const id = "scan_settings";

export async function loadScanSettings(): Promise<ScanSettings> {
	const row = await prisma.scanSettings.findUnique({ where: { id } });
	if (!row) return DEFAULT_SCAN_SETTINGS;
	const { scanMode, processingPriority } = row;
	return {
		...DEFAULT_SCAN_SETTINGS,
		scanMode: scanMode === "full" ? "full" : "lightweight",
		processingPriority:
			processingPriority === "low" || processingPriority === "high"
				? processingPriority
				: "normal",
		batchSize: row.batchSize,
		progressUpdateInterval: row.progressUpdateInterval,
		sleepInterval: row.sleepInterval,
		maxConcurrentOperations: row.maxConcurrentOperations,
		memoryThresholdMB: row.memoryThresholdMB,
		autoPauseOnHighCPU: row.autoPauseOnHighCPU,
		autoPauseThreshold: row.autoPauseThreshold,
		autoPauseTimeRange: {
			enabled: false,
			startHour: row.autoPauseStartHour,
			endHour: row.autoPauseEndHour,
		},
		enableDetailedLogging: row.enableDetailedLogging,
		showResourceMonitoring: row.enableResourceMonitoring,
	};
}

export async function saveScanSettings(settings: ScanSettings): Promise<void> {
	const data = {
		scanMode: settings.scanMode,
		batchSize: settings.batchSize,
		progressUpdateInterval: settings.progressUpdateInterval,
		sleepInterval: settings.sleepInterval,
		processingPriority: settings.processingPriority,
		maxConcurrentOperations: settings.maxConcurrentOperations,
		memoryThresholdMB: settings.memoryThresholdMB,
		autoPauseOnHighCPU: settings.autoPauseOnHighCPU,
		autoPauseThreshold: settings.autoPauseThreshold,
		autoPauseStartHour: settings.autoPauseTimeRange.startHour,
		autoPauseEndHour: settings.autoPauseTimeRange.endHour,
		enableDetailedLogging: settings.enableDetailedLogging,
		enableResourceMonitoring: settings.showResourceMonitoring,
	};
	await prisma.scanSettings.upsert({
		where: { id },
		update: data,
		create: { id, ...data },
	});
}
