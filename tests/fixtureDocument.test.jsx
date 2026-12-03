import { describe, expect, it } from "vitest";
import "../src/styles/index.css";
import { I18nProvider } from "../src/i18n/I18nProvider.jsx";
import { DocFixtures } from "../src/doc/DocFixtures.jsx";
import { fixtureTotals } from "../src/doc/fixtureTotals.js";
import { emptyProject } from "../src/state/model.js";
import { newFixture } from "../src/state/fixtures.js";
import { renderExportHTML } from "../src/utils/exportHtml.jsx";
import { DICT } from "../src/i18n/dict.js";
import { render } from "./react.jsx";

const ru = DICT.ru;
const row = (fields) => ({ ...newFixture(), ...fields });
const S4 = { name: "Source Four 36", weight: "6.4kg", rating: "750W" };
const PAR = { name: "Par 7", weight: "4kg", rating: "0W" };
const DOT = ` ${String.fromCodePoint(0xB7)} `;

describe("fixture totals", () => {
	it("adds units, and weight and power times Qty", () => {
		const rows = [row({ ...S4, qty: "2" }), row({ ...PAR, qty: "3" })];
		expect(fixtureTotals(rows)).toEqual({
			units: 5, weight: 24.8, power: 1500,
		});
	});

	it("reads kW and a decimal comma; text without a number is skipped",
		() => {
		const rows = [
			row({ weight: "1,5 kg", rating: "1.2kW" }),
			row({ weight: "heavy", rating: "" }),
		];
		expect(fixtureTotals(rows)).toEqual({
			units: 2, weight: 1.5, power: 1200,
		});
	});

	it("no weight or power anywhere gives null, not 0", () => {
		expect(fixtureTotals([row({ name: "Hazer" })]))
			.toEqual({ units: 1, weight: null, power: null });
	});
});

describe("fixtures in the document", () => {
	function renderDocument(fixtures, locale = "ru") {
		const { container } = render(
			<I18nProvider initialLocale={locale}>
				<DocFixtures project={{ ...emptyProject(), fixtures }} />
			</I18nProvider>,
		);
		const table = container.querySelector(".doc__table--fixtures");
		const texts = (selector) => [...(table?.querySelectorAll(selector) ?? [])]
			.map((element) => element.textContent);
		return { container, table, texts };
	}

	it("no filled row: no section", () => {
		const { container } = renderDocument([row({}), row({ qty: "4" })]);
		expect(container.querySelector(".doc__section")).toBeNull();
	});

	it("shows only the columns with data, in the Capture order", () => {
		const { texts } = renderDocument([
			row({ channel: "3", ...S4, patch: "1.3" }),
			row({ ...PAR, note: "FOH" }),
		]);
		expect(texts("thead th")).toEqual(
			["channel", "name", "patch", "note", "weight", "rating"]
				.map((key) => ru[`fixtures.col.${key}`]),
		);
		expect(texts("tbody tr:first-child td"))
			.toEqual(["3", "Source Four 36", "1.3", "", "6.4kg", "750W"]);
	});

	it("Qty is shown only when some row is not 1", () => {
		const ones = renderDocument([row({ name: "A" }), row({ name: "B" })]);
		expect(ones.texts("thead th")).toEqual([ru["fixtures.col.name"]]);
		const twelve = renderDocument([row({ name: "A", qty: "12" })]);
		expect(twelve.texts("thead th"))
			.toEqual([ru["fixtures.col.name"], ru["fixtures.col.qty"]]);
	});

	it("the footer sums units, weight and power in one line", () => {
		const ru2 = renderDocument([
			row({ ...S4, qty: "2" }), row({ ...PAR, qty: "1" }),
			row({ name: "Profile", rating: "455W" }),
		]);
		expect(ru2.texts("tfoot td")).toEqual([[
			ru["fixtures.doc.total"], ru["fixtures.doc.units"](4),
			ru["fixtures.doc.weight"](16.8), ru["fixtures.doc.kw"](1.955),
		].join(DOT)]);
		const en = renderDocument([row({ name: "Hazer" })], "en");
		expect(en.texts("tfoot td")).toEqual([`Total${DOT}1 unit`]);
		const watts = renderDocument([row({ ...PAR, rating: "70W" })], "en");
		expect(watts.texts("tfoot td"))
			.toEqual([["Total", "1 unit", "4 kg", "70 W"].join(DOT)]);
	});

	it("the exported HTML has the same table", async () => {
		const project = { ...emptyProject(), fixtures: [row({ ...S4 })] };
		const html = await renderExportHTML(project);
		const exported = new DOMParser().parseFromString(html, "text/html")
			.querySelector(".doc__table--fixtures");
		expect([...exported.querySelectorAll("tbody td")]
			.map((td) => td.textContent))
			.toEqual(["Source Four 36", "6.4kg", "750W"]);
	});
});
