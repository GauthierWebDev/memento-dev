interface ImportMetaEnv {
  /** "true" in the end-to-end test build: adds the fixture documents of tests/e2e. */
  readonly VITE_E2E_FIXTURES?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
