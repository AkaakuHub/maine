import { IconButton } from "@radix-ui/themes";
import { Eye, EyeOff } from "lucide-react";
import type { ComponentPropsWithoutRef } from "react";
import { Input } from "./Input";

export function PasswordInput({
	visible,
	onToggle,
	visibilityLabel,
	...props
}: Omit<ComponentPropsWithoutRef<typeof Input>, "type" | "rightContent"> & {
	visible: boolean;
	onToggle: () => void;
	visibilityLabel: string;
}) {
	return (
		<Input
			{...props}
			type={visible ? "text" : "password"}
			rightContent={
				<IconButton
					type="button"
					size="1"
					variant="ghost"
					color="gray"
					className="m-0"
					aria-label={`${visibilityLabel}を${visible ? "非表示" : "表示"}`}
					onClick={onToggle}
				>
					{visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
				</IconButton>
			}
		/>
	);
}
