import { describe, expect, test } from "vitest";
import { slugToUrlPath, urlPathToSlug } from "./document-slug";

describe("slugToUrlPath", () => {
  test("maps the empty slug to the home page", () => {
    expect(slugToUrlPath("")).toBe("/");
  });

  test("prefixes nested slugs with a slash", () => {
    expect(slugToUrlPath("docs/react/hooks")).toBe("/docs/react/hooks");
  });
});

describe("urlPathToSlug", () => {
  test("maps the home page to the empty slug", () => {
    expect(urlPathToSlug("/")).toBe("");
  });

  test("ignores leading and trailing slashes", () => {
    expect(urlPathToSlug("/docs/react/")).toBe("docs/react");
  });

  test("is the inverse of slugToUrlPath", () => {
    expect(urlPathToSlug(slugToUrlPath("certifications/dwwm/at1"))).toBe("certifications/dwwm/at1");
  });
});
