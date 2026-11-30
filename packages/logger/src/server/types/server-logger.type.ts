import { type LoggerConfig as EvlogLoggerConfig, type ParsedError as EvlogParsedError } from "evlog";

export type ServerLoggerConfig = EvlogLoggerConfig;

/**
 * Parsed structured error returned by `parseError`.
 */
export type ParsedError = EvlogParsedError;
