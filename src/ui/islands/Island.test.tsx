import { render } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { Island } from "./Island";

describe("Island", () => {
  test("renders its fallback inside an island element naming the component", () => {
    const { container } = render(() => (
      <Island name="test-island" props={{ label: "Copier" }}>
        <button type="button">Copier</button>
      </Island>
    ));
    const island = container.querySelector("md-island");

    expect(island).toHaveAttribute("data-island", "test-island");
    expect(island?.querySelector("button")).toHaveTextContent("Copier");
  });

  test("serializes the component props", () => {
    const { container } = render(() => (
      <Island name="test-island" props={{ label: "Copier", count: 2 }} />
    ));

    expect(
      JSON.parse(container.querySelector("md-island")?.getAttribute("data-props") ?? ""),
    ).toEqual({
      label: "Copier",
      count: 2,
    });
  });

  test("loads on interaction by default", () => {
    const { container } = render(() => <Island name="test-island" props={{}} />);

    expect(container.querySelector("md-island")).toHaveAttribute("data-load", "interaction");
  });

  test("accepts another loading strategy", () => {
    const { container } = render(() => <Island name="test-island" props={{}} load="visible" />);

    expect(container.querySelector("md-island")).toHaveAttribute("data-load", "visible");
  });
});
