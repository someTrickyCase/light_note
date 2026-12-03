import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/styles/index.css";
import indexHtml from "../index.html?raw";
import {
	FONTS,
	PREFERENCES,
	THEMES,
	apply,
	applySaved,
	readSaved,
	useAppearance,
} from "../src/utils/appearance.js";
import { Topbar } from "../src/Topbar.jsx";
import { DEFAULT_LOCALE, I18nProvider } from "../src/i18n/I18nProvider.jsx";
import { SUPPORTED_LOCALES } from "../src/i18n/dict.js";
import { ProjectProvider } from "../src/state/ProjectProvider.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { renderExportHTML } from "../src/utils/exportHtml.jsx";
import { makeTranslator } from "../src/i18n/translate.js";
import { patch } from "./helpers.js";
import {
	chooseInMenu, confirmOutput, render, run, settle, waitFor,
} from "./react.jsx";

const { t } = makeTranslator("ru");
const root = document.documentElement;
const THEME_KEY = PREFERENCES.theme.key;
const FONT_KEY = PREFERENCES.font.key;
const LOCALE_KEY = "tld.locale.v1";
const MENU_TEXT_WITHOUT_ICONS =
	/^[\s\w\u0410-\u042F\u0430-\u044F\u0401\u0451.\u2026/]+$/;
const LATIN_SAMPLE = "Light";
const CYRILLIC_SAMPLE = "\u0421\u0432\u0435\u0442";

function reset() {
	localStorage.removeItem(THEME_KEY);
	localStorage.removeItem(FONT_KEY);
	delete root.dataset.theme;
	delete root.dataset.font;
}
beforeEach(reset);
afterEach(() => {
	vi.restoreAllMocks();
	reset();
});

describe("saved appearance", () => {
	it("defaults: graphite, sans", () => {
		expect(THEMES[0]).toBe("graphite");
		expect(readSaved("theme")).toBe("graphite");
		expect(readSaved("font")).toBe("sans");
	});

	it("a saved choice wins; garbage falls back to the default", () => {
		for (const theme of THEMES) {
			localStorage.setItem(THEME_KEY, theme);
			expect(readSaved("theme")).toBe(theme);
		}
		localStorage.setItem(FONT_KEY, "serif");
		expect(readSaved("font")).toBe("serif");
		localStorage.setItem(THEME_KEY, "purple");
		localStorage.setItem(FONT_KEY, "comic");
		expect([readSaved("theme"), readSaved("font")])
			.toEqual(["graphite", "sans"]);
	});

	it("the old 'dark' (one dark theme) becomes graphite; "
		+ "old 'light' stays light", () => {
		localStorage.setItem(THEME_KEY, "dark");
		expect(readSaved("theme")).toBe("graphite");
		localStorage.setItem(THEME_KEY, "light");
		expect(readSaved("theme")).toBe("light");
	});

	it("localStorage unavailable (private mode) gives defaults, no crash",
		() => {
		patch(Storage.prototype, "getItem", () => () => {
			throw new DOMException("denied", "SecurityError");
		});
		expect([readSaved("theme"), readSaved("font")])
			.toEqual(["graphite", "sans"]);
	});

	it("apply / applySaved set <html data-theme data-font>", () => {
		apply("theme", "paper");
		apply("font", "serif");
		expect([root.dataset.theme, root.dataset.font])
			.toEqual(["paper", "serif"]);
		localStorage.setItem(THEME_KEY, "midnight");
		applySaved();
		expect([root.dataset.theme, root.dataset.font])
			.toEqual(["midnight", "sans"]);
	});
});

describe("useAppearance", () => {
	let api;
	function Probe() {
		api = useAppearance();
		return null;
	}

	it("starts from saved values and does NOT write defaults on load "
		+ "(no choice made means the default is followed)", () => {
		localStorage.setItem(FONT_KEY, "serif");
		render(<Probe />);
		expect([api.theme, api.font]).toEqual(["graphite", "serif"]);
		expect(localStorage.getItem(THEME_KEY)).toBeNull();
	});

	it("setTheme / setFont apply to <html> and remember", async () => {
		render(<Probe />);
		await run(() => api.setTheme("tungsten"));
		await run(() => api.setFont("serif"));
		expect([api.theme, api.font]).toEqual(["tungsten", "serif"]);
		expect([root.dataset.theme, root.dataset.font])
			.toEqual(["tungsten", "serif"]);
		expect([
			localStorage.getItem(THEME_KEY),
			localStorage.getItem(FONT_KEY),
		]).toEqual(["tungsten", "serif"]);
	});

	it("still switches when localStorage refuses to save", async () => {
		patch(Storage.prototype, "setItem", () => () => {
			throw new DOMException("full", "QuotaExceededError");
		});
		render(<Probe />);
		await run(() => api.setTheme("light"));
		expect([api.theme, root.dataset.theme]).toEqual(["light", "light"]);
	});
});

