import { type SitemapDate } from "#@/discovery/types/sitemap.type";

type NonZeroDigit = "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
type Digit = "0" | NonZeroDigit;
type Month = `0${NonZeroDigit}` | "10" | "11" | "12";
type Day = `0${NonZeroDigit}` | `${"1" | "2"}${Digit}` | "30" | "31";

/** Creates a calendar date for sitemap `lastmod`. Throws if the input is outside YYYY-MM-DD or the date does not exist. */
export function sitemapDate(date: `${number}-${Month}-${Day}`): SitemapDate {
  const instant = new Date(`${date}T00:00:00.000Z`);
  if (
    !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(instant.getTime()) ||
    instant.toISOString().slice(0, 10) !== date
  ) {
    throw new RangeError(`Invalid sitemap date: ${date}`);
  }
  return date as SitemapDate;
}
