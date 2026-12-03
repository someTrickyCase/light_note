import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "@vitest/browser/context";
import "../src/styles/index.css";
import { Menu } from "../src/components/Menu.jsx";
import { ChoiceDialog } from "../src/components/ChoiceDialog.jsx";
import { isHtmlFile, useHtmlDrop } from "../src/utils/useHtmlDrop.js";
import { Topbar } from "../src/Topbar.jsx";
import { I18nProvider } from "../src/i18n/I18nProvider.jsx";
import {
	ProjectProvider,
	useProject,
} from "../src/state/ProjectProvider.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { renderExportHTML } from "../src/utils/exportHtml.jsx";
import { dismissToast, getToastQueue } from "../src/utils/toast.js";
import { makeTranslator } from "../src/i18n/translate.js";
import { LOCALE_NAMES } from "../src/i18n/dict.js";
import { makePng } from "./helpers.js";
import {
	chooseInMenu, confirmOutput, render, run, settle, waitFor,
} from "./react.jsx";

const { t, tn } = makeTranslator("ru");

const HAMLET = "\u0413\u0430\u043C\u043B\u0435\u0442";
const NUTCRACKER = "\u0429\u0435\u043B\u043A\u0443\u043D\u0447\u0438\u043A";
const NEW_SHOW = "\u041D\u043E\u0432\u043E\u0435";
const OLD_SHOW = "\u0421\u0442\u0430\u0440\u043E\u0435";

afterEach(() => {
	vi.restoreAllMocks();
	for (const toast of getToastQueue()) { dismissToast(toast.id); }
});

const keydown = (element, key) => run(() => {
	const init = { key, bubbles: true, cancelable: true };
	element.dispatchEvent(new KeyboardEvent("keydown", init));
});

const dispatchIn = (element, event) =>
	run(() => { element.dispatchEvent(event); });

const pointerdown = (element) =>
	dispatchIn(element, new PointerEvent("pointerdown", { bubbles: true }));

const textsOf = (elements) =>
	[...elements].map((element) => element.textContent);

