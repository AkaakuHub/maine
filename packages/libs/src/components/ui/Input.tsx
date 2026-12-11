import { TextField } from "@radix-ui/themes";
import {
	forwardRef,
	type ComponentPropsWithoutRef,
	type ReactNode,
} from "react";

interface InputProps extends ComponentPropsWithoutRef<typeof TextField.Root> {
	leftIcon?: ReactNode;
	rightContent?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
	{ leftIcon, rightContent, children, ...props },
	ref,
) {
	return (
		<TextField.Root ref={ref} size="3" {...props}>
			{leftIcon && <TextField.Slot>{leftIcon}</TextField.Slot>}
			{children}
			{rightContent && (
				<TextField.Slot side="right">{rightContent}</TextField.Slot>
			)}
		</TextField.Root>
	);
});
