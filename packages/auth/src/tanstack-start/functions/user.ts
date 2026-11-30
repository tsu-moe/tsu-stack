import { createServerFn } from "@tanstack/react-start";

import { getUser } from "#@/tanstack-start/server/get-user.server";

export const $getUser = createServerFn({ method: "GET" }).handler(() => getUser());
