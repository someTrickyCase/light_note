import { describe, expect, it } from "vitest";
import { DEPARTMENTS, SCHEMA_VERSION, emptyProject, isEmptyProject } from "../src/state/model.js";

describe("model: departments", () => {
	it("four departments, Lighting first", () => {
		expect(DEPARTMENTS).toEqual(["lighting", "video", "sound", "rigging"]);
	});

	it("schema v2: a new project has an empty slot for every department except Lighting", () => {
		expect(SCHEMA_VERSION).toBe(2);
		expect(emptyProject().departments).toEqual({ video: {}, sound: {}, rigging: {} });
	});

	it("Lighting stays at the top level (today's fields)", () => {
		expect(emptyProject()).toHaveProperty("fixtures");
		expect(emptyProject().departments).not.toHaveProperty("lighting");
	});

	it("a project with data in a department is not empty", () => {
		const project = emptyProject();
		expect(isEmptyProject({ ...project, departments: { ...project.departments, video: { server: "x" } } })).toBe(false);
	});
});
