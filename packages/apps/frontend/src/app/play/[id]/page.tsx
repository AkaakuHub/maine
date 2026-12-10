import {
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
		isInWatchlist,
		handleGoBack,
		handleGoHome,
		handleShare,
		handleDownload,
		toggleLike,
		toggleWatchlist,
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

	const handleVideoError = useCallback((errorMessage: string) => {
		console.log("Video playback error:", errorMessage);
		setVideoError(errorMessage);
	}, []);

	// ネットワーク警告の表示
	if (!isOnline && !isLoading && !videoData) {
		return (
			<div className="min-h-screen bg-surface-variant flex items-center justify-center">
				<div className="max-w-md mx-auto p-8 text-center">
					<WifiOff className="h-16 w-16 mx-auto text-error mb-4" />
					<h2 className="text-2xl font-bold text-text mb-4">オフラインです</h2>
					<p className="text-text-secondary mb-6">
						この動画はオフラインで利用できません。インターネット接続を確認するか、ダウンロード済みの動画から選択してください。
					</p>
					<div className="flex gap-3">
						<button
							type="button"
							onClick={() => navigate("/")}
							className="flex-1 px-4 py-2 bg-primary text-text rounded-lg hover:bg-primary-hover transition-colors"
						>
							ホームに戻る
						</button>
						<button
							type="button"
							onClick={() => window.location.reload()}
							className="flex-1 px-4 py-2 bg-surface-elevated text-text rounded-lg hover:bg-surface-elevated transition-colors"
						>
							再試行
						</button>
					</div>
				</div>
			</div>
		);
	}

	// 動画が見つからない場合のエラー表示
	if (error === "Video not found") {
		return (
			<div className="min-h-screen bg-surface-variant">
				{/* ナビゲーションバー - 全画面で表示 */}
				<Navigation
					onGoBack={handleGoBack}
					onGoHome={handleGoHome}
					onShare={() => {}}
					onOpenSettings={() => {}}
				/>
				{/* 動画が見つからない表示 */}
				<EmptyState
					type="video-not-found"
					errorMessage={error}
					onRetry={handleGoHome}
					className="flex-1"
				/>
			</div>
		);
	}

	// 動画再生エラー表示
	if (videoError) {
		return (
			<div className="min-h-screen bg-surface-variant">
				{/* ナビゲーションバー - 全画面で表示 */}
				<Navigation
					onGoBack={handleGoBack}
					onGoHome={handleGoHome}
					onShare={() => {}}
					onOpenSettings={() => {}}
				/>
				{/* 動画再生エラー表示 */}
				<EmptyState
					type="video-not-found"
					errorMessage={videoError}
					onRetry={handleGoHome}
					className="flex-1"
				/>
			</div>
		);
	}

	// その他のエラー表示
	if (error) {
		return (
			<div className="min-h-screen bg-surface-variant">
				{/* ナビゲーションバー - 全画面で表示 */}
				<Navigation
					onGoBack={handleGoBack}
					onGoHome={handleGoHome}
					onShare={() => {}}
					onOpenSettings={() => {}}
				/>
				{/* 読み込みエラー表示 */}
				<EmptyState
					type="loading-error"
					errorMessage={error}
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
		<div className="min-h-screen bg-surface-variant">
			{/* レスポンシブレイアウト */}
			<ResponsiveVideoLayout
				videoSrc={videoSrc}
				videoInfo={videoInfo}
				videoData={videoData}
				onBack={handleGoBack}
				onHome={handleGoHome}
				onOpenSettings={() => setShowSettings(true)}
				isLiked={isLiked}
				isInWatchlist={isInWatchlist}
				showDescription={showDescription}
				onToggleLike={toggleLike}
				onToggleWatchlist={toggleWatchlist}
				onShare={handleShare}
				onDownload={handleDownload}
				onToggleDescription={toggleDescription}
				onTimeUpdate={handleTimeUpdate}
				initialTime={initialTime}
				onVideoError={handleVideoError}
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
		</div>
	);
}
