import { describe, expect, test } from "vitest";
import type { Heading } from "../domain/document";
import { MdxDocumentRepository, type MdxModule } from "./mdx-document-repository";

const HOME_PATH = "/content/index.mdx";
const HOOKS_PATH = "/content/docs/react/hooks/index.mdx";

const homeFrontmatter = { title: "Memento Dev", description: "Accueil." };
const hooksFrontmatter = {
  title: "Les hooks de React",
  description: "Gérer le state.",
  tags: ["React", "Frontend"],
};
const hooksHeadings: Heading[] = [{ id: "use-state", text: "useState", level: 2 }];

function loaderOf(module: MdxModule<string>) {
  return async () => module;
}

function buildRepository(frontmatters: Record<string, unknown> = {}) {
  const allFrontmatters = {
    [HOME_PATH]: homeFrontmatter,
    [HOOKS_PATH]: hooksFrontmatter,
    ...frontmatters,
  };

  return new MdxDocumentRepository<string>({
    contentRoot: "/content",
    frontmatters: allFrontmatters,
    loaders: {
      [HOME_PATH]: loaderOf({ default: "home", frontmatter: homeFrontmatter, headings: [] }),
      [HOOKS_PATH]: loaderOf({
        default: "hooks",
        frontmatter: hooksFrontmatter,
        headings: hooksHeadings,
      }),
    },
  });
}

describe("MdxDocumentRepository", () => {
  test("derives the slug from the folder of each index.mdx file", async () => {
    const slugs = (await buildRepository().listMetadata()).map((metadata) => metadata.slug);

    expect(slugs).toEqual(["", "docs/react/hooks"]);
  });

  test("lists the validated frontmatter, tags defaulting to an empty list", async () => {
    expect(await buildRepository().listMetadata()).toEqual([
      { slug: "", title: "Memento Dev", description: "Accueil.", tags: [] },
      {
        slug: "docs/react/hooks",
        title: "Les hooks de React",
        description: "Gérer le state.",
        tags: ["React", "Frontend"],
      },
    ]);
  });

  test("loads a document body and headings only when it is requested", async () => {
    const document = await buildRepository().findBySlug("docs/react/hooks");

    expect(document).toEqual({
      slug: "docs/react/hooks",
      title: "Les hooks de React",
      description: "Gérer le state.",
      tags: ["React", "Frontend"],
      headings: hooksHeadings,
      textSections: [],
      body: "hooks",
    });
  });

  test("returns undefined for an unknown slug", async () => {
    expect(await buildRepository().findBySlug("docs/vue")).toBeUndefined();
  });

  test("rejects a document whose frontmatter is invalid, naming the file", () => {
    expect(() => buildRepository({ [HOOKS_PATH]: { title: "", description: "…" } })).toThrow(
      /Invalid frontmatter in \/content\/docs\/react\/hooks\/index\.mdx/,
    );
  });

  test("reads the update date and the sharing image", async () => {
    const repository = buildRepository({
      [HOOKS_PATH]: { ...hooksFrontmatter, updatedAt: "2026-11-13", image: "/opengraph/react.png" },
    });

    expect((await repository.listMetadata())[1]).toMatchObject({
      updatedAt: "2026-11-13",
      image: "/opengraph/react.png",
    });
  });

  test("accepts an update date parsed as a date by the YAML reader", async () => {
    const repository = buildRepository({
      [HOOKS_PATH]: { ...hooksFrontmatter, updatedAt: new Date("2026-11-13T00:00:00Z") },
    });

    expect((await repository.listMetadata())[1]?.updatedAt).toBe("2026-11-13");
  });

  test("rejects an update date that is not a calendar date", () => {
    expect(() =>
      buildRepository({ [HOOKS_PATH]: { ...hooksFrontmatter, updatedAt: "13/11/2026" } }),
    ).toThrow(/Invalid frontmatter/);
  });

  test("rejects a file outside of the content root", () => {
    expect(
      () =>
        new MdxDocumentRepository({
          contentRoot: "/content",
          frontmatters: { "/elsewhere/index.mdx": homeFrontmatter },
          loaders: {},
        }),
    ).toThrow(/outside of the content root/);
  });
});
