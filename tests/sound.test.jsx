import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject, emptySound } from "../src/state/model.js";
import { migrateSound } from "../src/state/departments.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";
import { addCrew, cellsOf } from "./crew.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

describe("sound model", () => {
	it("an empty sound part: setup time, crew, equipment and notes", () => {
		expect(emptySound())
			.toEqual({ time: "", crew: [], equipment: [], notes: "" });
	});

	it("an old empty part gets the shape; rows keep their fields", () => {
		expect(migrateSound({})).toEqual(emptySound());
		const crew = [{ id: "c1", role: "Sound engineer", qty: 2, x: 1 }, null];
		const equipment = [{ id: "e1", device: "CL5", qty: 1, x: 1 }, "bad"];
		const saved = { time: 3, crew, equipment, notes: 7, mic: "x" };
		expect(migrateSound(saved)).toEqual({
			time: "3",
			crew: [{ id: "c1", role: "Sound engineer", qty: "2" }],
			equipment: [{
				id: "e1", device: "CL5", qty: "1", position: "", specs: "",
				power: "", notes: "",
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

	it("reads 1 setup, 2 crew, 3 equipment, 4 notes", async () => {
		const { editor } = await mountApp();
		const titles = [...editor.querySelectorAll(".editor__title")]
			.map((title) => title.textContent);
		expect(titles).toEqual([
			`1${ru["sound.setup"]}`,
			`2${ru["sound.crew"]}`,
			`3${ru["sound.equipment.title"]}`,
			`4${ru["sound.notes"]}`,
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
