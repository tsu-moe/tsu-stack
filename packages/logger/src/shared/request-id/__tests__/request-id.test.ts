import { describe, expect, it } from "vite-plus/test";

import { resolveRequestId } from "#@/index";

describe("resolveRequestId", () => {
  it("preserves a valid incoming request ID", () => {
    const headers = new Headers({ "x-request-id": "request-123_ABC=" });
    expect(resolveRequestId(headers, { generator: () => "generated-id" })).toBe("request-123_ABC=");
  });

  it.each(["", "contains spaces", "x".repeat(256)])("generates an ID for an invalid value", (requestId) => {
    expect(
      resolveRequestId(new Headers(requestId ? { "x-request-id": requestId } : undefined), {
        generator: () => "generated-id"
      })
    ).toBe("generated-id");
  });
});