describe("Menu", () => {
	function setup() {
		const calls = [];
		const items = [
			{ label: "One", onSelect: () => calls.push("one") },
			{ separator: true, id: "sep" },
			{ label: "Two", onSelect: () => calls.push("two") },
			{ label: "Three", onSelect: () => calls.push("three") },
		];
		const { container } = render(
			<Menu label="File" items={items} className="extra" />,
		);
		const button = container.querySelector(".menu__button");
		const list = () => container.querySelector("[role=menu]");
		const focused = () => document.activeElement.textContent;
		return { container, button, list, focused, calls };
	}

	it("is closed at first; click opens it with focus on the first "
		+ "item", async () => {
		const { container, button, list, focused } = setup();
		expect(container.firstChild.className).toBe("menu extra");
		expect(button.getAttribute("aria-label")).toBe("File");
		expect(button.textContent).toBe("");
		const burger = button.querySelector(".menu__burger");
		expect(burger.getAttribute("aria-hidden")).toBe("true");
		expect(button.getAttribute("aria-haspopup")).toBe("menu");
		expect(button.getAttribute("aria-expanded")).toBe("false");
		expect(list()).toBeNull();
		await run(() => button.click());
		expect(button.getAttribute("aria-expanded")).toBe("true");
		expect(button.getAttribute("aria-controls")).toBe(list().id);
		expect(textsOf(list().querySelectorAll("[role=menuitem]")))
			.toEqual(["One", "Two", "Three"]);
		expect(list().querySelectorAll("[role=separator]")).toHaveLength(1);
		expect(focused()).toBe("One");
		await run(() => button.click());
		expect(list()).toBeNull();
	});

	it("choosing an item closes the menu and runs it", async () => {
		const { button, list, calls } = setup();
		await run(() => button.click());
		await run(() => list().querySelectorAll("[role=menuitem]")[1].click());
		expect(calls).toEqual(["two"]);
		expect(list()).toBeNull();
	});

	it("keyboard: Down on the button opens; Up, Down, Home, End move "
		+ "and wrap; Esc closes back to the button", async () => {
		const { button, list, focused } = setup();
		await keydown(button, "a");
		expect(list()).toBeNull();
		await keydown(button, "ArrowDown");
		expect(focused()).toBe("One");
		await keydown(list(), "ArrowDown");
		expect(focused()).toBe("Two");
		await keydown(list(), "End");
		expect(focused()).toBe("Three");
		await keydown(list(), "ArrowDown");
		expect(focused()).toBe("One");
		await keydown(list(), "ArrowUp");
		expect(focused()).toBe("Three");
		await keydown(list(), "Home");
		expect(focused()).toBe("One");
		await keydown(list(), "x");
		expect(focused()).toBe("One");
		await keydown(list(), "Escape");
		expect(list()).toBeNull();
		expect(document.activeElement).toBe(button);
	});

	it("Tab or a click outside closes it; a click inside "
		+ "doesn't", async () => {
		const { button, list } = setup();
		await run(() => button.click());
		await keydown(list(), "Tab");
		expect(list()).toBeNull();
		await run(() => button.click());
		await pointerdown(list());
		expect(list()).not.toBeNull();
		await pointerdown(document.body);
		expect(list()).toBeNull();
	});

	it("headings are labels (not focusable); "
		+ "choices are radios that keep the menu open", async () => {
		const picked = [];
		const items = [
			{ heading: "Theme", id: "h" },
			{ label: "Dark", checked: true, onSelect: () => picked.push("dark") },
			{ label: "Light", checked: false, onSelect: () => picked.push("light") },
			{ label: "Act", onSelect: () => picked.push("act") },
		];
		const { container } = render(<Menu label="Menu" items={items} />);
		const menu = () => container.querySelector("[role=menu]");
		await run(() => container.querySelector(".menu__button").click());
		const heading = container.querySelector(".menu__heading");
		expect(heading.textContent).toBe("Theme");
		expect(heading.getAttribute("role")).toBe("presentation");
		const radios = [...container.querySelectorAll("[role=menuitemradio]")];
		const radioState = (radio) => [
			radio.textContent,
			radio.getAttribute("aria-checked"),
			radio.classList.contains("is-checked"),
		];
		expect(radios.map((radio) => radioState(radio)))
			.toEqual([["Dark", "true", true], ["Light", "false", false]]);
		const action = () => container.querySelector("[role=menuitem]");
		expect(action().hasAttribute("aria-checked")).toBe(false);
		expect(document.activeElement.textContent).toBe("Dark");
		await keydown(menu(), "ArrowUp");
		expect(document.activeElement.textContent).toBe("Act");
		await run(() => radios[1].click());
		expect(picked).toEqual(["light"]);
		expect(menu()).not.toBeNull();
		await run(() => action().click());
		expect(picked).toEqual(["light", "act"]);
		expect(menu()).toBeNull();
	});
});

