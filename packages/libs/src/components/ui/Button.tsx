import { Loader2 } from "lucide-react";
import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: "primary" | "secondary" | "danger" | "ghost";
	size?: "sm" | "md" | "lg";
	loading?: boolean;
	children: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
	(
		{
			variant = "primary",
			size = "md",
			loading = false,
			disabled,
			children,
			className = "",
			...props
		},
		ref,
	) => {
		const baseClasses =
			"inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-surface disabled:opacity-50 disabled:cursor-not-allowed";

		const variantClasses = {
			primary:
				"bg-primary text-text-inverse hover:bg-primary/90 focus:ring-border-focus",
			secondary:
				"border border-border bg-surface text-text hover:bg-surface-hover focus:ring-border-focus",
			danger:
				"border border-error/40 bg-error-bg text-text hover:border-error focus:ring-error",
			ghost:
				"text-text-secondary hover:bg-surface-hover hover:text-text focus:ring-border-focus",
		};

		const sizeClasses = {
			sm: "px-3 py-1.5 text-sm",
			md: "px-4 py-2 text-sm",
			lg: "px-6 py-3 text-base",
		};

		const combinedClasses = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

		return (
			<button
				ref={ref}
				disabled={disabled || loading}
				className={combinedClasses}
				{...props}
			>
				{loading && (
					<Loader2
						aria-hidden="true"
						className="-ml-1 mr-2 size-4 animate-spin"
					/>
				)}
				{children}
			</button>
		);
	},
);

Button.displayName = "Button";

export default Button;
