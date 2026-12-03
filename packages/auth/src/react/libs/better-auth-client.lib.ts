import { createAuthClient } from "better-auth/react";
import { ENV } from "varlock/env";

export const API_AUTH_URL = `${ENV.VITE_SERVER_URL}/auth`;

/**
 * Call from browser-side operations. Its Nanostores state is shared across
 * requests if used on the server.
 */
export const authClient = createAuthClient({
  baseURL: API_AUTH_URL
}) as ReturnType<typeof createAuthClient>;
