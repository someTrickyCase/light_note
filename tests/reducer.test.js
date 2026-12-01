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

describe("reducer: creative team", () => {
	const names = (state) => state.meta.team.map((row) => row.name);
	const withThree = () => {
		let state = emptyProject();
		for (const name of ["A", "B", "C"]) {
			state = reducer(state, { type: "TEAM_ADD" });
			const { id } = state.meta.team.at(-1);
			state = reducer(state, { type: "TEAM_UPDATE", id, patch: { name } });
		}
		return state;
	};

	it("moves a member by one step and stops at the ends", () => {
		const state = withThree();
		const [first, second] = state.meta.team;
		const moved = reducer(state, { type: "TEAM_MOVE", id: second.id, step: -1 });
		expect(names(moved)).toEqual(["B", "A", "C"]);
		const stuck = reducer(state, { type: "TEAM_MOVE", id: first.id, step: -1 });
		expect(stuck).toBe(state);
	});

	it("deletes a member", () => {
		const state = withThree();
		const { id } = state.meta.team[1];
		expect(names(reducer(state, { type: "TEAM_DELETE", id })))
			.toEqual(["A", "C"]);
	});
});
