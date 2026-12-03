import { describe, expect, it } from "vitest";
import { renderExportHTML } from "../src/utils/exportHtml.jsx";
import {
	DATA_ELEMENT_ID,
	FILE_FORMAT,
	ProjectFileError,
	readProjectFromHTML,
	renderProjectData,
} from "../src/utils/projectFile.js";
import {
	SCHEMA_VERSION,
	emptyProject,
	emptyRigging,
	emptySound,
	emptyVideo,
	isEmptyProject,
} from "../src/state/model.js";
import { imageKey } from "../src/utils/imageKey.js";
import { newFixture } from "../src/state/fixtures.js";
import { makePng } from "./helpers.js";

const PNGS = [
	makePng(40, 30, "#c00"),
	makePng(32, 18, "#0c0"),
	makePng(20, 30, "#00c"),
	makePng(16, 16, "#999"),
];

const RU_SHOW = "\u0429\u0435\u043B\u043A\u0443\u043D\u0447\u0438\u043A";
const RU_CITY = "\u041C\u043E\u0441\u043A\u0432\u0430";
const RU_VENUE = "\u041C\u0425\u0422";
const RU_DIRECTOR = "\u0420\u0435\u0436\u0438\u0441\u0441\u0451\u0440";
const RU_INITIALS = "\u041D. \u041D.";
const RU_HOURS_4 = "4 \u0447";
const RU_HOURS_2 = "2 \u0447";
const RU_HOURS_3 = "3 \u0447";
const RU_LIGHTING_OPERATOR =
	"\u0421\u0432\u0435\u0442\u043E"
	+ "\u0440\u0435\u0436\u0438\u0441\u0441\u0451\u0440";
const RU_SHORT_NAME = "\u041B\u0438";
const RU_BACKGROUND =
	"\u0437\u0430\u0434\u043D\u0438\u0439 \u043F\u043B\u0430\u043D";
const RU_FIXTURE_TYPE = "Source Four 26\u00B0";
const RU_PROLOGUE = "\u041F\u0440\u043E\u043B\u043E\u0433";
const RU_FINALE = "\u0424\u0438\u043D\u0430\u043B";
const RU_QUOTES = "\u00AB\u043A\u0430\u0432\u044B\u0447\u043A\u0438\u00BB";
const RU_SOUND_OPERATOR =
	"\u0417\u0432\u0443\u043A\u043E"
	+ "\u0440\u0435\u0436\u0438\u0441\u0441\u0451\u0440";
const RU_MONITORS = "\u041C\u043E\u043D\u0438\u0442\u043E\u0440\u044B";
const RU_WIND_FILE = "\u0412\u0435\u0442\u0435\u0440.wav";
const RU_RADIO_NOTE = "**\u0420\u0430\u0434\u0438\u043E** \u0432 18:00";
const SCRIPT_BREAKOUT = "</script><script>window.__pwned = 1</script>";
const SCRIPT_URL = ["javascript", "alert(1)"].join(":");

