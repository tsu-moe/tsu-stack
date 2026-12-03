import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, it } from "vite-plus/test";

const cli = fileURLToPath(new URL("../bin/cli.js", import.meta.resolve("varlock")));
const schema = fileURLToPath(new URL("../../../../.env.schema", import.meta.url));
const webUrl = "http://127.0.0.1:3000/web";
const serverUrl = `${webUrl}/server`;
const marker = "public-url-secret-fixture";

function loadEnv(overrides: Record<string, string> = {}, format = ["--agent"]) {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [cli, "load", ...format, "--path", schema, "--filter", "#app"],
    {
      encoding: "utf8",
      env: {
        SystemRoot: process.env.SystemRoot,
        NODE_ENV: "production",
        IS_BUILD: "false",
        VITE_WEB_URL: webUrl,
        VITE_SERVER_URL: serverUrl,
        DATABASE_URL: "postgresql://postgres:fixture@127.0.0.1:1/env-test",
        BETTER_AUTH_SECRET: "env-test-auth-secret-at-least-32-characters",
        ...overrides
      } as Record<string, string | undefined> as NodeJS.ProcessEnv
    }
  );
  return { status, output: stdout + stderr };
}

it("exposes valid base URLs with their mount paths", () => {
  const { status, output } = loadEnv({ VITE_IMGPROXY_URL: "", VITE_IMGPROXY_SIGNATURE: "", SOURCE_COMMIT: "" });
  expect(status).toBe(0);
  expect(JSON.parse(output)).toMatchObject({ VITE_WEB_URL: webUrl, VITE_SERVER_URL: serverUrl });
});

it.each([
  ["VITE_WEB_URL", `https://audit:${marker}@example.com/web`],
  ["VITE_SERVER_URL", `https://example.com/server?token=${marker}`],
  ["VITE_IMGPROXY_URL", `https://example.com/img#${marker}`]
])("rejects invalid %s without disclosing its value", (name, url) => {
  for (const format of [["--agent"], ["--format", "json-full"]]) {
    const { status, output } = loadEnv({ [name]: url }, format);
    expect(status).toBe(1);
    expect(output).toContain(name);
    expect(output).not.toContain(marker);
  }
});
