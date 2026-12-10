import { Root, Thumb } from "@radix-ui/react-switch";
import type { ComponentProps } from "react";
import { cn } from "../../libs/utils";

export function Switch({ className, ...props }: ComponentProps<typeof Root>) {
	return (
		<Root
			{...props}
			className={cn(
				"relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-border bg-surface-variant transition-colors data-[state=checked]:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50",
				className,
			)}
		>
			<Thumb className="pointer-events-none block size-4 translate-x-1 rounded-full bg-text shadow transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:bg-text-inverse" />
		</Root>
	);
}
