import { type LucideIcon, Home } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";

export function StatusPage({
	icon: Icon,
	title,
	children,
	actions,
}: {
	icon: LucideIcon;
	title: string;
	children?: ReactNode;
	actions?: ReactNode;
}) {
	return (
		<main className="app-center">
			<section className="app-panel w-full max-w-lg space-y-4 text-center sm:p-8">
				<span className="mx-auto grid size-12 place-items-center rounded-xl bg-primary/10 text-primary">
					<Icon className="size-6" aria-hidden="true" />
				</span>
				<h1 className="text-2xl font-bold tracking-tight text-text">{title}</h1>
				{children && (
					<div className="text-sm text-text-secondary">{children}</div>
				)}
				<div className="flex flex-wrap justify-center gap-2">
					<Link to="/" className="app-link border border-border">
						<Home className="size-4" aria-hidden="true" />
						ホームに戻る
					</Link>
					{actions}
				</div>
			</section>
		</main>
	);
}
