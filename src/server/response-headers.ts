const ONE_DAY = 86_400;
const ONE_MONTH = 30 * ONE_DAY;
const ONE_YEAR = 365 * ONE_DAY;

const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": `max-age=${ONE_YEAR}`,
};

/** Cache policy of a response, from its path and content type. */
export function cacheControlFor(pathname: string, contentType: string | null): string {
  if (pathname.startsWith("/assets/")) return `public, max-age=${ONE_YEAR}, immutable`;
  if (contentType?.startsWith("text/html")) return "no-cache";
  if (pathname.startsWith("/fonts/subset/")) return `public, max-age=${ONE_YEAR}, immutable`;
  if (pathname.startsWith("/fonts/")) return `public, max-age=${ONE_MONTH}`;
  return `public, max-age=${ONE_DAY}`;
}

/** A server middleware: runs around the static files and the application. */
export type ServerMiddleware = (
  request: Request,
  next: () => Response | Promise<Response>,
) => Promise<Response>;

/** Adds the cache policy and the security headers to every response. */
export const responseHeaders: ServerMiddleware = async (request, next) => {
  const original = await next();
  // Static responses may have immutable headers: work on a copy.
  const response = new Response(original.body, original);

  if (!response.headers.has("Cache-Control")) {
    const pathname = new URL(request.url).pathname;
    response.headers.set(
      "Cache-Control",
      cacheControlFor(pathname, response.headers.get("Content-Type")),
    );
  }
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.headers.set(name, value);

  return response;
};
