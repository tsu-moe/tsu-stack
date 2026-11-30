/**
 * Overrides request ID header selection, length limit, or fallback generation.
 * Use a custom generator for a trusted deterministic ID source such as a test fixture.
 */
export type RequestIdOptions = {
  generator?: () => string;
  headerName?: string;
  limitLength?: number;
};
