import { type AnyRoute } from "@tanstack/react-router";

import { type LocalizedRouteInfo } from "#@/tanstack-start/lib/get-route-tree-paths-localized";
import { getRouteTreePathsLocalized } from "#@/tanstack-start/lib/get-route-tree-paths-localized";
import { type NavigateTo } from "#@/tanstack-start/types/index";

type AbsolutePath<Path extends string> = Path & `/${string}`;
type AbsoluteNavigateTo = AbsolutePath<NavigateTo>;

/** Return `true` to allow the matched route as a redirect destination. */
export type RouteFilter = (route: LocalizedRouteInfo) => boolean;

/**
 * Converts a redirect input to an app path, retaining its query and hash.
 * Returns `fallbackTo` (default `/`) if no localized route matches the pathname
 * or `shouldIncludeRoute` rejects the match. Enforce access in route guards.
 */
export function validateNavigateTo({
  routeTree,
  to,
  fallbackTo = "/",
  shouldIncludeRoute
}: {
  routeTree: AnyRoute;
  to: string | undefined;
  fallbackTo?: AbsoluteNavigateTo;
  shouldIncludeRoute: RouteFilter;
}): AbsoluteNavigateTo {
  if (!to) {
    return fallbackTo;
  }

  const normalizedTo = normalizeNavigateTo(to);
  const pathname = normalizeRoutePath(getNavigateToPathname(normalizedTo));

  const validRoutes = getRouteTreePathsLocalized(routeTree);

  const matchingRoute = validRoutes.find((route) => normalizeRoutePath(route.path) === pathname);

  if (!matchingRoute || !shouldIncludeRoute(matchingRoute)) {
    return fallbackTo;
  }

  return normalizedTo as AbsoluteNavigateTo;
}

function normalizeNavigateTo(to: string): string {
  try {
    const normalizedUrl = new URL(to, "http://tsu-stack.local");
    return `${normalizedUrl.pathname}${normalizedUrl.search}${normalizedUrl.hash}`;
  } catch {
    return to;
  }
}

function getNavigateToPathname(to: string): string {
  const indexes = [to.indexOf("?"), to.indexOf("#")].filter((index) => index >= 0);
  const endIndex = indexes.length > 0 ? Math.min(...indexes) : undefined;

  return endIndex === undefined ? to : to.slice(0, endIndex);
}

function normalizeRoutePath(path: string): string {
  if (path === "/") {
    return path;
  }

  return path.endsWith("/") ? path.slice(0, -1) : path;
}
