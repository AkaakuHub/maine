import { PlayerButton } from "../PlayerButton";
import { Switch } from "../../ui/Switch";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type {
	ComponentType,
	PointerEvent as ReactPointerEvent,
	ReactNode,
} from "react";
import { cn } from "../../../libs/utils";

type IconComponent = ComponentType<{ className?: string }>;

interface SheetHeaderProps {
	icon: IconComponent;
	title: string;
	onDragStart: (event: ReactPointerEvent<HTMLButtonElement>) => void;
}

export function SheetHeader({
	icon: Icon,
	title,
	onDragStart,
}: SheetHeaderProps) {
	return (
		<div className="px-4 pb-2 pt-3">
			<div className="mb-3 flex justify-center">
				<PlayerButton
					type="button"
					aria-label="シートをドラッグ"
					className="flex w-full cursor-grab touch-none justify-center py-1 active:cursor-grabbing"
					onPointerDown={onDragStart}
				>
					<div className="h-1.5 w-12 rounded-full bg-text-muted" />
				</PlayerButton>
			</div>
			<div className="flex items-center gap-3">
				<div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-surface text-text ring-1 ring-border/60">
					<Icon className="h-5 w-5" />
				</div>
				<div className="text-lg font-semibold tracking-tight text-text">
					{title}
				</div>
			</div>
		</div>
	);
}

interface SectionHeaderProps {
	icon: IconComponent;
	title: string;
	onBack: () => void;
	iconClassName?: string;
}

export function SectionHeader({
	icon: Icon,
	title,
	onBack,
	iconClassName,
}: SectionHeaderProps) {
	return (
		<div className="flex items-center gap-3 px-4 pb-2 pt-3">
			<PlayerButton
				type="button"
				onClick={onBack}
				aria-label="設定に戻る"
				className="flex h-10 w-10 items-center justify-center rounded-2xl bg-surface text-text-secondary transition-colors hover:bg-surface-elevated hover:text-text"
			>
				<ChevronLeft className="h-5 w-5" />
			</PlayerButton>
			<div className="flex items-center gap-2 text-base font-semibold text-text">
				<Icon className={cn("h-5 w-5", iconClassName)} />
				{title}
			</div>
		</div>
	);
}

interface SheetSectionProps {
	children: ReactNode;
}

export function SheetSection({ children }: SheetSectionProps) {
	return <div className="space-y-1 px-2 pb-3">{children}</div>;
}

interface MenuItemProps {
	icon: IconComponent;
	label: string;
}

const menuLayout =
	"grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-2xl px-3 py-2.5 text-left sm:gap-3 sm:px-4";

function MenuLabel({ icon: Icon, label }: MenuItemProps) {
	return (
		<>
			<span className="grid size-9 place-items-center rounded-xl bg-surface-variant text-text-secondary sm:size-10">
				<Icon className="size-5" />
			</span>
			<span className="min-w-0 whitespace-normal text-sm font-medium text-text [overflow-wrap:anywhere] sm:text-base">
				{label}
			</span>
		</>
	);
}

export function MenuRow({
	icon,
	label,
	value,
	onClick,
}: MenuItemProps & { value: string; onClick: () => void }) {
	return (
		<PlayerButton
			onClick={onClick}
			className={cn(menuLayout, "hover:bg-surface-hover")}
		>
			<MenuLabel icon={icon} label={label} />
			<span className="flex max-w-28 items-center justify-end gap-1 text-sm text-primary sm:gap-2">
				<span className="min-w-0 whitespace-normal text-right [overflow-wrap:anywhere]">
					{value}
				</span>
				<ChevronRight
					className="size-4 shrink-0 text-text-secondary"
					aria-hidden="true"
				/>
			</span>
		</PlayerButton>
	);
}

export function MenuSwitch({
	icon,
	label,
	checked,
	onCheckedChange,
}: MenuItemProps & {
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
}) {
	return (
		<label className={cn(menuLayout, "cursor-pointer hover:bg-surface-hover")}>
			<MenuLabel icon={icon} label={label} />
			<Switch checked={checked} onCheckedChange={onCheckedChange} />
		</label>
	);
}

interface OptionButtonProps {
	label: string;
	selected: boolean;
	onClick: () => void;
	icon?: IconComponent;
}

export function OptionButton({
	label,
	selected,
	onClick,
	icon: Icon,
}: OptionButtonProps) {
	return (
		<PlayerButton
			type="button"
			onClick={onClick}
			className={cn(
				menuLayout,
				selected ? "bg-surface-elevated" : "hover:bg-surface-elevated",
			)}
		>
			<div
				className={cn(
					"flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ring-1 transition-colors",
					selected
						? "bg-primary/16 text-primary ring-primary/20"
						: "bg-surface text-text-secondary ring-border/60",
				)}
			>
				{Icon ? <Icon className="h-4 w-4" /> : <Check className="h-4 w-4" />}
			</div>
			<div
				className={cn(
					"min-w-0 whitespace-normal text-sm font-medium [overflow-wrap:anywhere] sm:text-base",
					selected ? "text-text" : "text-text-secondary",
				)}
			>
				{label}
			</div>
			<div
				className={cn(
					"flex h-5 w-5 items-center justify-center rounded-full border",
					selected
						? "border-primary bg-primary text-text-inverse"
						: "border-border bg-transparent",
				)}
			>
				{selected ? <Check className="h-3 w-3" /> : null}
			</div>
		</PlayerButton>
	);
}
