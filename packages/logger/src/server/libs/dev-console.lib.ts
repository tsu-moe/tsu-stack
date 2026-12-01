import { inspect, styleText } from "node:util";

import { drainPlugin } from "evlog";
import { isPlainObject } from "evlog/toolkit";

const LEVEL_COLOR = {
  trace: "gray",
  debug: "gray",
  info: "cyan",
  warn: "yellow",
  error: "red",
  fatal: "red"
} as const;

function terminalText(value: string) {
  return value.replace(/[\p{Cc}\p{Cf}]/gu, "");
}

function color(style: Parameters<typeof styleText>[0], value: string) {
  return styleText(style, terminalText(value), { validateStream: false });
}

function appendFields(lines: string[], fields: [string, unknown][], indent: string, depth = 0) {
  const entries = fields.filter(([, value]) => value !== undefined);
  for (const [index, [key, value]] of entries.entries()) {
    const last = index === entries.length - 1;
    const connector = color("dim", indent + (last ? "└─" : "├─"));
    const branch = connector + " " + color("cyan", key + ":");
    const childIndent = indent + (last ? "   " : "│  ");

    if (((key === "client" && depth === 0) || (key === "error" && depth < 2)) && isPlainObject(value)) {
      lines.push(branch);
      appendFields(lines, Object.entries(value), childIndent, depth + 1);
      continue;
    }

    if (typeof value === "string" && (key === "stack" || key === "componentStack")) {
      lines.push(branch);
      for (const frame of value.split("\n")) lines.push(color("dim", childIndent) + terminalText(frame));
      continue;
    }

    const text = typeof value === "string" ? value : inspect(value, { breakLength: Infinity, customInspect: false });
    lines.push(branch + " " + terminalText(text));
  }
}

export const devConsole = drainPlugin("tsu-stack-dev-console", ({ event }) => {
  const {
    timestamp,
    level,
    service,
    duration,
    durationMs: _durationMs,
    environment: _environment,
    version: _version,
    method,
    path,
    status,
    ...fields
  } = event;
  const requestTarget = [method, path].filter((value) => typeof value === "string" && value.length > 0).join(" ");
  const header = [
    color("dim", timestamp.slice(11, 23)),
    color(LEVEL_COLOR[level], level.toUpperCase()),
    color("cyan", "[" + service + "]"),
    terminalText(requestTarget),
    typeof status === "number" && color(status >= 400 ? "red" : "green", String(status)),
    duration && color("dim", "in " + duration)
  ].filter(Boolean);

  const lines = [header.join(" ")];
  appendFields(lines, Object.entries(fields), "  ");
  console.debug(lines.join("\n"));
});
