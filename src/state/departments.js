import { DEPARTMENTS, emptyProject } from "./model.js";

const isPlainObject = (value) =>
	typeof value === "object" && value !== null && !Array.isArray(value);

export function migrateDepartments(saved) {
	const departments = emptyProject().departments;
	for (const name of Object.keys(departments)) {
		if (isPlainObject(saved?.[name])) { departments[name] = saved[name]; }
	}
	return departments;
}

export function migrateDepartmentsOff(saved) {
	if (!Array.isArray(saved)) { return []; }
	const off = DEPARTMENTS.filter((name) => saved.includes(name));
	return off.length === DEPARTMENTS.length ? [] : off;
}
