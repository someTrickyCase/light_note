import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { projectReducer as reducer } from "../src/state/reducer.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;
const COLUMNS = ["type", "qty", "info"];
const saved = (row) => ({ type: "", qty: 1, info: "", ...row });

afterEach(() => vi.restoreAllMocks());

describe("fixtures reducer", () => {
	const names = (state) => state.fixtures.map((row) => row.type);
	const withThree = () => {
		let state = emptyProject();
		for (const type of ["A", "B", "C"]) {
			state = reducer(state, { type: "FIX_ADD" });
			const { id } = state.fixtures.at(-1);
			state = reducer(state, { type: "FIX_UPDATE", id, patch: { type } });
		}
		return state;
	};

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
		const cell = (row, key) => [...grid().querySelectorAll("tbody tr")[row]
			.querySelectorAll("input")]
			.find((input) => input.getAttribute("aria-label")
				=== `${ru[`fixtures.col.${key}`]} ${row + 1}`);
		const button = (label) => [...block.querySelectorAll("button")]
			.filter((element) => element.textContent.includes(label)
				|| element.getAttribute("aria-label") === label);
		return { block, grid, cell, button, preview, save };
	}

	it("an empty list shows the empty state and no table", async () => {
		const { block, grid } = await mountApp();
		expect(block.textContent).toContain(ru["fixtures.empty"]);
		expect(grid()).toBeNull();
	});

	it("one header per field, one line per row", async () => {
		const { grid } = await mountApp([
			saved({ id: "f1", type: "S4" }), saved({ id: "f2", type: "Par" }),
		]);
		const headers = [...grid().querySelectorAll("thead th")]
			.map((th) => th.textContent);
		expect(headers.slice(0, -1))
			.toEqual(COLUMNS.map((key) => ru[`fixtures.col.${key}`]));
		expect(grid().querySelectorAll("tbody tr")).toHaveLength(2);
		expect(grid().closest(".tbl-wrap")).not.toBeNull();
	});

	it("filled by hand: saved and shown in the document", async () => {
		const { button, cell, preview, save } = await mountApp();
		await run(() => button(ru["fixtures.add"])[0].click());
		expect(cell(0, "qty").value).toBe("1");
		await userEvent.fill(cell(0, "type"), "Source Four 36");
		await userEvent.fill(cell(0, "qty"), "12");
		await userEvent.fill(cell(0, "info"), "FOH");
		await settle(50);
		expect(save.mock.lastCall[0].fixtures).toEqual([{
			id: expect.any(String), type: "Source Four 36", qty: "12", info: "FOH",
		}]);
		const table = preview.querySelector(".doc__table--fixtures");
		expect([...table.querySelectorAll("tbody td")]
			.map((td) => td.textContent))
			.toEqual(["Source Four 36", "12", "FOH"]);
	});

	it("Tab goes to the next cell of the same row", async () => {
		const { cell } = await mountApp([saved({ id: "f1" })]);
		cell(0, "type").focus();
		await userEvent.tab();
		expect(document.activeElement).toBe(cell(0, "qty"));
	});

	it("rows move up and down and are deleted", async () => {
		const { button, cell, save } = await mountApp([
			saved({ id: "f1", type: "A" }), saved({ id: "f2", type: "B" }),
		]);
		const [firstUp, secondUp] = button(ru["common.moveUp"]);
		const [, secondDown] = button(ru["common.moveDown"]);
		expect([firstUp.disabled, secondDown.disabled]).toEqual([true, true]);
		await run(() => secondUp.click());
		expect(cell(0, "type").value).toBe("B");
		await run(() => button(ru["common.delete"])[0].click());
		await settle(50);
		expect(save.mock.lastCall[0].fixtures.map((row) => row.type))
			.toEqual(["A"]);
	});
});
