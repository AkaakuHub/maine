import { Body, Controller, Get, Post, Put } from "@nestjs/common";
import { AdminOnly } from "../../auth/decorators/admin-only.decorator";
import {
	loadScanSettings,
	saveScanSettings,
} from "../../services/scan/scanSettingsRepository";
import { DEFAULT_SCAN_SETTINGS } from "../../types/scanSettings";
import { UpdateScanSettingsDto } from "./scan-settings.dto";

@Controller("scan/settings")
@AdminOnly()
export class ScanSettingsController {
	@Get()
	async getScanSettings() {
		return { success: true, settings: await loadScanSettings() };
	}

	@Post()
	async updateScanSettings(@Body() update: UpdateScanSettingsDto) {
		const current = await loadScanSettings();
		const changes = Object.fromEntries(
			Object.entries(update).filter(
				([, value]) => value !== undefined && value !== null,
			),
		);
		const settings = { ...current, ...changes };
		await saveScanSettings(settings);
		return { success: true, settings: await loadScanSettings() };
	}

	@Put()
	async resetScanSettings() {
		await saveScanSettings(DEFAULT_SCAN_SETTINGS);
		return { success: true, settings: await loadScanSettings() };
	}
}
