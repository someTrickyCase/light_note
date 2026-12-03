import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { readProjectFromHTML } from "../src/utils/projectFile.js";
import { renderExportHTML } from "../src/utils/exportHtml.jsx";
import { DICT } from "../src/i18n/dict.js";
import { makePng } from "./helpers.js";
import { chooseInMenu, render, run, settle, waitFor } from "./react.jsx";

const ru = DICT.ru;
const GB = 1024 ** 3;
const PHOTO = makePng(20, 10, "#0a0");

function sampleProject() {
	const project = emptyProject();
	return {
		...project,
		departmentsOff: ["rigging"],
		meta: { ...project.meta, showName: "Hamlet" },
		commentary: "Lighting notes",
		photos: [{
			id: "p1", src: PHOTO, tag: "Aura", caption: "", order: 0,
			width: 20, height: 10,
		}],
		departments: {
			...project.departments,
			video: { ...project.departments.video, time: "1 h" },
		},
	};
}

const titlesIn = (root) => [...root.querySelectorAll(".doc__dept-title")]
	.map((title) => title.textContent);

afterEach(() => {
	vi.restoreAllMocks();
	delete document.documentElement.dataset.printOff;
});

describe("renderExportHTML with chosen departments", () => {
	it("shows only them, but keeps the whole project as data", async () => {
		const html = await renderExportHTML(sampleProject(), {
			departments: ["video"],
		});
		const page = new DOMParser().parseFromString(html, "text/html");
		expect(titlesIn(page)).toEqual([ru["dept.video"]]);
		const opened = await readProjectFromHTML(html);
		expect(opened.commentary).toBe("Lighting notes");
		expect(opened.photos[0].src).toBe(PHOTO);
		expect(opened.departmentsOff).toEqual(["rigging"]);
	});
});

describe("output dialog", () => {
	async function mountApp() {
		vi.spyOn(storage, "load").mockResolvedValue(sampleProject());
		vi.spyOn(storage, "save").mockImplementation(() => {});
		vi.spyOn(storage, "estimate")
			.mockResolvedValue({ usedBytes: 0, quotaBytes: 100 * GB });
		const { container } = render(<App />);
		await settle();
		const open = (label) =>
			chooseInMenu(container, ru["menu.exportGroup"], label);
		const dialog = () => container.querySelector(".output-dialog");
		const boxes = () => [...dialog().querySelectorAll("label")]
			.map((label) => [label.textContent, label.querySelector("input")]);
		const tick = (name) => run(() => boxes()
			.find(([text]) => text === name)[1].click());
		const button = (label) => [...dialog().querySelectorAll("button")]
			.find((element) => element.textContent === label);
		return { open, dialog, boxes, tick, button };
	}

	it("lists the departments that are on; empty ones start unticked",
		async () => {
		const { open, dialog, boxes } = await mountApp();
		const print = vi.spyOn(globalThis, "print").mockImplementation(() => {});
		await open(ru["menu.print"]);
		expect(dialog().open).toBe(true);
		expect(dialog().textContent).toContain(ru["output.title.print"]);
		expect(boxes().map(([text, input]) => [text, input.checked])).toEqual([
			[ru["dept.lighting"], true],
			[ru["dept.video"], true],
			[ru["dept.sound"], false],
		]);
		expect(print).not.toHaveBeenCalled();
	});

	it("nothing ticked: the button is off; Cancel closes", async () => {
		const { open, dialog, tick, button } = await mountApp();
		const print = vi.spyOn(globalThis, "print").mockImplementation(() => {});
		await open(ru["menu.print"]);
		await tick(ru["dept.lighting"]);
		await tick(ru["dept.video"]);
		expect(button(ru["output.print"]).disabled).toBe(true);
		await run(() => button(ru["common.cancel"]).click());
		expect(dialog().open).toBe(false);
		expect(print).not.toHaveBeenCalled();
	});

	it("prints only the ticked departments, then cleans up", async () => {
		const { open, dialog, tick, button } = await mountApp();
		const hiddenWhilePrinting = [];
		vi.spyOn(globalThis, "print").mockImplementation(() => {
			hiddenWhilePrinting.push(document.documentElement.dataset.printOff);
		});
		await open(ru["menu.print"]);
		await tick(ru["dept.lighting"]);
		await run(() => button(ru["output.print"]).click());
		expect(hiddenWhilePrinting).toEqual(["lighting sound rigging"]);
		expect(dialog().open).toBe(false);
		globalThis.dispatchEvent(new Event("afterprint"));
		expect(document.documentElement.dataset.printOff).toBeUndefined();
	});

	it("exports only the ticked departments", async () => {
		const { open, tick, button } = await mountApp();
		const hrefs = [];
		vi.spyOn(HTMLAnchorElement.prototype, "click")
			.mockImplementation(function click() { hrefs.push(this.href); });
		await open(ru["menu.export"]);
		await tick(ru["dept.video"]);
		await run(() => button(ru["output.export"]).click());
		await waitFor(() => expect(hrefs).toHaveLength(1));
		const html = await (await fetch(hrefs[0])).text();
		const page = new DOMParser().parseFromString(html, "text/html");
		expect(titlesIn(page)).toEqual([ru["dept.lighting"]]);
	});
});
