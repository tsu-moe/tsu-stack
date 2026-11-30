import { type OxlintOverride } from "vite-plus/lint";

export const reactDoctorLintOverrides = [
  {
    files: ["apps/web/src/**/*.{ts,tsx}", "packages/{auth,i18n,ui}/**/*.{ts,tsx}"],
    rules: {
      "react-doctor/effect-listener-cleanup-mismatch": "warn",
      "react-doctor/effect-listener-cleanup-reference-mismatch": "warn",
      "react-doctor/effect-remove-listener-inline-handler": "warn",
      "react-doctor/jsx-no-constructed-context-values": "warn",
      "react-doctor/no-array-index-as-key": "warn",
      "react-doctor/no-fetch-in-effect": "warn",
      "react-doctor/no-focusable-content-in-aria-hidden": "warn",
      "react-doctor/no-hydration-branch-on-browser-global": "warn",
      "react-doctor/no-random-key": "warn",
      "react-doctor/no-reduced-motion-content-removal": "warn",
      "react-doctor/rendering-hydration-mismatch-time": "warn",
      "react-doctor/base-ui-dialog-popup-requires-title": "warn",
      "react-doctor/base-ui-field-requires-label": "warn",
      "react-doctor/base-ui-tabs-tab-requires-list": "warn",
      "react-doctor/shadcn-dialog-content-requires-title": "warn",
      "react-doctor/shadcn-icon-button-requires-label": "warn",
      "react-doctor/shadcn-input-group-no-raw-controls": "warn",
      "react-doctor/shadcn-tabs-trigger-requires-list": "warn"
    }
  },
  {
    files: ["apps/web/src/**/*.{ts,tsx}", "packages/{api,auth}/src/**/*.{ts,tsx}"],
    rules: {
      "react-doctor/tanstack-form-on-submit-requires-prevent-default": "warn",
      "react-doctor/tanstack-start-get-mutation": "warn",
      "react-doctor/tanstack-start-loader-parallel-fetch": "warn",
      "react-doctor/tanstack-start-missing-head-content": "warn",
      "react-doctor/tanstack-start-missing-scripts": "warn",
      "react-doctor/tanstack-start-no-dynamic-server-fn-import": "warn",
      "react-doctor/tanstack-start-no-navigate-in-render": "warn",
      "react-doctor/tanstack-start-no-secrets-in-loader": "warn",
      "react-doctor/tanstack-start-no-use-server-in-handler": "warn",
      "react-doctor/tanstack-start-redirect-in-try-catch": "warn",
      "react-doctor/tanstack-start-server-fn-method-order": "warn",
      "react-doctor/tanstack-start-server-fn-validate-input": "warn",
      "react-doctor/query-floating-mutate-async": "warn",
      "react-doctor/query-no-mutation-in-effect-as-read": "warn",
      "react-doctor/query-no-query-in-effect": "warn",
      "react-doctor/query-no-usequery-for-mutation": "warn"
    }
  }
] satisfies OxlintOverride[];
