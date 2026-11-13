import type { SearchDocument } from "@/modules/search/client";
import { navigateTo } from "@/ui/navigation/page-swap";
import { SearchPalette } from "./SearchPalette";

async function fetchSearchIndex(): Promise<readonly SearchDocument[]> {
  const response = await fetch("/search-index.json");
  if (!response.ok) throw new Error(`Search index unavailable (${response.status}).`);
  return response.json();
}

/** Island: the search palette, wired to the served index and to page navigation. */
export default function Search() {
  return <SearchPalette loadIndex={fetchSearchIndex} navigate={navigateTo} />;
}
