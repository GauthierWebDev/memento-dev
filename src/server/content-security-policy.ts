import { createHash } from "node:crypto";
import { brotliDecompressSync, gunzipSync, inflateSync } from "node:zlib";
import type { ServerMiddleware } from "./response-headers";

/** Inline scripts: no src attribute, and a type checked against script-src (JSON-LD data blocks are not). */
const INLINE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const EXECUTABLE_TYPE =
  /\btype\s*=\s*["']?(?:module|text\/javascript|application\/javascript|speculationrules)["']?/i;

function isExecutableInline(attributes: string): boolean {
  if (/\bsrc\s*=/i.test(attributes)) return false;
  return !/\btype\s*=/i.test(attributes) || EXECUTABLE_TYPE.test(attributes);
}

/** CSP source expressions of the inline scripts of a page. */
export function inlineScriptHashes(html: string): string[] {
  return [...html.matchAll(INLINE_SCRIPT)]
    .filter(([, attributes = ""]) => isExecutableInline(attributes))
    .map(([, , script = ""]) => `'sha256-${createHash("sha256").update(script).digest("base64")}'`);
}

export function buildContentSecurityPolicy(options: {
  readonly scriptHashes: readonly string[];
  /** Origin of the analytics script, which also receives its events. */
  readonly analyticsOrigin: string | undefined;
}): string {
  const analytics = options.analyticsOrigin ? [options.analyticsOrigin] : [];

  return [
    "default-src 'self'",
    ["script-src 'self'", ...options.scriptHashes, ...analytics].join(" "),
    ["connect-src 'self'", ...analytics].join(" "),
    // Build-time highlighting colors tokens through style attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

const DECODERS: Readonly<Record<string, (body: Buffer) => Buffer>> = {
  br: brotliDecompressSync,
  gzip: gunzipSync,
  deflate: inflateSync,
};

/** Text of a response body, decompressed when the static server sent it encoded. */
async function htmlOf(response: Response): Promise<string> {
  const body = Buffer.from(await response.clone().arrayBuffer());
  const decode = DECODERS[response.headers.get("Content-Encoding") ?? ""];
  return (decode ? decode(body) : body).toString("utf8");
}

/**
 * Content Security Policy of the HTML pages. The pages are pre-rendered, so
 * their inline scripts (theme bootstrap, Solid) are allowed by hash, computed
 * from each served page.
 */
export function createContentSecurityPolicy(options: {
  readonly analyticsOrigin: string | undefined;
}): ServerMiddleware {
  return async (_request, next) => {
    const response = await next();
    if (!response.headers.get("Content-Type")?.startsWith("text/html")) return response;

    const scriptHashes = inlineScriptHashes(await htmlOf(response));
    const protectedResponse = new Response(response.body, response);
    protectedResponse.headers.set(
      "Content-Security-Policy",
      buildContentSecurityPolicy({ scriptHashes, analyticsOrigin: options.analyticsOrigin }),
    );
    return protectedResponse;
  };
}
