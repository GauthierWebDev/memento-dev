import { Island } from "../islands/Island";
import { OPEN_SEARCH_ACTION, SearchButton } from "./SearchButton";

/** Server side of the search: hidden without JavaScript, mounted on interaction or with ⌘K / Ctrl+K. */
export function SearchIsland() {
  return (
    <Island
      name="search"
      props={{}}
      requiresJavaScript
      shortcut={{ keys: "mod+k", action: OPEN_SEARCH_ACTION }}
    >
      <SearchButton />
    </Island>
  );
}
