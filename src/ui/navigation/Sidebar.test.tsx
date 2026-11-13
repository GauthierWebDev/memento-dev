import { render, screen, within } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import type { CurrentNavigationSection } from "@/modules/content";
import { Sidebar } from "./Sidebar";

const sections: CurrentNavigationSection[] = [
  {
    label: "Front-end",
    items: [
      {
        label: "React",
        href: "/docs/react",
        isCurrent: false,
        isExpanded: true,
        children: [
          {
            label: "Introduction",
            href: "/docs/react",
            isCurrent: false,
            isExpanded: false,
            children: [],
          },
          {
            label: "Hooks",
            href: "/docs/react/hooks",
            isCurrent: true,
            isExpanded: false,
            children: [],
          },
        ],
      },
      {
        label: "HTML",
        href: "/docs/html",
        isCurrent: false,
        isExpanded: false,
        children: [
          {
            label: "Formulaires",
            href: "/docs/html/formulaires",
            isCurrent: false,
            isExpanded: false,
            children: [],
          },
        ],
      },
    ],
  },
];

describe("Sidebar", () => {
  test("is the main navigation landmark", () => {
    render(() => <Sidebar sections={sections} />);

    expect(screen.getByRole("navigation", { name: "Navigation principale" })).toBeInTheDocument();
  });

  test("names each group of links after its section", () => {
    render(() => <Sidebar sections={sections} />);

    expect(screen.getByRole("list", { name: "Front-end" })).toBeInTheDocument();
  });

  test("marks the link of the current page", () => {
    render(() => <Sidebar sections={sections} />);

    expect(screen.getByRole("link", { name: "Hooks" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "React" })).not.toHaveAttribute("aria-current");
  });

  test("only unfolds the item holding the current page", () => {
    render(() => <Sidebar sections={sections} />);

    expect(screen.getByRole("link", { name: "Introduction" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Formulaires" })).toBeNull();
  });

  test("is a popover drawer on narrow screens, closable from inside", () => {
    render(() => <Sidebar sections={sections} />);
    const navigation = screen.getByRole("navigation", { name: "Navigation principale" });

    expect(navigation).toHaveAttribute("popover");
    expect(within(navigation).getByRole("button", { name: "Fermer le menu" })).toHaveAttribute(
      "popovertarget",
      navigation.id,
    );
  });
});
