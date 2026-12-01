import { type AnyRedirect, type RedirectOptions, type RegisteredRouter } from "@tanstack/react-router";
import { redirect as rawRedirect } from "@tanstack/react-router";

import { baseLocale, getLocale } from "#@/paraglide/runtime";
import { type LOCALE_ROUTE_PREFIX } from "#@/tanstack-start/constants/index";
import { stripLocalePrefix } from "#@/tanstack-start/lib/strip-locale-prefix";
import { type NavigateTo } from "#@/tanstack-start/types/index";

/** Builds a redirect from a locale-stripped absolute app path. Defaults to the active locale. */
export type LocalizedRedirect = <const TTo extends `/${string}`>(
  opts: Omit<
    RedirectOptions<RegisteredRouter, `/${typeof LOCALE_ROUTE_PREFIX}/`, `/${typeof LOCALE_ROUTE_PREFIX}${TTo}`>,
    "to" | "from"
  > & {
    to: TTo & NavigateTo;
  }
) => AnyRedirect;

export const redirect: LocalizedRedirect = (opts): AnyRedirect => {
  const locale = getLocale();
  const cleanTo = stripLocalePrefix(opts.to);
  const localizedTo = `/{-$locale}${cleanTo}`;

  return rawRedirect({
    ...opts,
    params: {
      locale: locale === baseLocale ? undefined : locale,
      ...(typeof opts.params === "object" ? opts.params : {})
    },
    to: localizedTo
  } as Parameters<typeof rawRedirect>[0]);
};
