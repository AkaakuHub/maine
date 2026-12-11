import { Select } from "@radix-ui/themes";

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
		<Select.Root
			value={value}
			onValueChange={(next) => {
				const option = options.find((item) => item.value === next);
				if (option) onChange(option.value);
			}}
			size="3"
		>
			<Select.Trigger id={id} aria-label={label} className={className} />
			<Select.Content className="z-50">
				{options.map((option) => (
					<Select.Item key={option.value} value={option.value}>
						{option.label}
					</Select.Item>
				))}
			</Select.Content>
		</Select.Root>
	);
}