describe("theme and font in the header menu", () => {
	it("choices show what is selected, switch live and keep the menu open; "
		+ "items hold only dictionary text, no icons", async () => {
		vi.spyOn(storage, "load").mockResolvedValue(emptyProject());
		vi.spyOn(storage, "save").mockImplementation(() => {});
		const { container } = render(
			<I18nProvider initialLocale="ru">
				<ProjectProvider><Topbar /></ProjectProvider>
			</I18nProvider>,
		);
		await settle();
		await run(() => container.querySelector(".menu__button").click());
		const parent = (label) => [
			...container.querySelectorAll("[aria-haspopup=menu]"),
		].find((item) => item.textContent === label);
		const checked = async (group) => {
			await run(() => parent(group).click());
			return [...container.querySelectorAll(
				".menu__flyout [aria-checked=true].is-checked",
			)].map((item) => item.textContent);
		};
		expect(await checked(t("menu.theme")))
			.toEqual([t("appearance.theme.graphite")]);
		expect(await checked(t("menu.font")))
			.toEqual([t("appearance.font.sans")]);
		await chooseInMenu(
			container, t("menu.theme"), t("appearance.theme.midnight"),
		);
		await chooseInMenu(container, t("menu.font"), t("appearance.font.serif"));
		expect(
			container.querySelector(".menu__flyout [aria-checked=true]")
				.textContent,
		).toBe(t("appearance.font.serif"));
		expect(await checked(t("menu.theme")))
			.toEqual([t("appearance.theme.midnight")]);
		expect([root.dataset.theme, root.dataset.font])
			.toEqual(["midnight", "serif"]);
		expect(container.querySelector("[role=menu]")).not.toBeNull();
		for (const item of container.querySelectorAll(".menu__item")) {
			expect(item.textContent).toMatch(MENU_TEXT_WITHOUT_ICONS);
		}
	});

	it("a download opens in the theme the app shows", async () => {
		vi.spyOn(storage, "load").mockResolvedValue(emptyProject());
		vi.spyOn(storage, "save").mockImplementation(() => {});
		const pages = [];
		vi.spyOn(HTMLAnchorElement.prototype, "click")
			.mockImplementation(function download() {
				pages.push(fetch(this.href).then((response) => response.text()));
			});
		const { container } = render(
			<I18nProvider initialLocale="ru">
				<ProjectProvider><Topbar /></ProjectProvider>
			</I18nProvider>,
		);
		await settle();
		await run(() => container.querySelector(".menu__button").click());
		await chooseInMenu(
			container, t("menu.theme"), t("appearance.theme.midnight"),
		);
		await chooseInMenu(container, t("menu.exportGroup"), t("menu.export"));
		await confirmOutput(container, t("output.export"));
		await waitFor(() => expect(pages).toHaveLength(1));
		expect(await pages[0]).toMatch(/<html[^>]*data-theme="midnight"/);
	});
});

