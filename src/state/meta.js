import { emptyProject } from "./model.js";
import { rowsOf, textRow } from "./departments.js";
import { TEAM_COLUMNS } from "../doc/teamColumns.js";
import { readSavedLocale } from "../i18n/I18nProvider.jsx";
import { makeTranslator } from "../i18n/translate.js";

const teamRow = textRow(TEAM_COLUMNS.map((column) => column.key));

function teamOf(saved, meta) {
	if (Array.isArray(saved?.team)) { return rowsOf(saved.team, teamRow); }
	const { t } = makeTranslator(readSavedLocale());
	return [["meta.director", meta.director], ["meta.ld", meta.ld]]
		.filter(([, name]) => name)
		.map(([role, name]) => teamRow({ role: t(role), name }));
}

function migrateFields(saved) {
	const meta = { ...emptyProject().meta, ...saved };
	if ("programmer" in meta) {
		meta.director = meta.director || meta.programmer;
		delete meta.programmer;
	}
	if (!("logo" in meta)) { meta.logo = null; }
	meta.team = teamOf(saved, meta);
	delete meta.director;
	delete meta.ld;
	return meta;
}

export function migrateTimes(saved) {
	const times = { ...emptyProject().times, ...saved };
	delete times.runtime;
	if (!Array.isArray(times.staff)) { times.staff = []; }
	return times;
}

const withRuntime = (meta, times) =>
	({ ...meta, runtime: String(meta.runtime || times?.runtime || "") });

export const migrateMeta = (saved, times) =>
	withRuntime(migrateFields(saved), times);
