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

COPY --chown=vp:vp --parents apps/*/package.json packages/*/package.json tools/*/package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN --mount=type=cache,id=tsu-stack-pnpm,target=/home/vp/.local/share/pnpm/store,uid=1000,gid=1000 \
    vp install --frozen-lockfile --ignore-scripts

FROM installer AS migrator

COPY --chown=vp:vp --parents \
    packages/db packages/env packages/logger \
    tools/enforce-folder-suffixes tools/tsconfig tools/vite-plus \
    tsconfig.json vite.config.ts ./

CMD ["vp", "run", "db:migrate"]

FROM installer AS tests

COPY --chown=vp:vp . .

RUN --mount=type=bind,source=packages/env/.env.example,target=/app/packages/env/.env \
    vp run test:unit:run \
    && touch /tmp/unit-tests-passed

FROM installer AS builder

COPY --chown=vp:vp --exclude=apps/web --exclude=**/__tests__ --exclude=**/__e2e__ . .
RUN mkdir -p packages/db/migrations

ARG VITE_SERVER_URL VITE_WEB_URL

RUN --mount=type=bind,source=packages/env/.env.example,target=/app/packages/env/.env \
    pnpm dotenvx run -f packages/env/.env -- vp run -v --filter server build
RUN --mount=type=bind,from=tests,source=/tmp/unit-tests-passed,target=/tmp/unit-tests-passed \
    test -f /tmp/unit-tests-passed

FROM debian:bookworm-slim AS production

RUN apt-get update \
  && apt-get install -y --no-install-recommends wget ca-certificates libatomic1 \
  && update-ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN addgroup --gid 1001 nodejs \
    && adduser --uid 1001 --ingroup nodejs --disabled-password --gecos "" server

COPY --link --from=node-runtime /tmp/node /usr/local/bin/node
COPY --link --from=builder --chown=1001:1001 /app/apps/server/.output /app/.output

USER server

ENV NODE_ENV=production
ENV PORT=5000

HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}$(echo ${VITE_SERVER_URL} | sed 's|^http[s]*://[^/]*||' | sed 's|/$||')/health/live || exit 1

CMD ["node", "--enable-source-maps", "/app/.output/index.mjs", "--hostname", "0.0.0.0"]

ARG SOURCE_COMMIT
ENV SOURCE_COMMIT=$SOURCE_COMMIT
LABEL org.opencontainers.image.revision=$SOURCE_COMMIT
