/**
 * Default request ID header used to carry correlation across service calls.
 */
export const REQUEST_ID_HEADER = "X-Request-Id";
export const TRACEPARENT_HEADER = "traceparent";

const INVALID_REQUEST_ID_CHARS_REGEX = /[^\w\-=]/;
export const TRACE_ID_PATTERN = /^(?!0{32}$)[a-f0-9]{32}$/;

/**
 * Overrides request ID header selection, length limit, or fallback generation.
 * Use a custom generator for a trusted deterministic ID source such as a test fixture.
 */
export type RequestIdOptions = {
  generator?: () => string;
  headerName?: string;
  limitLength?: number;
};

/**
 * Reuses a request header when its ID matches the allowed characters and length.
 * Generates a new ID when the header is missing or invalid. Use at an inbound
 * boundary and carry the resolved ID into downstream requests for correlation.
 *
 * @example
 * ```ts
 * const requestId = resolveRequestId(request.headers);
 * const headers = new Headers({ [REQUEST_ID_HEADER]: requestId });
 * await fetch(apiUrl, { headers });
 * ```
 */
export function resolveRequestId(headers: Headers, options: RequestIdOptions = {}) {
  const { generator = () => crypto.randomUUID(), headerName = REQUEST_ID_HEADER, limitLength = 255 } = options;
  const requestId = headers.get(headerName);

  if (!requestId || requestId.length > limitLength || INVALID_REQUEST_ID_CHARS_REGEX.test(requestId)) {
    return generator();
  }

  return requestId;
}

export function readTraceContext(headers: Headers) {
  const traceparent = headers.get(TRACEPARENT_HEADER);
  if (!traceparent || traceparent.length > 512 || traceparent.includes(",")) return;

  const match = /^([a-f0-9]{2})-([a-f0-9]{32})-([a-f0-9]{16})-[a-f0-9]{2}(?:-[!-~]+)?$/.exec(traceparent);
  if (!match) return;
  const [, version, traceId, parentId] = match;
  if (version === "ff" || (version === "00" && traceparent.length !== 55)) return;
  if (!traceId || !TRACE_ID_PATTERN.test(traceId) || parentId === "0000000000000000") return;

  return { traceparent, traceId };
}
