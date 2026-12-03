import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_LOCALE, I18nProvider } from "../i18n/I18nProvider.jsx";
import { DocumentView } from "../doc/DocumentView.jsx";
import { escapeHtml } from "./files.js";
import { makeTranslator } from "../i18n/translate.js";
import { EXPORT_RUNTIME_JS } from "./exportScript.js";
import { renderProjectData } from "./projectFile.js";
import { PREFERENCES, THEMES } from "./appearance.js";
import { DEPARTMENTS } from "../state/model.js";

const hasInjectedCSS = () =>
	typeof globalThis.__INJECTED_CSS__ === "string"
	&& globalThis.__INJECTED_CSS__.length > 0;

function rulesOf(sheet) {
	try {
		return [...sheet.cssRules].map((rule) => `${rule.cssText}\n`).join("");
	} catch {
		return "";
	}
}

const stylesFromSheets = () =>
	[...document.styleSheets].map((sheet) => rulesOf(sheet)).join("");

const getTokensCSS = () => (hasInjectedCSS()
	? globalThis.__INJECTED_CSS__
	: stylesFromSheets());

const DEFAULTS = { locale: DEFAULT_LOCALE, font: "sans" };

const withOnly = (project, departments) => (departments
	? {
		...project,
		departmentsOff: DEPARTMENTS.filter((id) =>
			project.departmentsOff.includes(id) || !departments.includes(id)),
	}
	: project);
const knownTheme = (theme) =>
	(THEMES.includes(theme) ? theme : PREFERENCES.theme.fallback);

const NOT_IN_FILE_NAME = /[^\w\u0410-\u044F\u0401\u0451-]+/gi;
const REVOKE_DELAY_MS = 1000;

const fileNameOf = (project) =>
	`${(project.meta.showName || "light-note")
		.replaceAll(NOT_IN_FILE_NAME, "_")}.html`;

export async function exportDocument(project, options) {
	if (!project) { return; }
	const html = await renderExportHTML(project, options);
	const blob = new Blob([html], { type: "text/html;charset=utf-8" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = fileNameOf(project);
	document.body.append(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}

export async function renderExportHTML(project, options) {
	const {
		locale, font, theme, departments,
	} = { ...DEFAULTS, ...options };
	const body = renderToStaticMarkup(
		<I18nProvider initialLocale={locale}>
			<DocumentView project={withOnly(project, departments)} />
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
