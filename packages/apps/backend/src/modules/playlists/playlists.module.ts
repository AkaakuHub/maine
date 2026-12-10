import { Module } from "@nestjs/common";
import { PlaylistsController } from "./playlists.controller";
import { PermissionsService } from "../../auth/permissions.service";

@Module({
	controllers: [PlaylistsController],
	providers: [PermissionsService],
	exports: [PermissionsService],
})
export class PlaylistsModule {}
