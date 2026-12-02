export const publicMarkdownPaths = { home: "/" } as const;
export type PublicMarkdownPath = (typeof publicMarkdownPaths)[keyof typeof publicMarkdownPaths];
export const publicMarkdownPathList: readonly string[] = Object.values(publicMarkdownPaths);
