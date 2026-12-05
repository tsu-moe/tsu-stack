import assert from "node:assert/strict";
import { test } from "node:test";

import { verifyNpmPublication } from "./verify-npm-publication.mjs";

const metadata = {
  dist: {
    integrity: "sha512-test",
    tarball: "https://registry.npmjs.org/create-tsu-stack/-/create-tsu-stack-1.2.3.tgz"
  },
  name: "create-tsu-stack",
  version: "1.2.3"
};

test("bypasses a cached 404 and verifies complete package metadata", async () => {
  const requests = [];
  const result = await verifyNpmPublication({
    attempts: 3,
    delayMs: 1,
    fetchImpl: async (url, options) => {
      requests.push({ options, url: String(url) });
      if (requests.length === 1) return new Response("cached miss", { status: 404 });
      return Response.json(metadata);
    },
    log: { log() {}, warn() {} },
    now: () => 123,
    packageName: "create-tsu-stack",
    sleep: async () => {},
    version: "1.2.3"
  });

  assert.deepEqual(result, metadata);
  assert.equal(requests.length, 2);
  assert.match(requests[0].url, /cache-bust=123-1/u);
  assert.match(requests[1].url, /cache-bust=123-2/u);
  assert.equal(requests[0].options.headers["cache-control"], "no-cache, no-store, max-age=0");
});

test("retries transient network failures", async () => {
  let fetchCount = 0;

  await verifyNpmPublication({
    attempts: 2,
    delayMs: 0,
    fetchImpl: async () => {
      fetchCount += 1;
      if (fetchCount === 1) throw new Error("temporary network failure");
      return Response.json(metadata);
    },
    log: { log() {}, warn() {} },
    packageName: "create-tsu-stack",
    sleep: async () => {},
    version: "1.2.3"
  });

  assert.equal(fetchCount, 2);
});

test("waits for npm to make a version visible after three minutes", async () => {
  let elapsedMs = 0;
  const result = await verifyNpmPublication({
    fetchImpl: async () => {
      if (elapsedMs < 180_000) return new Response("version not found", { status: 404 });
      return Response.json(metadata);
    },
    log: { log() {}, warn() {} },
    packageName: "create-tsu-stack",
    sleep: async (milliseconds) => {
      elapsedMs += milliseconds;
    },
    version: "1.2.3"
  });

  assert.deepEqual(result, metadata);
  assert.equal(elapsedMs, 180_000);
});

test("fails when npm only returns a stale version or incomplete distribution metadata", async () => {
  const responses = [
    { ...metadata, version: "1.2.2" },
    { ...metadata, dist: { tarball: metadata.dist.tarball } }
  ];
  await assert.rejects(
    verifyNpmPublication({
      attempts: 2,
      delayMs: 0,
      fetchImpl: async () => Response.json(responses.shift()),
      log: { log() {}, warn() {} },
      packageName: "create-tsu-stack",
      sleep: async () => {},
      version: "1.2.3"
    }),
    /after 2 attempts.*incomplete distribution metadata/u
  );
});
