/**
 * Narrows a value by removing `undefined`. Use as a filter predicate when
 * assembling optional metadata entries. It preserves `null` and other defined values.
 *
 * @example
 * ```ts
 * ["title", undefined, "description"].filter(isDefined);
 * // ["title", "description"]
 * ```
 */
export function isDefined<T>(value: T | undefined): value is T {
  return value !== undefined;
}
