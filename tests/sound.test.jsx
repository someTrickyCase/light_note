import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject, emptySound } from "../src/state/model.js";
import { migrateSound } from "../src/state/departments.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle, waitFor } from "./react.jsx";
import { makePng } from "./helpers.js";
import { chooseFiles, pngFile } from "./upload.jsx";
import { addCrew, cellsOf } from "./crew.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;
const PNG = makePng(20, 10, "#0a0");

afterEach(() => vi.restoreAllMocks());

describe("sound model", () => {
	it("an empty sound part: every block, empty", () => {
		expect(emptySound())
			.toEqual({
				time: "", crew: [], equipment: [], plots: [], gallery: [], cues: [],
				notes: "",
			});
	});

	it("an old empty part gets the shape; rows keep their fields", () => {
		expect(migrateSound({})).toEqual(emptySound());
		const crew = [{ id: "c1", role: "Sound engineer", qty: 2, x: 1 }, null];
		const equipment = [{ id: "e1", device: "CL5", qty: 1, x: 1 }, "bad"];
		const plots = [{ id: "p1", src: PNG, caption: 2, x: 1 }, { caption: "a" }];
		const gallery = [{ id: "g1", src: PNG }, { src: 7 }];
		const cues = [{ id: "q1", num: 1, moment: "Act 1", level: -6, x: 1 }, 3];
		const saved = {
			time: 3, crew, equipment, plots, gallery, cues, notes: 7,
		};
		expect(migrateSound(saved)).toEqual({
			time: "3",
			crew: [{ id: "c1", role: "Sound engineer", qty: "2" }],
			equipment: [{
				id: "e1", device: "CL5", qty: "1", position: "", specs: "",
				power: "", notes: "",
			}],
			plots: [{ id: "p1", src: PNG, caption: "2" }],
			gallery: [{ id: "g1", src: PNG, caption: "" }],
			cues: [{
				id: "q1", num: "1", moment: "Act 1", source: "", level: "-6", length: "",
			}],
			notes: "7",
		});
	});
});

