import { compile } from "@mdx-js/mdx";
import { describe, expect, test } from "vitest";
import { type ContentImagesOptions, rehypeContentImages } from "./rehype-content-images";

const options: ContentImagesOptions = {
  widths: [380, 760, 1520],
  component: { name: "ContentImage", source: "@/ui/content/ContentImage" },
};

async function compileToJsx(source: string): Promise<string> {
  const file = await compile(source, {
    jsx: true,
    rehypePlugins: [[rehypeContentImages, options]],
  });
  return String(file);
}

describe("rehypeContentImages", () => {
  test("imports a local image resized to every display width and converted to WebP", async () => {
    const code = await compileToJsx("![Un MCD](./mcd.png)");

    expect(code).toContain(
      'import __contentImage0 from "./mcd.png?w=380;760;1520&format=webp&as=img";',
    );
  });

  test("renders the image through the content image component, keeping its alternative", async () => {
    const code = await compileToJsx("![Un MCD](./mcd.png)");

    expect(code).toContain('import ContentImage from "@/ui/content/ContentImage";');
    expect(code).toContain('<ContentImage image={__contentImage0} alt="Un MCD" />');
  });

  test("keeps an empty alternative for decorative images", async () => {
    const code = await compileToJsx("![](../decor.webp)");

    expect(code).toContain('<ContentImage image={__contentImage0} alt="" />');
  });

  test("imports an image used twice only once", async () => {
    const code = await compileToJsx("![A](./mcd.png)\n\n![B](./mcd.png)");

    expect(code.match(/import __contentImage\d+ from/g)).toHaveLength(1);
    expect(code).toContain('<ContentImage image={__contentImage0} alt="B" />');
  });

  test("leaves absolute and remote images untouched", async () => {
    const code = await compileToJsx(
      "![Logo](/images/logo.png)\n\n![Badge](https://example.com/badge.svg)",
    );

    expect(code).not.toContain("ContentImage");
    expect(code).toContain('src="/images/logo.png"');
    expect(code).toContain('src="https://example.com/badge.svg"');
  });
});
