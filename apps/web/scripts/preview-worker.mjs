import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";

import "varlock/auto-load";
import { unstable_dev } from "wrangler";

const {
  values: { port }
} = parseArgs({ options: { port: { type: "string", default: "4173" } } });

const config = resolve("dist/server/wrangler.json");
const { main } = JSON.parse(readFileSync(config, "utf8"));
const env = process.env.__VARLOCK_ENV;
if (!env) throw new Error("Varlock did not load the Worker preview environment.");

const preview = await unstable_dev(resolve(dirname(config), main), {
  config,
  ip: "127.0.0.1",
  port: Number(port),
  bundle: false,
  local: true,
  persistTo: ".wrangler/state",
  vars: { __VARLOCK_ENV: env },
  logLevel: "error",
  experimental: { forceLocal: true, watch: false, disableExperimentalWarning: true }
});

console.log("Worker preview listening on http://127.0.0.1:" + preview.port);
await preview.waitUntilExit();
