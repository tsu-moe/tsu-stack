import { Field, FieldError, FieldLabel } from "@tsu-stack/ui/components/field";
import { Input, type InputProps } from "@tsu-stack/ui/components/input";

type AuthFormFieldOptions = Pick<InputProps, "autoComplete" | "placeholder" | "readOnly" | "type"> & {
  label: string;
};

type AuthTextField = {
  name: string;
  handleBlur: () => void;
  handleChange: (value: string) => void;
  state: {
    value: string;
    meta: { errors: readonly ({ message: string } | undefined)[] };
  };
};

export function renderAuthFormField({ label, ...inputProps }: AuthFormFieldOptions) {
  return (field: AuthTextField) => (
    <Field name={field.name} invalid={field.state.meta.errors.length > 0}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <Input
        {...inputProps}
        id={field.name}
        name={field.name}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        value={field.state.value}
      />
      {field.state.meta.errors.map((error) => (
        <FieldError match={true} key={error?.message}>
          {error?.message}
        </FieldError>
      ))}
    </Field>
  );
}
