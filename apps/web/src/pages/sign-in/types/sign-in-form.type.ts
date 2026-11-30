import { z } from "zod";

import { credentialFields } from "@/features/auth";

export const SignInFormSchema = z.object(credentialFields);
