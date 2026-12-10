import {
	AuthGuard,
	EmptyState,
	HeaderSection,
	SearchSection,
	SettingsModal,
	TabNavigation,
	VideoContent,
	useAppStateStore,
	useVideos,
} from "@maine/libs";
import { useNavigate, useSearchParams } from "react-router";
import { useCallback, useEffect, useState } from "react";

const HomeContent = () => {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();

	const [isInitialized, setIsInitialized] = useState(false);

	// グローバル状態管理 (Zustand)
	const {
		// 検索状態
		searchTerm,
		searchQuery,
		sortBy,
		sortOrder,
		setIsComposing,
		setSearchTerm,
		handleSearch,
		handleClearSearch,
		setSortBy,
		toggleSortOrder,

		// 表示設定
		viewMode,
		setViewMode,
		activeTab,

		// ページネーション
		// 設定モーダル
		showSettings,
		handleShowSettings,
		handleCloseSettings,

		// URL同期
		initializeFromURL,
		getSearchParams,
		shouldCreateHistoryEntry,
		setShouldCreateHistoryEntry,
		handleTabChange,
	} = useAppStateStore();

	// URL初期化: ページロード時にURLから状態を復元
	useEffect(() => {
		if (!isInitialized) {
			initializeFromURL(searchParams);
			setIsInitialized(true);
		}
	}, [isInitialized, searchParams, initializeFromURL]);

	// URL更新: 状態変更時にURLを更新（初期化後のみ）
	useEffect(() => {
		if (isInitialized) {
			const params = getSearchParams();
			const query = params.toString();
			const currentQuery = searchParams.toString() || "";

			if (query !== currentQuery) {
				const newUrl = query ? `/?${query}` : "/";

				// 履歴エントリを作成するかどうかを判定
				if (shouldCreateHistoryEntry) {
					navigate(newUrl, { preventScrollReset: true });
					setShouldCreateHistoryEntry(false); // フラグをリセット
				} else {
					navigate(newUrl, { replace: true, preventScrollReset: true });
				}
			}
		}
	}, [
		isInitialized,
		activeTab,
		searchQuery,
		sortBy,
		sortOrder,
		getSearchParams,
		navigate,
		searchParams,
		shouldCreateHistoryEntry,
		setShouldCreateHistoryEntry,
	]);

	// 動画再生処理
	const buildReturnPath = useCallback(() => {
		const params = getSearchParams();
		const query = params.toString();
		return query ? `/?${query}` : "/";
	}, [getSearchParams]);

	const handlePlayVideo = useCallback(
		(id: string) => {
			const returnPath = buildReturnPath();
			const basePath = `/play/${id}`;
			const targetUrl =
				returnPath === "/"
					? basePath
					: `${basePath}?returnTo=${encodeURIComponent(returnPath)}`;
			navigate(targetUrl);
		},
		[navigate, buildReturnPath],
	);

	const handleSwitchTab = useCallback(
		(tab: "streaming" | "continue") => {
			if (tab === activeTab) {
				return;
			}
			handleTabChange(tab);
		},
		[activeTab, handleTabChange],
	);

	const search = new URLSearchParams({
		search: searchQuery,
		sortBy,
		sortOrder,
	});
	const requestPath =
		activeTab === "streaming" ? `/videos?${search}` : "/videos/continue";
	const {
		videos,
		loading,
		error,
		pagination,
		refetch,
		hasNextPage,
		loadNextPage,
		isFetchingNextPage,
	} = useVideos(isInitialized ? requestPath : null);

	return (
		<main className="min-h-screen bg-surface-variant">
			{/* ヘッダーセクション */}
			<div className="bg-surface border-b border-border">
				<div className="container mx-auto px-6 py-6">
					<HeaderSection
						viewMode={viewMode}
						onShowSettings={handleShowSettings}
						onViewModeChange={setViewMode}
						onScanNavigate={() => navigate("/scan")}
						onNavigate={navigate}
					/>

					<TabNavigation activeTab={activeTab} onTabChange={handleSwitchTab} />

					{activeTab === "streaming" && (
						<SearchSection
							searchTerm={searchTerm}
							sortBy={sortBy}
							sortOrder={sortOrder}
							onSearchTermChange={setSearchTerm}
							onSetIsComposing={setIsComposing}
							onSearch={handleSearch}
							onClearSearch={handleClearSearch}
							onSortByChange={setSortBy}
							onSortOrderToggle={toggleSortOrder}
							videosLoading={loading}
							videos={videos}
							pagination={pagination}
						/>
					)}
				</div>
			</div>

			{error ? (
				<div className="container mx-auto px-6 py-6">
					<EmptyState
						type="loading-error"
						errorMessage={error}
						onRetry={refetch}
					/>
				</div>
			) : activeTab === "continue" && videos.length === 0 && !loading ? (
				<div className="container mx-auto px-6 py-6">
					<EmptyState type="continue-empty" />
				</div>
			) : (
				<VideoContent
					viewMode={viewMode}
					videos={videos}
					videosLoading={loading}
					searchQuery={activeTab === "streaming" ? searchQuery : ""}
					pagination={pagination}
					hasNextPage={hasNextPage}
					isFetchingNextPage={isFetchingNextPage}
					onLoadNextPage={loadNextPage}
					onPlay={handlePlayVideo}
				/>
			)}

			{/* 設定モーダル */}
			<SettingsModal isOpen={showSettings} onClose={handleCloseSettings} />
		</main>
	);
};

const Home = () => {
	const navigate = useNavigate();

	return (
		<AuthGuard
			onRedirect={(path) => {
				if (path) {
					navigate(path);
				}
			}}
		>
			<HomeContent />
		</AuthGuard>
	);
};

export default Home;
