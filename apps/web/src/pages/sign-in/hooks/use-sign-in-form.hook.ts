import { useForm } from "@tanstack/react-form";

import { useNavigate } from "@tsu-stack/i18n/tanstack-start/hooks/use-navigate.hook";
import { type NavigateTo } from "@tsu-stack/i18n/tanstack-start/types";

import { useSignInMutation } from "@/pages/sign-in/api/sign-in.mutation";
import { SignInFormSchema } from "@/pages/sign-in/types/sign-in-form.type";

export function useSignInForm(redirectTo: NavigateTo) {
  const navigate = useNavigate();
  const signInMutation = useSignInMutation(() => navigate({ to: redirectTo }));

  const form = useForm({
    defaultValues: {
      email: "",
      password: ""
    },
    onSubmit: async ({ value }) => {
      signInMutation.mutate(value);
    },
    validators: {
      onSubmit: SignInFormSchema
    }
  });

  return { form, signInMutation };
}
