import { describe, expect, it } from "vitest";
import { projectReducer as reducer } from "../src/state/reducer.js";
import { emptyProject } from "../src/state/model.js";

const toggle = (state, id) => reducer(state, { type: "DEPT_TOGGLE", id });

describe("reducer: DEPT_TOGGLE", () => {
	it("switches a department off and on again", () => {
		const off = toggle(emptyProject(), "lighting");
		expect(off.departmentsOff).toEqual(["lighting"]);
		expect(toggle(off, "lighting").departmentsOff).toEqual([]);
	});

	it("keeps the last department that is on", () => {
		const state = {
			...emptyProject(),
			departmentsOff: ["lighting", "video", "sound"],
		};
		expect(toggle(state, "rigging")).toBe(state);
	});
});
