import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const RELATIVE_PATHS_WORK_FROM_FILE_URLS = "./";
const ONE_CLASSIC_SCRIPT_BECAUSE_FILE_URLS_BLOCK_MODULES = "iife";
const INLINE_EVERY_ASSET_BYTES = 100 * 1024 * 1024;

const isCssAsset = (chunk) =>
	chunk.type === "asset" && /\.css$/.test(chunk.fileName);

function inlineCssPlugin() {
	return {
		name: "inline-css",
		apply: "build",
		transformIndexHtml: {
			order: "post",
			handler(html, ctx) {
				const css = Object.values(ctx.bundle || {})
					.filter((chunk) => isCssAsset(chunk))
					.map((chunk) => chunk.source)
					.join("\n");
				return html
					.replaceAll(/<link[^>]+rel="stylesheet"[^>]*>/g, "")
					.replace("</head>", `<style>${css}</style></head>`);
			},
		},
	};
}

export default defineConfig({
	plugins: [react(), inlineCssPlugin()],
	base: RELATIVE_PATHS_WORK_FROM_FILE_URLS,
	server: { port: 5173 },
	build: {
		outDir: "dist",
		sourcemap: false,
		assetsDir: "assets",
		assetsInlineLimit: INLINE_EVERY_ASSET_BYTES,
		cssCodeSplit: false,
		rollupOptions: {
			output: {
				format: ONE_CLASSIC_SCRIPT_BECAUSE_FILE_URLS_BLOCK_MODULES,
				inlineDynamicImports: true,
				assetFileNames: "light-note.[ext]",
				entryFileNames: "light-note.js",
				chunkFileNames: "light-note.[ext]",
			},
		},
	},
});
