import { type RedactConfig } from "evlog";

const URL_SUFFIX =
  /(\bhttps?:\/\/[^\s"'<>?#]+)[?#][^\s"'<>]*?(?=:\d+:\d+(?:[\s)"'<>]|$)|\)(?:[\s"'<>]|$)|[\s"'<>]|$)/gi;
const LONG_DIAGNOSTIC = /^[\s\S]{4096}[\s\S]+$/u;
const DIAGNOSTIC_FIELD = /^(?:message|(?:error(?:\.cause)*|client\.error)\.(?:name|message|stack|code|why|fix|link))$/;

export const DIAGNOSTIC_REDACTION = {
  builtins: [
    "secrets",
    "email",
    "phone",
    "ipv4",
    "creditCard",
    "iban",
    "jwt",
    "bearer",
    "urlPassword",
    "apiKeys",
    "privateKey"
  ],
  // evlog applies custom patterns after the credential maskers. Truncate after masking.
  patterns: [URL_SUFFIX, LONG_DIAGNOSTIC],
  replacement(value, { groups, path }) {
    if (!groups || typeof value !== "string") return "[REDACTED]";
    const url = groups[0];
    if (url) return url + "?[REDACTED]";
    return path && DIAGNOSTIC_FIELD.test(path) ? value.slice(0, 4095) + "…" : value;
  }
} satisfies RedactConfig;