describe("Menu: flyout submenus", () => {
	function setup() {
		const calls = [];
		const items = [
			{ id: "file", label: "File", items: [
				{ label: "New", onSelect: () => calls.push("new") },
				{ label: "Open", onSelect: () => calls.push("open") },
			] },
			{ id: "theme", label: "Theme", items: [
				{ label: "Dark", checked: true, onSelect: () => calls.push("dark") },
				{ label: "Light", checked: false, onSelect: () => calls.push("light") },
			] },
		];
		const { container } = render(<Menu label="Menu" items={items} />);
		const button = container.querySelector(".menu__button");
		const parentSelector = "[role=menuitem][aria-haspopup=menu]";
		const parent = (label) =>
			[...container.querySelectorAll(parentSelector)]
				.find((element) => element.textContent === label);
		const flyout = () => container.querySelector(".menu__flyout");
		const flyoutItems = () =>
			textsOf(flyout().querySelectorAll("[role^=menuitem]"));
		const focused = () => document.activeElement.textContent;
		const hover = (element) => run(() => {
			element.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
		});
		return {
			container, button, parent, flyout, flyoutItems, focused, hover, calls,
		};
	}

	it("top items announce their submenu; none is open at "
		+ "first", async () => {
		const { button, parent, flyout } = setup();
		await run(() => button.click());
		expect(parent("File").getAttribute("aria-expanded")).toBe("false");
		expect(parent("Theme").getAttribute("aria-expanded")).toBe("false");
		expect(flyout()).toBeNull();
	});

	it("the flyout closes when the pointer leaves its top "
		+ "item", async () => {
		const { container, button, parent, flyout, hover } = setup();
		const leave = (from, to) => run(() => {
			const init = { bubbles: true, relatedTarget: to };
			from.dispatchEvent(new PointerEvent("pointerout", init));
			to.dispatchEvent(new PointerEvent("pointerover", init));
		});
		await run(() => button.click());
		await hover(parent("Theme"));
		const darkItem = flyout().querySelector("[role=menuitemradio]");
		await leave(parent("Theme"), darkItem);
		expect(flyout()).not.toBeNull();
		await leave(darkItem, container.querySelector(".menu__list"));
		expect(flyout()).toBeNull();
		expect(parent("Theme").getAttribute("aria-expanded")).toBe("false");
	});

	it("the gap between a top item and its flyout is part of "
		+ "it", async () => {
		await page.viewport(1000, 800);
		const items = [{ id: "file", label: "File", items: [{ label: "New" }] }];
		const { container } = render(
			<div style={{ paddingLeft: 400 }}>
				<Menu label="Menu" items={items} />
			</div>,
		);
		await run(() => container.querySelector(".menu__button").click());
		const parentItem = container.querySelector("[role=menuitem]");
		await run(() => parentItem.click());
		const flyout = container.querySelector(".menu__flyout");
		const gapEnd = parentItem.getBoundingClientRect().left;
		const gapStart = flyout.getBoundingClientRect().right;
		expect(gapEnd).toBeGreaterThan(gapStart);
		const middle = parentItem.getBoundingClientRect().top + 4;
		const atGap = document.elementFromPoint((gapStart + gapEnd) / 2, middle);
		expect(flyout.contains(atGap)).toBe(true);
	});

	it("hover opens a flyout without moving focus; "
		+ "hovering another one switches", async () => {
		const { button, parent, flyout, flyoutItems, focused, hover } = setup();
		await run(() => button.click());
		await hover(parent("Theme"));
		expect(parent("Theme").getAttribute("aria-expanded")).toBe("true");
		expect(flyout().getAttribute("role")).toBe("menu");
		expect(flyout().getAttribute("aria-label")).toBe("Theme");
		expect(flyoutItems()).toEqual(["Dark", "Light"]);
		expect(focused()).toBe("File");
		await hover(parent("File"));
		expect(flyoutItems()).toEqual(["New", "Open"]);
		expect(parent("Theme").getAttribute("aria-expanded")).toBe("false");
	});

	it("a click on a parent toggles its flyout", async () => {
		const { button, parent, flyout } = setup();
		await run(() => button.click());
		await run(() => parent("File").click());
		expect(flyout()).not.toBeNull();
		await run(() => parent("File").click());
		expect(flyout()).toBeNull();
	});

	it("keyboard: right, Enter, Space open and go inside; "
		+ "up/down stay inside; left and Escape go back; "
		+ "Escape again closes all", async () => {
		const { button, parent, flyout, focused } = setup();
		await keydown(button, "ArrowDown");
		await keydown(document.activeElement, "ArrowRight");
		expect(focused()).toBe("New");
		await keydown(document.activeElement, "ArrowDown");
		expect(focused()).toBe("Open");
		await keydown(document.activeElement, "ArrowDown");
		expect(focused()).toBe("New");
		await keydown(document.activeElement, "ArrowLeft");
		expect(focused()).toBe("File");
		expect(flyout()).toBeNull();
		await keydown(document.activeElement, "ArrowDown");
		await keydown(document.activeElement, "Enter");
		expect(focused()).toBe("Dark");
		await keydown(document.activeElement, "Escape");
		expect(focused()).toBe("Theme");
		await keydown(document.activeElement, " ");
		expect(focused()).toBe("Dark");
		await keydown(document.activeElement, "Escape");
		await keydown(document.activeElement, "Escape");
		expect(document.activeElement).toBe(button);
		expect(parent("File")).toBeUndefined();
	});

	it("checkbox items keep the menu open, arrows reach them", async () => {
		const toggled = [];
		const box = (label, checked, disabled = false) => ({
			label,
			checked,
			disabled,
			checkbox: true,
			onSelect: () => toggled.push(label),
		});
		const items = [
			{ heading: "Departments", id: "h" },
			box("Video", true),
			box("Sound", false),
			box("Last", true, true),
		];
		const { container } = render(<Menu label="Menu" items={items} />);
		await run(() => container.querySelector(".menu__button").click());
		const boxes = [...container.querySelectorAll("[role=menuitemcheckbox]")];
		const state = (element) => [
			element.textContent,
			element.getAttribute("aria-checked"),
			element.classList.contains("is-checked"),
			element.getAttribute("aria-disabled"),
		];
		expect(boxes.map((element) => state(element))).toEqual([
			["Video", "true", true, null],
			["Sound", "false", false, null],
			["Last", "true", true, "true"],
		]);
		const radios = container.querySelectorAll("[role=menuitemradio]");
		expect(radios).toHaveLength(0);
		expect(document.activeElement.textContent).toBe("Video");
		await keydown(document.activeElement, "ArrowDown");
		expect(document.activeElement.textContent).toBe("Sound");
		await run(() => boxes[1].click());
		await run(() => boxes[2].click());
		expect(toggled).toEqual(["Sound"]);
		expect(container.querySelector("[role=menu]")).not.toBeNull();
	});

	it("a checkbox item is plain text: bold and accent when on", async () => {
		const items = [
			{ label: "On", checked: true, checkbox: true, onSelect: () => {} },
			{ label: "Off", checked: false, checkbox: true, onSelect: () => {} },
		];
		const { container } = render(<Menu label="Menu" items={items} />);
		await run(() => container.querySelector(".menu__button").click());
		const [on, off] = container.querySelectorAll("[role=menuitemcheckbox]");
		const marker = (element) => getComputedStyle(element, "::before").content;
		expect([marker(on), marker(off)]).toEqual(["none", "none"]);
		expect(getComputedStyle(on).fontWeight).toBe("700");
		expect(getComputedStyle(off).fontWeight).not.toBe("700");
		expect(getComputedStyle(on).color).not.toBe(getComputedStyle(off).color);
	});

	it("an action in a flyout runs and closes everything; "
		+ "a choice keeps it open and is marked", async () => {
		const { container, button, parent, flyout, calls } = setup();
		await run(() => button.click());
		await run(() => parent("Theme").click());
		const dark = flyout().querySelector("[role=menuitemradio]");
		expect([
			dark.getAttribute("aria-checked"),
			dark.classList.contains("is-checked"),
		]).toEqual(["true", true]);
		await run(() => flyout().querySelectorAll("[role=menuitemradio]")[1].click());
		expect(flyout()).not.toBeNull();
		await run(() => parent("File").click());
		await run(() => flyout().querySelector("[role=menuitem]").click());
		expect(calls).toEqual(["light", "new"]);
		expect(container.querySelector("[role=menu]")).toBeNull();
		await run(() => button.click());
		expect(flyout()).toBeNull();
	});
});

