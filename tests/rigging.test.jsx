import { afterEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject, emptyRigging } from "../src/state/model.js";
import { migrateRigging } from "../src/state/departments.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle, waitFor } from "./react.jsx";
import { dataURLToBlob, makePng } from "./helpers.js";
import { addCrew, cellsOf } from "./crew.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;
const PNG = makePng(20, 10, "#0a0");

const pngFile = (name, color) =>
	new File([dataURLToBlob(makePng(30, 20, color))], name, { type: "image/png" });

function chooseFiles(input, files) {
	const transfer = new DataTransfer();
	for (const file of files) { transfer.items.add(file); }
	input.files = transfer.files;
	return run(() => {
		input.dispatchEvent(new Event("change", { bubbles: true }));
	});
}

afterEach(() => vi.restoreAllMocks());

describe("rigging model", () => {
	it("an empty rigging part: every block, empty", () => {
		expect(emptyRigging()).toEqual({
			time: "", soffits: [], crew: [], plots: [], gallery: [], cues: [],
			notes: "",
		});
	});

	it("an old empty part gets the shape; rows keep their fields", () => {
		expect(migrateRigging({})).toEqual(emptyRigging());
		const soffits = [{ id: "s1", name: "1", height: 8.5, cooking: "x" }, 5];
		const crew = [{ id: "c1", role: "Rigger", qty: 4 }, null];
		const cues = [{ id: "q1", num: 1, when: "Act 2", what: "Fly in" }, []];
		const plots = [{ id: "p1", src: PNG, caption: 2, x: 1 }, { caption: "a" }];
		const gallery = [{ id: "g1", src: PNG }, { src: 7 }];
		const saved = { time: 3, soffits, crew, plots, gallery, cues };
		expect(migrateRigging(saved)).toEqual({
			time: "3",
			soffits: [{ id: "s1", name: "1", height: "8.5" }],
			crew: [{ id: "c1", role: "Rigger", qty: "4" }],
			plots: [{ id: "p1", src: PNG, caption: "2" }],
			gallery: [{ id: "g1", src: PNG, caption: "" }],
			cues: [{ id: "q1", num: "1", when: "Act 2", what: "Fly in" }],
			notes: "",
		});
	});
});

