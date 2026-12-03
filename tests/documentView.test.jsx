import { describe, expect, it } from "vitest";
import "../src/styles/index.css";
import { I18nProvider } from "../src/i18n/I18nProvider.jsx";
import { DocumentView } from "../src/doc/DocumentView.jsx";
import { emptyProject } from "../src/state/model.js";
import { newFixture } from "../src/state/fixtures.js";
import { renderExportHTML } from "../src/utils/exportHtml.jsx";
import { DICT } from "../src/i18n/dict.js";
import { render } from "./react.jsx";

const ru = DICT.ru;

const fullProject = (departmentsOff = []) => {
	const project = emptyProject();
	return {
		...project,
		departmentsOff,
		meta: { ...project.meta, showName: "Hamlet" },
		times: { installation: "2 h", focus: "3 h", staff: [] },
		fixtures: [{ ...newFixture(), name: "Source Four" }],
		cues: [{
			id: "c1", num: "1", name: "Opening", info: "", cmd: "", fade: "",
			trigger: "Go",
		}],
		commentary: "Lighting notes",
		departments: {
			...project.departments,
			video: { ...project.departments.video, time: "1 h" },
		},
	};
};

const tileLabels = (root) => [...root.querySelectorAll(".doc__time-l")]
	.map((label) => label.textContent);
const headingsOf = (root) => [...root.querySelectorAll(".doc__h2")]
	.map((heading) => heading.textContent);

function renderDocument(project) {
	const { container } = render(
		<I18nProvider initialLocale="ru">
			<DocumentView project={project} />
		</I18nProvider>,
	);
	return container;
}

describe("document: Lighting switched off", () => {
	it("Lighting on: its sections are shown", () => {
		const shown = renderDocument(fullProject());
		expect(tileLabels(shown)).toContain(ru["doc.times.installation"]);
		expect(headingsOf(shown)).toContain(ru["doc.section.fixtures"]);
	});

	it("Lighting off: no Lighting section; header and Video stay", () => {
		const shown = renderDocument(fullProject(["lighting"]));
		expect(tileLabels(shown)).not.toContain(ru["doc.times.installation"]);
		expect(shown.textContent).not.toContain("Lighting notes");
		expect(headingsOf(shown)).not.toContain(ru["doc.section.fixtures"]);
		expect(headingsOf(shown)).not.toContain(ru["doc.section.cues"]);
		expect(shown.textContent).toContain("Hamlet");
		expect(headingsOf(shown)).toContain(ru["doc.section.video.setup"]);
	});

	it("the exported HTML leaves Lighting out too", async () => {
		const html = await renderExportHTML(fullProject(["lighting"]));
		const page = new DOMParser().parseFromString(html, "text/html");
		expect(tileLabels(page)).not.toContain(ru["doc.times.installation"]);
		expect(page.querySelector(".doc__table--fixtures")).toBeNull();
	});
});
