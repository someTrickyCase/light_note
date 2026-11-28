import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject, emptyVideo } from "../src/state/model.js";
import { projectReducer } from "../src/state/reducer.js";
import { VIDEO_CUE_COLUMNS } from "../src/doc/videoColumns.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;
const COLUMNS = VIDEO_CUE_COLUMNS.map((column) => column.key);

afterEach(() => vi.restoreAllMocks());

const withCues = (cues) => ({
	...emptyProject().departments,
	video: { ...emptyVideo(), cues },
});

describe("reducer: department rows", () => {
	const CUES = { department: "video", list: "cues" };
	const act = (state, action) => projectReducer(state, action);
	const cuesOf = (state) => state.departments.video.cues;

	it("patches, moves and deletes a cue by id", () => {
		let state = { ...emptyProject(), departments: withCues([
			{ id: "a", num: "1" },
			{ id: "b", num: "2" },
		]) };
		state = act(state, {
			type: "DEPT_ROW_UPDATE", ...CUES, id: "b", patch: { num: "1.5" },
		});
		const moveUp = { type: "DEPT_ROW_MOVE", ...CUES, id: "b", step: -1 };
		state = act(state, moveUp);
		expect(cuesOf(state).map((cue) => cue.num)).toEqual(["1.5", "1"]);
		expect(act(state, moveUp)).toBe(state);
		state = act(state, { type: "DEPT_ROW_DELETE", ...CUES, id: "a" });
		expect(cuesOf(state).map((cue) => cue.id)).toEqual(["b"]);
	});
});

describe("video cue list", () => {
	async function mountApp(departments, departmentsOff = []) {
		vi.spyOn(storage, "load").mockResolvedValue({
			...emptyProject(),
			departments: departments ?? emptyProject().departments,
			departmentsOff,
		});
		const save = vi.spyOn(storage, "save").mockImplementation(() => {});
		vi.spyOn(storage, "estimate")
			.mockResolvedValue({ usedBytes: 0, quotaBytes: 100 * GB });
		const { container } = render(<App />);
		await settle();
		const editor = container.querySelector(".editor");
		const preview = container.querySelector(".preview-frame");
		await run(() => {
			[...editor.querySelectorAll("[role=tab]")]
				.find((tab) => tab.textContent === ru["dept.video"])
				?.click();
		});
		const button = (label) => [...editor.querySelectorAll("button")]
			.find((element) => element.textContent.includes(label)
				|| element.getAttribute("aria-label") === label);
		const table = () => [...preview.querySelectorAll(".doc__section")]
			.find((element) => element.textContent
				.includes(ru["doc.section.video.cues"]));
		const field = (key) => [...editor.querySelectorAll(".fixture-row__field")]
			.find((label) => label.textContent === ru[`video.cues.col.${key}`])
			.querySelector("input, textarea");
		const texts = (selector) => [...table().querySelectorAll(selector)]
			.map((element) => element.textContent);
		return { editor, button, table, field, texts, save };
	}

	it("starts empty; a cue added by hand opens with every column", async () => {
		const { editor, button, table } = await mountApp();
		expect(editor.textContent).toContain(ru["video.cues.empty"]);
		expect(table()).toBeUndefined();
		await run(() => button(ru["video.cues.add"]).click());
		const labels = [...editor.querySelectorAll(".fixture-row__label")]
			.map((label) => label.textContent);
		expect(labels).toEqual(COLUMNS.map((key) => ru[`video.cues.col.${key}`]));
	});

	it("typing fills the document; empty columns are hidden", async () => {
		const { button, field, texts, save } = await mountApp();
		await run(() => button(ru["video.cues.add"]).click());
		await userEvent.fill(field("num"), "1");
		await userEvent.fill(field("shows"), "Sea, slow");
		await settle(50);
		expect(texts("th")).toEqual([
			ru["video.cues.col.num"],
			ru["video.cues.col.shows"],
		]);
		expect(texts("td")).toEqual(["1", "Sea, slow"]);
		expect(save.mock.lastCall[0].departments.video.cues[0])
			.toMatchObject({ num: "1", shows: "Sea, slow" });
	});

	it("a folded row shows number and picture; arrows reorder", async () => {
		const { editor, button, texts } = await mountApp(withCues([
			{ id: "a", num: "1", shows: "Sea" },
			{ id: "b", num: "2", shows: "Black" },
		]));
		const heads = () => [...editor.querySelectorAll(".fixture-row__head")]
			.map((head) => head.textContent);
		expect(heads()[0]).toMatch(/1.*Sea/);
		await run(() => editor.querySelectorAll(".fixture-row__head")[1].click());
		await run(() => button(ru["common.moveUp"]).click());
		expect(heads()[0]).toContain("Black");
		expect(texts("tbody td:first-child")).toEqual(["2", "1"]);
		await run(() => button(ru["common.delete"]).click());
		expect(heads()).toHaveLength(1);
	});

	it("is hidden in the document while Video is off", async () => {
		const cues = [{ id: "a", num: "1", shows: "Sea" }];
		const { table } = await mountApp(withCues(cues), ["video"]);
		expect(table()).toBeUndefined();
	});
});
