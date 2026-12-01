import { describe, expect, it } from "vitest";
import {
	DEPARTMENTS,
	SCHEMA_VERSION,
	emptyProject,
	emptyRigging,
	emptySound,
	emptyVideo,
	isEmptyProject,
} from "../src/state/model.js";

describe("model: departments", () => {
	it("four departments, Lighting first", () => {
		expect(DEPARTMENTS).toEqual(["lighting", "video", "sound", "rigging"]);
	});

	it("schema v20: every department is on in a new project", () => {
		expect(SCHEMA_VERSION).toBe(20);
		expect(emptyProject().departmentsOff).toEqual([]);
	});

	it("a new project has an empty slot for each non-Lighting part", () => {
		expect(emptyProject().departments)
			.toEqual({
				video: emptyVideo(), sound: emptySound(), rigging: emptyRigging(),
			});
	});

	it("an empty video part: the same shape as other departments", () => {
		expect(emptyVideo()).toEqual({
			time: "",
			crew: [],
			equipment: [],
			plots: [],
			gallery: [],
			content: [],
			cues: [],
			notes: "",
		});
		expect(emptyVideo()).not.toBe(emptyVideo());
	});

	it("Lighting stays at the top level (today's fields)", () => {
		expect(emptyProject()).toHaveProperty("fixtures");
		expect(emptyProject().departments).not.toHaveProperty("lighting");
	});

	it("a project with data in a department is not empty", () => {
		const project = emptyProject();
		const departments = { ...project.departments, video: { server: "x" } };
		expect(isEmptyProject({ ...project, departments })).toBe(false);
	});
});
