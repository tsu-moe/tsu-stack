import { type initLogger } from "evlog";
import { type HttpLogDrainOptions } from "evlog/http";

export type ClientLoggerConfig = {
  batchedTransport?: HttpLogDrainOptions;
  console?: boolean;
  enabled?: boolean;
  minLevel?: NonNullable<Parameters<typeof initLogger>[0]>["minLevel"];
  pretty?: boolean;
  service?: string;
};
