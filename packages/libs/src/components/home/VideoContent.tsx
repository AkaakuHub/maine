import { Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Virtuoso } from "react-virtuoso";
import VideoCard from "../../components/VideoCard";
import { VideoListItem } from "../../components/VideoList";
import type { ViewMode } from "../../stores/appStateStore";
import type { VideoFileData } from "../../type";
import { INFINITE_SCROLL } from "../../utils/constants";
import { EmptyState } from "../EmptyState";
import { LoadingState } from "../LoadingState";

interface VideoContentProps {
	viewMode: ViewMode;
	videos: VideoFileData[];
	videosLoading: boolean;
	searchQuery: string;
	hasNextPage: boolean;
	isFetchingNextPage: boolean;
	onLoadNextPage: () => Promise<void>;
	onPlay?: (id: string) => void;
}

const resolveGridColumns = (screenWidth: number): number => {
	for (const rule of INFINITE_SCROLL.GRID_COLUMN_BREAKPOINTS) {
		if (screenWidth >= rule.minWidth) {
			return rule.columns;
		}
	}

	return 1;
};

const createGridRows = (
	videos: VideoFileData[],
	columns: number,
): VideoFileData[][] => {
	const rows: VideoFileData[][] = [];

	for (let index = 0; index < videos.length; index += columns) {
		rows.push(videos.slice(index, index + columns));
	}

	return rows;
};

export function VideoContent({
	viewMode,
	videos,
	videosLoading,
	searchQuery,
	hasNextPage,
	isFetchingNextPage,
	onLoadNextPage,
	onPlay,
}: VideoContentProps) {
	const [gridColumns, setGridColumns] = useState(1);

	useEffect(() => {
		if (typeof window === "undefined") {
			return;
		}

		const syncColumns = () => {
			setGridColumns(resolveGridColumns(window.innerWidth));
		};

		syncColumns();
		window.addEventListener("resize", syncColumns);

		return () => {
			window.removeEventListener("resize", syncColumns);
		};
	}, []);

	const gridRows = useMemo(
		() => createGridRows(videos, gridColumns),
		[videos, gridColumns],
	);

	if (videosLoading && videos.length === 0) {
		return <LoadingState type="initial" message="検索中..." />;
	}

	if (videos.length === 0 && searchQuery) {
		return (
			<div className="py-6">
				<EmptyState type="no-search-results" searchTerm={searchQuery} />
			</div>
		);
	}

	if (videos.length === 0 && !videosLoading) {
		return (
			<div className="py-6">
				<EmptyState type="no-videos" />
			</div>
		);
	}

	const handleEndReached = () => {
		if (hasNextPage && !isFetchingNextPage) {
			void onLoadNextPage();
		}
	};

	return (
		<section aria-label="動画" className="pb-4">
			{viewMode === "grid" ? (
				<Virtuoso
					useWindowScroll
					data={gridRows}
					endReached={handleEndReached}
					increaseViewportBy={INFINITE_SCROLL.GRID_OVERSCAN}
					itemContent={(...[, rowVideos]) => (
						<div
							className="grid gap-3 pb-4 sm:gap-5 sm:pb-5"
							style={{
								gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))`,
							}}
						>
							{rowVideos.map((video) => (
								<VideoCard key={video.id} video={video} onPlay={onPlay} />
							))}
						</div>
					)}
				/>
			) : (
				<Virtuoso
					useWindowScroll
					data={videos}
					computeItemKey={(...[, video]) => video.id}
					endReached={handleEndReached}
					increaseViewportBy={INFINITE_SCROLL.LIST_OVERSCAN}
					itemContent={(...[, video]) => (
						<div className="pb-2">
							<VideoListItem video={video} onPlay={onPlay} />
						</div>
					)}
				/>
			)}
			{isFetchingNextPage && (
				<div
					role="status"
					className="flex items-center justify-center gap-2 py-4 text-sm text-text-secondary"
				>
					<Loader2 className="size-4 animate-spin" aria-hidden="true" />
					読み込み中...
				</div>
			)}
		</section>
	);
}
