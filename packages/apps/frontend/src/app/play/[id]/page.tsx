import {
	Button,
	EmptyState,
	SettingsModal,
	useNetworkStatus,
	type PlaylistVideo,
} from "@maine/libs";
import {
	LoadingScreen,
	Navigation,
	ResponsiveVideoLayout,
	useVideoPlayer,
} from "@maine/libs/player";
import { WifiOff } from "lucide-react";
import { useParams, useNavigate, useSearchParams } from "react-router";
import { useCallback, useState } from "react";
import { StatusPage } from "../../StatusPage";

export default function PlayPage() {
	const { id } = useParams<"id">();
	return <PlayVideo key={id} id={id} />;
}

function PlayVideo({ id }: { id: string | undefined }) {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const { isOnline } = useNetworkStatus();
	const [showSettings, setShowSettings] = useState(false);

	// ナビゲーション用のコールバック
	const rawReturnTo = searchParams.get("returnTo");
	const returnToPath =
		rawReturnTo === "/" || rawReturnTo?.startsWith("/?") ? rawReturnTo : null;

	const handleGoBackCallback = useCallback(() => {
		if (returnToPath) {
			navigate(returnToPath);
		} else {
			navigate(-1);
		}
	}, [navigate, returnToPath]);

	const handleGoHomeCallback = useCallback(() => {
		navigate(returnToPath ?? "/");
	}, [navigate, returnToPath]);

	const {
		videoData,
		videoInfo,
		videoSrc,
		isLoading,
		error,
		showDescription,
		isLiked,
		handleGoBack,
		handleGoHome,
		handleShare,
		handleDownload,
		toggleLike,
		toggleDescription,
		handleTimeUpdate,
		initialTime,
		// プレイリスト機能
		playlist,
		playlistVideos,
	} = useVideoPlayer({
		id,
		onGoBack: handleGoBackCallback,
		onGoHome: handleGoHomeCallback,
	});

	// 動画プレイヤーのエラーハンドリング
	const [videoError, setVideoError] = useState<string | null>(null);

	// ネットワーク警告の表示
	if (!isOnline && !isLoading && !videoData) {
		return (
			<StatusPage
				icon={WifiOff}
				title="オフラインです"
				actions={
					<Button type="button" onClick={() => window.location.reload()}>
						再試行
					</Button>
				}
			>
				この動画を再生するにはネットワーク接続が必要です。
			</StatusPage>
		);
	}

	const playbackError = videoError ?? error;
	if (playbackError) {
		return (
			<div className="min-h-screen bg-surface-variant">
				<Navigation onGoBack={handleGoBack} onGoHome={handleGoHome} />
				<EmptyState
					type={
						videoError || error === "Video not found"
							? "video-not-found"
							: "loading-error"
					}
					errorMessage={playbackError}
					onRetry={handleGoHome}
					className="flex-1"
				/>
			</div>
		);
	}

	if (isLoading || !videoSrc || !videoData || initialTime === null) {
		return <LoadingScreen />;
	}

	return (
		<main className="min-h-dvh bg-surface-variant">
			{/* レスポンシブレイアウト */}
			<ResponsiveVideoLayout
				videoSrc={videoSrc}
				videoInfo={videoInfo}
				videoData={videoData}
				onBack={handleGoBack}
				onHome={handleGoHome}
				onOpenSettings={() => setShowSettings(true)}
				isLiked={isLiked}
				showDescription={showDescription}
				onToggleLike={toggleLike}
				onShare={handleShare}
				onDownload={handleDownload}
				onToggleDescription={toggleDescription}
				onTimeUpdate={handleTimeUpdate}
				initialTime={initialTime}
				onVideoError={setVideoError}
				playlist={playlist}
				playlistVideos={playlistVideos}
				onVideoSelect={(video: PlaylistVideo) => {
					if (video.id === id) return;
					const query = returnToPath
						? `?${new URLSearchParams({ returnTo: returnToPath })}`
						: "";
					navigate(`/play/${video.id}${query}`);
				}}
			/>

			{/* 設定モーダル */}
			<SettingsModal
				isOpen={showSettings}
				onClose={() => setShowSettings(false)}
			/>
		</main>
	);
}
