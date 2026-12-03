export const FIXTURE_FIELDS = [
	"unit", "channel", "circuit", "name", "qty", "patch", "mode", "optics",
	"filters", "gobos", "accessories", "groups", "location", "purpose",
	"focus", "note", "weight", "rating",
];

export const isFilledFixture = (row) =>
	FIXTURE_FIELDS.some((key) => key !== "qty" && row[key] !== "");
