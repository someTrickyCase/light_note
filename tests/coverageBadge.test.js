import { describe, expect, it } from "vitest";
import { badgeOf } from "../scripts/coverageBadge.js";

const summaryWithLines = (pct) => ({ total: { lines: { pct } } });

describe("coverage badge", () => {
	it("is a shields.io endpoint object labelled coverage", () => {
		expect(badgeOf(summaryWithLines(100))).toEqual({
			schemaVersion: 1,
			label: "coverage",
			message: "100%",
			color: "brightgreen",
		});
	});

	it("shows the line coverage rounded to one decimal", () => {
		expect(badgeOf(summaryWithLines(97.456)).message).toBe("97.5%");
		expect(badgeOf(summaryWithLines(99.99)).message).toBe("100%");
	});

	it("is green from the 95% threshold, then yellow, then red", () => {
		expect(badgeOf(summaryWithLines(95)).color).toBe("brightgreen");
		expect(badgeOf(summaryWithLines(94.9)).color).toBe("yellow");
		expect(badgeOf(summaryWithLines(80)).color).toBe("yellow");
		expect(badgeOf(summaryWithLines(79.9)).color).toBe("red");
	});
});
