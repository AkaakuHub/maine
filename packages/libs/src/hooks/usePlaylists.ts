import { useEffect, useState } from "react";
import { AuthAPI } from "../api/auth";
import type { PlaylistData, PlaylistVideo } from "../types/Playlist";
import { createApiUrl } from "../utils/api";

const EMPTY_PLAYLIST = { playlist: null, videos: [] };

export function usePlaylistVideos(playlistId: string) {
	const [result, setResult] = useState<{
		id: string;
		playlist: PlaylistData;
		videos: PlaylistVideo[];
	} | null>(null);

	useEffect(() => {
		if (!playlistId) return;
		const controller = new AbortController();
		const { signal } = controller;
		const loadPlaylist = async () => {
			try {
				const response = await fetch(
					createApiUrl(`/playlists/${playlistId}/videos`),
					{
						headers: AuthAPI.getAuthHeaders(),
						signal,
					},
				);
				if (!response.ok)
					throw new Error(`Playlist request failed: ${response.status}`);
				const data:
					| { success: true; playlist: PlaylistData; videos: PlaylistVideo[] }
					| { success: false; error: string } = await response.json();
				if (!data.success) throw new Error(data.error);
				if (!signal.aborted)
					setResult({
						id: playlistId,
						playlist: data.playlist,
						videos: data.videos,
					});
			} catch (error) {
				if (!signal.aborted)
					console.error("Failed to fetch playlist videos:", error);
			}
		};
		void loadPlaylist();
		return () => controller.abort();
	}, [playlistId]);

	return result?.id === playlistId ? result : EMPTY_PLAYLIST;
}
