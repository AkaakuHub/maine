import { Type } from "class-transformer";
import { IsInt, IsOptional, Max, Min } from "class-validator";
import { PAGINATION } from "../../../utils/constants";

export class ContinueWatchingQueryDto {
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(PAGINATION.DEFAULT_PAGE)
	@Max(PAGINATION.MAX_PAGE)
	page?: number;

	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	@Max(PAGINATION.MAX_LIMIT)
	limit?: number;
}
