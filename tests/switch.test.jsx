import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import "../src/styles/index.css";
import { Switch } from "../src/components/Switch.jsx";
import { Topbar } from "../src/Topbar.jsx";
import { I18nProvider } from "../src/i18n/I18nProvider.jsx";
import { ProjectProvider } from "../src/state/ProjectProvider.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject } from "../src/state/model.js";
import { render, run, settle } from "./react.jsx";

const KEY = "tld.locale.v1";

afterEach(() => {
	vi.restoreAllMocks();
	localStorage.removeItem(KEY);
	document.documentElement.lang = "ru";
});

describe("Switch", () => {
	function Controlled({ initial = false, ...props }) {
		const [on, setOn] = useState(initial);
		return <Switch checked={on} onChange={setOn} {...props} />;
	}

	it("a native button with role=switch, a name and its state", () => {
		const { container } = render(<Controlled label="Video" />);
		const control = container.querySelector("[role=switch]");
		expect(control.tagName).toBe("BUTTON");
		expect(control.type).toBe("button");
		expect(control.getAttribute("aria-label")).toBe("Video");
		expect(control.getAttribute("aria-checked")).toBe("false");
	});

	it("a click anywhere toggles it, both ways", async () => {
		const changes = [];
		const { container } = render(<Controlled label="Video" />);
		const control = container.querySelector("[role=switch]");
		await run(() => control.click());
		expect(control.getAttribute("aria-checked")).toBe("true");
		await run(() => control.click());
		expect(control.getAttribute("aria-checked")).toBe("false");
		const { container: other } = render(<Switch checked label="X" onChange={(value) => changes.push(value)} />);
		await run(() => other.querySelector("[role=switch]").click());
		expect(changes).toEqual([false]);
	});

	it("optional texts on both sides are visual only; the active side is marked", async () => {
		const { container } = render(<Controlled label="English" offText="RU" onText="EN" />);
		const control = container.querySelector("[role=switch]");
		const sides = [...control.querySelectorAll(".switch__side")];
		expect(sides.map((side) => side.textContent)).toEqual(["RU", "EN"]);
		expect(sides.every((side) => side.getAttribute("aria-hidden") === "true")).toBe(true);
		expect(control.querySelector(".switch__side.is-active").textContent).toBe("RU");
		await run(() => control.click());
		expect(control.querySelector(".switch__side.is-active").textContent).toBe("EN");
	});

	it("without side texts it is just the track", () => {
		const { container } = render(<Controlled label="Sound" />);
		expect(container.querySelectorAll(".switch__side")).toHaveLength(0);
		expect(container.querySelector(".switch__track")).not.toBeNull();
	});
});

describe("language switch in the top bar", () => {
	async function mount() {
		vi.spyOn(storage, "load").mockResolvedValue(emptyProject());
		vi.spyOn(storage, "save").mockImplementation(() => {});
		const { container } = render(<I18nProvider><ProjectProvider><Topbar /></ProjectProvider></I18nProvider>);
		await settle();
		return { container, control: container.querySelector(".topbar [role=switch]") };
	}

	it("RU | EN, off = Russian (the default), named 'English'", async () => {
		const { control } = await mount();
		expect(control.textContent).toBe("RUEN");
		expect(control.getAttribute("aria-label")).toBe("English");
		expect(control.getAttribute("aria-checked")).toBe("false");
	});

	it("one click switches the whole app to English and back; the choice is saved", async () => {
		const { container, control } = await mount();
		await run(() => control.click());
		expect(document.documentElement.lang).toBe("en");
		expect(container.querySelector(".menu__button").textContent).toBe("Menu");
		expect(localStorage.getItem(KEY)).toBe("en");
		await run(() => control.click());
		expect(document.documentElement.lang).toBe("ru");
		expect(container.querySelector(".menu__button").textContent).toBe("Меню");
	});
});
