export interface AnalyticsConfig {
  readonly scriptUrl: string;
  readonly websiteId: string;
}

interface AnalyticsEnvironment {
  readonly VITE_UMAMI_SCRIPT_URL?: string | undefined;
  readonly VITE_UMAMI_WEBSITE_ID?: string | undefined;
  readonly VITE_E2E_FIXTURES?: string | undefined;
}

/**
 * Umami (cookieless audience measurement). Configured through environment
 * variables so that moving to a self-hosted instance is a configuration change.
 */
export function readAnalyticsConfig(
  environment: AnalyticsEnvironment,
): AnalyticsConfig | undefined {
  const { VITE_UMAMI_SCRIPT_URL: scriptUrl, VITE_UMAMI_WEBSITE_ID: websiteId } = environment;
  if (environment.VITE_E2E_FIXTURES === "true" || !scriptUrl || !websiteId) return undefined;
  return { scriptUrl, websiteId };
}
