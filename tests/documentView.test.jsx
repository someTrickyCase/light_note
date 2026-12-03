import { describe, expect, it } from "vitest";
import "../src/styles/index.css";
import { I18nProvider } from "../src/i18n/I18nProvider.jsx";
import { DocumentView } from "../src/doc/DocumentView.jsx";
import { emptyProject } from "../src/state/model.js";
import { newFixture } from "../src/state/fixtures.js";
import { hasDepartmentContent } from "../src/doc/departmentContent.js";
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

describe("department content", () => {
	const withPart = (id, part) => {
		const project = emptyProject();
		return {
			...project,
			departments: {
				...project.departments,
				[id]: { ...project.departments[id], ...part },
			},
		};
	};

	it("an empty project has no content anywhere", () => {
		for (const id of ["lighting", "video", "sound", "rigging"]) {
			expect(hasDepartmentContent(emptyProject(), id)).toBe(false);
		}
	});

	it("Lighting counts its own fields", () => {
		const project = emptyProject();
		const check = (patch) => hasDepartmentContent(
			{ ...project, ...patch }, "lighting",
		);
		expect(check({ commentary: "x" })).toBe(true);
		expect(check({ meta: { ...project.meta, console: "MA2" } })).toBe(true);
		expect(check({ meta: { ...project.meta, showName: "Hamlet" } }))
			.toBe(false);
		expect(check({ fixtures: [newFixture()] })).toBe(false);
		expect(check({ fixtures: [{ ...newFixture(), channel: "3" }] }))
			.toBe(true);
	});

	it("rows count only when they would be shown", () => {
		const check = (part) => hasDepartmentContent(withPart("sound", part),
			"sound");
		expect(check({ crew: [{ id: "c", role: "", qty: "2" }] })).toBe(false);
		expect(check({ crew: [{ id: "c", role: "Mic tech", qty: "" }] }))
			.toBe(true);
		expect(check({ plots: [{ id: "p", src: "", caption: "FOH" }] }))
			.toBe(false);
		expect(check({ cues: [{ id: "q", num: "", moment: "" }] })).toBe(false);
		expect(check({ cues: [{ id: "q", num: "1", moment: "" }] })).toBe(true);
		expect(check({ notes: "Mics at 18:00" })).toBe(true);
	});

	it("a department that is off has no content", () => {
		const project = { ...withPart("video", { time: "1 h" }) };
		expect(hasDepartmentContent(project, "video")).toBe(true);
		expect(hasDepartmentContent(
			{ ...project, departmentsOff: ["video"] }, "video",
		)).toBe(false);
	});
});

describe("document: department headings", () => {
	const departmentTitles = (root) =>
		[...root.querySelectorAll(".doc__dept-title")]
			.map((title) => title.textContent);

	it("each department with content gets a heading, in tab order", () => {
		const project = fullProject();
		const sound = { ...project.departments.sound, notes: "Mics" };
		const shown = renderDocument({
			...project, departments: { ...project.departments, sound },
		});
		expect(departmentTitles(shown)).toEqual(
			["lighting", "video", "sound"].map((id) => ru[`dept.${id}`]),
		);
		const video = shown.querySelector(".doc__dept[data-dept=video]");
		expect(headingsOf(video)).toEqual([ru["doc.section.video.setup"]]);
		const sounds = shown.querySelector(".doc__dept[data-dept=sound]");
		expect(headingsOf(sounds)).toEqual([ru["doc.section.sound.notes"]]);
	});

	it("Lighting keeps its heading even when empty; others need content",
		() => {
		const shown = renderDocument(emptyProject());
		expect(departmentTitles(shown)).toEqual([ru["dept.lighting"]]);
	});

	it("a department that is off has no heading", () => {
		const shown = renderDocument(fullProject(["lighting", "video"]));
		expect(departmentTitles(shown)).toEqual([]);
		expect(shown.querySelector(".doc__head")).not.toBeNull();
	});

	it("the exported HTML has the same headings", async () => {
		const html = await renderExportHTML(fullProject());
		const page = new DOMParser().parseFromString(html, "text/html");
		expect(departmentTitles(page))
			.toEqual([ru["dept.lighting"], ru["dept.video"]]);
	});
});
