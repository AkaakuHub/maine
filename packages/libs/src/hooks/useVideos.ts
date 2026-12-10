import { useCallback, useEffect, useRef, useState } from "react";
import { AuthAPI } from "../api/auth";
import type { VideoFileData } from "../type";
import { createApiUrl } from "../utils/api";
import { PAGINATION } from "../utils/constants";

interface VideoPagination {
	page: number;
	limit: number;
	total: number;
	totalPages: number;
}

type VideoPageResponse =
	| { success: true; videos: VideoFileData[]; pagination: VideoPagination }
	| { success: false; message: string };

export function useVideos(requestPath: string | null) {
	const [activePath, setActivePath] = useState<string | null>(null);
	const [videos, setVideos] = useState<VideoFileData[]>([]);
	const [loading, setLoading] = useState(true);
	const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [pagination, setPagination] = useState<VideoPagination>({
		page: PAGINATION.DEFAULT_PAGE,
		limit: PAGINATION.DEFAULT_LIMIT,
		total: 0,
		totalPages: 0,
	});
	const activeRequest = useRef<AbortController | null>(null);

	const fetchPage = useCallback(
		async (page: number) => {
			if (!requestPath || activeRequest.current) return;

			const controller = new AbortController();
			activeRequest.current = controller;
			const firstPage = page === PAGINATION.DEFAULT_PAGE;
			const setPending = firstPage ? setLoading : setIsFetchingNextPage;
			setPending(true);
			setError(null);

			try {
				const params = new URLSearchParams({
					page: String(page),
					limit: String(PAGINATION.DEFAULT_LIMIT),
				});
				const separator = requestPath.includes("?") ? "&" : "?";
				const response = await fetch(
					createApiUrl(requestPath + separator + params),
					{
						headers: AuthAPI.getAuthHeaders(),
						signal: AbortSignal.any([
							controller.signal,
							AbortSignal.timeout(PAGINATION.REQUEST_TIMEOUT_MS),
						]),
					},
				);
				if (!response.ok) throw new Error(`HTTP ${response.status}`);
				const data: VideoPageResponse = await response.json();
				if (controller.signal.aborted) return;
				if (!data.success) throw new Error(data.message);

				setVideos((previous) => {
					if (firstPage) return data.videos;
					const existingIds = new Set(previous.map((video) => video.id));
					return [
						...previous,
						...data.videos.filter((video) => !existingIds.has(video.id)),
					];
				});
				setPagination(data.pagination);
			} catch (error) {
				if (!controller.signal.aborted) {
					setError(
						error instanceof Error
							? error.message
							: "動画を読み込めませんでした",
					);
				}
			} finally {
				if (activeRequest.current === controller) {
					activeRequest.current = null;
					setPending(false);
				}
			}
		},
		[requestPath],
	);

	const refetch = useCallback(
		() => fetchPage(PAGINATION.DEFAULT_PAGE),
		[fetchPage],
	);

	useEffect(() => {
		setActivePath(requestPath);
		setVideos([]);
		setIsFetchingNextPage(false);
		void refetch();
		return () => {
			activeRequest.current?.abort();
			activeRequest.current = null;
		};
	}, [requestPath, refetch]);

	const isCurrentPath = requestPath !== null && requestPath === activePath;
	const hasNextPage = isCurrentPath && pagination.page < pagination.totalPages;
	const loadNextPage = async () => {
		if (!loading && hasNextPage) await fetchPage(pagination.page + 1);
	};

	return {
		videos: isCurrentPath ? videos : [],
		loading: !isCurrentPath || loading,
		error: isCurrentPath ? error : null,
		pagination,
		refetch,
		hasNextPage,
		loadNextPage,
		isFetchingNextPage,
	};
}
