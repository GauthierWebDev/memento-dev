import { compile } from "@mdx-js/mdx";
import { describe, expect, test } from "vitest";
import { recmaSolidDynamic } from "./recma-solid-dynamic";

async function compileToJsx(source: string): Promise<string> {
  const file = await compile(source, { jsx: true, recmaPlugins: [recmaSolidDynamic] });
  return String(file);
}

describe("recmaSolidDynamic", () => {
  test("renders overridable Markdown elements through Solid's Dynamic component", async () => {
    const code = await compileToJsx("Un **paragraphe**.");

    expect(code).toContain("<_Dynamic component={_components.p}>");
    expect(code).toContain("<_Dynamic component={_components.strong}>");
    expect(code).not.toMatch(/<\/?_components\./);
  });

  test("imports Dynamic from solid-js/web once", async () => {
    const code = await compileToJsx("Un *mot* et un **autre**.");

    expect(code.match(/import \{Dynamic as _Dynamic\} from "solid-js\/web";/g)).toHaveLength(1);
  });

  test("keeps the attributes of the element", async () => {
    const code = await compileToJsx("[lien](https://example.com)");

    expect(code).toContain('<_Dynamic component={_components.a} href="https://example.com">');
  });

  test("leaves components imported by the document untouched", async () => {
    const code = await compileToJsx('import Callout from "./callout";\n\n<Callout />');

    expect(code).toContain("<Callout />");
  });

  test("adds no import when nothing needs Dynamic", async () => {
    const code = await compileToJsx('import Callout from "./callout";\n\n<Callout />');

    expect(code).not.toContain("solid-js/web");
  });
});
