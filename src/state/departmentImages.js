import { imageKey } from "../utils/imageKey.js";

const DEPARTMENT_IMAGES = {
	video: ["plots", "gallery"],
	sound: ["plots", "gallery"],
	rigging: ["plots", "gallery"],
};

export const mapImageList = (items, keyOf, transform) => (Array.isArray(items)
	? Promise.all(items.map(async (item) => {
		if (!item?.src) { return item; }
		const source = await transform(item.src, keyOf(item.id), "");
		return source === item.src ? item : { ...item, src: source };
	}))
	: items);

async function mapDepartmentImages(name, part, transform) {
	const lists = await Promise.all(DEPARTMENT_IMAGES[name].map(async (list) => {
		const keyOf = (id) => imageKey.department(name, list, id);
		return [list, await mapImageList(part[list], keyOf, transform)];
	}));
	return [name, { ...part, ...Object.fromEntries(lists) }];
}

export async function mapDepartments(departments, transform) {
	const names = Object.keys(DEPARTMENT_IMAGES)
		.filter((name) => departments?.[name]);
	const parts = await Promise.all(names.map((name) =>
		mapDepartmentImages(name, departments[name], transform)));
	return parts.length > 0
		? { ...departments, ...Object.fromEntries(parts) }
		: departments;
}
