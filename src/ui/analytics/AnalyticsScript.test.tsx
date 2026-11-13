import { render } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { AnalyticsScript } from "./AnalyticsScript";

describe("AnalyticsScript", () => {
  test("loads the Umami script without blocking the page", () => {
    const { container } = render(() => (
      <AnalyticsScript
        config={{ scriptUrl: "https://stats.example/script.js", websiteId: "site-id" }}
      />
    ));
    const script = container.querySelector("script");

    expect(script).toHaveAttribute("src", "https://stats.example/script.js");
    expect(script).toHaveAttribute("data-website-id", "site-id");
    expect(script).toHaveAttribute("defer");
  });

  test("renders nothing when analytics are disabled", () => {
    const { container } = render(() => <AnalyticsScript config={undefined} />);

    expect(container).toBeEmptyDOMElement();
  });
});
