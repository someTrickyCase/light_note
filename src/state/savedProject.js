import { uid, emptyProject, SCHEMA_VERSION } from "./model.js";
import {
	migrateDepartments,
	migrateDepartmentsOff,
} from "./departments.js";
import { migrateMeta, migrateTimes } from "./meta.js";
import { measureImage } from "../utils/files.js";
import { imageKey } from "../utils/imageKey.js";
import { mapDepartments, mapImageList } from "./departmentImages.js";

async function mapPlots(plots, transform) {
	if (!plots) { return plots; }
	const entries = await Promise.all(["base", "show"].map(async (which) => {
		const value = plots[which];
		const mapped = value
			? await transform(value, imageKey.plot(which), null)
			: value;
		return [which, mapped];
	}));
	return { ...plots, ...Object.fromEntries(entries) };
}

async function mapLogo(meta, transform) {
	if (!meta?.logo) { return meta; }
	return { ...meta, logo: await transform(meta.logo, imageKey.logo, null) };
}

export async function mapBinaries(project, transform) {
	const photos = await mapImageList(project.photos, imageKey.photo, transform);
	const departments = await mapDepartments(project.departments, transform);
	const plots = await mapPlots(project.plots, transform);
	const meta = await mapLogo(project.meta, transform);
	return { ...project, photos, plots, meta, departments };
}

const normalizeCue = (cue) => ({
	id: cue.id || uid(),
	num: cue.num ?? "",
	name: cue.name || "",
	info: cue.info ?? "",
	cmd: cue.cmd ?? "",
	fade: cue.fade ?? "",
	trigger: cue.trigger || "Go",
});

const normalizeFixture = (fixture) => ({
	id: fixture.id || uid(),
	type: fixture.type || "",
	qty: Number(fixture.qty) || 1,
	info: fixture.info ?? "",
});

const normalizePhoto = (photo) => ({ ...photo, id: photo.id || uid() });

const normalizeList = (list, normalize) => (Array.isArray(list)
	? list.filter(Boolean).map((item) => normalize(item))
	: []);

export const isKnownVersion = (version) => Number.isInteger(version)
	&& version >= 1 && version <= SCHEMA_VERSION;

export function migrateProject(parsed) {
	return {
		...emptyProject(),
		...parsed,
		version: SCHEMA_VERSION,
		departments: migrateDepartments(parsed.departments),
		departmentsOff: migrateDepartmentsOff(parsed.departmentsOff),
		meta: migrateMeta(parsed.meta, parsed.times),
		times: migrateTimes(parsed.times),
		photos: normalizeList(parsed.photos, normalizePhoto),
		cues: normalizeList(parsed.cues, normalizeCue),
		fixtures: normalizeList(parsed.fixtures, normalizeFixture),
	};
}

const hasSize = (photo) => photo.width > 0 && photo.height > 0;

async function withSize(photo) {
	if (!photo.src || hasSize(photo)) { return photo; }
	try {
		const { width, height } = await measureImage(photo.src);
		return { ...photo, width, height };
	} catch {
		return photo;
	}
}

export async function addPhotoSizes(project) {
	const photos = await Promise.all(project.photos.map(
		(photo) => withSize(photo),
	));
	return { ...project, photos };
}
