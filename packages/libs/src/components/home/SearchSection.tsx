import {
	ArrowUpLeft,
	Clock3,
	Loader2,
	Search,
	SortAsc,
	SortDesc,
	X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SortBy, SortOrder } from "../../stores/appStateStore";
import Button from "../ui/Button";
import { Input } from "../ui/Input";
import { SelectField } from "../ui/SelectField";
import { useRecentSearches } from "./useRecentSearches";

const sortOptions = [
	{ value: "title", label: "タイトル順" },
	{ value: "year", label: "年度順" },
	{ value: "episode", label: "エピソード順" },
	{ value: "createdAt", label: "作成日順" },
] as const;

const toolbarIconClass =
	"size-11 bg-surface [--accent-a8:var(--color-border)] hover:bg-surface-hover";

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
	const formRef = useRef<HTMLFormElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const composing = useRef(false);
	const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
	const { recentSearches, addRecentSearch, removeRecentSearch } =
		useRecentSearches();

	useEffect(() => {
		if (!isSuggestionsOpen) return;

		const closeOnOutsidePress = (event: PointerEvent) => {
			if (
				event.target instanceof Node &&
				!formRef.current?.contains(event.target)
			) {
				setIsSuggestionsOpen(false);
			}
		};

		document.addEventListener("pointerdown", closeOnOutsidePress);
		return () =>
			document.removeEventListener("pointerdown", closeOnOutsidePress);
	}, [isSuggestionsOpen]);

	const normalizedSearchTerm = searchTerm.trim().toLowerCase();
	const filteredSearches = recentSearches.filter(({ query }) =>
		query.toLowerCase().includes(normalizedSearchTerm),
	);

	const search = (query: string) => {
		if (query !== searchTerm) onSearchTermChange(query);
		addRecentSearch(query);
		onSearch();
		setIsSuggestionsOpen(false);
	};

	return (
		<div className="space-y-2.5">
			<div className="grid gap-2.5 md:grid-cols-[minmax(0,1fr)_auto]">
				<form
					ref={formRef}
					role="search"
					aria-label="動画を検索"
					className="flex min-w-0 items-start gap-2"
					onSubmit={(event) => {
						event.preventDefault();
						if (!composing.current) search(searchTerm);
					}}
					onBlur={(event) => {
						if (!event.currentTarget.contains(event.relatedTarget)) {
							setIsSuggestionsOpen(false);
						}
					}}
					onKeyDown={(event) => {
						if (
							event.key === "Escape" &&
							!event.nativeEvent.isComposing &&
							isSuggestionsOpen
						) {
							inputRef.current?.focus();
							setIsSuggestionsOpen(false);
						}
					}}
				>
					<div className="relative z-20 min-w-0 flex-1">
						<Input
							ref={inputRef}
							className="h-11 w-full"
							placeholder="タイトル、ファイル名"
							aria-label="タイトルまたはファイル名"
							value={searchTerm}
							enterKeyHint="search"
							autoComplete="off"
							onChange={(event) => onSearchTermChange(event.target.value)}
							onFocus={() => setIsSuggestionsOpen(true)}
							onCompositionStart={() => {
								composing.current = true;
							}}
							onCompositionEnd={() => {
								composing.current = false;
							}}
							onKeyDown={(event) => {
								if (
									event.key === "Enter" &&
									event.keyCode === 229 &&
									!event.nativeEvent.isComposing
								) {
									event.preventDefault();
								}
							}}
							leftIcon={<Search className="size-5" aria-hidden="true" />}
						/>

						{isSuggestionsOpen && filteredSearches.length > 0 && (
							<ul
								aria-label="検索履歴"
								className="absolute inset-x-0 top-full mt-2 max-h-72 overflow-auto overscroll-contain rounded-lg border border-border bg-surface p-1.5 shadow-lg"
							>
								{filteredSearches.map(({ query }) => (
									<li
										key={query}
										className="flex min-w-0 items-center gap-1 rounded-md"
									>
										<Button
											variant="ghost"
											size="sm"
											className="min-w-0 flex-1 justify-start gap-2 px-2 text-left"
											onClick={() => {
												inputRef.current?.focus();
												search(query);
											}}
										>
											<Clock3 className="size-4 shrink-0" aria-hidden="true" />
											<span className="truncate">{query}</span>
										</Button>
										<Button
											variant="ghost"
											size="icon"
											className="size-9"
											onClick={() => {
												onSearchTermChange(query);
												inputRef.current?.focus();
											}}
											aria-label={`${query}を入力欄に入れる`}
										>
											<ArrowUpLeft />
										</Button>
										<Button
											variant="ghost"
											size="icon"
											className="size-9"
											onClick={() => {
												removeRecentSearch(query);
												inputRef.current?.focus();
											}}
											aria-label={`${query}を履歴から削除`}
										>
											<X />
										</Button>
									</li>
								))}
							</ul>
						)}
					</div>

					{searchTerm && (
						<Button
							variant="secondary"
							size="icon"
							className={toolbarIconClass}
							onClick={() => {
								onClearSearch();
								inputRef.current?.focus();
							}}
							aria-label="検索をクリア"
							title="検索をクリア"
						>
							<X />
						</Button>
					)}
					<Button type="submit" className="h-11 shrink-0 whitespace-nowrap">
						検索
					</Button>
				</form>

				<div
					role="group"
					aria-label="並べ替え"
					className="flex min-w-0 items-start gap-2"
				>
					<SelectField
						label="並べ替え"
						value={sortBy}
						options={sortOptions}
						onChange={onSortByChange}
						className="h-11 min-w-0 flex-1 md:flex-none"
					/>
					<Button
						variant="secondary"
						onClick={onSortOrderToggle}
						size="icon"
						className={toolbarIconClass}
						aria-label={
							sortOrder === "asc"
								? "昇順。降順に切り替える"
								: "降順。昇順に切り替える"
						}
						title={sortOrder === "asc" ? "昇順" : "降順"}
					>
						{sortOrder === "asc" ? <SortAsc /> : <SortDesc />}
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
	);
}
