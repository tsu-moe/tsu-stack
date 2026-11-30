import { type $getUser } from "#@/tanstack-start/functions/user";

export type AuthQueryResult = Awaited<ReturnType<typeof $getUser>>;

export type GetUserServerQuery = {
  disableCookieCache?: boolean | undefined;
  disableRefresh?: boolean | undefined;
};
