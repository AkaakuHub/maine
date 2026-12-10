import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react-swc";
import { defineConfig, loadEnv, type UserConfig } from "vite-plus";

const frontendDirectory = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ mode }): UserConfig => {
	const { NEXT_PUBLIC_API_URL: apiUrl } = loadEnv(
		mode,
		frontendDirectory,
		"NEXT_PUBLIC_",
	);
	return {
		plugins: [
			react(),
			tailwindcss(),
			basicSsl(),
			{
				name: "maine-api-url",
				apply: "build",
				buildStart() {
					if (!apiUrl || URL.parse(apiUrl)?.protocol !== "https:") {
						this.error(
							"NEXT_PUBLIC_API_URL must be an HTTPS URL for production builds.",
						);
					}
				},
			},
		],
		resolve: { tsconfigPaths: true },
		define: {
			"process.env.NEXT_PUBLIC_API_URL": JSON.stringify(
				apiUrl?.replace(/\/+$/, "") ?? "https://localhost:3001",
			),
		},
		server: { port: 3000, strictPort: true },
		preview: { port: 3000, strictPort: true },
	};
});
