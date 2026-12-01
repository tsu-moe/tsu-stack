import { describe, expect, it } from "vite-plus/test";

import { readTraceContext, resolveRequestId } from "#@/index";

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

describe("readTraceContext", () => {
  const traceId = "0af7651916cd43dd8448eb211c80319c";
  const parentId = "b7ad6b7169203331";
  const traceparent = "00-" + traceId + "-" + parentId + "-01";

  it.each([traceparent, "01-" + traceId + "-" + parentId + "-01-extra"])(
    "preserves valid trace context %s",
    (value) => {
      expect(readTraceContext(new Headers({ traceparent: value }))).toEqual({ traceparent: value, traceId });
    }
  );

  it.each([
    traceparent.toUpperCase(),
    traceparent + "-extra",
    traceparent + ", " + traceparent,
    traceparent.replace("00-", "ff-"),
    traceparent.replace(traceId, "0".repeat(32)),
    traceparent.replace(parentId, "0".repeat(16))
  ])("ignores invalid trace context %s", (value) => {
    expect(readTraceContext(new Headers({ traceparent: value }))).toBeUndefined();
  });
});
