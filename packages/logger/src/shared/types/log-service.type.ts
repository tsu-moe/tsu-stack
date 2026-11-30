import { type LOG_SERVICES } from "#@/shared/constants/log-services.constant";

export type LogService = (typeof LOG_SERVICES)[keyof typeof LOG_SERVICES];
