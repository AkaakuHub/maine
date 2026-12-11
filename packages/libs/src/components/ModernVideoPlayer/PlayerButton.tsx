import { Button } from "@radix-ui/themes";
import type { ComponentPropsWithRef } from "react";
import { cn } from "../../libs/utils";

export function PlayerButton({
	className,
	...props
}: ComponentPropsWithRef<typeof Button>) {
	return (
		<Button
			type="button"
			variant="ghost"
			color="gray"
			className={cn(
				"m-0 box-border h-auto min-w-0 max-w-full bg-transparent p-0",
				className,
			)}
			{...props}
		/>
	);
}