const fullProject = () => ({
	...emptyProject(),
	meta: {
		...emptyProject().meta,
		showName: RU_SHOW,
		city: RU_CITY,
		venue: RU_VENUE,
		runtime: "1:45",
		date: "2026-12-25",
		team: [{ id: "t1", role: RU_DIRECTOR, name: RU_INITIALS }],
		console: "grandMA2",
		logo: PNGS[3],
	},
	times: {
		installation: RU_HOURS_4,
		focus: RU_HOURS_2,
		staff: [{
			id: "s1", role: RU_LIGHTING_OPERATOR, name: RU_SHORT_NAME,
			phone: "+7",
		}],
	},
	plots: { base: PNGS[1], show: PNGS[2] },
	photos: [
		{
			id: "p1", src: PNGS[0], tag: "Mac Aura", caption: RU_BACKGROUND,
			order: 0, width: 40, height: 30,
		},
		{
			id: "p2", src: PNGS[2], tag: "", caption: "",
			order: 1, width: 20, height: 30,
		},
	],
	fixtures: [{
		...newFixture(), id: "f1", name: RU_FIXTURE_TYPE, qty: "12", note: "FOH",
	}],
	cues: [{
		id: "c1", num: "1", name: RU_PROLOGUE, info: "", cmd: "Go", fade: "3",
		trigger: "Go",
	}],
	commentary: `${RU_FINALE}: ${SCRIPT_BREAKOUT} & ${RU_QUOTES} <!-- -->`,
	departments: {
		...emptyProject().departments,
		video: {
			...emptyProject().departments.video,
			equipment: [{
				id: "ve1", device: "Panasonic PT-RZ21K", qty: "2", position: "FOH",
				specs: "20000 lm", power: "", notes: "",
			}],
		},
		sound: {
			time: RU_HOURS_3,
			crew: [{ id: "c1", role: RU_SOUND_OPERATOR, qty: "2" }],
			equipment: [{
				id: "e1", device: "Yamaha CL5", qty: "1", position: "FOH",
				specs: "", power: "", notes: "",
			}],
			plots: [{ id: "sp1", src: PNGS[1], caption: RU_MONITORS }],
			gallery: [{ id: "sg1", src: PNGS[2], caption: "" }],
			cues: [{
				id: "sq1", num: "1", moment: RU_PROLOGUE, source: RU_WIND_FILE,
				level: "-6 dB", length: "2:35",
			}],
			notes: RU_RADIO_NOTE,
		},
	},
});

function dataBlockAsImportSeesIt(html) {
	const element = new DOMParser()
		.parseFromString(html, "text/html")
		.querySelector(`#${DATA_ELEMENT_ID}`);
	return JSON.parse(element.textContent);
}

const expectError = async (html, code) => {
	const error = await readProjectFromHTML(html).catch((error_) => error_);
	expect(error).toBeInstanceOf(ProjectFileError);
	expect(error.code).toBe(code);
};

const minimalExportWith = (data, images = "") =>
	"<!doctype html><html><body>"
	+ `${images}<script type="application/json" id="${DATA_ELEMENT_ID}">`
	+ `${JSON.stringify(data)}</script></body></html>`;

const reference = (key) => `__ref:${key}`;

describe("export, then open: round trip", () => {
	it("gives back exactly the same project (texts, lists, all images)",
		async () => {
		const project = fullProject();
		const reopened = await readProjectFromHTML(
			await renderExportHTML(project),
		);
		expect(reopened).toEqual(project);
	});

	it.each([
		["video", emptyVideo],
		["rigging", emptyRigging],
		["sound", emptySound],
	])("%s plots round-trip, the picture only in the document",
		async (name, emptyPart) => {
		const part = {
			...emptyPart(),
			plots: [{ id: "r1", src: PNGS[0], caption: "Act 1" }],
		};
		const project = {
			...emptyProject(),
			departments: { ...emptyProject().departments, [name]: part },
		};
		const html = await renderExportHTML(project);
		const key = imageKey.department(name, "plots", "r1");
		expect(
			dataBlockAsImportSeesIt(html).project.departments[name].plots[0].src,
		).toBe(reference(key));
		expect(await readProjectFromHTML(html)).toEqual(project);
	});

	it("an empty project round-trips to an empty project", async () => {
		const reopened = await readProjectFromHTML(
			await renderExportHTML(emptyProject()),
		);
		expect(isEmptyProject(reopened)).toBe(true);
	});

	it("images are not duplicated: the data block holds references, "
		+ "the picture is in the document exactly once", async () => {
		const html = await renderExportHTML(fullProject());
		const { project, format, app } = dataBlockAsImportSeesIt(html);
		expect({ app, format }).toEqual({ app: "light-note", format: FILE_FORMAT });
		expect(project.photos.map((photo) => photo.src)).toEqual([
			reference(imageKey.photo("p1")),
			reference(imageKey.photo("p2")),
		]);
		expect(project.plots).toEqual({
			base: reference(imageKey.plot("base")),
			show: reference(imageKey.plot("show")),
		});
		expect(project.meta.logo).toBe(reference(imageKey.logo));
		const base64 = PNGS[0].slice(PNGS[0].indexOf(",") + 1);
		expect(html.indexOf(base64)).toBeGreaterThan(-1);
		expect(html.indexOf(base64)).toBe(html.lastIndexOf(base64));
	});

	it("user text with </script> can't break out of the data block",
		async () => {
		const html = await renderExportHTML(fullProject());
		const block = html.slice(html.indexOf(`id="${DATA_ELEMENT_ID}"`));
		expect(block.slice(0, block.indexOf("</script>"))).not.toContain("<");
		expect(dataBlockAsImportSeesIt(html).project.commentary)
			.toBe(fullProject().commentary);
	});

	it("marks the file as made by Light Note", async () => {
		expect(await renderExportHTML(emptyProject()))
			.toContain('<meta name="generator" content="Light Note">');
	});
});

