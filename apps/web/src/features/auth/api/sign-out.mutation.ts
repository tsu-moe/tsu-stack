import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

import { authClient } from "@tsu-stack/auth/react";
import { getAuthUserQueryOptions } from "@tsu-stack/auth/tanstack-start";

export function useSignOutMutation(onSignOut?: () => void) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () =>
      authClient.signOut({
        fetchOptions: {
          onResponse: async ({ response }) => {
            await queryClient.invalidateQueries(getAuthUserQueryOptions());
            await router.invalidate();
            if (response.ok) onSignOut?.();
          }
        }
      })
  });
}
