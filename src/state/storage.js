import { emptyProject, STORAGE_KEY } from "./model.js";
import * as idb from "./idb.js";
import {
	addPhotoSizes,
	isKnownVersion,
	mapBinaries,
	migrateProject,
} from "./savedProject.js";

const BLOB_PREFIX = "__blob:";
const LEGACY_PREFIX = "__idbRef:";
const DATA_URL = /^data:([^;]+);base64,(.*)$/;

const byteOf = (character) => character.codePointAt(0);

function dataURLToBlob(dataURL) {
	if (!dataURL || typeof dataURL !== "string") { return null; }
	const match = DATA_URL.exec(dataURL);
	if (!match) { return null; }
	const [, mime, base64] = match;
	const bytes = Uint8Array.from(atob(base64), byteOf);
	return { mime, blob: new Blob([bytes], { type: mime }) };
}

function blobToDataURL(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.addEventListener("load", () => resolve(reader.result));
		reader.addEventListener("error", () => reject(reader.error));
		reader.readAsDataURL(blob);
	});
}

const hasPrefix = (value, prefix) =>
	typeof value === "string" && value.startsWith(prefix);

const isQuotaError = (error) => Boolean(error)
	&& (error.name === "QuotaExceededError"
		|| /quota/i.test(String(error.message)));

function readLegacy() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
}

function resolveLegacyReferences(project) {
	return mapBinaries(project, async (value, _key, missing) => {
		if (!hasPrefix(value, LEGACY_PREFIX)) { return value; }
		const blob = await idb.getBlob(value.slice(LEGACY_PREFIX.length));
		return blob ? blobToDataURL(blob) : missing;
	});
}

function requestPersistence() {
	navigator.storage?.persist?.().catch(() => {});
}

function assertKnownVersion(project, what) {
	if (!isKnownVersion(project.version)) {
		throw new Error(`unknown ${what} version: ${project.version}`);
	}
}

export function createStorage() {
	let written = new Map();
	let pending = null;
	let running = null;
	let loadPromise = null;
	let loadFailed = false;
	let onError = null;

	async function writeProject(project) {
		const next = new Map();
		const puts = [];
		const slim = await mapBinaries(project, (value, key) => {
			if (written.get(key) === value) {
				next.set(key, value);
				return BLOB_PREFIX + key;
			}
			const parsed = dataURLToBlob(value);
			if (!parsed) { return value; }
			puts.push({ id: key, blob: parsed.blob, mime: parsed.mime });
			next.set(key, value);
			return BLOB_PREFIX + key;
		});
		const deletes = [...written.keys()].filter((key) => !next.has(key));
		await idb.writeProject(slim, puts, deletes);
		return next;
	}

	async function restoreBlobs(saved) {
		const restored = new Map();
		const project = await mapBinaries(saved, async (value, _key, missing) => {
			if (!hasPrefix(value, BLOB_PREFIX)) { return value; }
			const key = value.slice(BLOB_PREFIX.length);
			const blob = await idb.getBlob(key);
			if (!blob) { return missing; }
			const dataURL = await blobToDataURL(blob);
			restored.set(key, dataURL);
			return dataURL;
		});
		written = restored;
		return project;
	}

	async function collectGarbage() {
		const keys = await idb.listBlobKeys();
		await idb.deleteBlobs(keys.filter((key) => !written.has(key)));
	}

	async function migrateFromLocalStorage(legacy) {
		const project = await addPhotoSizes(
			await resolveLegacyReferences(migrateProject(legacy)),
		);
		written = new Map();
		written = await writeProject(project);
		const check = await restoreBlobs(await idb.getProject());
		if (JSON.stringify(check) !== JSON.stringify(project)) {
			throw new Error("migration check failed: saved project differs");
		}
		localStorage.removeItem(STORAGE_KEY);
		await collectGarbage();
		return project;
	}

	function reportSaveError(error) {
		console.warn("[storage] save failed:", error);
		onError?.(isQuotaError(error) ? "quota" : "error", error);
	}

	async function writePending() {
		const project = pending;
		pending = null;
		try {
			written = await writeProject(project);
		} catch (error) {
			reportSaveError(error);
		}
	}

	async function drain() {
		await writePending();
		if (pending) {
			await drain();
		} else {
			running = null;
		}
	}

	async function loadSaved() {
		const saved = await idb.getProject();
		if (!saved) { return emptyProject(); }
		assertKnownVersion(saved, "project");
		const project = await addPhotoSizes(
			await restoreBlobs(migrateProject(saved)),
		);
		collectGarbage().catch((error) =>
			console.warn("[storage] cleanup failed:", error));
		return project;
	}

	async function loadOnce() {
		requestPersistence();
		try {
			const legacy = readLegacy();
			if (!legacy) { return await loadSaved(); }
			assertKnownVersion(legacy, "legacy project");
			return await migrateFromLocalStorage(legacy);
		} catch (error) {
			console.warn("[storage] load failed:", error);
			loadFailed = true;
			onError?.("load", error);
			return emptyProject();
		}
	}

	return {
		load() {
			loadPromise ??= loadOnce();
			return loadPromise;
		},

		save(project) {
			if (loadFailed) { return Promise.resolve(); }
			pending = project;
			running ??= drain();
			return running;
		},

		async estimate() {
			try {
				const { usage = 0, quota = 0 } = await navigator.storage.estimate();
				return { usedBytes: usage, quotaBytes: quota };
			} catch {
				return { usedBytes: 0, quotaBytes: 0 };
			}
		},

		setErrorHandler(handler) {
			onError = handler;
		},
	};
}

export const storage = createStorage();
