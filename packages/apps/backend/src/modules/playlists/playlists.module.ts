import { Module } from "@nestjs/common";
import { PlaylistsController } from "./playlists.controller";
import { MediaModule } from "../media/media.module";

@Module({
	imports: [MediaModule],
	controllers: [PlaylistsController],
})
export class PlaylistsModule {}
