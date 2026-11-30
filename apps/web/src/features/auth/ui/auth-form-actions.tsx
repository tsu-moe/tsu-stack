import { Link } from "@tsu-stack/i18n/tanstack-start/components/link";
import { type NavigateTo } from "@tsu-stack/i18n/tanstack-start/types";
import { Button } from "@tsu-stack/ui/components/button";

export function AuthFormActions({
  linkLabel,
  linkTo,
  prompt,
  redirectTo,
  submitDisabled,
  submitLabel
}: {
  linkLabel: string;
  linkTo: "/sign-in" | "/create-an-account";
  prompt: string;
  redirectTo: NavigateTo;
  submitDisabled: boolean;
  submitLabel: string;
}) {
  return (
    <>
      <Button type="submit" className="mt-4 w-full" disabled={submitDisabled}>
        {submitLabel}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {prompt}{" "}
        <Link
          className="font-medium text-foreground underline underline-offset-4"
          to={linkTo}
          search={{ redirect: redirectTo }}
        >
          {linkLabel}
        </Link>
      </p>
    </>
  );
}
