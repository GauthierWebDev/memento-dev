export interface Bookmark {
	url: string;
	title: string;
	/** Techno ou certification, affichée dans la liste des favoris. */
	label: string;
	addedAt: string;
}

/** Port de stockage des favoris : une implémentation IndexedDB pourra remplacer localStorage sans toucher l'interface. */
export interface BookmarkStore {
	list(): Bookmark[];
	has(url: string): boolean;
	add(bookmark: Bookmark): void;
	remove(url: string): void;
}

const STORAGE_KEY = "memento:favoris";

function isBookmark(value: unknown): value is Bookmark {
	if (typeof value !== "object" || value === null) return false;
	const candidate = value as Record<string, unknown>;
	return ["url", "title", "label", "addedAt"].every((key) => typeof candidate[key] === "string");
}

// shortcut: localStorage (~5 Mo, soit des dizaines de milliers de favoris) ; passer à IndexedDB si on stocke un jour du contenu hors ligne.
export class LocalStorageBookmarkStore implements BookmarkStore {
	constructor(private readonly storage: Pick<Storage, "getItem" | "setItem">) {}

	list(): Bookmark[] {
		try {
			const parsed: unknown = JSON.parse(this.storage.getItem(STORAGE_KEY) ?? "[]");
			return Array.isArray(parsed) ? parsed.filter(isBookmark) : [];
		} catch {
			return [];
		}
	}

	has(url: string): boolean {
		return this.list().some((bookmark) => bookmark.url === url);
	}

	add(bookmark: Bookmark): void {
		this.save([bookmark, ...this.list().filter((existing) => existing.url !== bookmark.url)]);
	}

	remove(url: string): void {
		this.save(this.list().filter((bookmark) => bookmark.url !== url));
	}

	private save(bookmarks: Bookmark[]): void {
		this.storage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
	}
}
