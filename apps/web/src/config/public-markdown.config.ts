import { type NavigateTo } from "@tsu-stack/i18n/tanstack-start/types";

export const publicMarkdownPaths = { home: "/" } as const satisfies Readonly<Record<string, NavigateTo>>;
export type PublicMarkdownPath = (typeof publicMarkdownPaths)[keyof typeof publicMarkdownPaths];
export const publicMarkdownPathList: readonly string[] = Object.values(publicMarkdownPaths);
