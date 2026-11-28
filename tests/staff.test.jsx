import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";
import { addCrew, cellsOf } from "./crew.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

async function mountApp() {
	vi.spyOn(storage, "load").mockResolvedValue(emptyProject());
	const save = vi.spyOn(storage, "save").mockImplementation(() => {});
	vi.spyOn(storage, "estimate")
		.mockResolvedValue({ usedBytes: 0, quotaBytes: 100 * GB });
	const { container } = render(<App />);
	await settle();
	const editor = container.querySelector(".editor");
	await run(() => [...editor.querySelectorAll("[role=tab]")]
		.find((tab) => tab.textContent === ru["dept.lighting"])
		.click());
	const preview = container.querySelector(".preview-frame");
	const section = () => [...preview.querySelectorAll(".doc__section")]
		.find((element) => element.querySelector(".doc__h2")?.textContent
			=== ru["doc.times.staff"]);
	return { editor, section, save };
}

describe("lighting crew by role", () => {
	it("rows with a role go to the document with a total", async () => {
		const { editor, section, save } = await mountApp();
		expect(section()).toBeUndefined();
		await addCrew(editor, [["Followspot", "2"], ["", "5"], ["Tech", "3"]]);
		expect(cellsOf(section())).toEqual([
			"Followspot", "2", "Tech", "3", ru["doc.times.staff.total"], "5",
		]);
		expect(editor.textContent).toContain(ru["staff.total"](10));
		expect(save.mock.lastCall[0].times.staff.map((row) => row.role))
			.toEqual(["Followspot", "", "Tech"]);
	});

	it("a deleted row leaves the list and the document", async () => {
		const { editor, section } = await mountApp();
		await addCrew(editor, [["Followspot", "2"]]);
		await run(() => editor.querySelector(".fix-row button").click());
		expect(section()).toBeUndefined();
		expect(editor.textContent).toContain(ru["staff.empty"]);
	});
});
