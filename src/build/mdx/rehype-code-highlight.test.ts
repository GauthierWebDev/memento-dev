import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { describe, expect, test } from "vitest";
import { codeHighlightPlugin } from "./rehype-code-highlight";

async function toHtml(markdown: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkRehype)
    .use(...codeHighlightPlugin)
    .use(rehypeStringify)
    .process(markdown);
  return String(file);
}

describe("codeHighlightPlugin", () => {
  test("colors tokens with the design system syntax variables", async () => {
    const html = await toHtml("```ts\nconst answer = 42;\n```");

    expect(html).toContain('style="color:var(--shiki-token-keyword)"');
    expect(html).not.toMatch(/color:#[0-9a-f]{3,6}/i);
  });

  test("exposes the language on the code block", async () => {
    const html = await toHtml("```tsx\n<App />\n```");

    expect(html).toMatch(/<pre[^>]* data-language="tsx"/);
  });

  test("exposes the file name given in the meta string", async () => {
    const html = await toHtml('```tsx title="App.tsx"\n<App />\n```');

    expect(html).toMatch(/<pre[^>]* data-title="App.tsx"/);
  });

  test("marks the lines listed in the meta string as highlighted", async () => {
    const html = await toHtml("```js {2}\nconst first = 1;\nconst second = 2;\n```");

    expect(html.match(/class="line highlighted"/g)).toHaveLength(1);
  });

  test("asks for line numbers when the meta string says so", async () => {
    const html = await toHtml("```js showLineNumbers\nconst first = 1;\n```");

    expect(html).toMatch(/<pre[^>]* data-line-numbers/);
  });

  test("does not number the lines by default", async () => {
    expect(await toHtml("```js\nconst first = 1;\n```")).not.toContain("data-line-numbers");
  });

  test("renders a block without language as plain text", async () => {
    const html = await toHtml("```\n+++\n```");

    expect(html).toMatch(/<pre[^>]* data-language="text"/);
    expect(html).toContain("+++");
  });

  test("fails the build on an unsupported language, so that typos do not go unnoticed", async () => {
    await expect(toHtml("```tsxx\n<App />\n```")).rejects.toThrow(/tsxx/);
  });

  test("leaves inline code untouched", async () => {
    const html = await toHtml("Utilise `const` ici.");

    expect(html).toBe("<p>Utilise <code>const</code> ici.</p>");
  });
});
