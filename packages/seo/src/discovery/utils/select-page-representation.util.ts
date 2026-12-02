const HTML = "text/html";
const MARKDOWN = "text/markdown";
const MEDIA_RANGES = /(?:[^,"]|"(?:[^"\\]|\\.)*")+/g;
const PARAMETERS = /(?:[^;"]|"(?:[^"\\]|\\.)*")+/g;
const WEIGHT = /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/;

/** Prefers HTML by default and returns undefined when neither representation is acceptable. */
export function selectPageRepresentation(accept: string | null): typeof HTML | typeof MARKDOWN | undefined {
  if (accept === null) return HTML;

  const ranges = (accept.match(MEDIA_RANGES) ?? []).map((range) => {
    const [mediaType = "", ...parameters] = range.toLowerCase().match(PARAMETERS) ?? [];
    let quality = 1;
    let specificity = 0;
    for (const parameter of parameters) {
      const [name, value] = parameter.split("=").map((part) => part.trim());
      if (name === "q") {
        quality = value && WEIGHT.test(value) ? Number(value) : 0;
      } else if (name === "charset" && (value === "utf-8" || value === '"utf-8"')) {
        specificity = 1;
      } else {
        return undefined;
      }
    }
    return { mediaType: mediaType.trim(), quality, specificity };
  });

  function preference(type: typeof HTML | typeof MARKDOWN) {
    let specificity = -1;
    let quality = 0;
    for (const range of ranges) {
      if (!range) continue;
      const score =
        range.mediaType === type ? 4 : range.mediaType === "text/*" ? 2 : range.mediaType === "*/*" ? 0 : -2;
      if (score < 0) continue;
      const rank = score + range.specificity;
      if (rank > specificity || (rank === specificity && range.quality > quality)) {
        specificity = rank;
        quality = range.quality;
      }
    }
    return { quality, specificity };
  }

  const html = preference(HTML);
  const markdown = preference(MARKDOWN);
  if (
    markdown.quality > html.quality ||
    (markdown.quality > 0 &&
      markdown.quality === html.quality &&
      markdown.specificity >= 4 &&
      markdown.specificity >= html.specificity)
  ) {
    return MARKDOWN;
  }
  return html.quality > 0 ? HTML : undefined;
}
