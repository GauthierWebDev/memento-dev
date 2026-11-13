interface ImportMetaEnv {
  /** "true" in the end-to-end test build: adds the fixture documents of tests/e2e. */
  readonly VITE_E2E_FIXTURES?: string;
  /** Umami script URL (cloud or self-hosted instance). */
  readonly VITE_UMAMI_SCRIPT_URL?: string;
  /** Umami website identifier; analytics are disabled without it. */
  readonly VITE_UMAMI_WEBSITE_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
