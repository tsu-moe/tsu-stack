import { Outlet, createFileRoute, type SearchSchemaInput } from "@tanstack/react-router";

import { redirect } from "@tsu-stack/i18n/tanstack-start/lib/redirect";
import { validateNavigateTo } from "@tsu-stack/i18n/tanstack-start/lib/validate-navigate-to";

import { queryAuthUserForNavigation } from "@/features/auth";

import { AuthLayout } from "@/pages/auth";

import { routeTree } from "@/routeTree.gen";

export const Route = createFileRoute("/{-$locale}/(centered-layout)/(guest)")({
  validateSearch: ({ redirect: requestedRedirect }: { redirect?: string } & SearchSchemaInput) => {
    const safeRedirect =
      typeof requestedRedirect === "string" &&
      requestedRedirect.startsWith("/") &&
      !requestedRedirect.startsWith("//") &&
      !requestedRedirect.includes("\\")
        ? requestedRedirect
        : undefined;
    return {
      redirect: validateNavigateTo({
        fallbackTo: "/dashboard",
        routeTree,
        shouldIncludeRoute: (route) =>
          !route.id.includes("(guest)") && !route.path.startsWith("/_api") && !route.path.includes("."),
        to: safeRedirect
      })
    };
  },
  component: GuestAuthLayout,
  beforeLoad: async ({ context, search }) => {
    const user = await queryAuthUserForNavigation(context.queryClient);

    const redirectTo = search.redirect;

    if (user) {
      throw redirect({
        to: redirectTo
      });
    }

    return {
      redirectTo
    };
  }
});

function GuestAuthLayout() {
  return (
    <AuthLayout>
      <Outlet />
    </AuthLayout>
  );
}
