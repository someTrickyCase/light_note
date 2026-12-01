import { SCHEMA_VERSION } from "../state/model.js";
import {
	addPhotoSizes,
	mapBinaries,
	migrateProject,
} from "../state/savedProject.js";

export const DATA_ELEMENT_ID = "light-note-project";
export const FILE_FORMAT = 1;
const APP_ID = "light-note";
const REF_PREFIX = "__ref:";

export class ProjectFileError extends Error {
	constructor(code) {
		super(`project file: ${code}`);
		this.name = "ProjectFileError";
		this.code = code;
	}
}

const scriptSafeJSON = (value) =>
	JSON.stringify(value).replaceAll("<", String.raw`\u003c`);

const isShownIn = (markup, key) => markup.includes(`data-ln-ref="${key}"`);

export async function renderProjectData(project, markup) {
	const packed = await mapBinaries(project, (value, key) =>
		(isShownIn(markup, key) ? REF_PREFIX + key : value));
	const data = { app: APP_ID, format: FILE_FORMAT, project: packed };
	return `<script type="application/json" id="${DATA_ELEMENT_ID}">`
		+ `${scriptSafeJSON(data)}</script>`;
}

const isImageDataURL = (value) =>
	typeof value === "string" && value.startsWith("data:image/");

const isReference = (value) =>
	typeof value === "string" && value.startsWith(REF_PREFIX);

function parseJSON(text) {
	try {
		return JSON.parse(text);
	} catch {
		throw new ProjectFileError("broken");
	}
}

const isOurData = (data) => data?.app === APP_ID
	&& typeof data.project === "object" && data.project !== null;

const isNewer = (data) =>
	data.format > FILE_FORMAT || data.project.version > SCHEMA_VERSION;

function readData(html) {
	const parsed = new DOMParser().parseFromString(html, "text/html");
	const element = parsed.querySelector(`#${DATA_ELEMENT_ID}`);
	if (!element) { throw new ProjectFileError("noData"); }
	const data = parseJSON(element.textContent);
	if (!isOurData(data)) { throw new ProjectFileError("broken"); }
	if (isNewer(data)) { throw new ProjectFileError("newer"); }
	return { parsed, project: data.project };
}

function imagesShownIn(parsed) {
	const images = new Map();
	for (const img of parsed.querySelectorAll("img[data-ln-ref]")) {
		const key = img.dataset.lnRef;
		const source = img.getAttribute("src");
		if (!images.has(key) && isImageDataURL(source)) {
			images.set(key, source);
		}
	}
	return images;
}

export async function readProjectFromHTML(html) {
	const { parsed, project } = readData(html);
	const images = imagesShownIn(parsed);
	const resolved = await mapBinaries(
		migrateProject(project),
		(value, _key, missing) => {
			if (isReference(value)) {
				return images.get(value.slice(REF_PREFIX.length)) ?? missing;
			}
			return isImageDataURL(value) ? value : missing;
		},
	);
	return addPhotoSizes({ ...resolved, version: SCHEMA_VERSION });
}
