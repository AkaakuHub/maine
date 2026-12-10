import { Transform } from "class-transformer";
import { IsBoolean, IsIn, IsOptional, IsString } from "class-validator";
import { ContinueWatchingQueryDto } from "./continue-watching.dto";

const sortFields = [
	"title",
	"fileName",
	"createdAt",
	"updatedAt",
	"duration",
	"year",
	"episode",
] as const;
const sortOrders = ["asc", "desc"] as const;

export class SearchVideosDto extends ContinueWatchingQueryDto {
	@IsOptional()
	@IsString()
	search?: string;

	@IsOptional()
	@Transform(({ value }: { value: unknown }) =>
		value === "true" ? true : value === "false" ? false : value,
	)
	@IsBoolean()
	exactMatch?: boolean;

	@IsOptional()
	@IsIn(sortFields)
	sortBy?: (typeof sortFields)[number];

	@IsOptional()
	@IsIn(sortOrders)
	sortOrder?: (typeof sortOrders)[number];
}
