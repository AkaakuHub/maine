import {
	AccountAPI,
	AuthGuard,
	Button,
	PasswordInput,
	Input,
	type AccountProfile,
	useAuthStore,
	Card,
} from "@maine/libs";
import {
	AlertTriangle,
	CheckCircle2,
	KeyRound,
	Loader2,
	LogOut,
	Mail,
	RefreshCcw,
	Shield,
	UserRound,
} from "lucide-react";
import { Link, useNavigate } from "react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppPage } from "../AppPage";
import { StatusPage } from "../StatusPage";

const formatDateTime = (value?: string | null) => {
	if (!value) return "-";
	try {
		return new Intl.DateTimeFormat("ja-JP", {
			dateStyle: "medium",
			timeStyle: "short",
		}).format(new Date(value));
	} catch {
		return value;
	}
};

function AccountContent() {
	const { user, logout, setUser } = useAuthStore();
	const [profile, setProfile] = useState<AccountProfile | null>(null);
	const [isLoadingProfile, setIsLoadingProfile] = useState(true);
	const [initialError, setInitialError] = useState<string | null>(null);
	const [profileForm, setProfileForm] = useState({ username: "", email: "" });
	const [profileSaving, setProfileSaving] = useState(false);
	const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
	const [profileError, setProfileError] = useState<string | null>(null);
	const [passwordForm, setPasswordForm] = useState({
		currentPassword: "",
		newPassword: "",
		confirmPassword: "",
	});
	const [passwordVisibility, setPasswordVisibility] = useState({
		current: false,
		new: false,
		confirm: false,
	});
	const [passwordSaving, setPasswordSaving] = useState(false);
	const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);

	const loadProfile = useCallback(async () => {
		setIsLoadingProfile(true);
		setInitialError(null);
		try {
			const data = await AccountAPI.getProfile();
			setProfile(data);
			setProfileForm({
				username: data.username,
				email: data.email ?? "",
			});
		} catch (error) {
			setInitialError(
				error instanceof Error
					? error.message
					: "プロフィールの取得に失敗しました",
			);
		} finally {
			setIsLoadingProfile(false);
		}
	}, []);

	useEffect(() => {
		void loadProfile();
	}, [loadProfile]);

	const handleProfileChange = (field: "username" | "email", value: string) => {
		setProfileForm((prev) => ({ ...prev, [field]: value }));
		setProfileSuccess(null);
		setProfileError(null);
	};

	const handlePasswordChange = (
		field: "currentPassword" | "newPassword" | "confirmPassword",
		value: string,
	) => {
		setPasswordForm((prev) => ({ ...prev, [field]: value }));
		setPasswordSuccess(null);
		setPasswordError(null);
	};

	const togglePasswordVisibility = (field: "current" | "new" | "confirm") => {
		setPasswordVisibility((prev) => ({
			...prev,
			[field]: !prev[field],
		}));
	};

	const handleProfileSubmit = async (
		event: React.FormEvent<HTMLFormElement>,
	) => {
		event.preventDefault();
		if (!profile) return;
		const payload: { username?: string; email?: string } = {};
		if (profileForm.username && profileForm.username !== profile.username) {
			payload.username = profileForm.username.trim();
		}
		const emailValue = profileForm.email.trim();
		const currentEmail = profile.email ?? "";
		if (emailValue && emailValue !== currentEmail) {
			payload.email = emailValue;
		}

		if (Object.keys(payload).length === 0) {
			setProfileSuccess("変更内容がありません");
			setProfileError(null);
			return;
		}

		setProfileSaving(true);
		setProfileSuccess(null);
		setProfileError(null);
		try {
			const updated = await AccountAPI.updateProfile(payload);
			setProfile(updated);
			setProfileForm({
				username: updated.username,
				email: updated.email ?? "",
			});
			setProfileSuccess("プロフィールを更新しました");
			setUser(updated);
		} catch (error) {
			setProfileError(
				error instanceof Error
					? error.message
					: "プロフィールの更新に失敗しました",
			);
		} finally {
			setProfileSaving(false);
		}
	};

	const handlePasswordSubmit = async (
		event: React.FormEvent<HTMLFormElement>,
	) => {
		event.preventDefault();
		if (passwordForm.newPassword !== passwordForm.confirmPassword) {
			setPasswordError("新しいパスワードが一致しません");
			return;
		}
		if (passwordForm.currentPassword === passwordForm.newPassword) {
			setPasswordError("現在と異なるパスワードを設定してください");
			return;
		}

		const usernameForUpdate = profile?.username ?? user?.username;
		if (!usernameForUpdate) {
			setPasswordError("ユーザー情報の取得に失敗しました");
			return;
		}

		setPasswordSaving(true);
		setPasswordSuccess(null);
		setPasswordError(null);

		try {
			await AccountAPI.updatePassword({
				username: usernameForUpdate,
				currentPassword: passwordForm.currentPassword,
				newPassword: passwordForm.newPassword,
			});
			setPasswordSuccess("パスワードを更新しました");
			setPasswordForm({
				currentPassword: "",
				newPassword: "",
				confirmPassword: "",
			});
		} catch (error) {
			setPasswordError(
				error instanceof Error
					? error.message
					: "パスワードの更新に失敗しました",
			);
		} finally {
			setPasswordSaving(false);
		}
	};

	const accountMeta = useMemo(() => {
		const isActive = profile?.isActive ?? user?.isActive ?? false;
		return [
			{
				label: "ユーザー名",
				value: profile?.username ?? user?.username ?? "-",
			},
			{ label: "メールアドレス", value: profile?.email ?? user?.email ?? "-" },
			{ label: "ロール", value: profile?.role ?? user?.role ?? "-" },
			{
				label: "ステータス",
				value: isActive ? "有効" : "無効",
			},
			{ label: "作成日時", value: formatDateTime(profile?.createdAt) },
			{ label: "最終更新", value: formatDateTime(profile?.updatedAt) },
		];
	}, [profile, user]);

	if (isLoadingProfile) {
		return (
			<main className="app-center">
				<div
					role="status"
					className="flex items-center gap-2 text-text-secondary"
				>
					<Loader2 className="size-5 animate-spin" aria-hidden="true" />
					プロフィールを読み込み中...
				</div>
			</main>
		);
	}

	if (initialError) {
		return (
			<StatusPage
				icon={AlertTriangle}
				title="プロフィールを取得できませんでした"
				actions={
					<Button type="button" onClick={() => void loadProfile()}>
						再試行
					</Button>
				}
			>
				{initialError}
			</StatusPage>
		);
	}

	return (
		<AppPage
			title="マイページ"
			actions={
				<Button
					type="button"
					onClick={() => void loadProfile()}
					variant="ghost"
				>
					<RefreshCcw className="size-4" aria-hidden="true" />
					再読み込み
				</Button>
			}
		>
			<div className="grid items-start gap-4 lg:grid-cols-3 lg:gap-6">
				<Card asChild size="3">
					<section className="space-y-5">
						<div className="flex items-center gap-3">
							<div className="p-3 rounded-xl bg-primary/10 text-primary">
								<UserRound className="w-6 h-6" />
							</div>
							<div>
								<p className="text-lg font-semibold text-text">
									{profile?.username ?? user?.username}
								</p>
							</div>
						</div>

						<dl className="divide-y divide-border">
							{accountMeta.map((item) => (
								<div key={item.label} className="space-y-1 py-2.5">
									<dt className="text-xs text-text-secondary uppercase tracking-wide">
										{item.label}
									</dt>
									<dd className="break-all text-sm font-medium text-text">
										{item.value}
									</dd>
								</div>
							))}
						</dl>

						<div className="pt-4 border-t border-border space-y-3">
							{user?.role === "ADMIN" && (
								<Button asChild variant="secondary" className="w-full">
									<Link to="/admin/permissions">
										<Shield className="size-4" aria-hidden="true" />
										権限管理
									</Link>
								</Button>
							)}
							<Button
								type="button"
								variant="danger"
								onClick={() => void logout()}
								className="w-full gap-2"
							>
								<LogOut className="size-4" aria-hidden="true" />
								ログアウト
							</Button>
						</div>
					</section>
				</Card>

				<section className="lg:col-span-2 space-y-6">
					<Card asChild size="3">
						<form onSubmit={handleProfileSubmit} className="space-y-5">
							<div className="flex items-center gap-3">
								<div className="p-3 rounded-xl bg-primary/10 text-primary">
									<Mail className="w-5 h-5" />
								</div>
								<div>
									<h2 className="text-lg font-semibold text-text">
										プロフィール設定
									</h2>
								</div>
							</div>

							<div className="space-y-4">
								<div>
									<label
										htmlFor="account-username"
										className="block text-sm font-medium text-text mb-1"
									>
										ユーザー名
									</label>
									<Input
										id="account-username"
										type="text"
										value={profileForm.username}
										onChange={(event) =>
											handleProfileChange("username", event.target.value)
										}

										required
										minLength={3}
										maxLength={32}
									/>
								</div>
								<div>
									<label
										htmlFor="account-email"
										className="block text-sm font-medium text-text mb-1"
									>
										メールアドレス
									</label>
									<Input
										id="account-email"
										type="email"
										value={profileForm.email}
										onChange={(event) =>
											handleProfileChange("email", event.target.value)
										}

										title="有効なメールアドレスを入力してください"
										autoComplete="email"
									/>
								</div>
							</div>

							{profileError && (
								<div
									role="alert"
									className="flex items-center gap-2 text-error text-sm bg-error/10 border border-error rounded-lg px-3 py-2"
								>
									<AlertTriangle className="w-4 h-4" />
									<span>{profileError}</span>
								</div>
							)}
							{profileSuccess && (
								<div
									role="status"
									className="flex items-center gap-2 text-success text-sm bg-success-bg/40 border border-success rounded-lg px-3 py-2"
								>
									<CheckCircle2 className="w-4 h-4" />
									<span>{profileSuccess}</span>
								</div>
							)}

							<div className="flex justify-end">
								<Button type="submit" loading={profileSaving}>
									変更を保存
								</Button>
							</div>
						</form>
					</Card>

					<Card asChild size="3">
						<form onSubmit={handlePasswordSubmit} className="space-y-5">
							<div className="flex items-center gap-3">
								<div className="p-3 rounded-xl bg-primary/10 text-primary">
									<KeyRound className="w-5 h-5" />
								</div>
								<div>
									<h2 className="text-lg font-semibold text-text">
										パスワード変更
									</h2>
								</div>
							</div>

							<div className="grid gap-4 md:grid-cols-2">
								<div className="md:col-span-2">
									<label
										htmlFor="current-password"
										className="block text-sm font-medium text-text mb-1"
									>
										現在のパスワード
									</label>
									<PasswordInput
										id="current-password"
										visible={passwordVisibility.current}
										onToggle={() => togglePasswordVisibility("current")}
										visibilityLabel="現在のパスワード"
										value={passwordForm.currentPassword}
										onChange={(event) =>
											handlePasswordChange(
												"currentPassword",
												event.target.value,
											)
										}
										required
										autoComplete="current-password"
									/>
								</div>
								<div>
									<label
										htmlFor="new-password"
										className="block text-sm font-medium text-text mb-1"
									>
										新しいパスワード
									</label>
									<PasswordInput
										id="new-password"
										visible={passwordVisibility.new}
										onToggle={() => togglePasswordVisibility("new")}
										visibilityLabel="新しいパスワード"
										value={passwordForm.newPassword}
										onChange={(event) =>
											handlePasswordChange("newPassword", event.target.value)
										}
										required
										minLength={8}
										autoComplete="new-password"
									/>
								</div>
								<div>
									<label
										htmlFor="new-password-confirm"
										className="block text-sm font-medium text-text mb-1"
									>
										新しいパスワード（確認）
									</label>
									<PasswordInput
										id="new-password-confirm"
										visible={passwordVisibility.confirm}
										onToggle={() => togglePasswordVisibility("confirm")}
										visibilityLabel="確認用パスワード"
										value={passwordForm.confirmPassword}
										onChange={(event) =>
											handlePasswordChange(
												"confirmPassword",
												event.target.value,
											)
										}
										required
										minLength={8}
										autoComplete="new-password"
									/>
								</div>
							</div>

							{passwordError && (
								<div
									role="alert"
									className="flex items-center gap-2 text-error text-sm bg-error/10 border border-error rounded-lg px-3 py-2"
								>
									<AlertTriangle className="w-4 h-4" />
									<span>{passwordError}</span>
								</div>
							)}
							{passwordSuccess && (
								<div
									role="status"
									className="flex items-center gap-2 text-success text-sm bg-success-bg/40 border border-success rounded-lg px-3 py-2"
								>
									<CheckCircle2 className="w-4 h-4" />
									<span>{passwordSuccess}</span>
								</div>
							)}

							<div className="flex justify-end">
								<Button type="submit" loading={passwordSaving}>
									パスワードを更新
								</Button>
							</div>
						</form>
					</Card>
				</section>
			</div>
		</AppPage>
	);
}

function AccountPage() {
	const navigate = useNavigate();
	return (
		<AuthGuard
			onRedirect={(path) => {
				if (path) {
					navigate(path);
				}
			}}
		>
			<AccountContent />
		</AuthGuard>
	);
}

export default AccountPage;
