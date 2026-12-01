import { beforeEach, describe, expect, it } from "vitest";
import * as idb from "../src/state/idb.js";
import {
	dumpDB, patch, putRaw, resetBrowserStorage, deleteDB,
} from "./helpers.js";

const blob = (text, type = "image/png") => new Blob([text], { type });

const createBlobsStore = (database) =>
	database.createObjectStore("blobs", { keyPath: "id" });

const createFutureStore = (database) =>
	database.createObjectStore("future");

const diskFull = () => new DOMException("disk full", "QuotaExceededError");

beforeEach(resetBrowserStorage);

describe("idb: schema", () => {
	it("creates v2 with project + blobs stores on first open", async () => {
		expect(await idb.getProject()).toBeNull();
		const snapshot = await dumpDB();
		expect(snapshot.version).toBe(2);
		expect(snapshot.stores.toSorted()).toEqual(["blobs", "project"]);
	});

	it("upgrades v1 (blobs only) to v2 and keeps old blobs", async () => {
		await putRaw(1, createBlobsStore, (t) => {
			const old = { id: "old", blob: blob("x"), mime: "image/png", bytes: 1 };
			t.objectStore("blobs").put(old);
		});
		expect(await idb.listBlobKeys()).toEqual(["old"]);
		const snapshot = await dumpDB();
		expect(snapshot.version).toBe(2);
		expect(snapshot.stores).toContain("project");
	});

	it("open fails for a newer database version, and the failed open "
		+ "is not cached, so it works again after it is gone", async () => {
		await putRaw(3, createFutureStore, () => {});
		await expect(idb.getProject())
			.rejects.toMatchObject({ name: "VersionError" });
		await deleteDB();
		expect(await idb.getProject()).toBeNull();
	});

	it("closes its open connection when another tab deletes the snapshot, "
		+ "so the delete is not blocked and it opens again", async () => {
		await idb.getProject();
		await deleteDB();
		expect(await idb.listBlobKeys()).toEqual([]);
	});
});

describe("idb: data", () => {
	it("writeProject stores JSON, puts and deletes blobs in one go", async () => {
		await idb.writeProject({ a: 1 }, [
			{ id: "k1", blob: blob("one"), mime: "image/jpeg" },
			{ id: "k2", blob: blob("two") },
		]);
		await idb.writeProject({ a: 2 }, [], ["k2"]);
		const snapshot = await dumpDB();
		expect(snapshot.project).toEqual({ a: 2 });
		expect(Object.keys(snapshot.blobs)).toEqual(["k1"]);
		expect(snapshot.blobs.k1)
			.toMatchObject({ id: "k1", mime: "image/jpeg", bytes: 3 });
		expect(await (await idb.getBlob("k1")).text()).toBe("one");
	});

	it("mime falls back to blob.type, then to octet-stream", async () => {
		await idb.writeProject({}, [
			{ id: "typed", blob: blob("a", "image/webp") },
			{ id: "untyped", blob: new Blob(["b"]) },
		]);
		const snapshot = await dumpDB();
		expect(snapshot.blobs.typed.mime).toBe("image/webp");
		expect(snapshot.blobs.untyped.mime).toBe("application/octet-stream");
	});

	it("getBlob of an unknown key gives null", async () => {
		expect(await idb.getBlob("nope")).toBeNull();
	});

	it("deleteBlobs removes the given keys; empty list is a no-op", async () => {
		await idb.writeProject({}, [
			{ id: "a", blob: blob("1") },
			{ id: "b", blob: blob("2") },
			{ id: "c", blob: blob("3") },
		]);
		await idb.deleteBlobs([]);
		await idb.deleteBlobs(["a", "c"]);
		expect(await idb.listBlobKeys()).toEqual(["b"]);
	});

	it("is atomic: if a put throws, nothing of the write is applied", async () => {
		await idb.writeProject({ v: "old" }, [{ id: "keep", blob: blob("1") }]);
		let calls = 0;
		patch(IDBObjectStore.prototype, "put", (original) => function put(
			...arguments_
		) {
			calls += 1;
			if (calls === 2) { throw diskFull(); }
			return original.apply(this, arguments_);
		});
		const blobs = [{ id: "x", blob: blob("1") }, { id: "y", blob: blob("2") }];
		await expect(idb.writeProject({ v: "new" }, blobs, ["keep"]))
			.rejects.toMatchObject({ name: "QuotaExceededError" });
		const snapshot = await dumpDB();
		expect(snapshot.project).toEqual({ v: "old" });
		expect(Object.keys(snapshot.blobs)).toEqual(["keep"]);
	});

	it("an aborted transaction (abort leaves t.error null) "
		+ "still rejects with a real Error", async () => {
		patch(IDBObjectStore.prototype, "put", (original) => function put(
			...arguments_
		) {
			const request = original.apply(this, arguments_);
			this.transaction.abort();
			return request;
		});
		await expect(idb.writeProject({ v: 1 }))
			.rejects.toThrow("IndexedDB transaction aborted");
	});

	it("rejects when the transaction fails at the request level "
		+ "(a record without its id key path throws DataError)", async () => {
		const withoutId = { id: undefined, blob: blob("1") };
		await expect(idb.writeProject({}, [withoutId]))
			.rejects.toMatchObject({ name: "DataError" });
		expect(await idb.listBlobKeys()).toEqual([]);
	});
});
