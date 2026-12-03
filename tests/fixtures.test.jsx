import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { projectReducer as reducer } from "../src/state/reducer.js";
import { migrateFixtures, newFixture } from "../src/state/fixtures.js";
import { FIXTURE_FIELDS } from "../src/doc/fixtureColumns.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;
const CAPTURE_COLUMNS = [
	"unit", "channel", "circuit", "name", "qty", "patch", "mode", "optics",
	"filters", "gobos", "accessories", "groups", "location", "purpose",
	"focus", "note", "weight", "rating",
];
const MAIN_COLUMNS = ["channel", "name", "qty", "patch", "mode"];
const blankRow = (id) => ({
	id,
	...Object.fromEntries(CAPTURE_COLUMNS.map((key) => [key, ""])),
	qty: "1",
});
const saved = (row) => ({ ...blankRow(row.id), ...row });
const label = (key) => ru[`fixtures.col.${key}`];

afterEach(() => vi.restoreAllMocks());

describe("fixtures model", () => {
	it("a row has the Capture report fields, with Qty after Name", () => {
		expect(FIXTURE_FIELDS).toEqual(CAPTURE_COLUMNS);
	});

	it("a new row is empty text with Qty 1", () => {
		const row = newFixture();
		expect(row).toEqual(blankRow(row.id));
		expect(row.id).toMatch(/^id-/);
	});

	it("an old row keeps its data: type is the name, info the note", () => {
		const old = [{ id: "f1", type: "Source Four", qty: 12, info: "FOH" }];
		expect(migrateFixtures(old)).toEqual([{
			...blankRow("f1"), name: "Source Four", qty: "12", note: "FOH",
		}]);
	});

	it("a new row keeps its fields; unknown fields and junk are dropped",
		() => {
		const rows = [
			{ id: "f1", channel: 3, patch: "1.3", name: "S4", qty: "", x: 1 },
			null,
			"bad",
			{ name: "Par" },
		];
		const [first, second] = migrateFixtures(rows);
		expect(first).toEqual({
			...blankRow("f1"), channel: "3", patch: "1.3", name: "S4", qty: "",
		});
		expect(second).toEqual({ ...blankRow(second.id), name: "Par" });
		expect(migrateFixtures(rows)).toHaveLength(2);
		expect(migrateFixtures("nope")).toEqual([]);
	});
});

describe("fixtures reducer", () => {
	const names = (state) => state.fixtures.map((row) => row.name);
	const withThree = () => {
		let state = emptyProject();
		for (const name of ["A", "B", "C"]) {
			state = reducer(state, { type: "FIX_ADD" });
			const { id } = state.fixtures.at(-1);
			state = reducer(state, { type: "FIX_UPDATE", id, patch: { name } });
		}
		return state;
	};

	it("adds a blank row and updates one field", () => {
		const state = withThree();
		expect(names(state)).toEqual(["A", "B", "C"]);
		expect(state.fixtures[0])
			.toEqual(saved({ id: state.fixtures[0].id, name: "A" }));
	});

	it("moves a row one step; the edges stay put", () => {
		const state = withThree();
		const [a, , c] = state.fixtures;
		const move = (id, step) => reducer(state, { type: "FIX_MOVE", id, step });
		expect(names(move(c.id, -1))).toEqual(["A", "C", "B"]);
		expect(names(move(a.id, 1))).toEqual(["B", "A", "C"]);
		expect(move(a.id, -1)).toBe(state);
	});

	it("deletes a row", () => {
		const state = withThree();
		const { id } = state.fixtures[1];
		expect(names(reducer(state, { type: "FIX_DELETE", id })))
			.toEqual(["A", "C"]);
	});
});

