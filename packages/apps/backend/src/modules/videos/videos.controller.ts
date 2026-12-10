import {
	BadRequestException,
	Controller,
	Get,
	Query,
	UseGuards,
} from "@nestjs/common";
import { createAppLogger } from "../../common/logger";
import { ApiQuery, ApiResponse, ApiTags } from "@nestjs/swagger";
import { SearchVideosDto } from "./dto/search-videos.dto";
import { ContinueWatchingQueryDto } from "./dto/continue-watching.dto";
import { VideosService } from "./videos.service";
import { RolesGuard } from "../../auth/roles.guard";
import { Roles } from "../../auth/decorators/roles.decorator";
import { CurrentUserId } from "../../auth/decorators/current-user-id.decorator";
import { getVideoDirectories } from "../../libs/fileUtils";

@ApiTags("videos")
@Controller("videos")
export class VideosController {
	private readonly logger = createAppLogger(VideosController.name);

	constructor(private readonly videosService: VideosService) {}

	@Get()
	@ApiQuery({ name: "search", required: false, description: "検索クエリ" })
	@ApiQuery({
		name: "exactMatch",
		required: false,
		description: "完全一致フラグ",
	})
	@ApiResponse({ status: 200, description: "動画検索結果" })
	async searchVideos(
		@Query() query: SearchVideosDto,
		@CurrentUserId() userId: string,
	) {
		return this.videosService.searchVideos(userId, query);
	}

	@Get("directories")
	@UseGuards(RolesGuard)
	@Roles("ADMIN")
	@ApiResponse({
		status: 200,
		description: "VIDEO_DIRECTORYに基づくディレクトリ一覧",
	})
	async getDirectories(): Promise<string[]> {
		try {
			this.logger.debug("Getting directories from VIDEO_DIRECTORY");

			// getVideoDirectories関数からディレクトリを取得
			const directoriesList = getVideoDirectories();
			if (directoriesList.length === 0) {
				return [];
			}
			this.logger.debug(
				`Processing ${directoriesList.length} directories: ${directoriesList.join(", ")}`,
			);

			// 各ディレクトリからディレクトリ一覧を取得してマージ
			const allDirectories = new Set<string>("/");

			for (const dir of directoriesList) {
				try {
					const directories =
						await this.videosService.getDirectoriesFromVideoDirectory(dir);
					for (const d of directories) {
						allDirectories.add(d);
					}
				} catch (error) {
					this.logger.warn(`Failed to get directories from ${dir}:`, error);
				}
			}

			const directories = Array.from(allDirectories).sort();

			this.logger.debug(
				`Found ${directories.length} directories from VIDEO_DIRECTORY: ${directoriesList.join(", ")}`,
			);
			return directories;
		} catch (error) {
			this.logger.error("Get directories error:", error);
			throw new BadRequestException({
				error: "Failed to get directories",
				details: error instanceof Error ? error.message : "Unknown error",
			});
		}
	}

	@Get("continue")
	@ApiResponse({ status: 200, description: "視聴途中の動画一覧" })
	async getContinueWatching(
		@Query() query: ContinueWatchingQueryDto,
		@CurrentUserId() userId: string,
	) {
		return this.videosService.getContinueWatchingVideos(userId, query);
	}
}
