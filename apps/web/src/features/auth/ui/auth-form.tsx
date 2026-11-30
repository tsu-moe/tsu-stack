import { type ComponentProps } from "react";

import { useIsClient } from "@tsu-stack/ui/hooks/use-is-client.hook";

type AuthFormProps = Pick<ComponentProps<"form">, "children" | "className"> & {
  disabled: boolean;
  pending: boolean;
  submit: () => Promise<void>;
};

export function AuthForm({ children, className, disabled, pending, submit }: AuthFormProps) {
  const isClient = useIsClient();

  return (
    // react-doctor-disable-next-line react-doctor/no-prevent-default -- TanStack Form handles credentials after hydration.
    <form
      aria-busy={pending}
      className={className}
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (isClient && !disabled) void submit();
      }}
    >
      <fieldset disabled={!isClient} className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
        {children}
      </fieldset>
    </form>
  );
}