describe("ChoiceDialog", () => {
	const BODY = "Body text";
	function Harness({ open, onA = () => {}, onCancel = () => {} }) {
		const choices = [
			{ label: "A", variant: "primary", onSelect: onA },
			{ label: "B", variant: "danger", onSelect: () => {} },
		];
		return (
			<ChoiceDialog
				open={open}
				title="Replace?"
				cancelLabel="Cancel"
				onCancel={onCancel}
				choices={choices}
			>
				<p>{BODY}</p>
			</ChoiceDialog>
		);
	}

	it("closed: an empty <dialog>; open: modal with title, body, choices, "
		+ "cancel; focus on the first choice", async () => {
		const { container, rerender } = render(<Harness open={false} />);
		const dialog = container.querySelector("dialog");
		expect(dialog.open).toBe(false);
		expect(dialog.textContent).toBe("");
		rerender(<Harness open />);
		await settle();
		expect(dialog.open).toBe(true);
		expect(dialog.matches(":modal")).toBe(true);
		expect(dialog.querySelector("#choice-dialog-title").textContent)
			.toBe("Replace?");
		expect(dialog.getAttribute("aria-labelledby")).toBe("choice-dialog-title");
		expect(textsOf(dialog.querySelectorAll("button")))
			.toEqual(["A", "B", "Cancel"]);
		expect(document.activeElement.textContent).toBe("A");
		rerender(<Harness open={false} />);
		expect(dialog.open).toBe(false);
	});

	it("buttons call their handlers; Esc and Cancel call onCancel "
		+ "and leave closing to the owner", async () => {
		const onA = vi.fn();
		const onCancel = vi.fn();
		const { container } = render(
			<Harness open onA={onA} onCancel={onCancel} />,
		);
		const dialog = container.querySelector("dialog");
		await run(() => dialog.querySelector("button").click());
		expect(onA).toHaveBeenCalledOnce();
		await dispatchIn(dialog, new Event("cancel", { cancelable: true }));
		expect(onCancel).toHaveBeenCalledOnce();
		expect(dialog.open).toBe(true);
		await run(() => [...dialog.querySelectorAll("button")].at(-1).click());
		expect(onCancel).toHaveBeenCalledTimes(2);
	});
});

