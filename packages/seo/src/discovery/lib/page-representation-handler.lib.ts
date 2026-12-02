import { getPublicPagePath } from "#@/discovery/utils/get-public-page-path.util";
import { selectPageRepresentation } from "#@/discovery/utils/select-page-representation.util";

type AssetBinding = { fetch(request: Request): Promise<Response> };

type PublicPageOptions<Locale extends string> = {
  baseLocale: Locale;
  basePath?: string;
  locales: readonly Locale[];
  pages: Readonly<Partial<Record<string, (locale: Locale) => string | Promise<string>>>>;
};

/** Negotiates only registered public GET and HEAD requests. Other requests go straight to the HTML or app handler. */
export function createPageRepresentationHandler<Locale extends string>({
  baseLocale,
  basePath = "/",
  locales,
  pages
}: PublicPageOptions<Locale>) {
  return async (request: Request, serveApp: () => Promise<Response>, assets?: AssetBinding): Promise<Response> => {
    const head = request.method === "HEAD";
    if (!head && request.method !== "GET") return serveApp();

    const page = getPublicPagePath(new URL(request.url).pathname, basePath, locales, baseLocale);
    const renderMarkdown = page && pages[page.path];
    if (!page || !renderMarkdown) return serveApp();

    const representation = page.direct ? "text/markdown" : selectPageRepresentation(request.headers.get("Accept"));
    let response: Response;
    if (representation === "text/markdown") {
      response = markdownResponse(head ? null : await renderMarkdown(page.locale), page.locale);
      if (page.direct) return response;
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