describe("renderProjectData", () => {
	it("keeps an image inline when the document didn't show it, "
		+ "and such a file opens too", async () => {
		const project = { ...emptyProject(), plots: { base: PNGS[1], show: null } };
		const block = await renderProjectData(
			project, "<div>no images here</div>",
		);
		const script = new DOMParser()
			.parseFromString(block, "text/html")
			.querySelector("script");
		expect(JSON.parse(script.textContent).project.plots.base)
			.toBe(PNGS[1]);
		const reopened = await readProjectFromHTML(
			`<html><body>${block}</body></html>`,
		);
		expect(reopened.plots.base).toBe(PNGS[1]);
	});
});

describe("readProjectFromHTML: files it refuses", () => {
	it("an HTML without the data block (old export, other site): noData",
		async () => {
		await expectError(
			"<!doctype html><html><body><img src=\"x.png\"><p>hello</p>"
			+ "</body></html>",
			"noData",
		);
		await expectError("", "noData");
	});

	it("broken JSON or a foreign data block: broken", async () => {
		await expectError(
			`<script type="application/json" id="${DATA_ELEMENT_ID}">`
			+ "{ nope</script>",
			"broken",
		);
		await expectError(
			minimalExportWith({ app: "something-else", format: 1, project: {} }),
			"broken",
		);
		await expectError(
			minimalExportWith({ app: "light-note", format: 1, project: null }),
			"broken",
		);
		await expectError(
			minimalExportWith({ app: "light-note", format: 1 }),
			"broken",
		);
		await expectError(minimalExportWith(null), "broken");
	});

	it("made by a newer app (container format or project schema): newer",
		async () => {
		await expectError(minimalExportWith({
			app: "light-note", format: FILE_FORMAT + 1, project: emptyProject(),
		}), "newer");
		await expectError(minimalExportWith({
			app: "light-note",
			format: FILE_FORMAT,
			project: { ...emptyProject(), version: SCHEMA_VERSION + 1 },
		}), "newer");
	});

	it("the error carries a readable message too", () => {
		const error = new ProjectFileError("noData");
		expect(error.message).toBe("project file: noData");
		expect(error.name).toBe("ProjectFileError");
	});
});

