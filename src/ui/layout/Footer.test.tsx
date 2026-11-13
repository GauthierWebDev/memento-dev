import { render, screen } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { Footer } from "./Footer";

describe("Footer", () => {
  test("links to the legal pages", () => {
    render(() => <Footer />);

    expect(screen.getByRole("link", { name: "Mentions légales" })).toHaveAttribute(
      "href",
      "/mentions-legales",
    );
    expect(screen.getByRole("link", { name: "Politique de confidentialité" })).toHaveAttribute(
      "href",
      "/politique-de-confidentialite",
    );
  });
});
