import { type authClient } from "#@/react/libs/better-auth-client.lib";

export type AuthSession = typeof authClient.$Infer.Session;
