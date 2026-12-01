// =====================================================================
// UTILS · ЭКСПОРТ ДОКУМЕНТА В STANDALONE HTML
// =====================================================================

import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_LOCALE, I18nProvider } from "../i18n/I18nProvider.jsx";
import { DocumentView } from "../doc/DocumentView.jsx";
import { escapeHtml } from "./files.js";
import { makeTranslator } from "../i18n/translate.js";
import { EXPORT_RUNTIME_JS } from "./exportScript.js";
import { renderProjectData } from "./projectFile.js";
import { PREFERENCES, THEMES } from "./appearance.js";

// Достаём CSS, который сейчас в документе (включая токены).
// Используем document.styleSheets — сработает только если приложение
// уже загрузилось. На случай если CSS ещё не прогрузился — fallback
// на window.__INJECTED_CSS__, который main.jsx заполняет.
function getTokensCSS() {
	if (
		typeof globalThis.__INJECTED_CSS__ === "string" &&
		globalThis.__INJECTED_CSS__.length > 0
	) {
		return globalThis.__INJECTED_CSS__;
	}
	// fallback: парсим <style> + <link rel="stylesheet">
	let css = "";
	for (const sheet of document.styleSheets) {
		try {
			for (const rule of sheet.cssRules) {
				css += `${rule.cssText}\n`;
			}
		} catch {
			// cross-origin sheet — пропускаем
		}
	}
	return css;
}

const DEFAULTS = { locale: DEFAULT_LOCALE, font: "sans" };
const knownTheme = (theme) =>
	(THEMES.includes(theme) ? theme : PREFERENCES.theme.fallback);

export async function exportDocument(project, options) {
	if (!project) { return; }
	const blob = new Blob([await renderExportHTML(project, options)], { type: "text/html;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download =
		`${(project.meta.showName || "light-note").replaceAll(
			/[^\wа-яА-ЯёЁ0-9_-]+/gi,
			"_",
		)}.html`;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Полный standalone HTML документа (строка). Отдельно от exportDocument — для тестов.
// Внутри — данные проекта, чтобы файл можно было снова открыть (utils/projectFile.js).
export async function renderExportHTML(project, options) {
	const { locale, font, theme } = { ...DEFAULTS, ...options };
	const body = renderToStaticMarkup(
		<I18nProvider initialLocale={locale}>
			<DocumentView project={project} />
		</I18nProvider>,
	);
	return buildExportHTML({
		body, project, locale, font, theme: knownTheme(theme),
		projectData: await renderProjectData(project, body),
	});
}

function buildExportHTML({
	body, project, locale, font, theme, projectData,
}) {
	const { tn } = makeTranslator(locale);
	const title = tn("export.title", project.meta.showName || "Light Note");
	return `<!doctype html>
<html lang="${locale}" data-theme="${theme}" data-font="${font}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Light Note">
<title>${escapeHtml(title)}</title>
<style>
${getTokensCSS()}
body { padding: 0; background: var(--c-surface); }
</style>
</head>
<body>
${body}
${projectData}
<script>${EXPORT_RUNTIME_JS}</script>
</body>
</html>`;
}
