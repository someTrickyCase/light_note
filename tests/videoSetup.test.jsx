import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "@vitest/browser/context";
import "../src/styles/index.css";
import App from "../src/App.jsx";
import { storage } from "../src/state/storage.js";
import { emptyProject, emptyVideo } from "../src/state/model.js";
import { projectReducer } from "../src/state/reducer.js";
import { DICT } from "../src/i18n/dict.js";
import { render, run, settle } from "./react.jsx";

const ru = DICT.ru;
const EMPTY_VALUE = String.fromCodePoint(0x20_14);
const GB = 1024 ** 3;

afterEach(() => vi.restoreAllMocks());

describe("reducer: VIDEO_SETUP", () => {
	it("patches the video setup and keeps the rest", () => {
		const state = emptyProject();
		const next = projectReducer(state, {
			type: "VIDEO_SETUP",
			patch: { server: "QLab" },
		});
		expect(next.departments.video.setup)
			.toEqual({ ...emptyVideo().setup, server: "QLab" });
		expect(next.departments.sound).toBe(state.departments.sound);
		expect(state.departments.video.setup.server).toBe("");
	});
});

describe("video setup block", () => {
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
		const openVideo = () => run(() => {
			[...editor.querySelectorAll("[role=tab]")]
				.find((tab) => tab.textContent === ru["dept.video"])
				.click();
		});
		const field = (key) => [...editor.querySelectorAll("input, textarea")]
			.find((element) => element.placeholder === ru[`video.setup.${key}.ph`]);
		const section = () => [...preview.querySelectorAll(".doc__section")]
			.find((element) => element.textContent
				.includes(ru["doc.section.video.setup"]));
		return { editor, openVideo, field, section, save };
	}

	it("the Video tab has a setup group with five fields", async () => {
		const { editor, openVideo, field } = await mountApp();
		await openVideo();
		expect(editor.textContent).toContain(ru["video.setup"]);
		const keys = ["time", "crew", "server", "source", "notes"];
		const missing = keys.filter((key) => field(key) === undefined);
		expect(missing).toEqual([]);
		expect(editor.textContent).not.toContain(ru["dept.soon.title"]);
	});

	it("typing fills the document tiles and saves the project", async () => {
		const { openVideo, field, section, save } = await mountApp();
		expect(section()).toBeUndefined();
		await openVideo();
		await userEvent.fill(field("time"), "2 h");
		await userEvent.fill(field("server"), "QLab");
		await settle(50);
		const tiles = [...section().querySelectorAll(".doc__time")]
			.map((tile) => tile.textContent);
		expect(tiles).toEqual([
			`${ru["video.setup.time"]}2 h`,
			`${ru["video.setup.crew"]}${EMPTY_VALUE}`,
			`${ru["video.setup.server"]}QLab`,
		]);
		expect(save.mock.lastCall[0].departments.video.setup)
			.toMatchObject({ time: "2 h", server: "QLab" });
	});

	it("notes show under the tiles, with markdown formatting", async () => {
		const video = { ...emptyVideo(), setup: { ...emptyVideo().setup } };
		video.setup.notes = "**Spare** lamp\n\n- in the booth";
		const departments = { ...emptyProject().departments, video };
		const { section } = await mountApp({ departments });
		const note = section().querySelector(".doc__note");
		expect(note.querySelector("strong").textContent).toBe("Spare");
		expect(note.querySelector("li").textContent).toBe("in the booth");
		expect(note.innerHTML).not.toContain("**");
	});

	it("the notes field has the commentary markdown toolbar", async () => {
		const { editor, openVideo, field } = await mountApp();
		await openVideo();
		const toolbars = editor.querySelectorAll("[role=toolbar]");
		expect(toolbars).toHaveLength(1);
		const bold = [...toolbars[0].querySelectorAll("button")]
			.find((button) => button.title === ru["md.bold.title"]);
		field("notes").setSelectionRange(0, 0);
		await run(() => bold.click());
		await settle(50);
		expect(field("notes").value).toBe(`**${ru["md.bold.ph"]}**`);
	});

	async function sourceIn(source) {
		const setup = { ...emptyVideo().setup, source };
		const video = { ...emptyVideo(), setup };
		const departments = { ...emptyProject().departments, video };
		const { section } = await mountApp({ departments });
		return section().querySelector(".doc__source");
	}

	it("the source location shows under the tiles as plain text", async () => {
		const source = await sourceIn("Stored in the general show folder");
		expect(source.textContent)
			.toBe(`${ru["video.setup.source"]}Stored in the general show folder`);
		expect(source.querySelector("a")).toBeNull();
	});

	it("even a web address is plain text, never a link", async () => {
		const source = await sourceIn("https://drive.example/hamlet-video");
		expect(source.querySelector("a")).toBeNull();
	});

	it("is hidden in the document while Video is off", async () => {
		const video = { ...emptyVideo(), setup: { ...emptyVideo().setup } };
		video.setup.time = "2 h";
		const departments = { ...emptyProject().departments, video };
		const { section } = await mountApp({
			departments,
			departmentsOff: ["video"],
		});
		expect(section()).toBeUndefined();
	});
});
