import {
	IsBoolean,
	IsNotEmpty,
	IsNumber,
	IsOptional,
	IsString,
	Max,
	Min,
} from "class-validator";

export class UpdateProgressDto {
	@IsString()
	@IsNotEmpty()
	filePath!: string;

	@IsNumber()
	@Min(0)
	@IsOptional()
	watchTime?: number;

	@IsNumber()
	@Min(0)
	@Max(100)
	@IsOptional()
	watchProgress?: number;

	@IsBoolean()
	@IsOptional()
	isLiked?: boolean;
}
