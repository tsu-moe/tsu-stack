import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const output = new URL("../src/paraglide/", import.meta.url);
const requiredFiles = ["messages/_index.js", "messages.js", "registry.js", "runtime.js", "server.js"];

const missingFile = requiredFiles.some((file) => !existsSync(new URL(file, output)));
const hasMessages = !missingFile && readFileSync(new URL("messages/_index.js", output), "utf8").includes("export ");

if (!hasMessages) {
  execSync("vp run build", { cwd: new URL("../", import.meta.url), stdio: "inherit" });
}
