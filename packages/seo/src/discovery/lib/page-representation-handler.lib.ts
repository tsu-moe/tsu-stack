import { getPublicPagePath } from "#@/discovery/utils/get-public-page-path.util";
import { getMarkdownPath } from "#@/discovery/utils/markdown-path.util";
import { selectPageRepresentation } from "#@/discovery/utils/select-page-representation.util";

type AssetBinding = { fetch(request: Request): Promise<Response> };
type MarkdownRenderer<Locale> = (locale: Locale) => string | Promise<string>;

type PublicPageOptions<Locale extends string> = {
  baseLocale: Locale;
  basePath?: string;
  locales: readonly Locale[];
  pages: Readonly<Partial<Record<`/${string}`, MarkdownRenderer<Locale>>>>;
};

/**
 * Registers mount-relative public paths for GET and HEAD negotiation.
 * Throws when an HTML or Markdown path collides with another registration.
 */
export function createPageRepresentationHandler<Locale extends string>({
  baseLocale,
  basePath = "/",
  locales,
  pages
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

  return async (request: Request, serveApp: () => Promise<Response>, assets?: AssetBinding): Promise<Response> => {
    const head = request.method === "HEAD";
    if (!head && request.method !== "GET") return serveApp();

    const page = getPublicPagePath(new URL(request.url).pathname, basePath, locales, baseLocale);
    if (!page) return serveApp();
    const registered = representations.get(page.path);
    if (!registered) return serveApp();
    const { direct, render } = registered;

    const representation = direct ? "text/markdown" : selectPageRepresentation(request.headers.get("Accept"));
    let response: Response;
    if (representation === "text/markdown") {
      response = markdownResponse(head ? null : await render(page.locale), page.locale);
      if (direct) return response;
    } else if (representation === "text/html") {
      const asset = await assets?.fetch(request);
      response = asset && asset.status !== 404 ? asset : await serveApp();
    } else {
      response = new Response(head ? null : "Available representations: text/html and text/markdown.", { status: 406 });
    }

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
  };
}

function markdownResponse(body: string | null, locale: string) {
  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Language": locale }
  });
}