describe("rigging tab", () => {
	async function mountApp(rigging = emptyRigging(), departmentsOff = []) {
		const departments = { ...emptyProject().departments, rigging };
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
				.find((tab) => tab.textContent === ru["dept.rigging"])
				?.click();
		});
		const headings = () => [...preview.querySelectorAll(".doc__h2")]
			.map((heading) => heading.textContent);
		const section = (key) => [...preview.querySelectorAll(".doc__section")]
			.find((element) => element.querySelector(".doc__h2")?.textContent
				=== ru[`doc.section.rigging.${key}`]);
		return { editor, headings, section, save };
	}

	it("reads 1 setup, 2 soffits, 3 crew, 4 plots, 5 gallery, 6 cues, 7 notes",
		async () => {
		const { editor } = await mountApp();
		const titles = [...editor.querySelectorAll(".editor__title")]
			.map((title) => title.textContent);
		expect(titles).toEqual([
			`1${ru["rigging.setup"]}`,
			`2${ru["rigging.soffits.title"]}`,
			`3${ru["rigging.crew"]}`,
			`4${ru["rigging.plots"]}`,
			`5${ru["rigging.gallery"]}`,
			`6${ru["rigging.cues.title"]}`,
			`7${ru["rigging.notes"]}`,
		]);
		expect(editor.textContent).not.toContain(ru["dept.soon.title"]);
	});

	it("time, soffits and notes go to the document and are saved", async () => {
		const { editor, section, save } = await mountApp();
		const input = (placeholder) => [...editor.querySelectorAll("input")]
			.find((element) => element.placeholder === placeholder);
		await userEvent.fill(input(ru["rigging.setup.time.ph"]), "6 h");
		await run(() => [...editor.querySelectorAll("button")]
			.find((button) => button.textContent.includes(ru["rigging.soffits.add"]))
			.click());
		const fields = editor.querySelectorAll(".fixture-row__field input");
		await userEvent.fill(fields[0], "1");
		await userEvent.fill(fields[1], "8.5 m");
		await userEvent.fill(editor.querySelector("textarea"), "**Fly** bar");
		await settle(50);
		expect(section("setup").querySelector(".doc__time-v").textContent)
			.toBe("6 h");
		expect([...section("soffits").querySelectorAll("td")]
			.map((cell) => cell.textContent)).toEqual(["1", "8.5 m"]);
		expect(section("notes").querySelector("strong").textContent).toBe("Fly");
		expect(save.mock.lastCall[0].departments.rigging).toMatchObject({
			time: "6 h",
			soffits: [{ name: "1", height: "8.5 m" }],
			notes: "**Fly** bar",
		});
	});

	it("crew by role goes to the document with a total", async () => {
		const { editor, section, save } = await mountApp();
		await addCrew(editor, [["Rigger", "4"], ["Flyman", "2"]]);
		expect(cellsOf(section("crew"))).toEqual([
			"Rigger", "4", "Flyman", "2", ru["doc.times.staff.total"], "6",
		]);
		expect(editor.textContent).toContain(ru["staff.total"](6));
		expect(save.mock.lastCall[0].departments.rigging.crew)
			.toMatchObject([{ role: "Rigger", qty: "4" }, { role: "Flyman" }]);
		await run(() => editor.querySelector(".fix-row button").click());
		expect(cellsOf(section("crew"))).toEqual([
			"Flyman", "2", ru["doc.times.staff.total"], "2",
		]);
	});

	it.each([["plots", 0], ["gallery", 1]])("%s: any number, captions, document",
		async (list, fileInput) => {
		const { editor, section, save } = await mountApp();
		const input = editor.querySelectorAll("input[type=file]")[fileInput];
		const block = input.closest(".editor__group");
		await chooseFiles(input, [
			pngFile("act1.png", "#c00"), pngFile("act2.png", "#00c"),
		]);
		await waitFor(() => expect(block.querySelectorAll(".plot-row"))
			.toHaveLength(2));
		const captions = block.querySelectorAll(".plot-row input");
		await userEvent.fill(captions[0], "Act 1");
		await userEvent.fill(captions[1], "Act 2");
		await settle(50);
		const figures = section(list).querySelectorAll("figure");
		expect(Boolean(section(list).querySelector(".doc__images--grid")))
			.toBe(list === "gallery");
		expect([...figures].map((figure) => figure.textContent))
			.toEqual(["Act 1", "Act 2"]);
		expect(figures[0].querySelector("img").src).toMatch(/^data:image\/png/);
		const saved = save.mock.lastCall[0].departments.rigging[list];
		expect(saved.map((item) => item.caption)).toEqual(["Act 1", "Act 2"]);
		await run(() => block.querySelector(".plot-row button").click());
		expect(section(list).querySelectorAll("figure")).toHaveLength(1);
	});

	it("the moment and the action are text areas across the row", async () => {
		await page.viewport(1000, 800);
		const { editor } = await mountApp();
		await run(() => [...editor.querySelectorAll("button")]
			.find((button) => button.textContent.includes(ru["rigging.cues.add"]))
			.click());
		const grid = editor.querySelector(".fixture-row__grid");
		const label = (key) => [...grid.querySelectorAll(".fixture-row__field")]
			.find((field) => field.textContent === ru[`rigging.cues.col.${key}`]);
		for (const key of ["when", "what"]) {
			expect(label(key).querySelector("textarea")).not.toBeNull();
			expect(label(key).offsetWidth).toBe(grid.clientWidth);
		}
	});

	it("a cue list with number, when and what goes to the document", async () => {
		const { editor, section, save } = await mountApp();
		await run(() => [...editor.querySelectorAll("button")]
			.find((button) => button.textContent.includes(ru["rigging.cues.add"]))
			.click());
		const field = (key) => [...editor.querySelectorAll(".fixture-row__field")]
			.find((label) => label.textContent === ru[`rigging.cues.col.${key}`])
			.querySelector("input, textarea");
		await userEvent.fill(field("num"), "1");
		await userEvent.fill(field("when"), "Before Act 2");
		await userEvent.fill(field("what"), "Fly in the wall");
		await settle(50);
		expect(cellsOf(section("cues")))
			.toEqual(["1", "Before Act 2", "Fly in the wall"]);
		expect(save.mock.lastCall[0].departments.rigging.cues).toMatchObject([
			{ num: "1", when: "Before Act 2", what: "Fly in the wall" },
		]);
	});

	it("nothing in the document while empty or while Rigging is off", async () => {
		const isRigging = (heading) => heading.startsWith(ru["dept.rigging"]);
		const { headings: emptyHeadings } = await mountApp();
		expect(emptyHeadings().some((heading) => isRigging(heading))).toBe(false);
		const crew = [{ id: "c1", role: "Rigger", qty: "4" }];
		const filled = { ...emptyRigging(), time: "6 h", crew, notes: "x" };
		const { headings } = await mountApp(filled, ["rigging"]);
		expect(headings().some((heading) => isRigging(heading))).toBe(false);
	});
});
