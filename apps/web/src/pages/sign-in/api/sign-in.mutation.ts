import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authClient } from "@tsu-stack/auth/react";
import { refetchAndWaitForAuthUser } from "@tsu-stack/auth/tanstack-start";
import { m } from "@tsu-stack/i18n/messages";
import { log } from "@tsu-stack/logger/client";
import { toast } from "@tsu-stack/ui/components/toast";

const rejectedSignIn = new Error("Email sign-in failed");

export function useSignInMutation(onSuccess: () => Promise<void>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: { email: string; password: string }) => {
      const result = await authClient.signIn.email(values);

      if (!result.data) {
        throw rejectedSignIn;
      }

      return result;
    },
    onError: (error) => {
      if (error !== rejectedSignIn) {
        log.error({ error, event: "auth.sign-in.failed", mechanism: "event-handler" });
      }
      toast.error({ title: m.auth__sign_in_failed() });
    },
    onSuccess: async () => {
      await refetchAndWaitForAuthUser(queryClient);
      await onSuccess();
      toast.success({ title: m.auth__sign_in_successful() });
    }
  });
}
