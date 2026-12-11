import { Button as RadixButton, IconButton } from "@radix-ui/themes";
import {
	forwardRef,
	type ButtonHTMLAttributes,
	type ComponentProps,
	type ReactNode,
} from "react";
import { cn } from "../../libs/utils";

interface ButtonProps extends Omit<
	ButtonHTMLAttributes<HTMLButtonElement>,
	"color"
> {
	variant?: "primary" | "secondary" | "danger" | "ghost";
	size?: "sm" | "md" | "lg" | "icon";
	loading?: boolean;
	asChild?: boolean;
	children: ReactNode;
}

const variants = {
	primary: "solid",
	secondary: "outline",
	danger: "soft",
	ghost: "ghost",
} as const;

const sizes = { sm: "2", md: "3", lg: "4" } as const;

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
	{
		variant = "primary",
		size = "md",
		type = "button",
		loading = false,
		asChild = false,
		className,
		...props
	},
	ref,
) {
	const color: ComponentProps<typeof RadixButton>["color"] =
		variant === "danger" ? "ruby" : variant === "primary" ? undefined : "gray";
	const presentation = { color, variant: variants[variant], loading };
	if (size === "icon") {
		return (
			<IconButton
				{...presentation}
				{...props}
				ref={ref}
				asChild={asChild}
				type={asChild ? undefined : type}
				size="4"
				variant={variant === "ghost" ? "soft" : presentation.variant}
				className={cn("shrink-0 [&>svg]:size-5 [&>svg]:shrink-0", className)}
			/>
		);
	}

	return (
		<RadixButton
			{...presentation}
			{...props}
			ref={ref}
			asChild={asChild}
			type={asChild ? undefined : type}
			size={sizes[size]}
			className={cn(variant === "ghost" && "m-0 box-border", className)}
		/>
	);
});

export default Button;
