import { describe, expect, it } from "vitest";
import { migrateVideo } from "../src/state/departments.js";
import { emptyVideo } from "../src/state/model.js";
import { DICT } from "../src/i18n/dict.js";

const ru = DICT.ru;

describe("departments: migrateVideo", () => {
	it("an old empty video part gets the full shape", () => {
		expect(migrateVideo({})).toEqual(emptyVideo());
		expect(migrateVideo(undefined)).toEqual(emptyVideo());
	});

	it("an old setup moves to the shared blocks; nothing is lost", () => {
		const setup = {
			time: "2h", crew: "2 video engineers", server: "QLab", source: "NAS",
		};
		const equipment = [{ id: "e1", device: "Projector", qty: "2" }];
		const video = migrateVideo({ setup, equipment, notes: "Spare lamp" });
		expect(video).not.toHaveProperty("setup");
		expect(video.time).toBe("2h");
		expect(video.crew).toEqual([
			{ id: expect.stringMatching(/^id-/), role: "2 video engineers", qty: "" },
		]);
		expect(video.equipment.map((row) => row.device))
			.toEqual(["QLab", "Projector"]);
		expect(video.notes)
			.toBe(`Spare lamp\n\n${ru["video.notes.source"]}: NAS`);
		expect(migrateVideo(video)).toEqual(video);
	});

	it("an empty old setup adds no crew, equipment or notes", () => {
		const setup = { time: "", crew: "", server: "", source: "" };
		expect(migrateVideo({ setup })).toEqual(emptyVideo());
		expect(migrateVideo({ setup: { source: "NAS" } }).notes)
			.toBe(`${ru["video.notes.source"]}: NAS`);
	});

	it("old setup notes move to the video notes", () => {
		const video = migrateVideo({ setup: { notes: "Spare lamp" } });
		expect(video.notes).toBe("Spare lamp");
		expect(migrateVideo({ notes: "New" }).notes).toBe("New");
	});

	it("table rows keep their known fields, get an id and text values", () => {
		const content = [{ file: "intro.mp4", length: 90, cooking: "x" }];
		const [row] = migrateVideo({ content }).content;
		expect(row.id).toBeTruthy();
		expect(row).toEqual({
			id: row.id,
			file: "intro.mp4",
			format: "",
			length: "90",
			output: "",
			notes: "",
		});
	});

	it("a v5 cue keeps its data and gets the new columns", () => {
		const cues = [{ id: "c1", num: "1", shows: "Sea", length: "2:30" }];
		expect(migrateVideo({ cues }).cues[0]).toMatchObject({ shows: "Sea",
			length: "2:30", lxCue: "", output: "", fadeIn: "", notes: "" });
	});

	it("rows keep their id; broken rows and lists are dropped", () => {
		const cues = [{ id: "c1", num: "1" }, null, "bad"];
		const video = migrateVideo({ cues, content: "bad" });
		expect(video.cues.map((cue) => cue.id)).toEqual(["c1"]);
		expect(video.cues[0]).toMatchObject({ num: "1", trigger: "" });
		expect(video.content).toEqual([]);
	});

	it("equipment is text like in Sound: an old number qty becomes text", () => {
		const equipment = [{ device: "Projector", qty: 4 }, { qty: "many" }];
		const rows = migrateVideo({ equipment }).equipment;
		expect(rows.map((row) => row.qty)).toEqual(["4", "many"]);
		expect(rows[0]).toEqual({
			id: expect.stringMatching(/^id-/), device: "Projector", qty: "4",
			position: "", specs: "", power: "", notes: "",
		});
	});

	it("the old plot list becomes plots; items without an image go", () => {
		const image = "data:image/png;base64,AA";
		const plot = [{ id: "p1", src: image }, { src: 5 }];
		const plots = [{ id: "p2", src: image, caption: "Screen" }];
		const gallery = [{ id: "g1", src: image }, { caption: "x" }];
		const video = migrateVideo({ plot, plots, gallery });
		expect(video.plots).toEqual([
			{ id: "p1", src: image, caption: "" },
			{ id: "p2", src: image, caption: "Screen" },
		]);
		expect(video.gallery).toEqual([{ id: "g1", src: image, caption: "" }]);
		expect(video).not.toHaveProperty("plot");
		expect(migrateVideo(video)).toEqual(video);
	});
});
