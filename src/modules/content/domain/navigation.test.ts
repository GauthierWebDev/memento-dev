import { describe, expect, test } from "vitest";
import { findBrokenLinks, markCurrentPage, type Navigation, readingOrder } from "./navigation";

const navigation: Navigation = [
  {
    label: "👋 Préambule",
    items: [{ label: "Memento Dev", href: "/", children: [] }],
  },
  {
    label: "Front-end",
    items: [
      {
        label: "React",
        href: "/docs/react",
        children: [
          { label: "Introduction", href: "/docs/react", children: [] },
          { label: "Hooks", href: "/docs/react/hooks", children: [] },
        ],
      },
      { label: "HTML", href: "/docs/html", children: [] },
    ],
  },
];

describe("markCurrentPage", () => {
  test("marks the item of the current page", () => {
    const [, frontEnd] = markCurrentPage(navigation, "/docs/html");

    expect(frontEnd?.items[1]).toMatchObject({ href: "/docs/html", isCurrent: true });
    expect(frontEnd?.items[0]).toMatchObject({ isCurrent: false, isExpanded: false });
  });

  test("expands the item holding the current page among its children", () => {
    const [, frontEnd] = markCurrentPage(navigation, "/docs/react/hooks");
    const react = frontEnd?.items[0];

    expect(react).toMatchObject({ isCurrent: false, isExpanded: true });
    expect(react?.children.map((child) => child.isCurrent)).toEqual([false, true]);
  });

  test("ignores a trailing slash in the current URL", () => {
    const [, frontEnd] = markCurrentPage(navigation, "/docs/html/");

    expect(frontEnd?.items[1]?.isCurrent).toBe(true);
  });

  test("uses interface labels, without emoji", () => {
    expect(markCurrentPage(navigation, "/")[0]?.label).toBe("Préambule");
  });
});

describe("readingOrder", () => {
  test("lists every page once, in navigation order", () => {
    expect(readingOrder(navigation)).toEqual([
      "/",
      "/docs/react",
      "/docs/react/hooks",
      "/docs/html",
    ]);
  });
});

describe("findBrokenLinks", () => {
  test("lists the links whose page does not exist", () => {
    expect(findBrokenLinks(navigation, new Set(["/", "/docs/react", "/docs/html"]))).toEqual([
      "/docs/react/hooks",
    ]);
  });

  test("is empty when every page exists", () => {
    expect(
      findBrokenLinks(navigation, new Set(["/", "/docs/react", "/docs/react/hooks", "/docs/html"])),
    ).toEqual([]);
  });
});
