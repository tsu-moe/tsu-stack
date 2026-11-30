import { noop, type QueryClient } from "@tanstack/react-query";

import { getAuthUserQueryOptions } from "@tsu-stack/auth/tanstack-start";

export async function queryAuthUserForNavigation(queryClient: QueryClient) {
  const options = getAuthUserQueryOptions();
  const user = await queryClient.query({ ...options, staleTime: "static" });
  void queryClient.query(options).catch(noop);
  return user;
}
