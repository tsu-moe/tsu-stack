import { useQuery } from "@tanstack/react-query";
import { Outlet, createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import { getAuthUserQueryOptions } from "@tsu-stack/auth/tanstack-start";
import { useLocation } from "@tsu-stack/i18n/tanstack-start/hooks/use-location.hook";
import { useNavigate } from "@tsu-stack/i18n/tanstack-start/hooks/use-navigate.hook";
import { getRouteTreePathsLocalized } from "@tsu-stack/i18n/tanstack-start/lib/get-route-tree-paths-localized";
import { redirect } from "@tsu-stack/i18n/tanstack-start/lib/redirect";
import { stripLocalePrefix } from "@tsu-stack/i18n/tanstack-start/lib/strip-locale-prefix";
import { validateNavigateTo } from "@tsu-stack/i18n/tanstack-start/lib/validate-navigate-to";

import { queryAuthUserForNavigation } from "@/features/auth";

import { routeTree } from "@/routeTree.gen";

function isGuestRoute(pathname: string): boolean {
  const routes = getRouteTreePathsLocalized(routeTree);
  const matchingRoute = routes.find((route) => route.path === pathname);
  return matchingRoute ? matchingRoute.id.includes("(guest)") : false;
}

export const Route = createFileRoute("/{-$locale}/(root-layout)/(auth)")({
  beforeLoad: async ({ context, location }) => {
    const user = await queryAuthUserForNavigation(context.queryClient);

    if (!user) {
      const currentHref = stripLocalePrefix(location.href);
      const redirectTo = validateNavigateTo({
        fallbackTo: "/dashboard",
        routeTree,
        shouldIncludeRoute: (route) => !route.id.includes("(guest)"),
        to: currentHref
      });

      throw redirect({
        search: {
          redirect: redirectTo
        },
        to: "/sign-in"
      });
    }
  },
  component: RequiresAuthLayout
});

function RequiresAuthLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: user } = useQuery(getAuthUserQueryOptions());

  useEffect(() => {
    if (user === null) {
      if (isGuestRoute(location.pathname)) {
        return;
      }

      const redirectTo = validateNavigateTo({
        fallbackTo: "/dashboard",
        routeTree,
        shouldIncludeRoute: (route) => !route.id.includes("(guest)"),
        to: stripLocalePrefix(location.href)
      });

      void navigate({
        search: {
          redirect: redirectTo
        },
        to: "/sign-in"
      });
    }
  }, [user, navigate, location.href, location.pathname]);

  return user ? <Outlet /> : null;
}
