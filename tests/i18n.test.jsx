import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { DICT, LOCALE_NAMES, SUPPORTED_LOCALES } from "../src/i18n/dict.js";
import {
	DEFAULT_LOCALE,
	readSavedLocale,
	useT,
} from "../src/i18n/I18nProvider.jsx";
import { makeTranslator } from "../src/i18n/translate.js";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { renderExportHTML } from "../src/utils/exportHtml.jsx";
import { DATA_ELEMENT_ID } from "../src/utils/projectFile.js";
import { formatDate } from "../src/utils/formatDate.js";
import { dismissToast, getToastQueue } from "../src/utils/toast.js";
import { makePng, patch } from "./helpers.js";
import { chooseInMenu, render, run, settle } from "./react.jsx";

const KEY = "tld.locale.v1";
const CYRILLIC = /[\u0410-\u042F\u0430-\u044F\u0401\u0451]/;
const KEYS = Object.keys(DICT.ru);
const GB = 1024 ** 3;
const STORAGE_ALMOST_FULL = { usedBytes: 99.5 * GB, quotaBytes: 100 * GB };
const MIDDLE_DOT = String.fromCodePoint(0xB7);

const RU_MENU = "\u041C\u0435\u043D\u044E";
const RU_LANGUAGE_NAME = "\u0420\u0443\u0441\u0441\u043A\u0438\u0439";
const RU_STORAGE_RUNNING_OUT =
	"\u041C\u0435\u0441\u0442\u043E \u0432 "
	+ "\u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435 "
	+ "\u0437\u0430\u043A\u0430\u043D\u0447"
	+ "\u0438\u0432\u0430\u0435\u0442\u0441\u044F";
const RU_CHRISTMAS_2026 =
	"25 \u0434\u0435\u043A\u0430\u0431\u0440\u044F 2026 \u0433.";
const RU_IN_SPRING = "\u0432\u0435\u0441\u043D\u043E\u0439";

beforeEach(() => localStorage.removeItem(KEY));
afterEach(() => {
	vi.restoreAllMocks();
	localStorage.removeItem(KEY);
	document.documentElement.lang = "ru";
	for (const toast of getToastQueue()) { dismissToast(toast.id); }
});

const SAMPLE_COUNT_AND_TEXT = [[1, "X"], [2, "X"]];
const dictValueAsText = (value) => (typeof value === "function"
	? SAMPLE_COUNT_AND_TEXT.map((sample) => value(...sample)).join(" | ")
	: value);

async function inTurn(items, step) {
	if (items.length === 0) { return; }
	await step(items[0]);
	await inTurn(items.slice(1), step);
}

describe("dictionary", () => {
	it("Russian is the default and the first language", () => {
		expect(DEFAULT_LOCALE).toBe("ru");
		expect(SUPPORTED_LOCALES).toEqual(["ru", "en"]);
	});

	it("every language has exactly the Russian keys, of the same kind "
		+ "(text, or a function with the same arguments)", () => {
		for (const locale of SUPPORTED_LOCALES) {
			const dict = DICT[locale];
			expect(Object.keys(dict).toSorted(), locale).toEqual(KEYS.toSorted());
			for (const key of KEYS) {
				const shape = (value) => (typeof value === "function"
					? `function/${value.length}`
					: typeof value);
				expect(shape(dict[key]), `${locale}: ${key}`)
					.toBe(shape(DICT.ru[key]));
			}
		}
	});

	it("each language has its own name, written in that language", () => {
		expect(LOCALE_NAMES).toEqual({ ru: RU_LANGUAGE_NAME, en: "English" });
	});

	it("English has no Russian left in it", () => {
		const leftovers = KEYS.filter(
			(key) => CYRILLIC.test(dictValueAsText(DICT.en[key])),
		);
		expect(leftovers).toEqual([]);
	});

	it("English counts: one and many", () => {
		const { tn } = makeTranslator("en");
		expect([tn("gallery.count", 1), tn("gallery.count", 3)])
			.toEqual(["1 photo", "3 photos"]);
		expect([tn("fixtures.total", 1), tn("fixtures.total", 12)])
			.toEqual(["Total: 1 unit", "Total: 12 units"]);
		expect([tn("staff.total", 1), tn("staff.total", 4)])
			.toEqual(["Total: 1 person", "Total: 4 people"]);
		expect([tn("cues.import.ok", 1), tn("cues.import.ok", 40)]).toEqual([
			"Imported 1 cue from MA2 XML",
			"Imported 40 cues from MA2 XML",
		]);
	});
});

