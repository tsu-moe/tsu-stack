import { type QueryClient, environmentManager, queryOptions } from "@tanstack/react-query";

import { SESSION_COOKIE_CACHE_SECONDS } from "#@/shared/constants/session.constant";
import { authQueryKeys } from "#@/tanstack-start/constants/user-query.constant";
import { $getUser } from "#@/tanstack-start/functions/user";

export function getAuthUserQueryOptions() {
  return queryOptions({
    staleTime: 1000 * SESSION_COOKIE_CACHE_SECONDS,
    // Server-side GC timers keep the prerender process alive until they expire.
    gcTime: environmentManager.isServer() ? Infinity : 1000 * 60 * 10,
    refetchOnReconnect: "always",
    refetchOnWindowFocus: "always", // To sync auth state across tabs if user signs in/out in another tab
    refetchOnMount: false,
    queryKey: authQueryKeys.user,
    queryFn: ({ signal }) => $getUser({ signal }),
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 3000)
  });
}

/**
 * Cancels any in-flight auth user query and waits for a fresh server lookup to
 * update the shared cache, even if the query has no active subscribers.
 * Use it when the next step needs current user data after a session or profile
 * change. If the lookup fails, the error propagates to the caller.
 *
 * @example
 * ```ts
 * const result = await authClient.updateUser({ name: "Ada Lovelace" });
 * if (!result.error) {
 *   await refetchAndWaitForAuthUser(queryClient);
 * }
 * ```
 */
export async function refetchAndWaitForAuthUser(queryClient: QueryClient) {
  const options = getAuthUserQueryOptions();
  await queryClient.cancelQueries({ queryKey: options.queryKey, exact: true });
  await queryClient.query({ ...options, staleTime: 0 });
}
