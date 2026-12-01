import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { migrateProject } from "../src/state/savedProject.js";
import { emptyProject } from "../src/state/model.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

describe("general model", () => {
	it("show information lives in meta: city and runtime are new there", () => {
		expect(emptyProject().meta).toEqual({
			showName: "", city: "", venue: "", date: "", runtime: "",
			team: [], console: "", logo: null,
		});
		expect(emptyProject().times)
			.toEqual({ installation: "", focus: "", staff: [] });
	});

	it("an older project moves its runtime from times to meta", () => {
		const project = migrateProject({
			version: 11,
			meta: { showName: "Hamlet", venue: "Main stage" },
			times: { installation: "4 h", runtime: "1:45" },
		});
		expect(project.meta).toMatchObject({
			showName: "Hamlet", city: "", venue: "Main stage", runtime: "1:45",
		});
		expect(project.times).toEqual({ installation: "4 h", focus: "", staff: [] });
	});

	it("an older director and LD become the first creative team rows", () => {
		const { meta } = migrateProject({
			version: 12, meta: { director: "P. Brook", ld: "J. Doe" },
		});
		expect(meta.team.map(({ role, name }) => [role, name])).toEqual([
			[ru["meta.director"], "P. Brook"], [ru["meta.ld"], "J. Doe"],
		]);
		expect(meta.team[0].id).toMatch(/^id-/);
		expect(meta).not.toHaveProperty("director");
		expect(meta).not.toHaveProperty("ld");
	});

	it("an empty director or LD adds no row; a saved team is kept", () => {
		expect(migrateProject({ meta: { ld: "J. Doe" } }).meta.team)
			.toMatchObject([{ role: ru["meta.ld"], name: "J. Doe" }]);
		const team = [{ id: "t1", role: "Composer", name: "A. Part" }, null];
		expect(migrateProject({ meta: { team, director: "X" } }).meta.team)
			.toEqual([{ id: "t1", role: "Composer", name: "A. Part" }]);
	});
});

describe("general tab", () => {
	async function mountApp(overrides = {}) {
		vi.spyOn(storage, "load")
			.mockResolvedValue({ ...emptyProject(), ...overrides });
		const save = vi.spyOn(storage, "save").mockImplementation(() => {});
		vi.spyOn(storage, "estimate")
			.mockResolvedValue({ usedBytes: 0, quotaBytes: 100 * GB });
		const { container } = render(<App />);
		await settle();
		const editor = container.querySelector(".editor");
		const preview = container.querySelector(".preview-frame");
		const tabs = () => [...editor.querySelectorAll("[role=tab]")];
		const openTab = (name) => run(() =>
			tabs().find((tab) => tab.textContent === name).click());
		const input = (label) => [...editor.querySelectorAll(".field")]
			.find((field) =>
				field.querySelector(".field__label")?.textContent === label)
			.querySelector("input");
		const byline = () => [...preview.querySelectorAll(".doc__byline-row")]
			.map((row) => row.textContent);
		return { container, editor, preview, tabs, openTab, input, byline, save };
	}

	it("is the first tab, open at start, and not in the departments menu",
		async () => {
		const { container, tabs } = await mountApp({ departmentsOff: ["sound"] });
		expect(tabs()[0].textContent).toBe(ru["dept.general"]);
		expect(tabs()[0].getAttribute("aria-selected")).toBe("true");
		await run(() => container.querySelector(".menu__button").click());
		const boxes = [...container.querySelectorAll("[role=menuitemcheckbox]")];
		expect(boxes.map((box) => box.textContent))
			.not.toContain(ru["dept.general"]);
	});

	it("show information goes to the document header and is saved", async () => {
		const { input, byline, preview, save } = await mountApp();
		await userEvent.fill(input(ru["meta.showName"]), "Hamlet");
		await userEvent.fill(input(ru["meta.city"]), "Tbilisi");
		await userEvent.fill(input(ru["meta.venue"]), "Main stage");
		await userEvent.fill(input(ru["meta.runtime"]), "1:45");
		await settle(50);
		expect(preview.querySelector(".doc__title").textContent).toBe("Hamlet");
		expect(byline()).toEqual([
			`${ru["meta.city"]}Tbilisi`,
			`${ru["meta.venue"]}Main stage`,
			`${ru["meta.runtime"]}1:45`,
		]);
		expect(save.mock.lastCall[0].meta).toMatchObject({
			showName: "Hamlet", city: "Tbilisi", venue: "Main stage",
			runtime: "1:45",
		});
	});

	it("the creative team goes to the header as role and name", async () => {
		const { editor, byline, save } = await mountApp();
		const addMember = async (role, name) => {
			await run(() => [...editor.querySelectorAll("button")]
				.find((button) => button.textContent.includes(ru["team.add"]))
				.click());
			const fields = [...editor.querySelectorAll(".fixture-row__field")];
			const fieldInput = (label) => fields.findLast((field) =>
				field.querySelector(".fixture-row__label").textContent === label)
				.querySelector("input");
			await userEvent.fill(fieldInput(ru["team.col.role"]), role);
			await userEvent.fill(fieldInput(ru["team.col.name"]), name);
		};
		await addMember("Director", "P. Brook");
		await addMember("Composer", "");
		await addMember("Set designer", "A. Appia");
		await settle(50);
		expect(byline()).toEqual(["DirectorP. Brook", "Set designerA. Appia"]);
		expect(save.mock.lastCall[0].meta.team.map((row) => row.name))
			.toEqual(["P. Brook", "", "A. Appia"]);
	});

	it("lighting keeps its console and times; console is a tile",
		async () => {
		const { editor, openTab, input, byline, preview } = await mountApp();
		await openTab(ru["dept.lighting"]);
		const titles = [...editor.querySelectorAll(".editor__title")]
			.map((title) => title.textContent);
		expect(titles[0]).toBe(`1${ru["lighting.setup"]}`);
		expect(editor.textContent).not.toContain(ru["meta.showName"]);
		expect(editor.textContent).not.toContain(ru["meta.ld"]);
		await userEvent.fill(input(ru["meta.console"]), "grandMA2");
		await settle(50);
		expect(byline()).toEqual([]);
		const tiles = [...preview.querySelectorAll(".doc__time")]
			.map((tile) => tile.querySelector(".doc__time-l").textContent);
		expect(tiles).toEqual([
			ru["doc.times.installation"], ru["doc.times.focus"], ru["meta.console"],
		]);
	});
});
