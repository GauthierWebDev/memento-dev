import { describe, expect, test } from "vitest";
import { readAnalyticsConfig } from "./analytics-config";

const UMAMI = {
  VITE_UMAMI_SCRIPT_URL: "https://cloud.umami.is/script.js",
  VITE_UMAMI_WEBSITE_ID: "ba70261e-d145-4dd1-b0e8-27cbf4927b74",
};

describe("readAnalyticsConfig", () => {
  test("reads the Umami script and website", () => {
    expect(readAnalyticsConfig(UMAMI)).toEqual({
      scriptUrl: "https://cloud.umami.is/script.js",
      websiteId: "ba70261e-d145-4dd1-b0e8-27cbf4927b74",
    });
  });

  test("is disabled when the website is not configured", () => {
    expect(
      readAnalyticsConfig({ VITE_UMAMI_SCRIPT_URL: UMAMI.VITE_UMAMI_SCRIPT_URL }),
    ).toBeUndefined();
  });

  test("is disabled in the end-to-end test build, which must not send visits", () => {
    expect(readAnalyticsConfig({ ...UMAMI, VITE_E2E_FIXTURES: "true" })).toBeUndefined();
  });
});
