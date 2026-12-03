import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { projectReducer as reducer } from "../src/state/reducer.js";
import { newFixture } from "../src/state/fixtures.js";
import { getToastQueue } from "../src/utils/toast.js";
import { DICT } from "../src/i18n/dict.js";
import { makeTranslator } from "../src/i18n/translate.js";
import { render, run, settle, waitFor } from "./react.jsx";
import { chooseFiles } from "./upload.jsx";

const ru = DICT.ru;
const { tn } = makeTranslator("ru");
const GB = 1024 ** 3;

const REPORT = `<html><body><table>
<tr class="header"><td>Channel</td><td>Name</td><td>Patch</td></tr>
<tr><td>3</td><td>Source Four</td><td>1.3</td></tr>
<tr><td>4</td><td>Source Four</td><td>1.4</td></tr>
<tr class="summary"><td></td><td></td><td></td></tr>
</table></body></html>`;
const htmlFile = (text) =>
	new File([text], "Fixture report.htm", { type: "text/html" });

afterEach(() => vi.restoreAllMocks());

describe("reducer: FIX_REPLACE", () => {
	it("the list becomes the given rows", () => {
		const rows = [{ ...newFixture(), name: "A" }];
		const state = { ...emptyProject(), fixtures: [newFixture()] };
		expect(reducer(state, { type: "FIX_REPLACE", fixtures: rows }).fixtures)
			.toBe(rows);
	});
});

describe("Import from Capture", () => {
	async function mountApp(fixtures = []) {
		vi.spyOn(storage, "load")
			.mockResolvedValue({ ...emptyProject(), fixtures });
		const save = vi.spyOn(storage, "save").mockImplementation(() => {});
		vi.spyOn(storage, "estimate")
			.mockResolvedValue({ usedBytes: 0, quotaBytes: 100 * GB });
		const { container } = render(<App />);
		await settle();
		const editor = container.querySelector(".editor");
		await run(() => [...editor.querySelectorAll("[role=tab]")]
			.find((tab) => tab.textContent === ru["dept.lighting"])
			.click());
		const block = [...editor.querySelectorAll(".editor__group")]
			.find((group) => group.querySelector(".editor__title")
				.textContent.includes(ru["editor.fixtures"]));
		const input = block.querySelector("input[type=file]");
		const dialog = block.querySelector("dialog.choice-dialog");
		const choose = (label) => run(() => [...dialog.querySelectorAll("button")]
			.find((button) => button.textContent === label).click());
		const savedNames = () =>
			save.mock.lastCall?.[0].fixtures.map((row) => row.name);
		return { block, input, dialog, choose, savedNames };
	}

	const lastToast = () => getToastQueue().at(-1);

	it("a button opens an HTML file picker", async () => {
		const { block, input } = await mountApp();
		const button = [...block.querySelectorAll("button")]
			.find((element) => element.textContent.includes(ru["capture.import"]));
		const click = vi.spyOn(input, "click").mockImplementation(() => {});
		await run(() => button.click());
		expect(click).toHaveBeenCalled();
		expect(input.accept).toBe(".htm,.html,text/html");
	});

	it("an empty list is filled at once, with a toast", async () => {
		const { input, dialog, savedNames } = await mountApp();
		await chooseFiles(input, [htmlFile(REPORT)]);
		await waitFor(() =>
			expect(savedNames()).toEqual(["Source Four", "Source Four"]));
		expect(dialog.open).toBe(false);
		expect(lastToast())
			.toMatchObject({ tone: "ok", msg: tn("capture.import.ok", 2) });
	});

	it("a list with rows asks first; Cancel keeps it", async () => {
		const rows = [{ ...newFixture(), name: "Mine" }];
		const { input, dialog, choose, savedNames } = await mountApp(rows);
		await chooseFiles(input, [htmlFile(REPORT)]);
		await waitFor(() => expect(dialog.open).toBe(true));
		expect(dialog.textContent)
			.toContain(tn("capture.replace.text", 1, 2));
		await choose(ru["common.cancel"]);
		await settle(50);
		expect(dialog.open).toBe(false);
		expect(savedNames()).not.toEqual(["Source Four", "Source Four"]);
	});

	it("a list with rows is replaced after Replace", async () => {
		const rows = [{ ...newFixture(), name: "Mine" }];
		const { input, dialog, choose, savedNames } = await mountApp(rows);
		await chooseFiles(input, [htmlFile(REPORT)]);
		await waitFor(() => expect(dialog.open).toBe(true));
		await choose(ru["capture.replace.ok"]);
		await waitFor(() =>
			expect(savedNames()).toEqual(["Source Four", "Source Four"]));
	});

	it("a foreign file changes nothing and shows why", async () => {
		const rows = [{ ...newFixture(), name: "Mine" }];
		const { input, dialog } = await mountApp(rows);
		await chooseFiles(input, [htmlFile("<p>Hello</p>")]);
		await waitFor(() => expect(lastToast().tone).toBe("err"));
		expect(lastToast().msg).toBe(tn(
			"capture.import.fail", ru["capture.error.notReport"],
		));
		expect(dialog.open).toBe(false);
	});
});