describe("CSS: what themes and fonts change", () => {
	const token = (name) =>
		getComputedStyle(root).getPropertyValue(name).trim();
	const sharedFontTokens = () => ({
		display: token("--ff-display"),
		title: token("--ff-title"),
		mono: token("--ff-mono"),
	});

	it("every theme is distinct; 'light' is the base :root", () => {
		const pages = THEMES.map((theme) => {
			apply("theme", theme);
			return token("--c-page");
		});
		expect(new Set(pages).size).toBe(THEMES.length);
		delete root.dataset.theme;
		expect(token("--c-page")).toBe(pages[THEMES.indexOf("light")]);
	});

	it("dark themes switch native controls to dark; light ones don't", () => {
		const dark = {
			graphite: true, midnight: true, tungsten: true,
			light: false, paper: false,
		};
		for (const theme of THEMES) {
			apply("theme", theme);
			expect(getComputedStyle(root).colorScheme === "dark")
				.toBe(dark[theme]);
		}
	});

	it("fonts: Arimo text, Oswald headings, Yeseva One title; "
		+ "serif swaps only the text", () => {
		const before = sharedFontTokens();
		expect(token("--ff-text")).toMatch(/^"Arimo"/);
		expect(before.display).toMatch(/^"Oswald"/);
		expect(before.title).toMatch(/^"Yeseva One"/);
		apply("font", "serif");
		expect(token("--ff-text")).toMatch(/^"Old Standard TT".*serif$/);
		expect(sharedFontTokens()).toEqual(before);
	});

	it("the show title uses Yeseva One in one real weight (no fake bold)",
		() => {
		const title = document.createElement("h1");
		title.className = "doc__title";
		document.body.append(title);
		expect(getComputedStyle(title).fontFamily).toMatch(/^"Yeseva One"/);
		expect(getComputedStyle(title).fontWeight).toBe("400");
		title.remove();
	});

	it("all four fonts are built in: they load without the network, "
		+ "latin and cyrillic files alike", async () => {
		const families = ["Arimo", "Oswald", "Old Standard TT", "Yeseva One"];
		const checks = families.flatMap((family) =>
			[LATIN_SAMPLE, CYRILLIC_SAMPLE].map(async (text) => {
				const faces = await document.fonts.load(`16px "${family}"`, text);
				return [`${family}: ${text}`, faces.length > 0];
			}));
		const missing = (await Promise.all(checks))
			.filter(([, loaded]) => !loaded)
			.map(([name]) => name);
		expect(missing).toEqual([]);
		const bold = await document.fonts.load(
			'700 16px "Old Standard TT"', CYRILLIC_SAMPLE,
		);
		expect(bold.map((face) => face.weight)).toEqual(["700"]);
	});

	it("theme rules live inside @media screen (print is light); "
		+ "the font rule doesn't (print follows it)", () => {
		const rules = [...document.styleSheets]
			.flatMap((sheet) => [...sheet.cssRules]);
		const flat = rules.flatMap((rule) => (rule instanceof CSSMediaRule
			? [...rule.cssRules]
				.map((inner) => ({ inner, media: rule.media.mediaText }))
			: [{ inner: rule, media: "" }]));
		const media = (pattern) => flat
			.filter(({ inner }) => pattern.test(inner.selectorText ?? ""))
			.map((rule) => rule.media);
		expect(media(/data-theme=/).length).toBeGreaterThanOrEqual(4);
		expect(new Set(media(/data-theme=/))).toEqual(new Set(["screen"]));
		expect(media(/data-font=/)).toEqual([""]);
	});

	async function showInIframe(html) {
		const iframe = document.createElement("iframe");
		document.body.append(iframe);
		await new Promise((resolve) => {
			iframe.addEventListener("load", resolve, { once: true });
			iframe.srcdoc = html;
		});
		const body = getComputedStyle(iframe.contentDocument.body);
		const result = { background: body.backgroundColor, font: body.fontFamily };
		iframe.remove();
		return result;
	}

	function surfaceOf(theme) {
		apply("theme", theme);
		const probe = document.createElement("i");
		probe.style.backgroundColor = "var(--c-surface)";
		document.body.append(probe);
		const color = getComputedStyle(probe).backgroundColor;
		probe.remove();
		return color;
	}

	it.each(THEMES)("the export opens in the %s theme the app shows",
		async (theme) => {
		const html = await renderExportHTML(emptyProject(), { theme });
		expect(html).toMatch(new RegExp(`<html[^>]*data-theme="${theme}"`));
		expect((await showInIframe(html)).background).toBe(surfaceOf(theme));
	});

	it("an unknown theme falls back to the default one", async () => {
		const html = await renderExportHTML(
			emptyProject(), { theme: "\"><b>x" },
		);
		expect(html).toMatch(/<html[^>]*data-theme="graphite"/);
		expect(html).not.toContain("<b>x");
	});

	it("the export uses the chosen font", async () => {
		const sans = await renderExportHTML(emptyProject());
		expect(sans).toMatch(/<html[^>]*data-font="sans"/);
		expect((await showInIframe(sans)).font).toMatch(/^"?Arimo/);
		const serif = await renderExportHTML(emptyProject(), { font: "serif" });
		expect(serif).toMatch(/<html[^>]*data-font="serif"/);
		expect((await showInIframe(serif)).font).toMatch(/^"Old Standard TT"/);
	});
});

describe("contrast of token pairs (WCAG)", () => {
	function tokenColorAsRgb(name) {
		const probe = document.createElement("i");
		probe.style.color = `var(${name})`;
		document.body.append(probe);
		const [r, g, b] = getComputedStyle(probe).color
			.match(/[\d.]+/g)
			.map(Number);
		probe.remove();
		return [r, g, b];
	}
	const luminance = (channels) => {
		const [r, g, b] = channels.map((value) => {
			const c = value / 255;
			return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
		});
		return (0.2126 * r) + (0.7152 * g) + (0.0722 * b);
	};
	const ratio = (fg, bg) => {
		const [a, b] = [
			luminance(tokenColorAsRgb(fg)),
			luminance(tokenColorAsRgb(bg)),
		].toSorted((x, y) => y - x);
		return (a + 0.05) / (b + 0.05);
	};
	const NORMAL_TEXT = 4.5;
	const HINTS_LARGE_TEXT_AND_ICONS = 3;
	const TEXT_BACKGROUND_MINIMUM = [
		["--c-ink", "--c-surface", NORMAL_TEXT],
		["--c-ink", "--c-page", NORMAL_TEXT],
		["--c-ink-2", "--c-surface", NORMAL_TEXT],
		["--c-soft", "--c-surface", HINTS_LARGE_TEXT_AND_ICONS],
		["--c-on-accent", "--c-accent", NORMAL_TEXT],
		["--c-on-strong", "--c-strong", NORMAL_TEXT],
		["--c-green-ink", "--c-green-bg", NORMAL_TEXT],
		["--c-amber-ink", "--c-amber-bg", NORMAL_TEXT],
		["--c-err-ink", "--c-err-bg", NORMAL_TEXT],
		["--c-info-ink", "--c-info-bg", NORMAL_TEXT],
		["--c-err", "--c-surface", NORMAL_TEXT],
		["--c-accent", "--c-surface", HINTS_LARGE_TEXT_AND_ICONS],
		["--c-chrome-strong", "--c-chrome", NORMAL_TEXT],
		["--c-chrome-meta", "--c-chrome", NORMAL_TEXT],
	];
	const OLD_WEAK_PAIRS_LISTED_IN_KNOWN_ISSUES = {
		light: [
			"--c-on-accent on --c-accent",
			"--c-accent on --c-surface",
		],
	};

	for (const theme of THEMES) {
		it(`${theme}: text tokens are readable on their backgrounds`, () => {
			apply("theme", theme);
			const failing = TEXT_BACKGROUND_MINIMUM
				.filter(([fg, bg, min]) => ratio(fg, bg) < min)
				.map(([fg, bg]) => `${fg} on ${bg}`);
			expect(failing)
				.toEqual(OLD_WEAK_PAIRS_LISTED_IN_KNOWN_ISSUES[theme] ?? []);
		});
	}
});

describe("index.html head script (no flash)", () => {
	const script = /<script>([\s\S]*?)<\/script>/.exec(indexHtml)[1];
	function runHeadScript(fakeGetItem) {
		const fakeRoot = { dataset: {} };
		const headScript = new Function("localStorage", "document", script);
		headScript({ getItem: fakeGetItem }, { documentElement: fakeRoot });
		return { ...fakeRoot.dataset, lang: fakeRoot.lang };
	}
	const DEFAULTS = { theme: "graphite", font: "sans", lang: "ru" };
	const saved = (values) => (key) => values[key] ?? null;
	const listed = (values) => JSON.stringify(values).replaceAll(",", ", ");

	it("knows the same keys, lists and defaults as utils/appearance.js "
		+ "and i18n/dict.js", () => {
		expect(script).toContain(`var themes = ${listed(THEMES)};`);
		expect(script).toContain(`"${THEME_KEY}", themes, "graphite"`);
		expect(script).toContain(`"${FONT_KEY}", ${listed(FONTS)}, "sans"`);
		expect(script).toContain(
			`"${LOCALE_KEY}", ${listed(SUPPORTED_LOCALES)}, "${DEFAULT_LOCALE}"`,
		);
		expect(runHeadScript(() => null)).toEqual(DEFAULTS);
		for (const theme of THEMES) {
			const choice = saved({
				[THEME_KEY]: theme, [FONT_KEY]: "serif", [LOCALE_KEY]: "en",
			});
			expect(runHeadScript(choice))
				.toEqual({ theme, font: "serif", lang: "en" });
		}
		expect(runHeadScript(saved({ [THEME_KEY]: "dark" })).theme)
			.toBe("graphite");
		const garbage = saved({
			[THEME_KEY]: "garbage", [FONT_KEY]: "comic", [LOCALE_KEY]: "fr",
		});
		expect(runHeadScript(garbage)).toEqual(DEFAULTS);
		expect(runHeadScript(() => { throw new Error("denied"); }))
			.toEqual(DEFAULTS);
	});
});
