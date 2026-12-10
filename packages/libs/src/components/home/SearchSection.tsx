import {
	ArrowUpLeft,
	Clock3,
	Loader2,
	Search,
	SortAsc,
	SortDesc,
	X,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Button from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import type { SortBy, SortOrder } from "../../stores/appStateStore";
import { useRecentSearches } from "./useRecentSearches";

interface SearchSectionProps {
	searchTerm: string;
	sortBy: SortBy;
	sortOrder: SortOrder;
	onSearchTermChange: (term: string) => void;
	onSearch: () => void;
	onClearSearch: () => void;
	onSortByChange: (sortBy: SortBy) => void;
	onSortOrderToggle: () => void;
	videosLoading: boolean;
	total: number;
}

export function SearchSection({
	searchTerm,
	sortBy,
	sortOrder,
	onSearchTermChange,
	onSearch,
	onClearSearch,
	onSortByChange,
	onSortOrderToggle,
	videosLoading,
	total,
}: SearchSectionProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
	const { recentSearches, addRecentSearch, removeRecentSearch } =
		useRecentSearches();

	useEffect(() => {
		if (!isSuggestionsOpen) return;

		const handlePointerDown = (event: PointerEvent) => {
			if (
				containerRef.current &&
				!containerRef.current.contains(event.target as Node)
			) {
				setIsSuggestionsOpen(false);
			}
		};

		document.addEventListener("pointerdown", handlePointerDown);
		return () => {
			document.removeEventListener("pointerdown", handlePointerDown);
		};
	}, [isSuggestionsOpen]);

	const filteredSearches = useMemo(() => {
		const normalizedSearchTerm = searchTerm.trim().toLowerCase();
		if (!normalizedSearchTerm) {
			return recentSearches;
		}

		return recentSearches.filter((item) =>
			item.query.toLowerCase().includes(normalizedSearchTerm),
		);
	}, [recentSearches, searchTerm]);

	const shouldShowSuggestions =
		isSuggestionsOpen && filteredSearches.length > 0;

	const handleSearchSubmit = () => {
		addRecentSearch(searchTerm);
		onSearch();
		setIsSuggestionsOpen(false);
	};

	const handleSuggestionSelect = (query: string) => {
		onSearchTermChange(query);
		addRecentSearch(query);
		onSearch();
		setIsSuggestionsOpen(false);
	};

	return (
		<div role="search" aria-label="動画を検索">
			<div className="space-y-3">
				<div className="flex flex-col gap-3 md:flex-row md:items-center">
					<div
						className="relative z-20 flex-1"
						ref={containerRef}
						onBlur={(event) => {
							if (!event.currentTarget.contains(event.relatedTarget))
								setIsSuggestionsOpen(false);
						}}
						onKeyDown={(event) => {
							if (event.key === "Escape" && isSuggestionsOpen) {
								inputRef.current?.focus();
								setIsSuggestionsOpen(false);
							}
						}}
					>
						<Input
							ref={inputRef}
							placeholder="タイトル、ファイル名"
							aria-label="タイトルまたはファイル名"
							value={searchTerm}
							onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
								onSearchTermChange(e.target.value)
							}
							onFocus={() => {
								setIsSuggestionsOpen(true);
							}}
							onKeyDown={(event) => {
								if (
									event.key === "Enter" &&
									!event.nativeEvent.isComposing &&
									event.keyCode !== 229
								) {
									event.preventDefault();
									handleSearchSubmit();
								}
							}}
							variant="search"
							leftIcon={<Search className="h-5 w-5" />}
							className="h-12 pr-28 focus-visible:border-border-focus focus-visible:ring-1 focus-visible:ring-border-focus"
							rightContent={
								<>
									{searchTerm && (
										<button
											type="button"
											onClick={() => {
												onClearSearch();
												inputRef.current?.focus();
											}}
											aria-label="検索をクリア"
											className="rounded-lg p-1 text-text-secondary transition-colors hover:bg-surface hover:text-text"
										>
											<X className="h-4 w-4" />
										</button>
									)}
									<Button
										type="button"
										onClick={handleSearchSubmit}
										size="sm"
										className="h-9 px-4"
									>
										検索
									</Button>
								</>
							}
						/>

						{shouldShowSuggestions ? (
							<div className="absolute left-0 right-0 top-[calc(100%+0.5rem)] overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
								<div className="bg-surface px-2 py-1.5">
									{filteredSearches.map((item) => (
										<div
											key={item.query}
											className="group flex items-center gap-1.5 rounded-xl px-1.5 py-0.5 transition-colors hover:bg-surface-elevated"
										>
											<button
												type="button"
												onClick={() => handleSuggestionSelect(item.query)}
												className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors"
											>
												<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-elevated text-text-secondary">
													<Clock3 className="h-4 w-4" />
												</span>
												<span className="truncate text-sm font-medium text-text">
													{item.query}
												</span>
											</button>
											<button
												type="button"
												onClick={() => {
													onSearchTermChange(item.query);
													inputRef.current?.focus();
												}}
												className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors group-hover:bg-surface group-hover:text-text hover:bg-surface hover:text-text"
												aria-label={`${item.query}を入力欄に入れる`}
											>
												<ArrowUpLeft className="h-4 w-4" />
											</button>
											<button
												type="button"
												onClick={() => removeRecentSearch(item.query)}
												className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors group-hover:bg-surface group-hover:text-text hover:bg-surface hover:text-text"
												aria-label={`${item.query}を履歴から削除`}
											>
												<X className="h-4 w-4" />
											</button>
										</div>
									))}
								</div>
							</div>
						) : null}
					</div>

					<div className="flex gap-3">
						<select
							aria-label="並べ替え"
							value={sortBy}
							onChange={(e) => onSortByChange(e.target.value as SortBy)}
							className="h-12 min-w-0 flex-1 rounded-lg border border-border bg-surface px-3 text-sm text-text focus-visible:outline-2 focus-visible:outline-border-focus md:flex-none"
						>
							<option value="title">タイトル順</option>
							<option value="year">年度順</option>
							<option value="episode">エピソード順</option>
							<option value="createdAt">作成日順</option>
						</select>

						<Button
							type="button"
							variant="secondary"
							onClick={onSortOrderToggle}
							className="size-12 p-0"
							aria-label={
								sortOrder === "asc"
									? "昇順。降順に切り替える"
									: "降順。昇順に切り替える"
							}
							title={sortOrder === "asc" ? "昇順" : "降順"}
						>
							{sortOrder === "asc" ? (
								<SortAsc className="h-4 w-4" />
							) : (
								<SortDesc className="h-4 w-4" />
							)}
						</Button>
					</div>
				</div>

				<div
					role="status"
					className="flex min-h-5 items-center gap-2 text-sm text-text-secondary"
				>
					{videosLoading ? (
						<>
							<Loader2 aria-hidden="true" className="size-4 animate-spin" />
							検索中
						</>
					) : (
						<span>{total.toLocaleString("ja-JP")}件</span>
					)}
				</div>
			</div>
		</div>
	);
}
