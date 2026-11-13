import { mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, test } from "vitest";
import { designTokens, writeThemeCss } from "./vite-plugin-design-tokens";

const MINIMAL_TOKENS = {
  name: "Mini",
  color: {
    themes: [{ id: "dark", name: "Dark" }],
    tokens: [{ name: "bg", value: "#000000", usage: "Page." }],
  },
  type: { fonts: [], families: {}, groups: [] },
  spacing: { tokens: [] },
  radius: { tokens: [] },
};

/** Calls a Vite plugin hook whether it is declared as a function or as an object. */
function callHook(hook: unknown, ...args: unknown[]): void {
  const handler =
    typeof hook === "function" ? hook : (hook as { handler?: unknown } | undefined)?.handler;
  if (typeof handler !== "function") throw new Error("The plugin does not declare this hook.");
  handler(...args);
}

let workspace: string;
let source: string;
let output: string;

beforeEach(() => {
  workspace = mkdtempSync(join(tmpdir(), "design-tokens-"));
  source = join(workspace, "tokens.json");
  output = join(workspace, "theme", "tokens.generated.css");
  writeFileSync(source, JSON.stringify(MINIMAL_TOKENS));
});

describe("writeThemeCss", () => {
  test("writes the rendered theme, creating the output directory", () => {
    writeThemeCss({ source, output });

    expect(readFileSync(output, "utf8")).toContain("--md-bg: #000000;");
  });

  test("names the source relative to the working directory in the notice", () => {
    writeThemeCss({ source, output, root: workspace });

    expect(readFileSync(output, "utf8")).toContain("generated from tokens.json");
  });

  test("leaves the file untouched when its content would not change", () => {
    writeThemeCss({ source, output });
    const firstWrite = statSync(output).mtimeMs;

    writeThemeCss({ source, output });

    expect(statSync(output).mtimeMs).toBe(firstWrite);
  });
});

describe("designTokens Vite plugin", () => {
  test("generates the theme when the build starts", () => {
    const plugin = designTokens({ source, output });

    callHook(plugin.buildStart);

    expect(readFileSync(output, "utf8")).toContain("--color-bg: var(--md-bg);");
  });

  test("regenerates the theme when the source changes during development", () => {
    const listeners = new Map<string, (path: string) => void>();
    const watchedPaths: string[] = [];
    const server = {
      watcher: {
        add: (path: string) => watchedPaths.push(path),
        on: (event: string, listener: (path: string) => void) => listeners.set(event, listener),
      },
    };
    const plugin = designTokens({ source, output });
    callHook(plugin.configureServer, server);

    writeFileSync(
      source,
      JSON.stringify({
        ...MINIMAL_TOKENS,
        color: { ...MINIMAL_TOKENS.color, tokens: [{ name: "bg", value: "#111111" }] },
      }),
    );
    listeners.get("change")?.(source);

    expect(watchedPaths).toEqual([source]);
    expect(readFileSync(output, "utf8")).toContain("--md-bg: #111111;");
  });
});
