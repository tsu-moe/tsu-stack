import { isIP } from "node:net";

import { z } from "zod";

const TrustedProxySchema = z.string().refine((value) => {
  const [address, prefix] = value.split("/");
  const version = isIP(address ?? "");
  if (!version) return false;
  if (prefix === undefined) return true;

  const prefixLength = Number(prefix);
  return Number.isInteger(prefixLength) && prefixLength >= 0 && prefixLength <= (version === 4 ? 32 : 128);
}, "Use an IP address or CIDR range");

export const TrustedProxiesSchema = z
  .string()
  .transform((value) => [
    ...new Set(
      value
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean)
    )
  ])
  .pipe(z.array(TrustedProxySchema))
  .optional()
  .default([]);
