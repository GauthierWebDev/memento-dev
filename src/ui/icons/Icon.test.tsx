import { render } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { Icon } from "./Icon";

describe("Icon", () => {
  test("is hidden from assistive technologies, its meaning being carried by text", () => {
    const { container } = render(() => <Icon name="copy" />);

    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  test("is drawn with the current text color on the design system grid", () => {
    const { container } = render(() => <Icon name="search" />);
    const svg = container.querySelector("svg");

    expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    expect(svg).toHaveAttribute("stroke", "currentColor");
    expect(svg).toHaveAttribute("stroke-width", "1.75");
    expect(svg).toHaveAttribute("fill", "none");
  });

  test("draws the paths of the requested icon", () => {
    const { container } = render(() => <Icon name="chevron-right" />);

    expect(container.querySelector("path")).toHaveAttribute("d", "M9 5l7 7-7 7");
  });

  test("accepts extra classes for sizing", () => {
    const { container } = render(() => <Icon name="info" class="size-5" />);

    expect(container.querySelector("svg")).toHaveClass("size-5");
  });
});
