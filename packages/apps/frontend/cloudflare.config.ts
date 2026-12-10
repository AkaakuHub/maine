import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "maine-frontend",
		compatibilityDate: "2026-02-11",
		workersDev: false,
		previewUrls: false,
		assets: {
			notFoundHandling: "single-page-application",
		},
	},
});
