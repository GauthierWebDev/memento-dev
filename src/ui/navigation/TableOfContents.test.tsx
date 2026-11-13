import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { TableOfContents } from "./TableOfContents";

const entries = [
  {
    id: "intro",
    label: "Introduction",
    children: [{ id: "details", label: "Détails", children: [] }],
  },
  { id: "suite", label: "Suite", children: [] },
];

describe("TableOfContents", () => {
  test("is a navigation landmark named « Sur cette page »", () => {
    render(() => <TableOfContents entries={entries} />);

    expect(screen.getByRole("navigation", { name: "Sur cette page" })).toBeInTheDocument();
  });

  test("links to every section and sub-section anchor", () => {
    render(() => <TableOfContents entries={entries} />);

    expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "#intro",
      "#details",
      "#suite",
    ]);
  });

  test("renders nothing when the page has no section", () => {
    const { container } = render(() => <TableOfContents entries={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
