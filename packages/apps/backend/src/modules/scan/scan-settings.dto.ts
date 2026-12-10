import { Type } from "class-transformer";
import {
	IsBoolean,
	IsIn,
	IsInt,
	IsOptional,
	Max,
	Min,
	ValidateNested,
} from "class-validator";
import { SCAN } from "../../utils/constants";

class AutoPauseTimeRangeDto {
	@IsBoolean()
	enabled!: boolean;

	@IsInt()
	@Min(0)
	@Max(23)
	startHour!: number;

	@IsInt()
	@Min(0)
	@Max(23)
	endHour!: number;
}

export class UpdateScanSettingsDto {
	@IsOptional()
	@IsIn(["lightweight", "full"])
	scanMode?: "lightweight" | "full";

	@IsOptional()
	@IsInt()
	@Min(SCAN.MIN_BATCH_SIZE)
	@Max(SCAN.MAX_BATCH_SIZE)
	batchSize?: number;

	@IsOptional()
	@IsInt()
	@Min(SCAN.MIN_PROGRESS_UPDATE_INTERVAL)
	@Max(SCAN.MAX_PROGRESS_UPDATE_INTERVAL)
	progressUpdateInterval?: number;

	@IsOptional()
	@IsInt()
	@Min(SCAN.MIN_SLEEP_INTERVAL)
	@Max(SCAN.MAX_SLEEP_INTERVAL)
	sleepInterval?: number;

	@IsOptional()
	@IsIn(["low", "normal", "high"])
	processingPriority?: "low" | "normal" | "high";

	@IsOptional()
	@IsInt()
	@Min(SCAN.MIN_CONCURRENT_OPERATIONS)
	@Max(SCAN.MAX_CONCURRENT_OPERATIONS)
	maxConcurrentOperations?: number;

	@IsOptional()
	@IsInt()
	@Min(SCAN.MIN_MEMORY_THRESHOLD_MB)
	@Max(SCAN.MAX_MEMORY_THRESHOLD_MB)
	memoryThresholdMB?: number;

	@IsOptional()
	@IsBoolean()
	autoPauseOnHighCPU?: boolean;

	@IsOptional()
	@IsInt()
	@Min(SCAN.MIN_AUTO_PAUSE_THRESHOLD)
	@Max(SCAN.MAX_AUTO_PAUSE_THRESHOLD)
	autoPauseThreshold?: number;

	@IsOptional()
	@ValidateNested()
	@Type(() => AutoPauseTimeRangeDto)
	autoPauseTimeRange?: AutoPauseTimeRangeDto;

	@IsOptional()
	@IsBoolean()
	enableDetailedLogging?: boolean;

	@IsOptional()
	@IsBoolean()
	showResourceMonitoring?: boolean;

	@IsOptional()
	@IsBoolean()
	enablePerformanceMetrics?: boolean;
}
