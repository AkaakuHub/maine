import { Download, Heart, Share2 } from "lucide-react";
import { useState } from "react";
import type { VideoInfoType } from "../../types/VideoInfo";
import Button from "../ui/Button";
import { Modal } from "../ui/Modal";

interface ActionButtonsProps {
	isLiked: boolean;
	video: VideoInfoType;
	onToggleLike: () => void;
	onShare: () => void;
	onDownload: () => void;
}

export default function ActionButtons({
	isLiked,
	video,
	onToggleLike,
	onShare,
	onDownload,
}: ActionButtonsProps) {
	const [showDownloadConfirm, setShowDownloadConfirm] = useState(false);
	return (
		<div className="flex items-center gap-3 mb-4 flex-wrap">
			<Button
				type="button"
				onClick={onToggleLike}
				variant={isLiked ? "primary" : "secondary"}
				aria-pressed={isLiked}
			>
				<Heart size={16} className={isLiked ? "fill-current" : ""} />
				<span className="text-sm">いいね</span>
			</Button>

			<Button type="button" onClick={onShare} variant="secondary">
				<Share2 size={16} />
				<span className="text-sm">共有</span>
			</Button>

			{video && (
				<Button
					type="button"
					onClick={() => {
						setShowDownloadConfirm(true);
					}}
					variant="secondary"
				>
					<Download size={16} />
					<span className="text-sm">ダウンロード</span>
				</Button>
			)}

			<Modal
				isOpen={showDownloadConfirm}
				onClose={() => setShowDownloadConfirm(false)}
				title={
					<>
						<Download className="size-5 text-primary" aria-hidden="true" />
						動画をダウンロード
					</>
				}
			>
				<p className="break-all text-sm text-text-secondary">
					{video.fullTitle}
				</p>
				<div className="flex flex-wrap justify-end gap-2">
					<Button
						variant="secondary"
						onClick={() => setShowDownloadConfirm(false)}
					>
						キャンセル
					</Button>
					<Button
						onClick={() => {
							setShowDownloadConfirm(false);
							onDownload();
						}}
					>
						ダウンロード
					</Button>
				</div>
			</Modal>
		</div>
	);
}
