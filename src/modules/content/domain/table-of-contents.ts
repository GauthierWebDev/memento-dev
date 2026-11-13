import type { Heading } from "./document";
import { toUiLabel } from "./ui-label";

export interface TableOfContentsEntry {
  readonly id: string;
  readonly label: string;
  readonly children: readonly TableOfContentsEntry[];
}

interface MutableEntry {
  id: string;
  label: string;
  children: MutableEntry[];
}

/** Builds a two-level table of contents from the level-two and level-three headings. */
export function buildTableOfContents(headings: readonly Heading[]): TableOfContentsEntry[] {
  const entries: MutableEntry[] = [];
  let currentSection: MutableEntry | undefined;

  for (const heading of headings) {
    if (heading.level !== 2 && heading.level !== 3) continue;

    const entry: MutableEntry = { id: heading.id, label: toUiLabel(heading.text), children: [] };

    if (heading.level === 3 && currentSection) {
      currentSection.children.push(entry);
      continue;
    }

    entries.push(entry);
    if (heading.level === 2) currentSection = entry;
  }

  return entries;
}
