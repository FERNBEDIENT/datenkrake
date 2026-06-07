# Single image that contains the whole monorepo. compose runs three services
# (api, worker, web) from this image, each with a different command.

FROM node:22-bookworm-slim AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# ---- deps layer (cache-friendly: only changes when package.jsons change) ----
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY packages/db/package.json       packages/db/package.json
COPY packages/yt/package.json       packages/yt/package.json
COPY packages/shared/package.json   packages/shared/package.json
COPY packages/analysis/package.json packages/analysis/package.json
COPY apps/api/package.json        apps/api/package.json
COPY apps/worker/package.json     apps/worker/package.json
COPY apps/web/package.json        apps/web/package.json
RUN pnpm install --frozen-lockfile

# ---- full source + build ----
FROM base AS build
COPY --from=deps /app /app
COPY packages packages
COPY apps apps
COPY scripts scripts
RUN pnpm --filter @datenkrake/web build

# ---- runtime ----
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app /app
WORKDIR /app

# Sharp prebuilt binaries are pulled by pnpm install; nothing else to do.
# Default command is overridden by compose per-service.
CMD ["node", "--version"]
