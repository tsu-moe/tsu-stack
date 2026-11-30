import { createAuthClient } from "better-auth/react";

import { ENV_WEB_ISOMORPHIC } from "@tsu-stack/env/web";

export const API_AUTH_URL = `${ENV_WEB_ISOMORPHIC.VITE_SERVER_URL}/auth`;

/**
 * Call from browser-side operations. Its Nanostores state is shared across
 * requests if used on the server.
 */
export const authClient = createAuthClient({
  baseURL: API_AUTH_URL
}) as ReturnType<typeof createAuthClient>;
