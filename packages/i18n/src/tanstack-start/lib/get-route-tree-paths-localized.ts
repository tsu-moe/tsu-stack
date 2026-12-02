import { type AnyRoute, type StaticDataRouteOption } from "@tanstack/react-router";

import { baseLocale, locales } from "#@/paraglide/runtime";
import { type StripLocalePrefix } from "#@/tanstack-start/types/index";

type RouteNode = {
  children?: Array<RouteNode> | Record<string, RouteNode>;
  fullPath?: string;
  id?: string;
  options?: {
    children?: Array<RouteNode> | Record<string, RouteNode>;
    staticData?: StaticDataRouteOption;
  };
  path?: string;
};

type BaseRouteInfo = {
  id: AnyRoute["id"];
  path: string;
  staticData?: StaticDataRouteOption;
};

export type LocalizedRouteInfo = {
  id: AnyRoute["id"];
  locale: (typeof locales)[number];
  staticData?: StaticDataRouteOption;
  /** Full path with trailing slash preserved */
  fullPath: string;
  /** Normalized path without trailing slash (except root '/') */
  path: StripLocalePrefix<AnyRoute["to"]>;
};

function getRouteTreePaths(routeTree: AnyRoute): Array<BaseRouteInfo> {
  const routes: Array<BaseRouteInfo> = [];

  function extractRoutes(route: RouteNode, parentPath = ""): void {
    if (!route.id) {
      return;
    }

    if (route.id === "__root__") {
      processChildren(route, "");
      return;
    }

    const fullPath = route.fullPath ?? parentPath + (route.path ?? "");
    routes.push({
      id: route.id as AnyRoute["id"],
      path: fullPath,
      staticData: route.options?.staticData
    });

    processChildren(route, fullPath);
  }

  function processChildren(route: RouteNode, fullPath: string): void {
    const childrenToProcess = route.children ?? route.options?.children;

    if (!childrenToProcess) {
      return;
    }

    const children = Array.isArray(childrenToProcess) ? childrenToProcess : Object.values(childrenToProcess);

    for (const child of children) {
      extractRoutes(child, fullPath);
    }
  }

  extractRoutes(routeTree as RouteNode);

  return routes;
}

const PATH_REGEX = /^\/+/;

/**
 * Lists variants of routes with a `{-$locale}` segment. The base locale has no
 * prefix. Use `fullPath` to retain a trailing slash from the route definition.
 */
export function getRouteTreePathsLocalized(routeTree: AnyRoute): Array<LocalizedRouteInfo> {
  const routes = getRouteTreePaths(routeTree);

  const localizedRoutes: Array<LocalizedRouteInfo> = [];

  for (const route of routes) {
    if (route.path === "/sitemap" || route.path === "/sitemap.xml") {
      continue;
    }

    if (!route.path.includes("{-$locale}")) {
      continue;
    }

    for (const locale of locales) {
      let localizedPath: string;

      if (locale === baseLocale) {
        localizedPath = route.path.replace("{-$locale}", "");
      } else {
        localizedPath = route.path.replace("{-$locale}", locale);
      }

      localizedPath = `/${localizedPath.replace(PATH_REGEX, "")}`.replace(/\/+/g, "/");

      const fullPath = localizedPath;
      const path = localizedPath === "/" ? "/" : localizedPath.replace(/\/+$/, "");

      localizedRoutes.push({
        fullPath,
        id: route.id,
        locale,
        staticData: route.staticData,
        path: path as StripLocalePrefix<AnyRoute["to"]>
      });
    }
  }

  return localizedRoutes;
}
