import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authClient } from "@tsu-stack/auth/react";
import { refetchAndWaitForAuthUser } from "@tsu-stack/auth/tanstack-start";
import { m } from "@tsu-stack/i18n/messages";
import { log } from "@tsu-stack/logger/client";
import { toast } from "@tsu-stack/ui/components/toast";

const rejectedSignUp = new Error("Email sign-up failed");

export function useSignUpMutation(onSuccess: () => Promise<void>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (values: { email: string; name: string; password: string }) => {
      const result = await authClient.signUp.email(values);

      if (!result.data) {
        throw rejectedSignUp;
      }

      return result;
    },
    onError: (error) => {
      if (error !== rejectedSignUp) {
        log.error({ error, event: "auth.sign-up.failed", mechanism: "event-handler" });
      }
      toast.error({ title: m.auth__sign_up_failed() });
    },
    onSuccess: async () => {
      await refetchAndWaitForAuthUser(queryClient);
      await onSuccess();
      toast.success({ title: m.auth__sign_up_successful() });
    }
  });
}
