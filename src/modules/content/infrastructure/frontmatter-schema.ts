import * as v from "valibot";

const NonEmptyText = v.pipe(v.string(), v.trim(), v.nonEmpty("must not be empty"));

/** Frontmatter every MDX document must declare. */
export const FrontmatterSchema = v.object({
  title: NonEmptyText,
  description: NonEmptyText,
  tags: v.optional(v.array(NonEmptyText), []),
});

export type Frontmatter = v.InferOutput<typeof FrontmatterSchema>;

export function parseFrontmatter(frontmatter: unknown, filePath: string): Frontmatter {
  const result = v.safeParse(FrontmatterSchema, frontmatter);
  if (!result.success) {
    throw new Error(`Invalid frontmatter in ${filePath}:\n${v.summarize(result.issues)}`);
  }
  return result.output;
}