describe("translator fallbacks", () => {
	it("an unknown language reads Russian; "
		+ "a missing key shows itself (a visible 'not translated')", () => {
		const { t, tn } = makeTranslator("fr");
		expect(t("menu.main")).toBe(RU_MENU);
		expect(t("no.such.key")).toBe("no.such.key");
		expect(tn("no.such.key", 1)).toBe("no.such.key");
	});

	it("useT outside the provider: Russian and a harmless setLocale",
		async () => {
		let api;
		function Probe() {
			api = useT();
			return null;
		}
		render(<Probe />);
		expect([api.locale, api.t("menu.main")]).toEqual(["ru", RU_MENU]);
		await run(() => api.setLocale("en"));
		expect(api.locale).toBe("ru");
	});
});

describe("saved language", () => {
	it("default Russian; a saved known language wins; "
		+ "anything else gives Russian", () => {
		expect(readSavedLocale()).toBe("ru");
		localStorage.setItem(KEY, "en");
		expect(readSavedLocale()).toBe("en");
		localStorage.setItem(KEY, "fr");
		expect(readSavedLocale()).toBe("ru");
	});

	it("localStorage unavailable gives Russian, no crash", () => {
		patch(Storage.prototype, "getItem", () => () => {
			throw new DOMException("denied", "SecurityError");
		});
		expect(readSavedLocale()).toBe("ru");
	});
});

describe("formatDate", () => {
	it("an input date reads like a date, in the document's language, "
		+ "with no time-zone shift of a day", () => {
		expect(formatDate("2026-12-25", "ru")).toBe(RU_CHRISTMAS_2026);
		expect(formatDate("2026-12-25", "en")).toBe("December 25, 2026");
		expect(formatDate("2026-01-01", "en")).toBe("January 1, 2026");
	});

	it("anything that isn't a real yyyy-mm-dd stays as typed", () => {
		const notDates = [
			"2026-02-31", "2026-13-01", RU_IN_SPRING, "25.12.2026", "",
		];
		for (const value of notDates) {
			expect(formatDate(value, "en")).toBe(value);
		}
	});
});

const latinOnlyProject = () => ({
	...emptyProject(),
	meta: {
		...emptyProject().meta,
		showName: "Nutcracker",
		city: "London",
		venue: "Globe",
		date: "2026-12-25",
		runtime: "1:45",
		team: [{ id: "t1", role: "Director", name: "Ann" }],
		console: "grandMA2",
	},
	times: {
		installation: "4 h",
		focus: "2 h",
		staff: [
			{ id: "s1", role: "Followspot", name: "", phone: "", qty: 2 },
		],
	},
	photos: [{
		id: "p1", src: makePng(40, 30), tag: "Aura", caption: "back",
		order: 0, width: 40, height: 30,
	}],
	fixtures: [{ id: "f1", name: "Source Four", qty: "12", note: "FOH" }],
	cues: [{
		id: "c1", num: "1", name: "Opening", info: "", cmd: "Go", fade: "3",
		trigger: "Go",
	}],
	commentary: "Notes",
});