describe("readProjectFromHTML: safety and repair", () => {
	it("never runs scripts from the file", async () => {
		const html = await renderExportHTML(fullProject());
		const evil = html.replace(
			"<body>",
			"<body><script>window.__pwned = 1</script>"
			+ "<img src=x onerror=\"window.__pwned = 2\">",
		);
		await readProjectFromHTML(evil);
		await new Promise((resolve) => { setTimeout(resolve, 50); });
		expect(globalThis.__pwned).toBeUndefined();
	});

	it("only embedded images are accepted: links and javascript: "
		+ "become 'missing', and so does a picture the file lacks",
		async () => {
		const data = {
			app: "light-note", format: 1,
			project: {
				...emptyProject(),
				meta: { ...emptyProject().meta, logo: SCRIPT_URL },
				plots: {
					base: "https://example.com/plot.png",
					show: "__ref:plot:show",
				},
				photos: [
					{ id: "p1", src: "__ref:photo:p1", tag: "a" },
					{ id: "p2", src: "__ref:photo:p2", tag: "b" },
				],
			},
		};
		const images = "<img data-ln-ref=\"plot:show\" "
			+ "src=\"https://evil.example/x.png\">"
			+ `<img data-ln-ref="photo:p1" src="${PNGS[0]}">`;
		const project = await readProjectFromHTML(
			minimalExportWith(data, images),
		);
		expect(project.meta.logo).toBeNull();
		expect(project.plots).toEqual({ base: null, show: null });
		expect(project.photos.map((photo) => photo.src)).toEqual([PNGS[0], ""]);
	});

	it("the first picture with a reference wins (the same key twice)",
		async () => {
		const data = {
			app: "light-note", format: 1,
			project: {
				...emptyProject(),
				plots: { base: "__ref:plot:base", show: null },
			},
		};
		const images = `<img data-ln-ref="plot:base" src="${PNGS[1]}">`
			+ `<img data-ln-ref="plot:base" src="${PNGS[2]}">`;
		const project = await readProjectFromHTML(
			minimalExportWith(data, images),
		);
		expect(project.plots.base).toBe(PNGS[1]);
	});

	it("repairs the project like a load does: bad entries dropped, "
		+ "ids added, sizes measured, version set", async () => {
		const data = {
			app: "light-note", format: 1,
			project: {
				meta: { programmer: "Old Name" },
				photos: [null, { src: "__ref:x", tag: "no id" }],
				cues: [{ name: "Cue" }],
				fixtures: "nope",
			},
		};
		const project = await readProjectFromHTML(minimalExportWith(
			data, `<img data-ln-ref="x" src="${PNGS[0]}">`,
		));
		expect(project.version).toBe(SCHEMA_VERSION);
		expect(project.meta.team).toMatchObject([{ name: "Old Name" }]);
		expect(project.fixtures).toEqual([]);
		expect(project.cues[0]).toMatchObject({ name: "Cue", trigger: "Go" });
		expect(project.photos).toHaveLength(1);
		expect(project.photos[0]).toMatchObject({
			src: PNGS[0], tag: "no id", width: 40, height: 30,
		});
		expect(project.photos[0].id).toBeTruthy();
	});

	it("a file from schema v1 (before departments) opens as the current "
		+ "version", async () => {
		const fixtures = [{ id: "f1", type: "Source Four", qty: 12, info: "FOH" }];
		const old = {
			...emptyProject(), version: 1, departments: undefined, fixtures,
		};
		const project = await readProjectFromHTML(
			minimalExportWith({ app: "light-note", format: 1, project: old }),
		);
		expect(project.version).toBe(SCHEMA_VERSION);
		expect(project.departments).toEqual(emptyProject().departments);
		expect(project.fixtures).toEqual([{
			...newFixture(), id: "f1", name: "Source Four", qty: "12", note: "FOH",
		}]);
	});

	it("measures photos that come without a size", async () => {
		const data = {
			app: "light-note", format: 1,
			project: {
				...emptyProject(),
				photos: [{ id: "p1", src: "__ref:photo:p1" }],
			},
		};
		const project = await readProjectFromHTML(minimalExportWith(
			data, `<img data-ln-ref="photo:p1" src="${PNGS[0]}">`,
		));
		expect(project.photos[0]).toMatchObject({ width: 40, height: 30 });
	});
});

describe("isEmptyProject", () => {
	it("empty means 'as after New', whatever the version", () => {
		expect(isEmptyProject(emptyProject())).toBe(true);
		expect(isEmptyProject({ ...emptyProject(), version: 0 })).toBe(true);
		expect(isEmptyProject({ ...emptyProject(), commentary: "x" }))
			.toBe(false);
		const named = { ...emptyProject().meta, showName: "A" };
		expect(isEmptyProject({ ...emptyProject(), meta: named })).toBe(false);
	});
});
