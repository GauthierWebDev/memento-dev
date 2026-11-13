import * as v from "valibot";

const NonEmptyText = v.pipe(v.string(), v.trim(), v.nonEmpty("must not be empty"));

/** A calendar date written YYYY-MM-DD, possibly already turned into a Date by the YAML reader. */
const CalendarDate = v.union([
  v.pipe(v.string(), v.isoDate("must be a date written YYYY-MM-DD")),
  v.pipe(
    v.date(),
    v.transform((date) => date.toISOString().slice(0, 10)),
  ),
]);

/** Frontmatter every MDX document must declare. */
export const FrontmatterSchema = v.object({
  title: NonEmptyText,
  description: NonEmptyText,
  tags: v.optional(v.array(NonEmptyText), []),
  /** Last significant update, shown to readers and given to search engines. */
  updatedAt: v.optional(CalendarDate),
  /** Sharing image (Open Graph), as a path of the public folder. */
  image: v.optional(v.pipe(v.string(), v.startsWith("/", "must be a path of the public folder"))),
});

export type Frontmatter = v.InferOutput<typeof FrontmatterSchema>;

export function parseFrontmatter(frontmatter: unknown, filePath: string): Frontmatter {
  const result = v.safeParse(FrontmatterSchema, frontmatter);
  if (!result.success) {
    throw new Error(`Invalid frontmatter in ${filePath}:\n${v.summarize(result.issues)}`);
  }
  return result.output;
}
