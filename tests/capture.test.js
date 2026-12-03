import { describe, expect, it } from "vitest";
import { parseCaptureReport } from "../src/utils/capture.js";

const HEADER = [
	"Unit", "Channel", "Circuit", "Name", "Patch", "Mode", "Optics", "Filters",
	"Gobos", "Accessories", "Groups", "Location", "Purpose", "Focus", "Note",
	"Weight", "Rating",
];
const cells = (values) =>
	values.map((value) => `<td>${value}</td>`).join("");
const unit = ({ channel = "", name = "", patch = "", weight = "" }) => cells([
	"", channel, "", name, patch, "Control", "HPL 750/230", "", "", "", "",
	"", "", "", "", weight, "750W",
]);

function report(rows, header = HEADER) {
	return `<html><head><title>Fixture report</title></head><body>
<table><tr><td rowspan="2"><img src="data:image/png;base64,iVBORw0KGgo="></td>
<td>Sample rig Fixture report</td></tr><tr><td>Sample venue</td></tr></table>
<table class="large">
<tr class="heading"><td colspan="${header.length}">Fixtures</td></tr>
<tr class="header">${cells(header)}</tr>
${rows.map((row) => `<tr>${row}</tr>`).join("\n")}
<tr class="summary">${cells(header.map(() => ""))}</tr>
<tr class="footer"><td></td></tr>
</table></body></html>`;
}

describe("parseCaptureReport", () => {
	it("one row per unit, Qty 1, entities decoded, summary skipped", () => {
		const { fixtures, error } = parseCaptureReport(report([
			unit({ channel: "3", name: "ETC Source Four 36&#176;", patch: "1.3" }),
			unit({ name: "Par &amp; Co", weight: "4.6kg" }),
		]));
		expect(error).toBeNull();
		expect(fixtures).toHaveLength(2);
		expect(fixtures[0]).toMatchObject({
			channel: "3",
			name: `ETC Source Four 36${String.fromCodePoint(0xB0)}`,
			qty: "1",
			patch: "1.3",
			mode: "Control",
			optics: "HPL 750/230",
			rating: "750W",
			note: "",
		});
		expect(fixtures[1]).toMatchObject({ name: "Par & Co", weight: "4.6kg" });
		expect(fixtures[0].id).toMatch(/^id-/);
	});

	it("columns are read by name: reordered, missing and unknown", () => {
		const { fixtures } = parseCaptureReport(report(
			[cells(["1.7", "Wash", "spare", "12"])],
			["Patch", "Name", "Colour", "Channel"],
		));
		expect(fixtures[0]).toMatchObject({
			patch: "1.7", name: "Wash", channel: "12", unit: "", weight: "",
		});
		expect(fixtures[0]).not.toHaveProperty("colour");
	});

	it("empty lines are skipped", () => {
		const { fixtures } = parseCaptureReport(report([
			unit({ name: "A" }), cells(HEADER.map(() => " ")), unit({ name: "B" }),
		]));
		expect(fixtures.map((row) => row.name)).toEqual(["A", "B"]);
	});

	it.each([
		["empty", ""],
		["empty", undefined],
		["notReport", "<html><body><p>Hello</p></body></html>"],
		["notReport", report([], ["Unit", "Channel"])],
		["noFixtures", report([])],
	])("gives the error code %s, no rows, no crash", (code, input) => {
		expect(parseCaptureReport(input)).toEqual({ fixtures: [], error: code });
	});
});
