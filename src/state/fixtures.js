import { rowsOf, textRow } from "./departments.js";

export const FIXTURE_FIELDS = [
	"unit", "channel", "circuit", "name", "qty", "patch", "mode", "optics",
	"filters", "gobos", "accessories", "groups", "location", "purpose",
	"focus", "note", "weight", "rating",
];

const fixtureRow = textRow(FIXTURE_FIELDS);

export const newFixture = () => fixtureRow({ qty: 1 });

const withSchema20Names = (saved) => ({
	...saved,
	name: saved.name ?? saved.type,
	note: saved.note ?? saved.info,
	qty: saved.qty ?? 1,
});

export const migrateFixtures = (saved) =>
	rowsOf(saved, (row) => fixtureRow(withSchema20Names(row)));
