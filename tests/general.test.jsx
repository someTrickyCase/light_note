import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { migrateProject, storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

describe("general model", () => {
	it("show information lives in meta: city and runtime are new there", () => {
		expect(emptyProject().meta).toEqual({
			showName: "", city: "", venue: "", date: "", runtime: "",
			director: "", ld: "", console: "", logo: null,
		});
		expect(emptyProject().times)
			.toEqual({ installation: "", focus: "", staff: [] });
	});

	it("an older project moves its runtime from times to meta", () => {
		const project = migrateProject({
			version: 11,
			meta: { showName: "Hamlet", venue: "Main stage" },
			times: { installation: "4 h", runtime: "1:45" },
		});
		expect(project.meta).toMatchObject({
			showName: "Hamlet", city: "", venue: "Main stage", runtime: "1:45",
		});
		expect(project.times).toEqual({ installation: "4 h", focus: "", staff: [] });
	});
});

describe("general tab", () => {
	async function mountApp(overrides = {}) {
		vi.spyOn(storage, "load")
			.mockResolvedValue({ ...emptyProject(), ...overrides });
		const save = vi.spyOn(storage, "save").mockImplementation(() => {});
		vi.spyOn(storage, "estimate")
			.mockResolvedValue({ usedBytes: 0, quotaBytes: 100 * GB });
		const { container } = render(<App />);
		await settle();
		const editor = container.querySelector(".editor");
		const preview = container.querySelector(".preview-frame");
		const tabs = () => [...editor.querySelectorAll("[role=tab]")];
		const openTab = (name) => run(() =>
			tabs().find((tab) => tab.textContent === name).click());
		const input = (label) => [...editor.querySelectorAll(".field")]
			.find((field) =>
				field.querySelector(".field__label")?.textContent === label)
			.querySelector("input");
		const byline = () => [...preview.querySelectorAll(".doc__byline-row")]
			.map((row) => row.textContent);
		return { container, editor, preview, tabs, openTab, input, byline, save };
	}

	it("is the first tab, open at start, and not in the departments menu",
		async () => {
		const { container, tabs } = await mountApp({ departmentsOff: ["sound"] });
		expect(tabs()[0].textContent).toBe(ru["dept.general"]);
		expect(tabs()[0].getAttribute("aria-selected")).toBe("true");
		await run(() => container.querySelector(".menu__button").click());
		const boxes = [...container.querySelectorAll("[role=menuitemcheckbox]")];
		expect(boxes.map((box) => box.textContent))
			.not.toContain(ru["dept.general"]);
	});

	it("show information goes to the document header and is saved", async () => {
		const { input, byline, preview, save } = await mountApp();
		await userEvent.fill(input(ru["meta.showName"]), "Hamlet");
		await userEvent.fill(input(ru["meta.city"]), "Tbilisi");
		await userEvent.fill(input(ru["meta.venue"]), "Main stage");
		await userEvent.fill(input(ru["meta.runtime"]), "1:45");
		await userEvent.fill(input(ru["meta.director"]), "P. Brook");
		await settle(50);
		expect(preview.querySelector(".doc__title").textContent).toBe("Hamlet");
		expect(byline()).toEqual([
			`${ru["meta.city"]}Tbilisi`,
			`${ru["meta.venue"]}Main stage`,
			`${ru["meta.runtime"]}1:45`,
			`${ru["meta.director"]}P. Brook`,
		]);
		expect(save.mock.lastCall[0].meta).toMatchObject({
			showName: "Hamlet", city: "Tbilisi", venue: "Main stage",
			runtime: "1:45", director: "P. Brook",
		});
	});

	it("lighting keeps its designer, console and times; console is a tile",
		async () => {
		const { editor, openTab, input, byline, preview } = await mountApp();
		await openTab(ru["dept.lighting"]);
		const titles = [...editor.querySelectorAll(".editor__title")]
			.map((title) => title.textContent);
		expect(titles[0]).toBe(`1${ru["lighting.setup"]}`);
		expect(editor.textContent).not.toContain(ru["meta.showName"]);
		await userEvent.fill(input(ru["meta.ld"]), "J. Doe");
		await userEvent.fill(input(ru["meta.console"]), "grandMA2");
		await settle(50);
		expect(byline()).toEqual([`${ru["meta.ld"]}J. Doe`]);
		const tiles = [...preview.querySelectorAll(".doc__time")]
			.map((tile) => tile.querySelector(".doc__time-l").textContent);
		expect(tiles).toEqual([
			ru["doc.times.installation"], ru["doc.times.focus"], ru["meta.console"],
		]);
	});
});
