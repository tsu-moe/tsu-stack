import { createFileRoute, notFound } from "@tanstack/react-router";
import { z } from "zod";

import { m } from "@tsu-stack/i18n/messages";

import { generateAppSeo } from "@/shared/lib/seo";

import { DashboardPage } from "@/pages/dashboard";

import { appConfig } from "@/config/app.config";

export const Route = createFileRoute("/{-$locale}/(root-layout)/(auth)/dashboard/")({
  validateSearch: z.object({
    testError: z.enum(["not-found", "slow-error"]).optional().catch(undefined)
  }),
  loaderDeps: ({ search }) => {
    return { testError: search.testError };
  },
  loader: async ({ abortController, deps: { testError } }) => {
    if (testError === "not-found") throw notFound();

    if (testError === "slow-error") {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      if (!abortController.signal.aborted) throw new Error("Test error from the dashboard loader");
    }
  },
  head: ({ params }) =>
    generateAppSeo({
      alternates: {
        canonicalPath: "/dashboard",
        locale: params.locale
      },
      description: m.dashboard_page__seo_description({ siteName: appConfig.site.shortName }),
      robots: {
        follow: false,
        index: false
      },
      title: m.dashboard_page__seo_title()
    }),
  component: DashboardPage
});
