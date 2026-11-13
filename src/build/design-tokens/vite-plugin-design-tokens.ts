import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import type { Plugin } from "vite";
import { parseDesignTokens } from "./parse-design-tokens";
import { renderThemeCss } from "./render-theme-css";

export interface DesignTokensFiles {
  /** Path of the design system `tokens.json`. */
  readonly source: string;
  /** Path of the generated CSS theme. */
  readonly output: string;
  /** Directory the source path is shown relative to. Defaults to the working directory. */
  readonly root?: string;
}

/** Renders the source tokens into the output stylesheet, writing only on change. */
export function writeThemeCss({ source, output, root = process.cwd() }: DesignTokensFiles): void {
  const tokens = parseDesignTokens(JSON.parse(readFileSync(source, "utf8")));
  const css = renderThemeCss(tokens, { source: relative(root, source) });

  if (existsSync(output) && readFileSync(output, "utf8") === css) return;

  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, css);
}

/** Keeps the generated Tailwind theme in sync with the design system tokens. */
export function designTokens(files: DesignTokensFiles): Plugin {
  const source = resolve(files.source);
  const resolvedFiles = { ...files, source, output: resolve(files.output) };

  return {
    name: "memento:design-tokens",
    buildStart() {
      writeThemeCss(resolvedFiles);
    },
    configureServer(server) {
      server.watcher.add(source);
      server.watcher.on("change", (changedPath) => {
        if (resolve(changedPath) === source) writeThemeCss(resolvedFiles);
      });
    },
  };
}
