import { compile } from "@mdx-js/mdx";
import { describe, expect, test } from "vitest";
import { mdxOptions } from "./mdx-options";

async function compileToJsx(source: string): Promise<string> {
  return String(await compile(source, mdxOptions));
}

describe("mdxOptions", () => {
  test("keeps HTML attribute names", async () => {
    const code = await compileToJsx("```ts\nconst a = 1;\n```");

    expect(code).toContain('tabindex="0"');
    expect(code).toContain('class="shiki memento-dev"');
    expect(code).not.toMatch(/tabIndex|className/);
  });

  test("keeps CSS property names in inline styles", async () => {
    const code = await compileToJsx("```ts\nconst a = 1;\n```");

    expect(code).toContain('"background-color": "var(--shiki-background)"');
    expect(code).not.toContain("backgroundColor");
  });

  test("exports the frontmatter and the headings", async () => {
    const code = await compileToJsx("---\ntitle: Essai\n---\n\n## Partie");

    expect(code).toMatch(/export const frontmatter = \{\s*"?title"?: "Essai"/);
    expect(code).toContain("export const headings");
  });

  test("serves local images through the content image component at the column widths", async () => {
    const code = await compileToJsx("![Un MCD](./mcd.png)");

    expect(code).toContain('import ContentImage from "@/ui/content/ContentImage";');
    expect(code).toContain('"./mcd.png?w=380;760;1520&format=webp&as=img"');
  });

  test("supports GitHub Flavored Markdown tables and strikethrough", async () => {
    const code = await compileToJsx(
      "| Outil | Rôle |\n| --- | --- |\n| pnpm | Paquets |\n\n~~obsolète~~",
    );

    expect(code).toContain("component={_components.table}");
    expect(code).toContain("component={_components.del}");
  });
});
