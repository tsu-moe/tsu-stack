# syntax=docker/dockerfile:1.20

FROM ghcr.io/voidzero-dev/vite-plus:1.8.0 AS toolchain

WORKDIR /app

COPY --chown=vp:vp .node-version ./
RUN vp env install "$(cat .node-version)"

FROM toolchain AS node-runtime

RUN cp "$(vp env which node | sed -n '1p')" /tmp/node

FROM toolchain AS installer

COPY --chown=vp:vp package.json ./
RUN vp env install

COPY --chown=vp:vp --parents apps/*/package.json packages/*/package.json tools/*/package.json patches pnpm-lock.yaml pnpm-workspace.yaml ./

RUN --mount=type=cache,id=tsu-stack-pnpm,target=/home/vp/.local/share/pnpm/store,uid=1000,gid=1000 \
    vp install --frozen-lockfile --ignore-scripts

RUN mkdir -p /tmp/varlock \
    && cp -RL node_modules/varlock/bin node_modules/varlock/dist node_modules/varlock/package.json /tmp/varlock

FROM installer AS migrator

COPY --chown=vp:vp --parents \
    .env.schema env.d.ts packages/db packages/logger \
    tools/eslint-enforce-folder-suffixes tools/tsconfig tools/vite-plus \
    tsconfig.json vite.config.ts ./

CMD ["vp", "run", "db:migrate"]

FROM installer AS tests

COPY --chown=vp:vp . .

RUN vp run test:unit:run \
    && touch /tmp/unit-tests-passed

FROM installer AS build

COPY --chown=vp:vp --exclude=**/__tests__ --exclude=**/__e2e__ . .

ARG SOURCE_COMMIT=unknown
ARG VITE_SERVER_URL VITE_WEB_URL VITE_IMGPROXY_URL VITE_IMGPROXY_SIGNATURE ENABLE_OPEN_API_DOCS

RUN IS_BUILD=true vp run -v --filter web build
RUN --mount=type=bind,from=tests,source=/tmp/unit-tests-passed,target=/tmp/unit-tests-passed \
    test -f /tmp/unit-tests-passed \
    && test -z "$(find apps/web/.output/public -type f -iname '*.map*' -print -quit)" \
    && ! grep -rEq --include='*.js' --include='*.mjs' '(^[[:space:]]*//|/\*)[#@][[:space:]]*sourceMappingURL[[:space:]]*=' apps/web/.output/public

FROM build AS builder

RUN tar -czf /tmp/browser-source-maps.tar.gz -C apps/web/.cache/browser-source-maps .

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
  && apt-get install -y --no-install-recommends wget ca-certificates libatomic1 \
  && update-ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN addgroup --gid 1001 nodejs \
    && adduser --uid 1001 --ingroup nodejs --disabled-password --gecos "" web

COPY --link --from=installer /tmp/varlock /opt/varlock
COPY --link .env.schema /app/.env.schema
COPY --link --from=node-runtime /tmp/node /usr/local/bin/node
COPY --link --from=build --chown=1001:1001 /app/apps/web/.output/public /app/.output/public
COPY --link --from=build --chown=1001:1001 /app/apps/web/.output/server /app/.output/server
COPY --link --from=build --chown=1001:1001 /app/apps/web/.output/nitro.json /app/.output/nitro.json

USER web

ENV NODE_ENV=production IS_BUILD=false
ENV PORT=3000

HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}$(echo ${VITE_WEB_URL} | sed 's|^http[s]*://[^/]*||' | sed 's|/$||')/_api/health/live || exit 1

ENTRYPOINT ["node", "/opt/varlock/bin/cli.js", "run", "--filter=#app", "--"]
CMD ["node", "--enable-source-maps", "/app/.output/server/index.mjs", "--hostname", "0.0.0.0"]

ARG SOURCE_COMMIT=unknown
ENV SOURCE_COMMIT=$SOURCE_COMMIT
LABEL org.opencontainers.image.revision=$SOURCE_COMMIT

FROM runtime AS coolify-with-source-maps

COPY --link --from=builder --chown=0:0 --chmod=0400 /tmp/browser-source-maps.tar.gz /usr/local/share/tsu-stack/browser-source-maps.tar.gz

FROM runtime AS production
