import { getPublicPagePath } from "#@/discovery/utils/get-public-page-path.util";
import { getMarkdownPath } from "#@/discovery/utils/markdown-path.util";
import { selectPageRepresentation } from "#@/discovery/utils/select-page-representation.util";

type AssetBinding = { fetch(request: Request): Promise<Response> };
type MarkdownRenderer<Locale> = (locale: Locale) => string | Promise<string>;
type ServeApp = (request: Request) => Promise<Response>;

type PublicPageOptions<Locale extends string> = {
  baseLocale: Locale;
  basePath?: string;
  locales: readonly Locale[];
  pages: Readonly<Partial<Record<`/${string}`, MarkdownRenderer<Locale>>>>;
  renderNotFound?: MarkdownRenderer<Locale>;
};

/**
 * Registers mount-relative public paths for GET and HEAD negotiation.
 * Throws when an HTML or Markdown path collides with another registration.
 * With a not-found renderer, the app must use the supplied request. A Markdown
 * request rejected with 406 can be retried as HTML to establish whether the page is missing.
 */
export function createPageRepresentationHandler<Locale extends string>({
  baseLocale,
  basePath = "/",
  locales,
  pages,
  renderNotFound
}: PublicPageOptions<Locale>) {
  const representations = new Map<string, { direct: boolean; render: MarkdownRenderer<Locale> }>();
  for (const [path, render] of Object.entries(pages)) {
    if (!render) continue;
    const htmlPath = path.replace(/\/+$/, "") || "/";
    const markdownPath = getMarkdownPath(htmlPath);
    if (representations.has(htmlPath) || representations.has(markdownPath)) {
      throw new Error(`Conflicting page representations for ${htmlPath} and ${markdownPath}`);
    }
    representations.set(htmlPath, { direct: false, render });
    representations.set(markdownPath, { direct: true, render });
  }

  return async (request: Request, serveApp: ServeApp, assets?: AssetBinding): Promise<Response> => {
    const head = request.method === "HEAD";
    if (!head && request.method !== "GET") return serveApp(request);

    const page = getPublicPagePath(new URL(request.url).pathname, basePath, locales, baseLocale);
    if (!page) return serveApp(request);
    const registered = representations.get(page.path);
    if (!registered) {
      const response = await serveApp(request);
      if (response.status !== 404 && response.status !== 406) return response;
      if (!renderNotFound || page.path.toLowerCase().endsWith(".md")) return response;
      return negotiateNotFound(request, response, serveApp, page.locale, renderNotFound);
    }
    const { direct, render } = registered;

    const representation = direct ? "text/markdown" : selectPageRepresentation(request.headers.get("Accept"));
    let response: Response;
    if (representation === "text/markdown") {
      response = markdownResponse(head ? null : await render(page.locale), page.locale);
      if (direct) return response;
    } else if (representation === "text/html") {
      const asset = await assets?.fetch(request);
      response = asset && asset.status !== 404 ? asset : await serveApp(request);
    } else {
      response = new Response(head ? null : "Available representations: text/html and text/markdown.", { status: 406 });
    }

    return withNegotiatedHeaders(response, head);
  };
}

async function negotiateNotFound<Locale extends string>(
  request: Request,
  response: Response,
  serveApp: ServeApp,
  locale: Locale,
  render: MarkdownRenderer<Locale>
) {
  const head = request.method === "HEAD";
  const wantsMarkdown = selectPageRepresentation(request.headers.get("Accept")) === "text/markdown";
  let fallback = response;
  if (wantsMarkdown && response.status === 406) {
    const headers = new Headers(request.headers);
    headers.set("Accept", "text/html");
    fallback = await serveApp(new Request(request.url, { method: request.method, headers, signal: request.signal }));
  }

  const contentType = fallback.headers.get("Content-Type")?.split(";")[0]?.trim().toLowerCase();
  if (fallback.status !== 404 || contentType !== "text/html") {
    if (fallback !== response) await fallback.body?.cancel();
    return response;
  }
  if (!wantsMarkdown) return withNegotiatedHeaders(fallback, head);

  await fallback.body?.cancel();
  if (fallback !== response) await response.body?.cancel();
  const vary = fallback.headers.get("Vary");
  return withNegotiatedHeaders(
    markdownResponse(head ? null : await render(locale), locale, {
      status: 404,
      headers: vary ? { Vary: vary } : undefined
    }),
    head
  );
}

function withNegotiatedHeaders(response: Response, head: boolean) {
  const headers = new Headers(response.headers);
  const variesBy = headers
    .get("Vary")
    ?.toLowerCase()
    .split(",")
    .map((value) => value.trim());
  if (!variesBy?.some((value) => value === "accept" || value === "*")) headers.append("Vary", "Accept");
  headers.set("Cache-Control", "private, no-store");
  return new Response(head ? null : response.body, {
    headers,
    status: response.status,
    statusText: response.statusText
  });
}

function markdownResponse(body: string | null, locale: string, init?: ResponseInit) {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "text/markdown; charset=utf-8");
  headers.set("Content-Language", locale);
  return new Response(body, { ...init, headers });
}
