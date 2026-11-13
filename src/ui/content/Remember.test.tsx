import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { Remember } from "./Remember";

describe("Remember", () => {
  test("is a region named by its « À retenir » heading", () => {
    render(() => (
      <Remember>
        <ul>
          <li>Un hook commence par use.</li>
        </ul>
      </Remember>
    ));

    const region = screen.getByRole("region", { name: "À retenir" });
    expect(region).toHaveTextContent("Un hook commence par use.");
    expect(screen.getByRole("heading", { level: 2, name: "À retenir" })).toBeInTheDocument();
  });

  test("accepts a heading level matching its place in the page", () => {
    render(() => <Remember level={3}>…</Remember>);

    expect(screen.getByRole("heading", { level: 3, name: "À retenir" })).toBeInTheDocument();
  });

  test("accepts a short variant of the title", () => {
    render(() => <Remember title="L'essentiel">…</Remember>);

    expect(screen.getByRole("region", { name: "L'essentiel" })).toBeInTheDocument();
  });
});
