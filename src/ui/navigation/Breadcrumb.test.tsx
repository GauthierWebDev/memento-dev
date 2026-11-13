import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { Breadcrumb } from "./Breadcrumb";

const crumbs = [
  { label: "Accueil", href: "/" },
  { label: "React", href: "/docs/react" },
  { label: "Hooks", href: "/docs/react/hooks" },
];

describe("Breadcrumb", () => {
  test("is a navigation landmark named « Fil d'Ariane »", () => {
    render(() => <Breadcrumb crumbs={crumbs} />);

    expect(screen.getByRole("navigation", { name: "Fil d'Ariane" })).toBeInTheDocument();
  });

  test("links to every ancestor and marks the current page without a link", () => {
    render(() => <Breadcrumb crumbs={crumbs} />);

    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Accueil",
      "React",
    ]);
    expect(screen.getByText("Hooks")).toHaveAttribute("aria-current", "page");
  });

  test("renders nothing without crumbs", () => {
    const { container } = render(() => <Breadcrumb crumbs={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
