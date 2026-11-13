import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { ResourceCard, ResourceGrid } from "./ResourceCard";

describe("ResourceGrid", () => {
  test("is a list of resource cards", () => {
    render(() => (
      <ResourceGrid>
        <ResourceCard href="/docs/react" title="React">
          Introduction et synthèse de la bibliothèque React
        </ResourceCard>
      </ResourceGrid>
    ));

    expect(screen.getByRole("list")).toHaveClass("md-grid");
    expect(screen.getByRole("listitem")).toBeInTheDocument();
  });
});

describe("ResourceCard", () => {
  test("links to the resource, named by its title and description", () => {
    render(() => (
      <ResourceCard href="/docs/react" title="React">
        Introduction et synthèse de la bibliothèque React
      </ResourceCard>
    ));

    expect(
      screen.getByRole("link", { name: "React Introduction et synthèse de la bibliothèque React" }),
    ).toHaveAttribute("href", "/docs/react");
  });

  test("shows a decorative monogram made of the first letters of the title", () => {
    const { container } = render(() => <ResourceCard href="/docs/merise" title="Merise" />);
    const monogram = container.querySelector(".md-card__mono");

    expect(monogram).toHaveTextContent("Me");
    expect(monogram).toHaveAttribute("aria-hidden", "true");
  });

  test("accepts an explicit monogram and a category color", () => {
    const { container } = render(() => (
      <ResourceCard href="/docs/typescript" title="TypeScript" monogram="TS" category="language" />
    ));

    expect(container.querySelector(".md-card__mono")).toHaveTextContent("TS");
    expect(container.querySelector("a")).toHaveClass("md-card--language");
  });
});
