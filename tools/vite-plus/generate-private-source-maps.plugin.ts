import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, rename } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

import { type Plugin } from "vite-plus";

/**
 * Use with hidden client source maps when build output will be served or uploaded.
 * Archives the maps outside the client output before deployment tooling can index them.
 */
export function generatePrivateSourceMaps(): Plugin {
  let root: string;
  return {
    name: "generate-private-source-maps",
    apply: "build",
    applyToEnvironment: (environment) => environment.name === "client",
    configResolved(config) {
      root = config.root;
    },
    // Nitro indexes the public directory after the client write and before the build command returns.
    async writeBundle({ dir }) {
      if (!dir) throw new Error("Browser source maps require a build directory");

      const files = await readdir(dir, { recursive: true, withFileTypes: true });
      const maps = files.filter((file) => file.isFile() && file.name.endsWith(".map"));
      if (maps.length === 0) throw new Error("The browser build did not produce source maps");

      const revision = checkoutRevision(root);
      const archiveRoot = resolve(root, ".cache/browser-source-maps", revision);
      await mkdir(archiveRoot, { recursive: true, mode: 0o700 });
      const archive = await mkdtemp(join(archiveRoot, "build-"));

      await Promise.all(
        maps.map(async (file) => {
          const source = join(file.parentPath, file.name);
          const target = join(archive, relative(dir, source));
          await mkdir(dirname(target), { recursive: true });
          await rename(source, target);
        })
      );
    }
  };
}

function checkoutRevision(root: string) {
  let commit: string | undefined;
  try {
    commit = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, GIT_CONFIG_COUNT: "0", GIT_DIR: undefined, GIT_WORK_TREE: undefined },
      stdio: ["ignore", "pipe", "ignore"]
    });
  } catch {
    commit = process.env.WORKERS_CI_COMMIT_SHA ?? process.env.SOURCE_COMMIT;
  }
  const sha = commit?.trim().toLowerCase();
  return sha && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sha) ? sha : "unversioned";
}
