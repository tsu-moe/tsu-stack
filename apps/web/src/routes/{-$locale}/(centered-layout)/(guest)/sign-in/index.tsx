import { createFileRoute } from "@tanstack/react-router";

import { m } from "@tsu-stack/i18n/messages";

import { generateAppSeo } from "@/shared/lib/seo";

import { SignInPage } from "@/pages/sign-in";

import { appConfig } from "@/config/app.config";

export const Route = createFileRoute("/{-$locale}/(centered-layout)/(guest)/sign-in/")({
  head: ({ params }) =>
    generateAppSeo({
      alternates: {
        canonicalPath: "/sign-in",
        locale: params.locale
      },
      description: m.auth__sign_in__seo_description({ siteName: appConfig.site.shortName }),
      robots: {
        follow: false,
        index: false
      },
      title: m.auth__sign_in__seo_title()
    }),
  component: RouteComponent
});

function RouteComponent() {
  const { redirectTo } = Route.useRouteContext();
  return <SignInPage redirectTo={redirectTo} />;
}
