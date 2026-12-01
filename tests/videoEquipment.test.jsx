import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject, emptyVideo } from "../src/state/model.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";
import { cellsOf } from "./crew.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

async function mountApp(video = emptyVideo(), departmentsOff = []) {
	const departments = { ...emptyProject().departments, video };
	vi.spyOn(storage, "load")
		.mockResolvedValue({ ...emptyProject(), departments, departmentsOff });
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
	const section = () => [...preview.querySelectorAll(".doc__section")]
		.find((element) => element.querySelector(".doc__h2")?.textContent
			=== ru["doc.section.video.equipment"]);
	return { editor, section, save };
}

const addItem = (editor) => run(() => [...editor.querySelectorAll("button")]
	.find((button) => button.textContent.includes(ru["equipment.add"]))
	.click());

const fieldOf = (editor, key) =>
	[...editor.querySelectorAll(".fixture-row__field")]
		.find((element) => element.querySelector(".fixture-row__label")
			.textContent === ru[`equipment.col.${key}`])
		.querySelector("input, textarea");

describe("video equipment", () => {
	it("goes to the document, empty columns hidden, and is saved",
		async () => {
		const { editor, section, save } = await mountApp();
		await addItem(editor);
		const field = (key) => fieldOf(editor, key);
		await userEvent.fill(field("device"), "Panasonic PT-RZ21K");
		await userEvent.fill(field("qty"), "2");
		await userEvent.fill(field("specs"), "20000 lm, WUXGA");
		await settle(50);
		expect([...section().querySelectorAll("th")]
			.map((cell) => cell.textContent))
			.toEqual(["device", "qty", "specs"]
				.map((key) => ru[`equipment.col.${key}`]));
		expect(cellsOf(section()))
			.toEqual(["Panasonic PT-RZ21K", "2", "20000 lm, WUXGA"]);
		expect(save.mock.lastCall[0].departments.video.equipment).toMatchObject([
			{ device: "Panasonic PT-RZ21K", qty: "2", specs: "20000 lm, WUXGA" },
		]);
	});

	it("nothing in the document while Video is off", async () => {
		const equipment = [{
			id: "e1", device: "Projector", qty: "1", position: "", specs: "",
			power: "", notes: "",
		}];
		const { section } = await mountApp({ ...emptyVideo(), equipment }, ["video"]);
		expect(section()).toBeUndefined();
	});
});
