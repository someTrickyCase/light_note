import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject, emptyVideo } from "../src/state/model.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle, waitFor } from "./react.jsx";
import { chooseFiles, pngFile } from "./upload.jsx";
import { addCrew, cellsOf } from "./crew.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

describe("video setup, crew, plots and gallery", () => {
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
		const section = (key) => [...preview.querySelectorAll(".doc__section")]
			.find((element) => element.querySelector(".doc__h2")?.textContent
				=== ru[`doc.section.video.${key}`]);
		return { editor, section, save };
	}

	it("setup is the time field only, like every other department",
		async () => {
		const { editor } = await mountApp();
		const setup = editor.querySelector(".editor__group");
		expect(setup.querySelectorAll("input")).toHaveLength(1);
		expect(setup.querySelector("input").placeholder)
			.toBe(ru["video.setup.time.ph"]);
	});

	it("time and crew by role go to the document and are saved", async () => {
		const { editor, section, save } = await mountApp();
		const time = editor.querySelector(".editor__group input");
		await userEvent.fill(time, "2 h");
		await addCrew(editor, [["Video engineer", "2"], ["Camera op", "1"]]);
		expect(section("setup").querySelector(".doc__time-v").textContent)
			.toBe("2 h");
		expect(cellsOf(section("crew"))).toEqual([
			"Video engineer", "2", "Camera op", "1",
			ru["doc.times.staff.total"], "3",
		]);
		expect(save.mock.lastCall[0].departments.video).toMatchObject({
			time: "2 h",
			crew: [{ role: "Video engineer", qty: "2" }, { role: "Camera op" }],
		});
	});

	it("is hidden in the document while empty or while Video is off",
		async () => {
		const { section: emptySection } = await mountApp();
		expect(emptySection("setup")).toBeUndefined();
		const crew = [{ id: "c1", role: "Video engineer", qty: "2" }];
		const video = { ...emptyVideo(), time: "2 h", crew };
		const { section } = await mountApp(video, ["video"]);
		expect(section("setup")).toBeUndefined();
		expect(section("crew")).toBeUndefined();
	});

	it.each([["plots", 0], ["gallery", 1]])("%s: any number, captions, document",
		async (list, fileInput) => {
		const { editor, section, save } = await mountApp();
		const input = editor.querySelectorAll("input[type=file]")[fileInput];
		const block = input.closest(".editor__group");
		expect(block.textContent).toContain(ru[`video.${list}.help`]);
		await chooseFiles(input, [
			pngFile("screen.png", "#c00"), pngFile("cameras.png", "#00c"),
		]);
		await waitFor(() => expect(block.querySelectorAll(".plot-row"))
			.toHaveLength(2));
		const captions = block.querySelectorAll(".plot-row input");
		await userEvent.fill(captions[0], "Screen");
		await userEvent.fill(captions[1], "Cameras");
		await settle(50);
		const figures = section(list).querySelectorAll("figure");
		expect(Boolean(section(list).querySelector(".doc__images--grid")))
			.toBe(list === "gallery");
		expect([...figures].map((figure) => figure.textContent))
			.toEqual(["Screen", "Cameras"]);
		const saved = save.mock.lastCall[0].departments.video[list];
		expect(saved.map((item) => item.caption)).toEqual(["Screen", "Cameras"]);
	});
});
