import { useQuery } from "@tanstack/react-query";

import { getAuthUserQueryOptions } from "@tsu-stack/auth/tanstack-start";

export function useNavbarUserQuery() {
  return useQuery({ ...getAuthUserQueryOptions(), refetchOnMount: "always", retry: false });
}
