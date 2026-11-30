import { type openAPI } from "better-auth/plugins";

export type OpenApiEndpoints = ReturnType<typeof openAPI>["endpoints"];
