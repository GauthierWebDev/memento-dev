import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { Tab, Tabs } from "./Tabs";

describe("Tabs", () => {
  test("holds its panels in a tabs island", () => {
    const { container } = render(() => (
      <Tabs label="Analogies">
        <Tab label="Livre">Un livre.</Tab>
        <Tab label="Arbre">Un arbre.</Tab>
      </Tabs>
    ));
    const island = container.querySelector("md-island");

    expect(island).toHaveAttribute("data-island", "tabs");
    expect(JSON.parse(island?.getAttribute("data-props") ?? "")).toEqual({ label: "Analogies" });
    expect(island?.querySelectorAll(".md-tabs__panels > .md-tab-panel")).toHaveLength(2);
  });
});

describe("Tab", () => {
  test("shows its label, which names the tab once enhanced", () => {
    const { container } = render(() => <Tab label="Livre">Un livre.</Tab>);
    const panel = container.querySelector(".md-tab-panel");

    expect(panel).toHaveAttribute("data-tab-label", "Livre");
    expect(screen.getByText("Livre")).toHaveClass("md-tab-panel__label");
    expect(panel).toHaveTextContent("Un livre.");
  });
});
