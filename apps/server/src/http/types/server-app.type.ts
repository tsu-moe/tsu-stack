import { type HonoLogVariables } from "@tsu-stack/logger/server/hono";

import { type ClientIpVariables } from "#@/http/types/client-ip.type";

export type ServerAppEnv = HonoLogVariables & { Variables: ClientIpVariables };
