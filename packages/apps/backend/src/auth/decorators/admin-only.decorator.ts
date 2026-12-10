import { applyDecorators, UseGuards } from "@nestjs/common";
import { RolesGuard } from "../roles.guard";
import { Roles } from "./roles.decorator";

export function AdminOnly() {
	return applyDecorators(UseGuards(RolesGuard), Roles("ADMIN"));
}
