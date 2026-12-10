import {
	AuthAPI,
	AuthGuard,
	Brand,
	Button,
	Input,
	useAuthStore,
} from "@maine/libs";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useNavigate } from "react-router";
import { useEffect, useState } from "react";

function LoginContent() {
	const navigate = useNavigate();
	const [isFirstUser, setIsFirstUser] = useState<boolean | null>(null);
	const [isLoadingCheck, setIsLoadingCheck] = useState(true);
	const [isLogin, setIsLogin] = useState(true);
	const [formData, setFormData] = useState({
		username: "",
		email: "",
		password: "",
	});
	const [showPassword, setShowPassword] = useState(false);

	const { login, register, registerFirstUser, isLoading, error, clearError } =
		useAuthStore();

	// 初回ユーザーチェック
	useEffect(() => {
		const checkFirstUser = async () => {
			try {
				const result = await AuthAPI.checkFirstUser();
				setIsFirstUser(result.isFirstUser);
				// 初回アクセスの場合は登録モードにする
				if (result.isFirstUser) {
					setIsLogin(false);
				}

				// DB準備ができていない場合のメッセージ表示
				if (!result.databaseReady) {
					console.warn("Database not ready:", result.message);
				}
			} catch (error) {
				console.error("初回ユーザーチェック失敗:", error);
				// エラーの場合は通常のログイン表示
				setIsFirstUser(false);
			} finally {
				setIsLoadingCheck(false);
			}
		};

		checkFirstUser();
	}, []);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		clearError();

		try {
			if (isLogin) {
				await login(formData.username, formData.password);
			} else {
				// 初回ユーザー登録か一般ユーザー登録か判定
				if (isFirstUser) {
					await registerFirstUser(formData.username, formData.password);
				} else {
					await register(formData.username, formData.email, formData.password);
				}
			}
			navigate("/");
		} catch {
			// エラーはstoreで処理済み
		}
	};

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setFormData({
			...formData,
			[e.target.name]: e.target.value,
		});
	};

	const toggleMode = () => {
		setIsLogin(!isLogin);
		clearError();
		setFormData({
			username: "",
			email: "",
			password: "",
		});
		setShowPassword(false);
	};

	const togglePasswordVisibility = () => {
		setShowPassword((prev) => !prev);
	};

	if (isLoadingCheck) {
		return (
			<main className="app-center">
				<div
					role="status"
					className="flex items-center gap-2 text-text-secondary"
				>
					<Loader2 className="size-5 animate-spin" aria-hidden="true" />
					読み込み中...
				</div>
			</main>
		);
	}

	return (
		<main className="app-center">
			<section className="app-panel w-full max-w-md space-y-6 sm:p-8">
				<header className="space-y-4">
					<Brand />
					<h1 className="text-2xl font-bold tracking-tight text-text">
						{isLogin
							? "ログイン"
							: isFirstUser
								? "管理者アカウントの作成"
								: "アカウントの作成"}
					</h1>
				</header>

				{/* フォーム */}
				<form onSubmit={handleSubmit} className="space-y-6">
					{/* ユーザー名 */}
					<div>
						<label
							htmlFor="username"
							className="block text-sm font-medium text-text mb-2"
						>
							ユーザー名
						</label>
						<Input
							id="username"
							name="username"
							type="text"
							required
							value={formData.username}
							onChange={handleChange}
							className="min-h-11 focus-visible:border-border-focus focus-visible:ring-1 focus-visible:ring-border-focus"
							autoComplete="username"
						/>
					</div>

					{/* メールアドレス（一般ユーザー登録時のみ） */}
					{!isLogin && !isFirstUser && (
						<div>
							<label
								htmlFor="email"
								className="block text-sm font-medium text-text mb-2"
							>
								メールアドレス
							</label>
							<Input
								id="email"
								name="email"
								type="email"
								required
								value={formData.email}
								onChange={handleChange}
								className="min-h-11 focus-visible:border-border-focus focus-visible:ring-1 focus-visible:ring-border-focus"
								autoComplete="email"
							/>
						</div>
					)}

					{/* パスワード */}
					<div>
						<label
							htmlFor="password"
							className="block text-sm font-medium text-text mb-2"
						>
							パスワード
						</label>
						<div className="relative">
							<Input
								id="password"
								name="password"
								type={showPassword ? "text" : "password"}
								required
								value={formData.password}
								onChange={handleChange}
								className="min-h-11 focus-visible:border-border-focus focus-visible:ring-1 focus-visible:ring-border-focus pr-10"
								autoComplete={isLogin ? "current-password" : "new-password"}
								minLength={6}
							/>
							<button
								type="button"
								onClick={togglePasswordVisibility}
								className="absolute inset-y-0 right-2 flex items-center text-text-secondary hover:text-text"
								aria-label={
									showPassword ? "パスワードを非表示" : "パスワードを表示"
								}
							>
								{showPassword ? (
									<EyeOff className="h-4 w-4" />
								) : (
									<Eye className="h-4 w-4" />
								)}
							</button>
						</div>
					</div>

					{/* エラーメッセージ */}
					{error && (
						<div
							role="alert"
							className="bg-error/10 border border-error/50 text-error px-4 py-3 rounded-md space-y-1"
						>
							{error.split("\n").map((line) => (
								<p key={`login-error-${line}`}>{line}</p>
							))}
						</div>
					)}

					<Button type="submit" loading={isLoading} className="w-full min-h-11">
						{isLogin ? "ログイン" : isFirstUser ? "管理者として登録" : "登録"}
					</Button>
				</form>

				{!isFirstUser && (
					<Button
						type="button"
						variant="ghost"
						onClick={toggleMode}
						className="w-full min-h-10"
					>
						{isLogin ? "アカウントを作成" : "ログインへ戻る"}
					</Button>
				)}
			</section>
		</main>
	);
}

export default function LoginPage() {
	const navigate = useNavigate();

	return (
		<AuthGuard
			requireAuth={false}
			onRedirect={(path) => {
				if (path) {
					navigate(path);
				}
			}}
		>
			<LoginContent />
		</AuthGuard>
	);
}
