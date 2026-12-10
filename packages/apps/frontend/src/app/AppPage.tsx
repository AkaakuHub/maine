import { Brand } from "@maine/libs";
import type { ReactNode } from "react";
import { Link } from "react-router";

export function AppPage({
	title,
	actions,
	children,
}: {
	title: string;
	actions?: ReactNode;
	children: ReactNode;
}) {
	return (
		<>
			<header className="border-b border-border bg-surface">
				<div className="app-container flex min-h-16 items-center justify-between gap-2 py-2">
					<Link to="/" aria-label="Maineのホーム" className="rounded-lg">
						<Brand />
					</Link>
					<div className="flex flex-wrap items-center justify-end gap-1">
						{actions}
					</div>
				</div>
			</header>
			<main className="app-container space-y-5 py-6 sm:space-y-7 sm:py-10">
				<h1 className="app-heading">{title}</h1>
				{children}
			</main>
		</>
	);
}
