export type RateLimitOptions = {
  limit: number;
  maxKeys?: number;
  windowMs: number;
};

export type RateLimitWindow = {
  count: number;
  resetAt: number;
};