describe("sound tab", () => {
	async function mountApp(sound = emptySound(), departmentsOff = []) {
		const departments = { ...emptyProject().departments, sound };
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
				.find((tab) => tab.textContent === ru["dept.sound"])
				?.click();
		});
		const headings = () => [...preview.querySelectorAll(".doc__h2")]
			.map((heading) => heading.textContent);
		const section = (key) => [...preview.querySelectorAll(".doc__section")]
			.find((element) => element.querySelector(".doc__h2")?.textContent
				=== ru[`doc.section.sound.${key}`]);
		return { editor, headings, section, save };
	}

	it("reads 1 setup, 2 crew, 3 equipment, 4 plots, 5 gallery, 6 cues, 7 notes",
		async () => {
		const { editor } = await mountApp();
		const titles = [...editor.querySelectorAll(".editor__title")]
			.map((title) => title.textContent);
		expect(titles).toEqual([
			`1${ru["sound.setup"]}`,
			`2${ru["sound.crew"]}`,
			`3${ru["sound.equipment.title"]}`,
			`4${ru["sound.plots"]}`,
			`5${ru["sound.gallery"]}`,
			`6${ru["sound.cues.title"]}`,
			`7${ru["sound.notes"]}`,
		]);
	});

	it("an equipment list goes to the document, empty columns hidden",
		async () => {
		const { editor, section, save } = await mountApp();
		await run(() => [...editor.querySelectorAll("button")]
			.find((button) =>
				button.textContent.includes(ru["sound.equipment.add"]))
			.click());
		const field = (key) => [...editor.querySelectorAll(".fixture-row__field")]
			.find((element) => element.querySelector(".fixture-row__label")
				.textContent === ru[`sound.equipment.col.${key}`])
			.querySelector("input, textarea");
		await userEvent.fill(field("device"), "Yamaha CL5");
		await userEvent.fill(field("qty"), "1");
		await userEvent.fill(field("position"), "FOH");
		await userEvent.fill(field("notes"), "spare in store");
		await settle(50);
		const table = section("equipment");
		expect([...table.querySelectorAll("th")].map((cell) => cell.textContent))
			.toEqual(["device", "qty", "position", "notes"]
				.map((key) => ru[`sound.equipment.col.${key}`]));
		expect(cellsOf(table)).toEqual(["Yamaha CL5", "1", "FOH", "spare in store"]);
		expect(save.mock.lastCall[0].departments.sound.equipment).toMatchObject([
			{ device: "Yamaha CL5", qty: "1", position: "FOH", specs: "" },
		]);
	});

	it("time, crew and notes go to the document and are saved", async () => {
		const { editor, section, save } = await mountApp();
		const time = [...editor.querySelectorAll("input")]
			.find((element) => element.placeholder === ru["sound.setup.time.ph"]);
		await userEvent.fill(time, "3 h");
		await addCrew(editor, [["Sound engineer", "2"], ["Mic tech", "1"]]);
		await userEvent.fill(editor.querySelector("textarea"), "**Mics** at 18:00");
		await settle(50);
		expect(section("setup").querySelector(".doc__time-v").textContent)
			.toBe("3 h");
		expect(cellsOf(section("crew"))).toEqual([
			"Sound engineer", "2", "Mic tech", "1", ru["doc.times.staff.total"], "3",
		]);
		expect(section("notes").querySelector("strong").textContent).toBe("Mics");
		expect(save.mock.lastCall[0].departments.sound).toMatchObject({
			time: "3 h",
			crew: [{ role: "Sound engineer", qty: "2" }, { role: "Mic tech" }],
			notes: "**Mics** at 18:00",
		});
	});

	it.each([["plots", 0], ["gallery", 1]])("%s: any number, captions, document",
		async (list, fileInput) => {
		const { editor, section, save } = await mountApp();
		const input = editor.querySelectorAll("input[type=file]")[fileInput];
		const block = input.closest(".editor__group");
		await chooseFiles(input, [
			pngFile("foh.png", "#c00"), pngFile("stage.png", "#00c"),
		]);
		await waitFor(() => expect(block.querySelectorAll(".plot-row"))
			.toHaveLength(2));
		const captions = block.querySelectorAll(".plot-row input");
		await userEvent.fill(captions[0], "FOH");
		await userEvent.fill(captions[1], "Monitors");
		await settle(50);
		const figures = section(list).querySelectorAll("figure");
		expect(Boolean(section(list).querySelector(".doc__images--grid")))
			.toBe(list === "gallery");
		expect([...figures].map((figure) => figure.textContent))
			.toEqual(["FOH", "Monitors"]);
		expect(figures[0].querySelector("img").src).toMatch(/^data:image\/png/);
		const saved = save.mock.lastCall[0].departments.sound[list];
		expect(saved.map((item) => item.caption)).toEqual(["FOH", "Monitors"]);
	});

	it("plots and gallery each show their own hint", async () => {
		const { editor } = await mountApp();
		const hints = [...editor.querySelectorAll("input[type=file]")]
			.map((input) => input.closest(".editor__group").textContent);
		expect(hints[0]).toContain(ru["sound.plots.help"]);
		expect(hints[1]).toContain(ru["sound.gallery.help"]);
		expect(hints[1]).not.toContain(ru["sound.plots.help"]);
	});

	async function addCue(editor) {
		await run(() => [...editor.querySelectorAll("button")]
			.find((button) => button.textContent.includes(ru["sound.cues.add"]))
			.click());
		const grid = editor
			.querySelector(".fixture-row.is-expanded .fixture-row__grid");
		const label = (key) => [...grid.querySelectorAll(".fixture-row__field")]
			.find((field) => field.querySelector(".fixture-row__label")
				.textContent === ru[`sound.cues.col.${key}`]);
		return { grid, label };
	}

	it("the moment is a text area and the source a line across the row",
		async () => {
		await page.viewport(1000, 800);
		const { editor } = await mountApp();
		const { grid, label } = await addCue(editor);
		expect(label("moment").querySelector("textarea")).not.toBeNull();
		expect(label("source").querySelector("input")).not.toBeNull();
		for (const key of ["moment", "source"]) {
			expect(label(key).offsetWidth).toBe(grid.clientWidth);
		}
		expect(label("level").offsetWidth).toBeLessThan(grid.clientWidth);
	});

	it("a cue list goes to the document with every column", async () => {
		const { editor, section, save } = await mountApp();
		const { label } = await addCue(editor);
		const values = {
			num: "1", moment: "Act 1, after the storm", source: "Rain_loop.wav",
			level: "-6 dB", length: "2:35",
		};
		const fill = (key) =>
			userEvent.fill(label(key).querySelector("input, textarea"), values[key]);
		await fill("num");
		await fill("moment");
		await fill("source");
		await fill("level");
		await fill("length");
		await settle(50);
		expect(cellsOf(section("cues"))).toEqual(Object.values(values));
		expect(save.mock.lastCall[0].departments.sound.cues)
			.toMatchObject([values]);
	});

	it("nothing in the document while empty or while Sound is off", async () => {
		const isSound = (heading) => heading.startsWith(ru["dept.sound"]);
		const { headings: emptyHeadings } = await mountApp();
		expect(emptyHeadings().some((heading) => isSound(heading))).toBe(false);
		const crew = [{ id: "c1", role: "Sound engineer", qty: "2" }];
		const filled = { ...emptySound(), time: "3 h", crew, notes: "x" };
		const { headings } = await mountApp(filled, ["sound"]);
		expect(headings().some((heading) => isSound(heading))).toBe(false);
	});
});
