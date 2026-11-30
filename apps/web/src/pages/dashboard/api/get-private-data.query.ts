import { useQuery } from "@tanstack/react-query";

import { orpc } from "@tsu-stack/api/client/tanstack-start";

export function useGetPrivateDataQuery(userId: string | undefined) {
  return useQuery(
    orpc.private.data.queryOptions({
      queryKey: [...orpc.private.data.queryKey(), userId],
      enabled: userId !== undefined
    })
  );
}
