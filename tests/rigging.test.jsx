import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject, emptyRigging } from "../src/state/model.js";
import { migrateRigging } from "../src/state/departments.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

describe("rigging model", () => {
	it("an empty rigging part: time, soffits, notes", () => {
		expect(emptyRigging()).toEqual({ time: "", soffits: [], notes: "" });
	});

	it("an old empty part gets the shape; rows keep their fields", () => {
		expect(migrateRigging({})).toEqual(emptyRigging());
		const soffits = [{ id: "s1", name: "1", height: 8.5, cooking: "x" }, 5];
		expect(migrateRigging({ time: 3, soffits })).toEqual({
			time: "3",
			soffits: [{ id: "s1", name: "1", height: "8.5" }],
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

	it("reads 1 setup, 1.2 soffit heights, 6 notes", async () => {
		const { editor } = await mountApp();
		const titles = [...editor.querySelectorAll(".editor__title")]
			.map((title) => title.textContent);
		expect(titles).toEqual([
			`1${ru["rigging.setup"]}`,
			`1.2${ru["rigging.soffits.title"]}`,
			`6${ru["rigging.notes"]}`,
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

	it("nothing in the document while empty or while Rigging is off", async () => {
		const isRigging = (heading) => heading.startsWith(ru["dept.rigging"]);
		const { headings: emptyHeadings } = await mountApp();
		expect(emptyHeadings().some((heading) => isRigging(heading))).toBe(false);
		const filled = { ...emptyRigging(), time: "6 h", notes: "x" };
		const { headings } = await mountApp(filled, ["rigging"]);
		expect(headings().some((heading) => isRigging(heading))).toBe(false);
	});
});
