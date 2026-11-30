import { type createAuth } from "#@/server/auth";

export type AuthSession = ReturnType<typeof createAuth>["$Infer"]["Session"];
