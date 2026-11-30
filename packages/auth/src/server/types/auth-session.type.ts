import { type auth } from "#@/server/auth";

export type AuthSession = typeof auth.$Infer.Session;
