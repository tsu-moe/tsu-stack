import { z } from "zod";

export const PrivateDataOutputSchema = z.strictObject({
  message: z.string(),
  user: z.strictObject({
    id: z.string(),
    name: z.string()
  })
});
