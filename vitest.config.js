import fs from "node:fs";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Тесты идут в настоящем браузере (Vitest browser mode + Playwright):
// IndexedDB, Blob, FileReader, DOMParser — настоящие, без jsdom/linkedom.
// Браузер: CHROMIUM_PATH, иначе Brave из snap, иначе Chromium самого Playwright
// (`npx playwright install chromium`).
const BRAVE = "/snap/brave/current/opt/brave.com/brave/brave";
const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync(BRAVE) ? BRAVE : undefined);

export default defineConfig({
	plugins: [react()],
	define: { "process.env.TIMING": "undefined" },
	resolve: { alias: { esquery: "esquery/dist/esquery.min.js" } },
	test: {
		include: ["tests/**/*.test.{js,jsx}"],
		browser: {
			enabled: true,
			provider: "playwright",
			headless: true,
			screenshotFailures: false,
			instances: [
				{ browser: "chromium", launch: { executablePath, args: ["--no-sandbox"] } },
			],
		},
		coverage: {
			provider: "v8",
			// Покрытые модули: хранение (этап 1), галерея/карусель/экспорт (этап 2).
			// Новые модули добавлять сюда вместе с тестами.
			include: [
				"src/state/storage.js",
				"src/state/savedProject.js",
				"scripts/styleRules.js",
				"scripts/eslintLocal.js",
				"src/state/departmentImages.js",
				"src/state/model.js",
				"src/state/departments.js",
				"src/state/meta.js",
				"src/editor/TeamSection.jsx",
				"src/doc/DocHeader.jsx",
				"src/editor/VideoSection.jsx",
				"src/doc/DocVideo.jsx",
				"src/editor/TableBlock.jsx",
				"src/doc/DocTable.jsx",
				"src/editor/DepartmentNotes.jsx",
				"src/editor/RiggingSetupSection.jsx",
				"src/editor/StaffSection.jsx",
				"src/editor/ImageListBlock.jsx",
				"src/doc/DocDepartmentNotes.jsx",
				"src/doc/DocRiggingSetup.jsx",
				"src/editor/DepartmentSetup.jsx",
				"src/doc/DocDepartmentSetup.jsx",
				"src/editor/SoundSection.jsx",
				"src/doc/DocSound.jsx",
				"src/doc/equipmentColumns.js",
				"src/doc/soundColumns.js",
				"src/editor/DepartmentEquipment.jsx",
				"src/doc/DocDepartmentEquipment.jsx",
				"src/doc/DocStaff.jsx",
				"src/doc/DocImageList.jsx",
				"src/state/idb.js",
				"src/utils/storageQuota.js",
				"src/utils/useSpaceWarning.js",
				"src/utils/files.js",
				"src/utils/projectFile.js",
				"src/utils/imageKey.js",
				"src/utils/useHtmlDrop.js",
				"src/utils/appearance.js",
				"src/utils/formatDate.js",
				"src/i18n/I18nProvider.jsx",
				"src/i18n/translate.js",
				"src/doc/DocHeader.jsx",
				"src/components/Menu.jsx",
				"src/components/Tabs.jsx",
				"src/components/ChoiceDialog.jsx",
				"src/Topbar.jsx",
				"src/utils/exportHtml.jsx",
				"src/components/FileDrop.jsx",
				"src/components/Lightbox.jsx",
				"src/doc/DocGallery.jsx",
				"src/doc/DocPlots.jsx",
				"src/doc/ZoomImage.jsx",
			],
			reporter: ["text", "html"],
			thresholds: { lines: 95, functions: 95, branches: 95, statements: 95 },
		},
	},
});
