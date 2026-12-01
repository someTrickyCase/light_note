import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { Tabs } from "../src/components/Tabs.jsx";
import { storage } from "../src/state/storage.js";
import { DEPARTMENTS, emptyProject, emptySound } from "../src/state/model.js";
import { DICT } from "../src/i18n/dict.js";
import { makeTranslator } from "../src/i18n/translate.js";
import { render, run, settle } from "./react.jsx";

const { t } = makeTranslator("ru");
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

const keydown = (element, key) => run(() => {
	const init = { key, bubbles: true, cancelable: true };
	element.dispatchEvent(new KeyboardEvent("keydown", init));
});

describe("Tabs", () => {
	const TABS = [
		{ id: "a", label: "Alpha" },
		{ id: "b", label: "Beta" },
		{ id: "c", label: "Gamma" },
	];

	function Controlled({ onChange = () => {} }) {
		const [active, setActive] = useState("a");
		const select = (id) => {
			setActive(id);
			onChange(id);
		};
		return (
			<Tabs
				label="Parts"
				idPrefix="t"
				tabs={TABS}
				active={active}
				onChange={select}
			/>
		);
	}

	const setup = () => {
		const changes = [];
		const { container } = render(
			<Controlled onChange={(id) => changes.push(id)} />,
		);
		const tabs = () => [...container.querySelectorAll("[role=tab]")];
		const isSelected = (tab) =>
			tab.getAttribute("aria-selected") === "true";
		const selected = () => tabs().find((tab) => isSelected(tab)).textContent;
		return { container, tabs, selected, changes };
	};

	it("a named tablist; only the active tab is selected "
		+ "and reachable with Tab", () => {
		const { container, tabs } = setup();
		const list = container.querySelector("[role=tablist]");
		expect(list.getAttribute("aria-label")).toBe("Parts");
		expect(tabs().map((tab) => tab.textContent))
			.toEqual(["Alpha", "Beta", "Gamma"]);
		expect(tabs().map((tab) => tab.getAttribute("aria-selected")))
			.toEqual(["true", "false", "false"]);
		expect(tabs().map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
		expect(tabs()[1].id).toBe("t-tab-b");
		expect(tabs()[1].getAttribute("aria-controls")).toBe("t-panel-b");
	});

	it("click selects", async () => {
		const { tabs, selected, changes } = setup();
		await run(() => tabs()[2].click());
		expect(selected()).toBe("Gamma");
		expect(changes).toEqual(["c"]);
	});

	it("arrows move and wrap around, Home and End jump; "
		+ "focus follows", async () => {
		const { tabs, selected } = setup();
		tabs()[0].focus();
		await keydown(tabs()[0], "ArrowLeft");
		expect(selected()).toBe("Gamma");
		expect(document.activeElement.textContent).toBe("Gamma");
		await keydown(document.activeElement, "ArrowRight");
		expect(selected()).toBe("Alpha");
		await keydown(document.activeElement, "End");
		expect(selected()).toBe("Gamma");
		await keydown(document.activeElement, "Home");
		expect(selected()).toBe("Alpha");
		expect(document.activeElement.textContent).toBe("Alpha");
	});

	it("other keys do nothing", async () => {
		const { tabs, changes } = setup();
		await keydown(tabs()[0], "Enter");
		expect(changes).toEqual([]);
	});
});

const departmentName = (id) => DICT.ru[`dept.${id}`];
const namesOf = (ids) => ids.map((id) => departmentName(id));
const byName = (elements, id) =>
	[...elements].find((element) => element.textContent === departmentName(id));
const openMenu = (container) =>
	run(() => container.querySelector(".menu__button").click());

async function toggleDepartment(container, id) {
	if (!container.querySelector("[role=menu]")) { await openMenu(container); }
	const boxes = container.querySelectorAll("[role=menuitemcheckbox]");
	await run(() => byName(boxes, id).click());
}

const keptSound = { ...emptySound(), notes: "kept" };

describe("editor: department tabs", () => {
	async function mountApp(overrides = {}) {
		vi.spyOn(storage, "load").mockResolvedValue({
			...emptyProject(),
			meta: { ...emptyProject().meta, showName: "Hamlet" },
			departments: { ...emptyProject().departments, sound: keptSound },
			...overrides,
		});
		const save = vi.spyOn(storage, "save").mockImplementation(() => {});
		vi.spyOn(storage, "estimate")
			.mockResolvedValue({ usedBytes: 0, quotaBytes: 100 * GB });
		const { container } = render(<App />);
		await settle();
		const editor = container.querySelector(".editor");
		const allTabs = () => editor.querySelectorAll("[role=tab]");
		const tab = (id) => byName(allTabs(), id);
		const tabNames = () =>
			[...allTabs()].map((element) => element.textContent);
		const panel = () => editor.querySelector("[role=tabpanel]");
		const openPanel = () => panel().getAttribute("aria-labelledby");
		const box = (id) =>
			byName(container.querySelectorAll("[role=menuitemcheckbox]"), id);
		return { container, editor, tab, tabNames, panel, openPanel, box, save };
	}

	it("General first and open, then the four departments", async () => {
		const { editor, tabNames, panel, openPanel } = await mountApp();
		expect(tabNames()).toEqual(namesOf(["general", ...DEPARTMENTS]));
		expect(openPanel()).toBe("dept-tab-general");
		expect(panel().textContent).toContain(t("editor.heading"));
		expect(editor.querySelector("input[value='Hamlet']")).not.toBeNull();
	});

	it("another department opens its editor; "
		+ "back to General keeps the data", async () => {
		const { editor, tab, panel, openPanel } = await mountApp();
		await run(() => tab("sound").click());
		expect(openPanel()).toBe("dept-tab-sound");
		expect(panel().querySelector("h1").textContent).toBe(t("dept.sound"));
		expect(editor.querySelector("input[value='Hamlet']")).toBeNull();
		await run(() => tab("general").click());
		expect(editor.querySelector("input[value='Hamlet']")).not.toBeNull();
	});

	it("the menu lists every department as a checkbox", async () => {
		const { container } = await mountApp();
		await openMenu(container);
		const heading = container.querySelector(".menu__heading");
		expect(heading.textContent).toBe(t("menu.departments"));
		const boxes = [...container.querySelectorAll("[role=menuitemcheckbox]")];
		const state = (element) =>
			[element.textContent, element.getAttribute("aria-checked")];
		expect(boxes.map((element) => state(element)))
			.toEqual(DEPARTMENTS.map((id) => [departmentName(id), "true"]));
	});

	it("off hides the tab and saves; on brings it back with data", async () => {
		const { container, tab, tabNames, box, save } = await mountApp();
		await toggleDepartment(container, "sound");
		expect(box("sound").getAttribute("aria-checked")).toBe("false");
		expect(tab("sound")).toBeUndefined();
		expect(tabNames())
			.toEqual(namesOf(["general", "lighting", "video", "rigging"]));
		await settle(50);
		const saved = save.mock.lastCall[0];
		expect(saved.departmentsOff).toEqual(["sound"]);
		expect(saved.departments.sound).toEqual(keptSound);
		await toggleDepartment(container, "sound");
		expect(tab("sound")).not.toBeUndefined();
	});

	it("Lighting can be off too; the editor goes back to General", async () => {
		const { container, tab, tabNames, openPanel } = await mountApp();
		await run(() => tab("lighting").click());
		await toggleDepartment(container, "lighting");
		expect(tab("lighting")).toBeUndefined();
		expect(tabNames()[1]).toBe(departmentName("video"));
		expect(openPanel()).toBe("dept-tab-general");
		expect(tab("general").getAttribute("aria-selected")).toBe("true");
	});

	it("the last department that is on has a disabled checkbox", async () => {
		const departmentsOff = ["lighting", "video", "sound"];
		const { container, tabNames, box } = await mountApp({ departmentsOff });
		expect(tabNames()).toEqual(namesOf(["general", "rigging"]));
		await openMenu(container);
		expect(box("rigging").getAttribute("aria-disabled")).toBe("true");
		expect(box("video").hasAttribute("aria-disabled")).toBe(false);
		await toggleDepartment(container, "rigging");
		expect(box("rigging").getAttribute("aria-checked")).toBe("true");
		expect(tabNames()).toEqual(namesOf(["general", "rigging"]));
	});

	it("the chosen tab is a UI setting: "
		+ "switching never changes or saves the project", async () => {
		const { tab, save, container } = await mountApp();
		const previewHtml = () =>
			container.querySelector(".preview-frame").innerHTML;
		const documentBefore = previewHtml();
		await run(() => tab("sound").click());
		await run(() => tab("rigging").click());
		await settle(50);
		expect(save).not.toHaveBeenCalled();
		expect(previewHtml()).toBe(documentBefore);
	});
});
