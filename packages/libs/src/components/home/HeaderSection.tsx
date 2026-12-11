import { DropdownMenu } from "@radix-ui/themes";
import {
	ChevronDown,
	FolderSearch,
	LogOut,
	Settings,
	Shield,
	UserRound,
} from "lucide-react";
import PWAInstallPrompt from "../PWAInstallPrompt";
import { useAuthStore } from "../../stores/auth-store";
import { Brand } from "../ui/Brand";
import Button from "../ui/Button";

interface HeaderSectionProps {
	onShowSettings: () => void;
	onNavigate: (path: string) => void;
}

export function HeaderSection({
	onShowSettings,
	onNavigate,
}: HeaderSectionProps) {
	const { user, logout } = useAuthStore();

	return (
		<header className="sticky top-0 z-40 border-b border-border bg-surface">
			<div className="app-container flex min-h-16 items-center justify-between gap-3 py-2">
				<Brand />
				<div className="flex items-center gap-1 sm:gap-2">
					<PWAInstallPrompt />
					<Button
						type="button"
						variant="ghost"
						size="icon"
						onClick={onShowSettings}
						aria-label="設定"
					>
						<Settings />
					</Button>
					{user && (
						<DropdownMenu.Root modal={false}>
							<DropdownMenu.Trigger>
								<Button
									type="button"
									variant="secondary"

									aria-label="アカウントメニュー"
								>
									<UserRound className="size-5 shrink-0" />
									<span className="hidden max-w-32 truncate sm:block">
										{user.username}
									</span>
									<ChevronDown className="size-4 shrink-0" />
								</Button>
							</DropdownMenu.Trigger>

							<DropdownMenu.Content
								align="end"
								sideOffset={8}
								collisionPadding={12}
								className="z-50 w-56 max-w-(--radix-dropdown-menu-content-available-width)"
							>
								<DropdownMenu.Label className="h-auto flex-col items-start gap-1 py-1 wrap-anywhere">
									<span className="font-semibold">{user.username}</span>
									<span className="text-text-secondary">{user.email}</span>
								</DropdownMenu.Label>
								<DropdownMenu.Separator />
								<DropdownMenu.Item onSelect={() => onNavigate("/account")}>
									<UserRound className="size-4" />
									マイページ
								</DropdownMenu.Item>
								{user.role === "ADMIN" && (
									<>
										<DropdownMenu.Item onSelect={() => onNavigate("/scan")}>
											<FolderSearch className="size-4" />
											棚卸し
										</DropdownMenu.Item>
										<DropdownMenu.Item
											onSelect={() => onNavigate("/admin/permissions")}
										>
											<Shield className="size-4" />
											権限管理
										</DropdownMenu.Item>
									</>
								)}
								<DropdownMenu.Separator />
								<DropdownMenu.Item onSelect={() => void logout()}>
									<LogOut className="size-4" />
									ログアウト
								</DropdownMenu.Item>
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					)}
				</div>
			</div>
		</header>
	);
}
