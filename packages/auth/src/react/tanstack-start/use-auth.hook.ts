import { useQuery, useSuspenseQuery } from "@tanstack/react-query";

import { getAuthUserQueryOptions } from "#@/react/tanstack-start/queries";

/**
 * Reads the shared session query without suspending the component.
 * Use it in site navigation or a header that can render while identity is loading.
 * `isPending` covers the initial query. A guest session resolves to `null`, and
 * `user` can be `undefined` when the query has no data yet or fails before loading.
 *
 * @example
 * ```tsx
 * import { useAuth } from "@tsu-stack/auth/react/tanstack-start/use-auth.hook";
 * import { Link } from "@tsu-stack/i18n/tanstack-start/components/link";
 *
 * function AccountLinks() {
 *   const { isPending, user } = useAuth();
 *
 *   if (isPending) return <span>Checking session…</span>;
 *   return user ? <span>{user.name}</span> : <Link to="/sign-in">Sign in</Link>;
 * }
 * ```
 */
export function useAuth() {
  const { data: user, isPending } = useQuery(getAuthUserQueryOptions());
  return { isPending, user };
}

/**
 * Reads the shared session query with React Suspense.
 * Use it for an account panel whose content depends on knowing the session.
 * Place the panel under a Suspense boundary and handle initial errors with an
 * error boundary. The resolved user can still be `null` for a guest. Enforce
 * protected access in route guards and server handlers.
 *
 * @example
 * ```tsx
 * import { Suspense } from "react";
 * import { useAuthSuspense } from "@tsu-stack/auth/react/tanstack-start/use-auth.hook";
 * import { Link } from "@tsu-stack/i18n/tanstack-start/components/link";
 *
 * function AccountGreeting() {
 *   const { user } = useAuthSuspense();
 *   return user ? <p>Welcome, {user.name}.</p> : <Link to="/sign-in">Sign in</Link>;
 * }
 *
 * function AccountPanel() {
 *   return (
 *     <Suspense fallback={<p>Loading account…</p>}>
 *       <AccountGreeting />
 *     </Suspense>
 *   );
 * }
 * ```
 */
export function useAuthSuspense() {
  const { data: user } = useSuspenseQuery(getAuthUserQueryOptions());
  return { user };
}
