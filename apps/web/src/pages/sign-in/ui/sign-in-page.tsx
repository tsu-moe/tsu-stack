import { m } from "@tsu-stack/i18n/messages";
import { type NavigateTo } from "@tsu-stack/i18n/tanstack-start/types";
import { Separator, SeparatorContent } from "@tsu-stack/ui/components/separator";

import { AuthFormActions, AuthPanel, renderAuthFormField } from "@/features/auth";

import { useSignInForm } from "@/pages/sign-in/hooks/use-sign-in-form.hook";

import { SocialSignInButtons } from "./social-sign-in-buttons";

export function SignInPage({ redirectTo }: { redirectTo: NavigateTo }) {
  const { form, signInMutation } = useSignInForm(redirectTo);
  const submitDisabled = signInMutation.isPending || signInMutation.isSuccess;

  return (
    <AuthPanel title={m.auth__sign_in_title()}>
      <SocialSignInButtons />
      <Separator>
        <SeparatorContent className="text-xs text-muted-foreground">{m.auth__or()}</SeparatorContent>
      </Separator>
      <form
        aria-busy={signInMutation.isPending}
        className="-mt-2 flex flex-col gap-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!submitDisabled) void form.handleSubmit();
        }}
      >
        <form.Field name="email">
          {renderAuthFormField({
            autoComplete: "email",
            label: m.auth__email_label(),
            placeholder: m.auth__email_placeholder(),
            readOnly: signInMutation.isPending,
            type: "email"
          })}
        </form.Field>

        <form.Field name="password">
          {renderAuthFormField({
            autoComplete: "current-password",
            label: m.auth__password_label(),
            readOnly: signInMutation.isPending,
            type: "password"
          })}
        </form.Field>
        <AuthFormActions
          linkLabel={m.auth__sign_in_create_account()}
          linkTo="/create-an-account"
          prompt={m.auth__sign_in_no_account()}
          redirectTo={redirectTo}
          submitDisabled={submitDisabled}
          submitLabel={signInMutation.isPending ? m.auth__signing_in() : m.auth__sign_in()}
        />
      </form>
    </AuthPanel>
  );
}
