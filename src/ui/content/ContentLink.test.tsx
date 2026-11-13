import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { ContentLink } from "./ContentLink";

describe("ContentLink", () => {
  test("renders an internal link as is", () => {
    const { container } = render(() => <ContentLink href="/docs/react">React</ContentLink>);

    expect(screen.getByRole("link", { name: "React" })).toHaveAttribute("href", "/docs/react");
    expect(container.querySelector("svg")).toBeNull();
  });

  test("marks an outgoing link with the external icon", () => {
    const { container } = render(() => (
      <ContentLink href="https://developer.mozilla.org/fr/">MDN</ContentLink>
    ));

    expect(screen.getByRole("link", { name: "MDN" })).toHaveAttribute(
      "href",
      "https://developer.mozilla.org/fr/",
    );
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  test("never opens a new window, which would surprise the reader (RGAA 13.2)", () => {
    render(() => <ContentLink href="https://example.com">Exemple</ContentLink>);

    expect(screen.getByRole("link")).not.toHaveAttribute("target");
  });
});
