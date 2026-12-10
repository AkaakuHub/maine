import { AdminOnly } from "../../auth/decorators/admin-only.decorator";
import { Body, Controller, Get, Post, Res } from "@nestjs/common";
import { createAppLogger } from "../../common/logger";
import { ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import type { ScanProgressEvent } from "../../common/sse/sse-connection.store";
import { sseStore } from "../../common/sse/sse-connection.store";
import { videoCacheService } from "../../services/videoCacheService";

interface ControlRequestBody {
	action: "pause" | "resume" | "cancel";
	scanId: string;
}

@ApiTags("scan")
@Controller("scan/control")
@AdminOnly()
export class ScanControlController {
	private readonly logger = createAppLogger(ScanControlController.name);

	@Post()
	@ApiResponse({ status: 200, description: "スキャン制御コマンド送信" })
	@ApiResponse({ status: 400, description: "無効なリクエスト" })
	@ApiResponse({ status: 404, description: "スキャンが見つからない" })
	async controlScan(
		@Body() body: ControlRequestBody,
		@Res({ passthrough: true }) response: Response,
	) {
		try {
			if (!body.action || !body.scanId) {
				response.status(400);
				return { error: "action and scanId are required" };
			}

			if (!["pause", "resume", "cancel"].includes(body.action)) {
				response.status(400);
				return {
					error: "Invalid action. Must be 'pause', 'resume', or 'cancel'",
				};
			}

			const currentState = sseStore.getCurrentScanState();
			if (!currentState.scanId) {
				response.status(404);
				return { error: "No active scan found" };
			}

			if (currentState.scanId !== body.scanId) {
				response.status(400);
				return {
					error: "Scan ID mismatch",
					currentScanId: currentState.scanId,
					requestedScanId: body.scanId,
				};
			}

			const event: ScanProgressEvent = {
				type: `control_${body.action}` as
					| "control_pause"
					| "control_resume"
					| "control_cancel",
				scanId: body.scanId,
				timestamp: new Date().toISOString(),
				message: `Scan ${body.action} command received`,
			};
			sseStore.broadcast(event);

			const controlResult =
				body.action === "pause"
					? await videoCacheService.pauseScan(body.scanId)
					: body.action === "resume"
						? await videoCacheService.resumeScan(body.scanId)
						: await videoCacheService.cancelScan(body.scanId);

			return {
				success: controlResult.success,
				action: body.action,
				scanId: body.scanId,
				message: controlResult.message,
			};
		} catch (error) {
			this.logger.error("Scan control API error:", error);
			response.status(500);
			return {
				error: "Internal server error",
				details: error instanceof Error ? error.message : String(error),
			};
		}
	}

	@Get()
	@ApiResponse({ status: 200, description: "スキャン状態取得" })
	async getScanControlStatus() {
		try {
			const currentState = sseStore.getCurrentScanState();

			return {
				success: true,
				scanId: currentState.scanId,
				hasActiveConnections: currentState.hasActiveConnections,
				activeConnections: sseStore.getConnectionCount(),
				lastEvent: currentState.lastEvent,
			};
		} catch (error) {
			this.logger.error("Scan status API error:", error);
			return {
				success: false,
				error: "Internal server error",
				details: error instanceof Error ? error.message : String(error),
			};
		}
	}
}
