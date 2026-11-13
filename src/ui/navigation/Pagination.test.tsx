import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { Pagination } from "./Pagination";

describe("Pagination", () => {
  test("links to the previous and next pages with explicit names", () => {
    render(() => (
      <Pagination
        previous={{ label: "React", href: "/docs/react" }}
        next={{ label: "Hooks", href: "/docs/react/hooks" }}
      />
    ));

    expect(
      screen.getByRole("navigation", { name: "Pages précédente et suivante" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Page précédente : React" })).toHaveAttribute(
      "href",
      "/docs/react",
    );
    expect(screen.getByRole("link", { name: "Page suivante : Hooks" })).toHaveAttribute(
      "href",
      "/docs/react/hooks",
    );
  });

  test("omits a missing side", () => {
    render(() => <Pagination next={{ label: "Hooks", href: "/docs/react/hooks" }} />);

    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  test("renders nothing without any side", () => {
    const { container } = render(() => <Pagination />);

    expect(container).toBeEmptyDOMElement();
  });
});
