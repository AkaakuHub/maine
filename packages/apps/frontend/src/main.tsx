import "./app/globals.css";
import {
	LoadingState,
	NavigationRefreshProvider,
	ThemeProvider,
} from "@maine/libs";
import { createRoot } from "react-dom/client";
import {
	createBrowserRouter,
	Outlet,
	RouterProvider,
	ScrollRestoration,
} from "react-router";
import HomePage from "./app/page";

function Layout() {
	return (
		<ThemeProvider>
			<NavigationRefreshProvider>
				<Outlet />
				<ScrollRestoration />
			</NavigationRefreshProvider>
		</ThemeProvider>
	);
}

const router = createBrowserRouter([
	{
		Component: Layout,
		HydrateFallback: LoadingState,
		children: [
			{ index: true, Component: HomePage },
			{
				path: "login",
				lazy: {
					Component: async () => (await import("./app/login/page")).default,
				},
			},
			{
				path: "account",
				lazy: {
					Component: async () => (await import("./app/account/page")).default,
				},
			},
			{
				path: "scan",
				lazy: {
					Component: async () => (await import("./app/scan/page")).default,
				},
			},
			{
				path: "play/:id",
				lazy: {
					Component: async () => (await import("./app/play/[id]/page")).default,
				},
			},
			{
				path: "admin/permissions",
				lazy: {
					Component: async () =>
						(await import("./app/admin/permissions/page")).default,
				},
			},
			{
				path: "*",
				lazy: {
					Component: async () => (await import("./app/not-found")).default,
				},
			},
		],
	},
]);

const root = document.getElementById("root");
if (!root) {
	throw new Error("Missing application root");
}
createRoot(root).render(<RouterProvider router={router} />);
