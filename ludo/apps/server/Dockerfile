FROM node:24-slim AS builder

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY ludo/packages/game-engine/package.json ./ludo/packages/game-engine/
COPY ludo/apps/server/package.json ./ludo/apps/server/

RUN pnpm install --frozen-lockfile

COPY ludo/packages/game-engine ./ludo/packages/game-engine
COPY ludo/apps/server ./ludo/apps/server

RUN pnpm --filter @ludo/game-engine build
RUN pnpm --filter @ludo/server build

FROM node:24-slim AS runner

WORKDIR /app
ENV NODE_ENV=production

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

COPY --chown=node:node package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY --chown=node:node ludo/packages/game-engine/package.json ./ludo/packages/game-engine/
COPY --chown=node:node ludo/apps/server/package.json ./ludo/apps/server/

RUN pnpm install --prod --frozen-lockfile && chown -R node:node /app

COPY --from=builder --chown=node:node /app/ludo/packages/game-engine/dist ./ludo/packages/game-engine/dist
COPY --from=builder --chown=node:node /app/ludo/apps/server/dist ./ludo/apps/server/dist
COPY --chown=node:node ludo/apps/server/migrations ./ludo/apps/server/migrations

USER node

EXPOSE 3001

CMD ["node", "ludo/apps/server/dist/index.js"]
