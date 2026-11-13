import type { DocumentRepository } from "../application/document-repository";
import type {
  Document,
  DocumentMetadata,
  DocumentSlug,
  Heading,
  TextSection,
} from "../domain/document";
import { parseFrontmatter } from "./frontmatter-schema";

/** Shape of a compiled MDX document module (see the MDX build pipeline). */
export interface MdxModule<Body> {
  readonly default: Body;
  readonly frontmatter: unknown;
  readonly headings: readonly Heading[];
  readonly textSections?: readonly TextSection[];
}

export interface MdxSources<Body> {
  /** Folder holding the documents, as written in the module paths (`/content`). */
  readonly contentRoot: string;
  /** Frontmatter of every document, keyed by module path (eagerly imported). */
  readonly frontmatters: Readonly<Record<string, unknown>>;
  /** Lazy loaders of every document module, keyed by module path. */
  readonly loaders: Readonly<Record<string, () => Promise<MdxModule<Body>>>>;
}

const INDEX_FILE = /(?:^|\/)index\.mdx$/;

/**
 * Documents written as `<contentRoot>/<slug>/index.mdx`, so that each document
 * folder can also hold its own components and images.
 */
export class MdxDocumentRepository<Body> implements DocumentRepository<Body> {
  private readonly metadataBySlug: ReadonlyMap<DocumentSlug, DocumentMetadata & { path: string }>;

  constructor(private readonly sources: MdxSources<Body>) {
    this.metadataBySlug = new Map(
      Object.entries(sources.frontmatters).map(([path, frontmatter]) => {
        const slug = this.toSlug(path);
        return [slug, { slug, path, ...parseFrontmatter(frontmatter, path) }];
      }),
    );
  }

  async listMetadata(): Promise<readonly DocumentMetadata[]> {
    return [...this.metadataBySlug.values()].map(({ path: _path, ...metadata }) => metadata);
  }

  async findBySlug(slug: DocumentSlug): Promise<Document<Body> | undefined> {
    const metadata = this.metadataBySlug.get(slug);
    const load = metadata && this.sources.loaders[metadata.path];
    if (!(metadata && load)) return undefined;

    const { path: _path, ...documentMetadata } = metadata;
    const module = await load();

    return {
      ...documentMetadata,
      headings: module.headings,
      textSections: module.textSections ?? [],
      body: module.default,
    };
  }

  private toSlug(path: string): DocumentSlug {
    const rootPrefix = `${this.sources.contentRoot.replace(/\/+$/, "")}/`;
    if (!path.startsWith(rootPrefix)) {
      throw new Error(`${path} is outside of the content root ${this.sources.contentRoot}.`);
    }
    return path.slice(rootPrefix.length).replace(INDEX_FILE, "");
  }
}
