import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject, emptyVideo } from "../src/state/model.js";
import { newRow } from "../src/state/departments.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";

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
	const notes = () => editor.querySelector("textarea");
	const headings = () => [...preview.querySelectorAll(".doc__h2")]
		.map((heading) => heading.textContent);
	return { editor, preview, notes, headings, save };
}

describe("video notes block", () => {
	it("the Video tab reads 1 setup to 7 notes, like Sound", async () => {
		const { editor } = await mountApp();
		const titles = [...editor.querySelectorAll(".editor__title")]
			.map((title) => title.textContent);
		expect(titles).toEqual([
			`1${ru["video.setup"]}`,
			`2${ru["video.crew"]}`,
			`3${ru["equipment.title"]}`,
			`4${ru["video.plots"]}`,
			`5${ru["video.gallery"]}`,
			`6${ru["video.cues.title"]}`,
			`7${ru["video.notes"]}`,
		]);
	});

	it("notes have the markdown toolbar and save on their own", async () => {
		const { editor, notes, save } = await mountApp();
		expect(editor.querySelectorAll("[role=toolbar]")).toHaveLength(1);
		await userEvent.fill(notes(), "Spare lamp");
		await settle(50);
		const { video } = save.mock.lastCall[0].departments;
		expect(video.notes).toBe("Spare lamp");
		expect(video.time).toBe("");
	});

	it("the document shows notes last, as markdown", async () => {
		const { preview, headings } = await mountApp({
			...emptyVideo(),
			time: "2 h",
			cues: [{ ...newRow("video", "cues"), num: "1" }],
			notes: "**Spare** lamp",
		});
		expect(headings().slice(-3)).toEqual([
			ru["doc.section.video.setup"],
			ru["doc.section.video.cues"],
			ru["doc.section.video.notes"],
		]);
		const note = preview.querySelector(".doc__section:last-of-type strong");
		expect(note.textContent).toBe("Spare");
	});

	it("no notes, or Video off: no notes section", async () => {
		const section = ru["doc.section.video.notes"];
		expect((await mountApp()).headings()).not.toContain(section);
		const video = { ...emptyVideo(), notes: "Spare lamp" };
		const { headings } = await mountApp(video, ["video"]);
		expect(headings()).not.toContain(section);
	});
});
