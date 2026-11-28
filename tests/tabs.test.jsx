import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { Tabs } from "../src/components/Tabs.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { makeTranslator } from "../src/i18n/translate.js";
import { render, run, settle } from "./react.jsx";

const { t } = makeTranslator("ru");
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

const keydown = (element, key) => run(() => {
	element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
});

describe("Tabs", () => {
	const TABS = [{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }, { id: "c", label: "Gamma" }];

	function Controlled({ onChange = () => {} }) {
		const [active, setActive] = useState("a");
		return <Tabs label="Parts" idPrefix="t" tabs={TABS} active={active} onChange={(id) => { setActive(id); onChange(id); }} />;
	}

	const setup = () => {
		const changes = [];
		const { container } = render(<Controlled onChange={(id) => changes.push(id)} />);
		const tabs = () => [...container.querySelectorAll("[role=tab]")];
		const selected = () => tabs().find((tab) => tab.getAttribute("aria-selected") === "true").textContent;
		return { container, tabs, selected, changes };
	};

	it("a named tablist; only the active tab is selected and reachable with Tab", () => {
		const { container, tabs } = setup();
		const list = container.querySelector("[role=tablist]");
		expect(list.getAttribute("aria-label")).toBe("Parts");
		expect(tabs().map((tab) => tab.textContent)).toEqual(["Alpha", "Beta", "Gamma"]);
		expect(tabs().map((tab) => tab.getAttribute("aria-selected"))).toEqual(["true", "false", "false"]);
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

	it("arrows move and wrap around, Home and End jump; focus follows", async () => {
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

describe("editor: department tabs", () => {
	async function mountApp() {
		vi.spyOn(storage, "load").mockResolvedValue({ ...emptyProject(), meta: { ...emptyProject().meta, showName: "Hamlet" } });
		const save = vi.spyOn(storage, "save").mockImplementation(() => {});
		vi.spyOn(storage, "estimate").mockResolvedValue({ usedBytes: 0, quotaBytes: 100 * GB });
		const { container } = render(<App />);
		await settle();
		const editor = container.querySelector(".editor");
		const tab = (name) => [...editor.querySelectorAll("[role=tab]")].find((element) => element.textContent === name);
		return { container, editor, tab, save };
	}

	it("four tabs, Lighting first and open with today's sections", async () => {
		const { editor } = await mountApp();
		expect([...editor.querySelectorAll("[role=tab]")].map((element) => element.textContent))
			.toEqual(["Свет", "Видео", "Звук", "Монтировка"]);
		const panel = editor.querySelector("[role=tabpanel]");
		expect(panel.getAttribute("aria-labelledby")).toBe("dept-tab-lighting");
		expect(panel.textContent).toContain(t("editor.heading"));
		expect(panel.querySelector("input[value='Hamlet']")).not.toBeNull();
	});

	it("another department shows a 'coming soon' note; back to Lighting keeps the data", async () => {
		const { editor, tab } = await mountApp();
		await run(() => tab(t("dept.video")).click());
		const panel = editor.querySelector("[role=tabpanel]");
		expect(panel.getAttribute("aria-labelledby")).toBe("dept-tab-video");
		expect(panel.textContent).toContain(t("dept.soon.title"));
		expect(panel.querySelector("input[value='Hamlet']")).toBeNull();
		await run(() => tab(t("dept.lighting")).click());
		expect(editor.querySelector("input[value='Hamlet']")).not.toBeNull();
	});

	it("the chosen tab is a UI setting: switching never changes or saves the project", async () => {
		const { tab, save, container } = await mountApp();
		const documentBefore = container.querySelector(".preview-frame").innerHTML;
		await run(() => tab(t("dept.sound")).click());
		await run(() => tab(t("dept.rigging")).click());
		await settle(50);
		expect(save).not.toHaveBeenCalled();
		expect(container.querySelector(".preview-frame").innerHTML).toBe(documentBefore);
	});
});
