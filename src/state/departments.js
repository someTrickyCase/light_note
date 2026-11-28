import { DEPARTMENTS, emptyProject, emptyVideo, uid } from "./model.js";
import { VIDEO_CUE_COLUMNS } from "../doc/videoColumns.js";

const isPlainObject = (value) =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value) => String(value ?? "");

const textFields = (saved, fields) =>
	Object.fromEntries(fields.map((field) => [field, textOf(saved?.[field])]));

const rowsOf = (saved, makeRow) =>
	(Array.isArray(saved)
		? saved.filter((item) => isPlainObject(item)).map((item) => makeRow(item))
		: []);

const textRow = (fields) => (saved) =>
	({ id: saved.id || uid(), ...textFields(saved, fields) });

const VIDEO_SETUP = ["time", "crew", "server", "source"];
const VIDEO_EQUIPMENT = ["device", "position", "specs", "power", "notes"];
const VIDEO_CONTENT = ["file", "format", "length", "output", "notes"];
const VIDEO_CUES = VIDEO_CUE_COLUMNS.map((column) => column.key);
const VIDEO_ROWS = { cues: VIDEO_CUES };

export const newVideoRow = (list) => textRow(VIDEO_ROWS[list])({});

const equipmentRow = (saved) =>
	({ ...textRow(VIDEO_EQUIPMENT)(saved), qty: Number(saved.qty) || 1 });

const plotItem = (saved) =>
	({ id: saved.id || uid(), src: saved.src, caption: textOf(saved.caption) });

export function migrateVideo(saved) {
	const plot = Array.isArray(saved?.plot)
		? saved.plot.filter((item) => typeof item?.src === "string")
		: [];
	return {
		...emptyVideo(),
		setup: textFields(saved?.setup, VIDEO_SETUP),
		equipment: rowsOf(saved?.equipment, equipmentRow),
		plot: plot.map((item) => plotItem(item)),
		content: rowsOf(saved?.content, textRow(VIDEO_CONTENT)),
		cues: rowsOf(saved?.cues, textRow(VIDEO_CUES)),
		notes: textOf(saved?.notes ?? saved?.setup?.notes),
	};
}

export function migrateDepartments(saved) {
	const departments = emptyProject().departments;
	for (const name of Object.keys(departments)) {
		if (isPlainObject(saved?.[name])) { departments[name] = saved[name]; }
	}
	departments.video = migrateVideo(departments.video);
	return departments;
}

export function migrateDepartmentsOff(saved) {
	if (!Array.isArray(saved)) { return []; }
	const off = DEPARTMENTS.filter((name) => saved.includes(name));
	return off.length === DEPARTMENTS.length ? [] : off;
}
