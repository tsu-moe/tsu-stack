import { join } from "node:path";

import { pathExists } from "fs-extra";

export async function usesVarlock(projectRoot: string): Promise<boolean> {
  return pathExists(join(projectRoot, ".env.schema"));
}
