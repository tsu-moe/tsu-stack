import { INVALID_REQUEST_ID_CHARS_REGEX, REQUEST_ID_HEADER } from "#@/shared/request-id/constants/request-id.constant";
import { type RequestIdOptions } from "#@/shared/request-id/types/request-id.type";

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
