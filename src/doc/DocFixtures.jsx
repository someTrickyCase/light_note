import { useT } from "../i18n/I18nProvider.jsx";
import { FIXTURE_FIELDS } from "./fixtureColumns.js";
import { fixtureTotals } from "./fixtureTotals.js";

const DOT_SEPARATOR = ` ${String.fromCodePoint(0xB7)} `;
const NUMERIC_FIELDS = new Set(["qty", "weight", "rating"]);
const KILO = 1000;
const ONE_DECIMAL = 1;
const WATT_DIGITS_IN_KW = 3;

const rounded = (value, digits) => Number(value.toFixed(digits));

const isBlank = (key, value) =>
	value === "" || (key === "qty" && value === "1");

const isFilled = (row) =>
	FIXTURE_FIELDS.some((key) => key !== "qty" && row[key] !== "");

function shownFields(rows) {
	return FIXTURE_FIELDS.filter((key) =>
		rows.some((row) => !isBlank(key, row[key])));
}

function powerText(tn, power) {
	return power >= KILO
		? tn("fixtures.doc.kw", rounded(power / KILO, WATT_DIGITS_IN_KW))
		: tn("fixtures.doc.w", rounded(power, ONE_DECIMAL));
}

function totalLine(t, tn, rows) {
	const { units, weight, power } = fixtureTotals(rows);
	return [
		t("fixtures.doc.total"),
		tn("fixtures.doc.units", units),
		weight === null
			? null
			: tn("fixtures.doc.weight", rounded(weight, ONE_DECIMAL)),
		power === null ? null : powerText(tn, power),
	].filter(Boolean).join(DOT_SEPARATOR);
}

const numberClass = (key) => (NUMERIC_FIELDS.has(key) ? "doc__num" : undefined);

export function DocFixtures({ project }) {
	const { t, tn } = useT();
	const rows = project.fixtures.filter((row) => isFilled(row));
	if (rows.length === 0) { return null; }
	const fields = shownFields(rows);
	return (
		<section className="doc__section">
			<h2 className="doc__h2">{t("doc.section.fixtures")}</h2>
			<table className="doc__table doc__table--fixtures">
				<thead>
					<tr>
						{fields.map((key) => (
							<th key={key} className={numberClass(key)}>
								{t(`fixtures.col.${key}`)}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr key={row.id}>
							{fields.map((key) => (
								<td key={key} className={numberClass(key)}>{row[key]}</td>
							))}
						</tr>
					))}
				</tbody>
				<tfoot>
					<tr>
						<td colSpan={fields.length}>{totalLine(t, tn, rows)}</td>
					</tr>
				</tfoot>
			</table>
		</section>
	);
}
