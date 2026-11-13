import { describe, expect, test } from "vitest";
import { JsonNavigationRepository } from "./json-navigation-repository";

describe("JsonNavigationRepository", () => {
  test("loads the sections, items without children getting an empty list", async () => {
    const repository = new JsonNavigationRepository("navigation.json", [
      {
        label: "Front-end",
        items: [
          {
            label: "React",
            href: "/docs/react",
            children: [{ label: "Hooks", href: "/docs/react/hooks" }],
          },
        ],
      },
    ]);

    expect(await repository.load()).toEqual([
      {
        label: "Front-end",
        items: [
          {
            label: "React",
            href: "/docs/react",
            children: [{ label: "Hooks", href: "/docs/react/hooks", children: [] }],
          },
        ],
      },
    ]);
  });

  test("concatenates several sources, in order", async () => {
    const repository = new JsonNavigationRepository(
      "navigation.json",
      [{ label: "Site", items: [] }],
      [{ label: "Fixtures", items: [] }],
    );

    expect((await repository.load()).map((section) => section.label)).toEqual(["Site", "Fixtures"]);
  });

  test("rejects a link that is not a site path, naming the source", () => {
    expect(
      () =>
        new JsonNavigationRepository("navigation.json", [
          { label: "Externe", items: [{ label: "MDN", href: "https://developer.mozilla.org" }] },
        ]),
    ).toThrow(/Invalid navigation in navigation\.json/);
  });
});
