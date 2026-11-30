import { z } from "zod";

import { m } from "@tsu-stack/i18n/messages";

export const credentialFields = {
  email: z.email({ error: () => m.auth__invalid_email() }),
  password: z.string().min(8, { error: () => m.auth__password_min_length() })
};