describe("switching the language in the app", () => {
	async function mountAppWithStorageRunningOut() {
		vi.spyOn(storage, "load").mockResolvedValue(latinOnlyProject());
		vi.spyOn(storage, "save").mockImplementation(() => {});
		vi.spyOn(storage, "estimate").mockResolvedValue(STORAGE_ALMOST_FULL);
		const view = render(<App />);
		await settle();
		const languageMenu = () =>
			DICT[document.documentElement.lang]["menu.language"];
		const pick = (name) =>
			chooseInMenu(view.container, languageMenu(), name);
		return { ...view, pick };
	}
	const ASSISTIVE_ATTRIBUTES = ["placeholder", "aria-label", "title", "alt"];
	const visibleAndAssistiveText = (root) => [
		root.textContent,
		...[...root.querySelectorAll("[placeholder], [aria-label], [title], [alt]")]
			.flatMap((element) => ASSISTIVE_ATTRIBUTES
				.map((name) => element.getAttribute(name) ?? "")),
	];
	const menuLabel = (container) =>
		container.querySelector(".menu__button").getAttribute("aria-label");
	const bylineText = (container) =>
		container.querySelector(".doc__byline").textContent;
	const checkedMenuItems = (container) => [
		...container.querySelectorAll("[role=menuitemradio][aria-checked=true]"),
	].map((item) => item.textContent);

	it("starts in Russian; English changes everything, the page language "
		+ "and title; it is remembered", async () => {
		const { container, pick } = await mountAppWithStorageRunningOut();
		expect(menuLabel(container)).toBe(DICT.ru["menu.main"]);
		expect(container.textContent).toContain(RU_STORAGE_RUNNING_OUT);
		expect(localStorage.getItem(KEY)).toBeNull();
		expect(bylineText(container)).toContain(RU_CHRISTMAS_2026);

		await pick("English");
		expect(menuLabel(container)).toBe("Menu");
		expect(checkedMenuItems(container)).toContain("English");
		expect(document.documentElement.lang).toBe("en");
		expect(document.title).toBe(DICT.en["app.title"]);
		expect(localStorage.getItem(KEY)).toBe("en");
		expect(bylineText(container)).toContain("December 25, 2026");
		const russianLeft = visibleAndAssistiveText(container).filter(
			(text) => CYRILLIC.test(text.replaceAll(RU_LANGUAGE_NAME, "")),
		);
		expect(russianLeft).toEqual([]);

		await pick(RU_LANGUAGE_NAME);
		expect(document.documentElement.lang).toBe("ru");
		expect(menuLabel(container)).toBe(DICT.ru["menu.main"]);
	});

	it("no screen shows a raw dictionary key (a missing translation)",
		async () => {
		const { container, pick } = await mountAppWithStorageRunningOut();
		await inTurn(SUPPORTED_LOCALES, async (locale) => {
			await pick(LOCALE_NAMES[locale]);
			const words = new Set(
				visibleAndAssistiveText(container).join(" ").split(/\s+/),
			);
			expect(KEYS.filter((key) => words.has(key)), locale).toEqual([]);
		});
	});

	it("a broken saved choice can't break saving: the switch still works",
		async () => {
		patch(Storage.prototype, "setItem", () => () => {
			throw new DOMException("full", "QuotaExceededError");
		});
		const { container, pick } = await mountAppWithStorageRunningOut();
		await pick("English");
		expect(menuLabel(container)).toBe("Menu");
	});
});

describe("export language", () => {
	const interfaceTextOf = (html) => {
		const body = new DOMParser().parseFromString(html, "text/html").body;
		body.querySelector(`#${DATA_ELEMENT_ID}`).remove();
		return body.textContent;
	};

	it("Russian by default; English when asked: texts, <html lang>, "
		+ "title, date", async () => {
		const ru = await renderExportHTML(latinOnlyProject());
		expect(ru).toMatch(/<html lang="ru"/);
		expect(ru).toContain(DICT.ru["doc.kick"]);
		expect(ru).toContain(RU_CHRISTMAS_2026);

		const en = await renderExportHTML(latinOnlyProject(), { locale: "en" });
		expect(en).toMatch(/<html lang="en"/);
		expect(en).toContain(
			`<title>Nutcracker ${MIDDLE_DOT} technical documentation</title>`,
		);
		expect(en).toContain(DICT.en["doc.kick"]);
		expect(en).toContain("December 25, 2026");
		expect(interfaceTextOf(en)).not.toMatch(CYRILLIC);
	});
});
