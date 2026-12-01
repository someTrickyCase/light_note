import { describe, expect, it } from "vitest";
import { migrateVideo } from "../src/state/departments.js";
import { emptyVideo } from "../src/state/model.js";

describe("departments: migrateVideo", () => {
	it("an old empty video part gets the full shape", () => {
		expect(migrateVideo({})).toEqual(emptyVideo());
		expect(migrateVideo(undefined)).toEqual(emptyVideo());
	});

	it("setup keeps its known fields as text", () => {
		const setup = { time: "2h", crew: 3, server: "QLab", cooking: "x" };
		expect(migrateVideo({ setup }).setup)
			.toEqual({ time: "2h", crew: "3", server: "QLab", source: "" });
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

	it("plot items keep an image and a caption; items without one go", () => {
		const plot = [{ id: "p1", src: "data:image/png;base64,AA" }, { src: 5 }];
		expect(migrateVideo({ plot }).plot).toEqual([
			{ id: "p1", src: "data:image/png;base64,AA", caption: "" },
		]);
	});
});