describe("fixtures grid in the Lighting tab", () => {
	async function mountApp(fixtures = []) {
		vi.spyOn(storage, "load")
			.mockResolvedValue({ ...emptyProject(), fixtures });
		const save = vi.spyOn(storage, "save").mockImplementation(() => {});
		vi.spyOn(storage, "estimate")
			.mockResolvedValue({ usedBytes: 0, quotaBytes: 100 * GB });
		const { container } = render(<App />);
		await settle();
		const editor = container.querySelector(".editor");
		const preview = container.querySelector(".preview-frame");
		await run(() => [...editor.querySelectorAll("[role=tab]")]
			.find((tab) => tab.textContent === ru["dept.lighting"])
			.click());
		const block = [...editor.querySelectorAll(".editor__group")]
			.find((group) => group.querySelector(".editor__title")
				.textContent.includes(ru["editor.fixtures"]));
		const grid = () => block.querySelector("table.fixture-grid");
		const byLabel = (selector, text) => [...block.querySelectorAll(selector)]
			.find((element) => element.getAttribute("aria-label") === text);
		const cell = (row, key) => byLabel("input", `${label(key)} ${row + 1}`);
		const details = (row) =>
			byLabel("button", `${ru["fixtures.details"]} ${row + 1}`);
		const detail = (key) => [...block.querySelectorAll(".fixture-grid__field")]
			.find((field) => field.textContent === label(key))
			?.querySelector("input");
		const button = (text) => [...block.querySelectorAll("button")]
			.filter((element) => element.textContent.includes(text)
				|| element.getAttribute("aria-label") === text);
		return {
			block, grid, cell, details, detail, button, preview, save,
		};
	}

	it("an empty list shows the empty state and no table", async () => {
		const { block, grid } = await mountApp();
		expect(block.textContent).toContain(ru["fixtures.empty"]);
		expect(grid()).toBeNull();
	});

	it("the grid shows the main columns, one line per row", async () => {
		const { grid } = await mountApp([
			saved({ id: "f1", name: "S4" }), saved({ id: "f2", name: "Par" }),
		]);
		const headers = [...grid().querySelectorAll("thead th")]
			.map((th) => th.textContent);
		expect(headers).toEqual([...MAIN_COLUMNS.map((key) => label(key)), ""]);
		expect(grid().querySelectorAll("tbody tr")).toHaveLength(2);
	});

	it("filled by hand: saved and shown in the document", async () => {
		const { button, cell, preview, save } = await mountApp();
		await run(() => button(ru["fixtures.add"])[0].click());
		expect(cell(0, "qty").value).toBe("1");
		await userEvent.fill(cell(0, "name"), "Source Four 36");
		await userEvent.fill(cell(0, "qty"), "12");
		await userEvent.fill(cell(0, "patch"), "1.25");
		await settle(50);
		expect(save.mock.lastCall[0].fixtures).toEqual([saved({
			id: expect.any(String), name: "Source Four 36", qty: "12", patch: "1.25",
		})]);
		const table = preview.querySelector(".doc__table--fixtures");
		expect([...table.querySelectorAll("tbody td")]
			.map((td) => td.textContent))
			.toEqual(["Source Four 36", "12", "1.25"]);
	});

	it("Tab goes to the next cell of the same row", async () => {
		const { cell } = await mountApp([saved({ id: "f1" })]);
		cell(0, "channel").focus();
		await userEvent.tab();
		expect(document.activeElement).toBe(cell(0, "name"));
	});

	it("details open one row at a time with every other field", async () => {
		const { details, detail, block, save } = await mountApp([
			saved({ id: "f1", name: "A", note: "FOH" }), saved({ id: "f2" }),
		]);
		expect(detail("note")).toBeUndefined();
		await run(() => details(0).click());
		expect(details(0).getAttribute("aria-expanded")).toBe("true");
		const labels = [...block.querySelectorAll(".fixture-grid__field")]
			.map((field) => field.textContent);
		expect(labels).toEqual(CAPTURE_COLUMNS
			.filter((key) => !MAIN_COLUMNS.includes(key)).map((key) => label(key)));
		expect(detail("note").value).toBe("FOH");
		await userEvent.fill(detail("weight"), "6.4kg");
		await settle(50);
		expect(save.mock.lastCall[0].fixtures[0].weight).toBe("6.4kg");
		await run(() => details(1).click());
		expect(details(0).getAttribute("aria-expanded")).toBe("false");
		expect(detail("note").value).toBe("");
		await run(() => details(1).click());
		expect(detail("note")).toBeUndefined();
	});

	it("rows move up and down and are deleted from the details",
		async () => {
		const { button, cell, details, save } = await mountApp([
			saved({ id: "f1", name: "A" }), saved({ id: "f2", name: "B" }),
		]);
		await run(() => details(1).click());
		expect(button(ru["common.moveDown"])[0].disabled).toBe(true);
		await run(() => button(ru["common.moveUp"])[0].click());
		expect(cell(0, "name").value).toBe("B");
		expect(button(ru["common.moveUp"])[0].disabled).toBe(true);
		await run(() => button(ru["common.delete"])[0].click());
		await settle(50);
		expect(save.mock.lastCall[0].fixtures.map((row) => row.name))
			.toEqual(["A"]);
	});
});
