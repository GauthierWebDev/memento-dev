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

  test("can hide its fallback when JavaScript is unavailable", () => {
    const { container } = render(() => <Island name="test-island" props={{}} requiresJavaScript />);

    expect(container.querySelector("md-island")).toHaveAttribute("data-requires-js");
  });

  test("keeps its fallback visible without JavaScript by default", () => {
    const { container } = render(() => <Island name="test-island" props={{}} />);

    expect(container.querySelector("md-island")).not.toHaveAttribute("data-requires-js");
  });

  test("declares its keyboard shortcut", () => {
    const { container } = render(() => (
      <Island name="test-island" props={{}} shortcut={{ keys: "mod+k", action: "open" }} />
    ));
    const island = container.querySelector("md-island");

    expect(island).toHaveAttribute("data-shortcut", "mod+k");
    expect(island).toHaveAttribute("data-shortcut-action", "open");
  });
});