describe("useHtmlDrop", () => {
	const drop = (target, files, { handledByFileDrop = false } = {}) => {
		const transfer = new DataTransfer();
		for (const file of files) { transfer.items.add(file); }
		const event = new DragEvent("drop", {
			bubbles: true,
			cancelable: true,
			dataTransfer: transfer,
		});
		if (handledByFileDrop) { event.preventDefault(); }
		target.dispatchEvent(event);
		return event;
	};
	function Probe({ onDrop }) {
		useHtmlDrop(onDrop);
		return null;
	}
	const html = new File(["<p>x</p>"], "show.HTML", { type: "" });
	const png = new File(["x"], "a.png", { type: "image/png" });
	const drag = (type, dataTransfer) =>
		new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer });

	it("isHtmlFile: by type or by extension", () => {
		expect(isHtmlFile(new File([""], "a", { type: "text/html" }))).toBe(true);
		expect(isHtmlFile(new File([""], "b.htm"))).toBe(true);
		expect(isHtmlFile(html)).toBe(true);
		expect(isHtmlFile(png)).toBe(false);
	});

	it("files dropped on the window: the first HTML, or null if none; "
		+ "the browser doesn't open them", () => {
		const onDrop = vi.fn();
		render(<Probe onDrop={onDrop} />);
		const event = drop(document.body, [png, html]);
		expect(onDrop).toHaveBeenLastCalledWith(html);
		expect(event.defaultPrevented).toBe(true);
		drop(document.body, [png]);
		expect(onDrop).toHaveBeenLastCalledWith(null);
	});

	it("dragover with files is allowed (needed for drop); "
		+ "text drags and handled drops are left alone", () => {
		const onDrop = vi.fn();
		render(<Probe onDrop={onDrop} />);
		const files = new DataTransfer();
		files.items.add(png);
		const over = drag("dragover", files);
		document.body.dispatchEvent(over);
		expect(over.defaultPrevented).toBe(true);
		const text = new DataTransfer();
		text.setData("text/plain", "hi");
		const textOver = drag("dragover", text);
		document.body.dispatchEvent(textOver);
		expect(textOver.defaultPrevented).toBe(false);
		document.body.dispatchEvent(drag("drop", text));
		drop(document.body, [html], { handledByFileDrop: true });
		expect(onDrop).not.toHaveBeenCalled();
	});

	it("uses the latest callback and stops listening after unmount", () => {
		const first = vi.fn();
		const second = vi.fn();
		const { rerender, unmount } = render(<Probe onDrop={first} />);
		rerender(<Probe onDrop={second} />);
		drop(document.body, [html]);
		expect(first).not.toHaveBeenCalled();
		expect(second).toHaveBeenCalledOnce();
		unmount();
		drop(document.body, [html]);
		expect(second).toHaveBeenCalledOnce();
	});
});

