import { DropdownMenu as RadixDropdownMenu } from "@radix-ui/themes";
import type { ComponentProps } from "react";

function Root(
	props: Omit<ComponentProps<typeof RadixDropdownMenu.Root>, "modal">,
) {
	return <RadixDropdownMenu.Root {...props} modal={false} />;
}

export const DropdownMenu = { ...RadixDropdownMenu, Root };
