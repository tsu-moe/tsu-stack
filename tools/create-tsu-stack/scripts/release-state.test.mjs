import assert from "node:assert/strict";
import test from "node:test";

import { parsePorcelainV1Z } from "./release-state.mjs";

test("preserves every path in a mixed worktree status, including both sides of a rename", () => {
  const status = " M unstaged.json\0M  staged.json\0R  renamed.json\0original.json\0?? untracked.json\0";
  assert.deepEqual(parsePorcelainV1Z(status), [
    "unstaged.json",
    "staged.json",
    "renamed.json",
    "original.json",
    "untracked.json"
  ]);
});

test("parses a clean worktree", () => {
  assert.deepEqual(parsePorcelainV1Z(""), []);
});
