/**
 * Default request ID header used to carry correlation across service calls.
 */
export const REQUEST_ID_HEADER = "X-Request-Id";

export const INVALID_REQUEST_ID_CHARS_REGEX = /[^\w\-=]/;