describe("Topbar: open / new / export", () => {
	const loaded = (overrides = {}) => ({
		...emptyProject(),
		...overrides,
		meta: { ...emptyProject().meta, ...overrides.meta },
	});

	let current;
	function Probe() {
		current = useProject();
		return null;
	}
	const finishLoadingInsideAct = () => settle();
	async function mount(project) {
		vi.spyOn(storage, "load").mockResolvedValue(project);
		const save = vi.spyOn(storage, "save").mockImplementation(() => {});
		const view = render(
			<I18nProvider initialLocale="ru">
				<ProjectProvider>
					<Topbar />
					<Probe />
				</ProjectProvider>
			</I18nProvider>,
		);
		await finishLoadingInsideAct();
		expect(current).toEqual(project);
		const menuItem = (group, label) => chooseInMenu(view.container, group, label);
		const dialog = () => view.container.querySelector(".choice-dialog");
		const choose = (label) => run(() => [...dialog()
			.querySelectorAll("button")]
			.find((button) => button.textContent === label)
			.click());
		const pick = async (file) => {
			const input = view.container.querySelector("input[type=file]");
			const transfer = new DataTransfer();
			transfer.items.add(file);
			input.files = transfer.files;
			await dispatchIn(input, new Event("change", { bubbles: true }));
		};
		return { ...view, menuItem, dialog, choose, pick, save };
	}
	function captureDownloads() {
		const names = [];
		vi.spyOn(HTMLAnchorElement.prototype, "click")
			.mockImplementation(function click() { names.push(this.download); });
		return names;
	}
	const exported = async (project, name = "show.html") => new File(
		[await renderExportHTML(project)],
		name,
		{ type: "text/html" },
	);
	const toasts = () => getToastQueue()
		.map((toast) => ({ tone: toast.tone, msg: toast.msg }));
	const dropOnWindow = (transfer) => dispatchIn(
		document.body,
		new DragEvent("drop", {
			bubbles: true,
			cancelable: true,
			dataTransfer: transfer,
		}),
	);

	it("one burger menu in the header: import, export, theme, font, "
		+ "language, each with a flyout, text only", async () => {
		const names = captureDownloads();
		const { container, menuItem } =
			await mount(loaded({ meta: { showName: HAMLET } }));
		expect(container.querySelectorAll(".topbar__actions button"))
			.toHaveLength(1);
		const button = container.querySelector(".menu__button");
		expect(button.getAttribute("aria-label")).toBe(t("menu.main"));
		await run(() => button.click());
		const parents = [...container.querySelectorAll(
			".menu__list > .menu__entry > [role=menuitem]",
		)];
		expect(parents.map((parent) => parent.textContent)).toEqual([
			t("menu.import"),
			t("menu.exportGroup"),
			t("menu.theme"),
			t("menu.font"),
			t("menu.language"),
		]);
		const flyout = async (parent) => {
			await run(() => parent.click());
			return [...container.querySelectorAll(".menu__flyout > *")]
				.map((row) => `${row.getAttribute("role")}:${row.textContent}`);
		};
		const items = (keys) => keys.map((key) => `menuitem:${t(key)}`);
		const radios = (labels) =>
			labels.map((label) => `menuitemradio:${label}`);
		const themes = ["graphite", "midnight", "tungsten", "light", "paper"];
		expect(await flyout(parents[0]))
			.toEqual(items(["menu.new", "menu.open"]));
		expect(await flyout(parents[1]))
			.toEqual(items(["menu.export", "menu.print"]));
		expect(await flyout(parents[2])).toEqual(
			radios(themes.map((id) => t(`appearance.theme.${id}`))),
		);
		expect(await flyout(parents[3])).toEqual(
			radios(["sans", "serif"].map((id) => t(`appearance.font.${id}`))),
		);
		expect(await flyout(parents[4]))
			.toEqual(radios([LOCALE_NAMES.ru, LOCALE_NAMES.en]));
		await run(() => button.click());
		const confirm = (label) => confirmOutput(container, label);
		await menuItem(t("menu.exportGroup"), t("menu.export"));
		expect(names).toEqual([]);
		await confirm(t("output.export"));
		await waitFor(() => expect(names).toEqual([`${HAMLET}.html`]));
		const print = vi.spyOn(globalThis, "print").mockImplementation(() => {});
		await menuItem(t("menu.exportGroup"), t("menu.print"));
		expect(print).not.toHaveBeenCalled();
		await confirm(t("output.print"));
		expect(print).toHaveBeenCalledOnce();
	});

	it("'Open HTML...' clicks the hidden file input", async () => {
		const { container, menuItem } = await mount(loaded());
		const input = container.querySelector("input[type=file]");
		expect(input.accept).toBe(".html,.htm,text/html");
		const picker = vi.spyOn(input, "click").mockImplementation(() => {});
		await menuItem(t("menu.import"), t("menu.open"));
		expect(picker).toHaveBeenCalledOnce();
	});

	it("empty project: an opened file replaces it right away, "
		+ "with a success toast", async () => {
		const project = loaded({
			meta: { showName: NUTCRACKER },
			plots: { base: makePng(30, 20), show: null },
		});
		const { pick, dialog, save } = await mount(emptyProject());
		await pick(await exported(project, "nut.html"));
		await waitFor(() => expect(current).toEqual(project));
		expect(dialog().open).toBe(false);
		expect(toasts()).toEqual([{ tone: "ok", msg: tn("open.ok", "nut.html") }]);
		expect(save).toHaveBeenLastCalledWith(project);
	});

	it("project with data: asks first; 'continue without saving' "
		+ "replaces", async () => {
		const opened = loaded({ meta: { showName: NEW_SHOW } });
		const { pick, dialog, choose } =
			await mount(loaded({ meta: { showName: OLD_SHOW } }));
		await pick(await exported(opened, "new.html"));
		await waitFor(() => expect(dialog().open).toBe(true));
		expect(dialog().textContent)
			.toContain(tn("replace.text.open", "new.html", OLD_SHOW));
		expect(current.meta.showName).toBe(OLD_SHOW);
		await choose(t("replace.discard"));
		expect(current).toEqual(opened);
		expect(dialog().open).toBe(false);
	});

	it("'download current and continue' saves the old project "
		+ "as HTML first", async () => {
		const names = captureDownloads();
		const opened = loaded({ meta: { showName: NEW_SHOW } });
		const { pick, dialog, choose } =
			await mount(loaded({ meta: { showName: OLD_SHOW } }));
		await pick(await exported(opened));
		await waitFor(() => expect(dialog().open).toBe(true));
		await choose(t("replace.save"));
		await waitFor(() => expect(current).toEqual(opened));
		expect(names).toEqual([`${OLD_SHOW}.html`]);
	});

	it("cancel keeps the current project", async () => {
		const old = loaded({ commentary: "keep me" });
		const { pick, dialog, choose } = await mount(old);
		await pick(await exported(loaded({ meta: { showName: "X" } })));
		await waitFor(() => expect(dialog().open).toBe(true));
		expect(dialog().textContent).toContain(t("replace.unnamed"));
		await choose(t("common.cancel"));
		expect(current).toEqual(old);
		expect(dialog().open).toBe(false);
	});

	it("'New project' on a project with data asks; "
		+ "on an empty project it just resets", async () => {
		const { menuItem, dialog, choose } =
			await mount(loaded({ meta: { showName: OLD_SHOW } }));
		await menuItem(t("menu.import"), t("menu.new"));
		expect(dialog().open).toBe(true);
		expect(dialog().textContent).toContain(tn("replace.text.new", OLD_SHOW));
		await choose(t("replace.discard"));
		expect(current).toEqual(emptyProject());
		expect(toasts()).toEqual([]);
		await menuItem(t("menu.import"), t("menu.new"));
		expect(dialog().open).toBe(false);
	});

	it("a file that can't be opened: sticky error, "
		+ "the project and the dialog untouched", async () => {
		const old = loaded({ commentary: "keep me" });
		const { pick, dialog } = await mount(old);
		await pick(new File(
			["<html><body>hello</body></html>"],
			"other.html",
			{ type: "text/html" },
		));
		await waitFor(() => expect(toasts()).toHaveLength(1));
		expect(getToastQueue()[0]).toMatchObject({
			tone: "err",
			ttl: 0,
			msg: t("open.error.noData"),
		});
		expect(dialog().open).toBe(false);
		expect(current).toEqual(old);
	});

	it("an unexpected read error is shown with its message", async () => {
		const { pick } = await mount(emptyProject());
		const file = new File(["x"], "bad.html", { type: "text/html" });
		vi.spyOn(file, "text").mockRejectedValue(new Error("disk gone"));
		await pick(file);
		await waitFor(() => expect(toasts()).toEqual([
			{ tone: "err", msg: tn("open.error.failed", "disk gone") },
		]));
		vi.spyOn(file, "text").mockRejectedValue("plain");
		await pick(file);
		await waitFor(() => expect(toasts().at(-1).msg)
			.toBe(tn("open.error.failed", "plain")));
	});

	it("dropping an HTML on the window opens it; "
		+ "dropping something else explains what to do", async () => {
		const opened = loaded({ meta: { showName: "Drop" } });
		await mount(emptyProject());
		const transfer = new DataTransfer();
		transfer.items.add(await exported(opened));
		await dropOnWindow(transfer);
		await waitFor(() => expect(current).toEqual(opened));
		const images = new DataTransfer();
		images.items.add(new File(["x"], "a.png", { type: "image/png" }));
		await dropOnWindow(images);
		expect(toasts().at(-1))
			.toEqual({ tone: "err", msg: t("open.error.notHtml") });
	});

	it("a non-HTML file picked via 'Open HTML...' gets the 'not HTML' "
		+ "message, not 'no data'", async () => {
		const old = loaded({ commentary: "keep me" });
		const { pick } = await mount(old);
		await pick(new File(["x"], "photo.png", { type: "image/png" }));
		expect(toasts()).toEqual([{ tone: "err", msg: t("open.error.notHtml") }]);
		expect(current).toEqual(old);
	});

	it("the same file can be picked twice in a row (input is "
		+ "reset)", async () => {
		const { container, pick } = await mount(emptyProject());
		await pick(await exported(loaded({ meta: { showName: "A" } })));
		await waitFor(() => expect(current.meta.showName).toBe("A"));
		expect(container.querySelector("input[type=file]").value)
			.toBe("");
	});
});
