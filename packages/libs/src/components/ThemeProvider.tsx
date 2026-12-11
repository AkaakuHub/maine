import { Theme } from "@radix-ui/themes";
import { createContext, useContext, type ReactNode } from "react";
import { useTheme } from "../hooks/useTheme";
import type { UseThemeReturn } from "../types/theme";

const AppThemeContext = createContext<UseThemeReturn | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
	const theme = useTheme();

	return (
		<AppThemeContext.Provider value={theme}>
			<Theme
				appearance={theme.resolvedTheme}
				accentColor="red"
				grayColor="slate"
				panelBackground="solid"
				radius="medium"
				hasBackground={false}
			>
				{children}
			</Theme>
		</AppThemeContext.Provider>
	);
}

export function useAppTheme() {
	const theme = useContext(AppThemeContext);
	if (!theme) throw new Error("ThemeProvider is missing");
	return theme;
}
