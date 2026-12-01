import {
	DEPARTMENTS,
	emptyProject,
	emptyRigging,
	emptyVideo,
	uid,
} from "./model.js";
import { VIDEO_CUE_COLUMNS } from "../doc/videoColumns.js";
import {
	CREW_COLUMNS,
	RIGGING_CUE_COLUMNS,
	SOFFIT_COLUMNS,
} from "../doc/riggingColumns.js";
import { EQUIPMENT_COLUMNS } from "../doc/equipmentColumns.js";
import { SOUND_CUE_COLUMNS } from "../doc/soundColumns.js";

const isPlainObject = (value) =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value) => String(value ?? "");

const textFields = (saved, fields) =>
	Object.fromEntries(fields.map((field) => [field, textOf(saved?.[field])]));

export const rowsOf = (saved, makeRow) =>
	(Array.isArray(saved)
		? saved.filter((item) => isPlainObject(item)).map((item) => makeRow(item))
		: []);

export const textRow = (fields) => (saved) =>
	({ id: saved.id || uid(), ...textFields(saved, fields) });

const VIDEO_SETUP = ["time", "crew", "server", "source"];
const VIDEO_EQUIPMENT = ["device", "position", "specs", "power", "notes"];
const VIDEO_CONTENT = ["file", "format", "length", "output", "notes"];
const keysOf = (columns) => columns.map((column) => column.key);
const VIDEO_CUES = keysOf(VIDEO_CUE_COLUMNS);
const SOFFITS = keysOf(SOFFIT_COLUMNS);
const CREW = keysOf(CREW_COLUMNS);
const RIGGING_CUES = keysOf(RIGGING_CUE_COLUMNS);
const EQUIPMENT = keysOf(EQUIPMENT_COLUMNS);
const SOUND_CUES = keysOf(SOUND_CUE_COLUMNS);
const ROW_FIELDS = {
	video: { cues: VIDEO_CUES },
	sound: { crew: CREW, equipment: EQUIPMENT, cues: SOUND_CUES },
	rigging: { soffits: SOFFITS, crew: CREW, cues: RIGGING_CUES },
};

export const newRow = (department, list) =>
	textRow(ROW_FIELDS[department][list])({});

const imageItem = (saved) =>
	({ id: saved.id || uid(), src: saved.src, caption: textOf(saved.caption) });

export const newImage = (source) => imageItem({ src: source });

const imagesOf = (saved) =>
	rowsOf(saved, imageItem).filter((item) => typeof item.src === "string");

export const migrateSound = (saved) => ({
	time: textOf(saved?.time),
	crew: rowsOf(saved?.crew, textRow(CREW)),
	equipment: rowsOf(saved?.equipment, textRow(EQUIPMENT)),
	plots: imagesOf(saved?.plots),
	gallery: imagesOf(saved?.gallery),
	cues: rowsOf(saved?.cues, textRow(SOUND_CUES)),
	notes: textOf(saved?.notes),
});

export const migrateRigging = (saved) => ({
	...emptyRigging(),
	time: textOf(saved?.time),
	soffits: rowsOf(saved?.soffits, textRow(SOFFITS)),
	crew: rowsOf(saved?.crew, textRow(CREW)),
	plots: imagesOf(saved?.plots),
	gallery: imagesOf(saved?.gallery),
	cues: rowsOf(saved?.cues, textRow(RIGGING_CUES)),
	notes: textOf(saved?.notes),
});

const equipmentRow = (saved) =>
	({ ...textRow(VIDEO_EQUIPMENT)(saved), qty: Number(saved.qty) || 1 });

export const migrateVideo = (saved) => ({
	...emptyVideo(),
	setup: textFields(saved?.setup, VIDEO_SETUP),
	equipment: rowsOf(saved?.equipment, equipmentRow),
	plot: imagesOf(saved?.plot),
	content: rowsOf(saved?.content, textRow(VIDEO_CONTENT)),
	cues: rowsOf(saved?.cues, textRow(VIDEO_CUES)),
	notes: textOf(saved?.notes ?? saved?.setup?.notes),
});

export function migrateDepartments(saved) {
	const departments = emptyProject().departments;
	for (const name of Object.keys(departments)) {
		if (isPlainObject(saved?.[name])) { departments[name] = saved[name]; }
	}
	departments.video = migrateVideo(departments.video);
	departments.sound = migrateSound(departments.sound);
	departments.rigging = migrateRigging(departments.rigging);
	return departments;
}

export function migrateDepartmentsOff(saved) {
	if (!Array.isArray(saved)) { return []; }
	const off = DEPARTMENTS.filter((name) => saved.includes(name));
	return off.length === DEPARTMENTS.length ? [] : off;
}
