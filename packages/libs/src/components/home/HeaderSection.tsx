import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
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

const itemClass =
	"flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm outline-none data-highlighted:bg-surface-hover";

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
						className="size-10 p-0"
						onClick={onShowSettings}
						aria-label="設定"
					>
						<Settings className="size-5" />
					</Button>
					{user && (
						<DropdownMenu.Root>
							<DropdownMenu.Trigger asChild>
								<Button
									type="button"
									variant="secondary"
									className="min-h-10 gap-2"
									aria-label="アカウントメニュー"
								>
									<UserRound className="size-4 shrink-0" />
									<span className="hidden max-w-32 truncate sm:block">
										{user.username}
									</span>
									<ChevronDown className="size-4 shrink-0" />
								</Button>
							</DropdownMenu.Trigger>
							<DropdownMenu.Portal>
								<DropdownMenu.Content
									align="end"
									sideOffset={8}
									collisionPadding={12}
									className="z-50 w-64 max-w-[var(--radix-dropdown-menu-content-available-width)] rounded-xl border border-border bg-surface p-1.5 text-text shadow-lg"
								>
									<DropdownMenu.Label className="px-3 py-2 text-sm">
										<div className="break-all font-semibold">
											{user.username}
										</div>
										<div className="break-all text-text-secondary">
											{user.email}
										</div>
									</DropdownMenu.Label>
									<DropdownMenu.Separator className="my-1 border-t border-border" />
									<DropdownMenu.Item
										className={itemClass}
										onSelect={() => onNavigate("/account")}
									>
										<UserRound className="size-4" />
										マイページ
									</DropdownMenu.Item>
									{user.role === "ADMIN" && (
										<>
											<DropdownMenu.Item
												className={itemClass}
												onSelect={() => onNavigate("/scan")}
											>
												<FolderSearch className="size-4" />
												棚卸し
											</DropdownMenu.Item>
											<DropdownMenu.Item
												className={itemClass}
												onSelect={() => onNavigate("/admin/permissions")}
											>
												<Shield className="size-4" />
												権限管理
											</DropdownMenu.Item>
										</>
									)}
									<DropdownMenu.Separator className="my-1 border-t border-border" />
									<DropdownMenu.Item
										className={itemClass}
										onSelect={() => void logout()}
									>
										<LogOut className="size-4" />
										ログアウト
									</DropdownMenu.Item>
								</DropdownMenu.Content>
							</DropdownMenu.Portal>
						</DropdownMenu.Root>
					)}
				</div>
			</div>
		</header>
	);
}
