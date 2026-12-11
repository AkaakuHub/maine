import { cn } from "../../libs/utils";

export function SelectField<Value extends string>({
	value,
	options,
	onChange,
	id,
	label,
	className,
}: {
	value: Value;
	options: readonly { value: Value; label: string }[];
	onChange: (value: Value) => void;
	id?: string;
	label?: string;
	className?: string;
}) {
	return (
		<select
			id={id}
			aria-label={label}
			className={cn(
				"h-10 max-w-full rounded-md border border-border bg-surface px-3 text-sm text-text scheme-light [.dark_&]:scheme-dark",
				className,
			)}
			value={value}
			onChange={(event) => {
				const option = options[event.currentTarget.selectedIndex];
				if (option) onChange(option.value);
			}}
		>
			{options.map((option) => (
				<option key={option.value} value={option.value}>
					{option.label}
				</option>
			))}
		</select>
	);
}
