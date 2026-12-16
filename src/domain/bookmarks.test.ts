import { beforeEach, describe, expect, it } from "vitest";
import { LocalStorageBookmarkStore, type Bookmark } from "./bookmarks";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem"> {
	readonly values = new Map<string, string>();
	getItem(key: string): string | null {
		return this.values.get(key) ?? null;
	}
	setItem(key: string, value: string): void {
		this.values.set(key, value);
	}
}

const hooks: Bookmark = { url: "/docs/react/hooks", title: "Les hooks de React", label: "React", addedAt: "2026-12-15T10:00:00.000Z" };
const mcd: Bookmark = { url: "/docs/merise/mcd", title: "Le MCD", label: "Merise", addedAt: "2026-12-16T10:00:00.000Z" };

describe("LocalStorageBookmarkStore", () => {
	let storage: MemoryStorage;
	let store: LocalStorageBookmarkStore;

	beforeEach(() => {
		storage = new MemoryStorage();
		store = new LocalStorageBookmarkStore(storage);
	});

	it("est vide au départ", () => {
		expect(store.list()).toEqual([]);
		expect(store.has(hooks.url)).toBe(false);
	});

	it("ajoute un favori et le retrouve, le plus récent en premier", () => {
		store.add(hooks);
		store.add(mcd);
		expect(store.has(hooks.url)).toBe(true);
		expect(store.list().map((bookmark) => bookmark.url)).toEqual([mcd.url, hooks.url]);
	});

	it("n'ajoute pas deux fois la même page", () => {
		store.add(hooks);
		store.add({ ...hooks, addedAt: "2026-12-17T10:00:00.000Z" });
		expect(store.list()).toHaveLength(1);
	});

	it("retire un favori", () => {
		store.add(hooks);
		store.remove(hooks.url);
		expect(store.has(hooks.url)).toBe(false);
	});

	it("persiste entre deux instances", () => {
		store.add(hooks);
		expect(new LocalStorageBookmarkStore(storage).has(hooks.url)).toBe(true);
	});

	it("ignore des données corrompues ou mal formées", () => {
		storage.setItem("memento:favoris", "{pas du json");
		expect(store.list()).toEqual([]);
		storage.setItem("memento:favoris", JSON.stringify([{ url: 42 }, hooks]));
		expect(store.list()).toEqual([hooks]);
	});
});
