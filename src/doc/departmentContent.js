import { isFilledFixture } from "./fixtureColumns.js";

const IMAGE_LISTS = new Set(["plots", "gallery"]);
const TEXT_FIELDS = ["time", "notes"];
const ROW_LISTS = ["soffits", "crew", "equipment", "plots", "gallery", "cues"];

const hasText = (value) => typeof value === "string" && value !== "";

const isShownRow = (list) => (row) => {
	if (IMAGE_LISTS.has(list)) { return hasText(row.src); }
	if (list === "crew") { return hasText(row.role); }
	return Object.entries(row).some(([key, value]) =>
		key !== "id" && hasText(value));
};

function partHasContent(part) {
	return TEXT_FIELDS.some((field) => hasText(part[field]))
		|| ROW_LISTS.some((list) => (part[list] ?? []).some(isShownRow(list)));
}

function lightingHasContent(project) {
	const { times, meta, plots } = project;
	return [times.installation, times.focus, meta.console, project.commentary]
		.some((value) => hasText(value))
		|| times.staff.some((row) => hasText(row.role))
		|| Boolean(plots.base || plots.show)
		|| project.photos.length > 0
		|| project.fixtures.some((row) => isFilledFixture(row))
		|| project.cues.length > 0;
}

export function hasDepartmentContent(project, id) {
	if (project.departmentsOff.includes(id)) { return false; }
	return id === "lighting"
		? lightingHasContent(project)
		: partHasContent(project.departments[id]);
}
