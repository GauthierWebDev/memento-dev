import type { SearchDocument } from "@/modules/search/client";
import { SearchPalette } from "./SearchPalette";

async function fetchSearchIndex(): Promise<readonly SearchDocument[]> {
  const response = await fetch("/search-index.json");
  if (!response.ok) throw new Error(`Search index unavailable (${response.status}).`);
  return response.json();
}

/** Island: the search palette, wired to the served index and to page navigation. */
export default function Search() {
  return (
    <SearchPalette loadIndex={fetchSearchIndex} navigate={(url) => window.location.assign(url)} />
  );
}
