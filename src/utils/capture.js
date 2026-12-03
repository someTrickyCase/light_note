import { migrateFixtures } from "../state/fixtures.js";

const NAME_COLUMN = "name";
const UNIT_COUNT = "1";

const failed = (error) => ({ fixtures: [], error });

const cellTexts = (row) =>
	[...row.cells].map((cell) => cell.textContent.trim());

const isUnitRow = (row) => row.tagName === "TR" && row.className === "";

function unitRows(headerRow) {
	const rows = [];
	for (
		let row = headerRow.nextElementSibling;
		row;
		row = row.nextElementSibling
	) {
		if (isUnitRow(row)) { rows.push(cellTexts(row)); }
	}
	return rows.filter((texts) => texts.some((text) => text !== ""));
}

const toFixture = (keys) => (texts) => ({
	...Object.fromEntries(keys.map((key, index) => [key, texts[index] ?? ""])),
	qty: UNIT_COUNT,
});

export function parseCaptureReport(html) {
	if (!html || typeof html !== "string") { return failed("empty"); }
	const page = new DOMParser().parseFromString(html, "text/html");
	const headerRow = page.querySelector("tr.header");
	if (!headerRow) { return failed("notReport"); }
	const keys = cellTexts(headerRow).map((text) => text.toLowerCase());
	if (!keys.includes(NAME_COLUMN)) { return failed("notReport"); }
	const rows = unitRows(headerRow);
	if (rows.length === 0) { return failed("noFixtures"); }
	return { fixtures: migrateFixtures(rows.map(toFixture(keys))), error: null };
}
