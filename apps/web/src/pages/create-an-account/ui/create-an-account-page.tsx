import { m } from "@tsu-stack/i18n/messages";
import { type NavigateTo } from "@tsu-stack/i18n/tanstack-start/types";

import { AuthFormActions, AuthPanel, renderAuthFormField } from "@/features/auth";

import { useCreateAnAccountForm } from "@/pages/create-an-account/hooks/use-create-an-account-form.hook";

export function CreateAnAccountPage({ redirectTo }: { redirectTo: NavigateTo }) {
  const { form, signUpMutation } = useCreateAnAccountForm(redirectTo);
  const submitDisabled = signUpMutation.isPending || signUpMutation.isSuccess;

  return (
    <AuthPanel title={m.auth__create_account_title()}>
      <form
        aria-busy={signUpMutation.isPending}
        className="flex flex-col gap-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!submitDisabled) void form.handleSubmit();
        }}
      >
        <form.Field name="name">
          {renderAuthFormField({
            autoComplete: "name",
            label: m.auth__name_label(),
            placeholder: m.auth__name_placeholder(),
            readOnly: signUpMutation.isPending
          })}
        </form.Field>

        <form.Field name="email">
          {renderAuthFormField({
            autoComplete: "email",
            label: m.auth__email_label(),
            placeholder: m.auth__email_placeholder(),
            readOnly: signUpMutation.isPending,
            type: "email"
          })}
        </form.Field>

        <form.Field name="password">
          {renderAuthFormField({
            autoComplete: "new-password",
            label: m.auth__password_label(),
            readOnly: signUpMutation.isPending,
            type: "password"
          })}
        </form.Field>

        <form.Field name="confirmPassword">
          {renderAuthFormField({
            autoComplete: "new-password",
            label: m.auth__confirm_password_label(),
            readOnly: signUpMutation.isPending,
            type: "password"
          })}
        </form.Field>
        <AuthFormActions
          linkLabel={m.auth__sign_in_link()}
          linkTo="/sign-in"
          prompt={m.auth__already_have_account()}
          redirectTo={redirectTo}
          submitDisabled={submitDisabled}
          submitLabel={signUpMutation.isPending ? m.auth__creating_account() : m.auth__create_account()}
        />
      </form>
    </AuthPanel>
  );
}
