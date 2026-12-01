const DB_NAME = "tld";
const DB_VERSION = 2;
const PROJECT_STORE = "project";
const BLOB_STORE = "blobs";
const PROJECT_KEY = "current";
const UNKNOWN_MIME = "application/octet-stream";

let databasePromise = null;

function createStores(database) {
	if (!database.objectStoreNames.contains(BLOB_STORE)) {
		database.createObjectStore(BLOB_STORE, { keyPath: "id" });
	}
	if (!database.objectStoreNames.contains(PROJECT_STORE)) {
		database.createObjectStore(PROJECT_STORE);
	}
}

function closeWhenAnotherTabUpgrades(database) {
	database.addEventListener("versionchange", () => {
		database.close();
		databasePromise = null;
	});
}

function openDB() {
	databasePromise ??= new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, DB_VERSION);
		request.addEventListener("upgradeneeded", () => {
			createStores(request.result);
		});
		request.addEventListener("success", () => {
			closeWhenAnotherTabUpgrades(request.result);
			resolve(request.result);
		});
		request.addEventListener("error", () => {
			databasePromise = null;
			reject(request.error);
		});
	});
	return databasePromise;
}

const abortError = (transaction) =>
	transaction.error ?? new Error("IndexedDB transaction aborted");

async function tx(stores, mode, work) {
	const database = await openDB();
	return new Promise((resolve, reject) => {
		const transaction = database.transaction(stores, mode);
		let readWhenComplete;
		try {
			readWhenComplete = work(
				...stores.map((name) => transaction.objectStore(name)),
			);
		} catch (error) {
			transaction.abort();
			reject(error);
			return;
		}
		transaction.addEventListener("complete", () =>
			resolve(readWhenComplete?.()));
		const fail = () => reject(abortError(transaction));
		transaction.addEventListener("error", fail);
		transaction.addEventListener("abort", fail);
	});
}

export function getProject() {
	return tx([PROJECT_STORE], "readonly", (store) => {
		const request = store.get(PROJECT_KEY);
		return () => request.result ?? null;
	});
}

const blobRecord = ({ id, blob, mime }) => ({
	id,
	blob,
	mime: mime || blob.type || UNKNOWN_MIME,
	bytes: blob.size || 0,
});

export function writeProject(project, puts = [], deletes = []) {
	const stores = [PROJECT_STORE, BLOB_STORE];
	return tx(stores, "readwrite", (projectStore, blobStore) => {
		for (const put of puts) { blobStore.put(blobRecord(put)); }
		for (const id of deletes) { blobStore.delete(id); }
		projectStore.put(project, PROJECT_KEY);
	});
}

export function getBlob(id) {
	return tx([BLOB_STORE], "readonly", (store) => {
		const request = store.get(id);
		return () => request.result?.blob ?? null;
	});
}

export function listBlobKeys() {
	return tx([BLOB_STORE], "readonly", (store) => {
		const request = store.getAllKeys();
		return () => request.result;
	});
}

export function deleteBlobs(ids) {
	if (ids.length === 0) { return Promise.resolve(); }
	return tx([BLOB_STORE], "readwrite", (store) => {
		for (const id of ids) { store.delete(id); }
	});
}
