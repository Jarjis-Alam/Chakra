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

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY ludo/packages/game-engine/package.json ./ludo/packages/game-engine/
COPY ludo/apps/server/package.json ./ludo/apps/server/

RUN pnpm install --prod --frozen-lockfile

COPY --from=builder /app/ludo/packages/game-engine/dist ./ludo/packages/game-engine/dist
COPY --from=builder /app/ludo/apps/server/dist ./ludo/apps/server/dist
COPY ludo/apps/server/migrations ./ludo/apps/server/migrations

EXPOSE 3001

CMD ["node", "ludo/apps/server/dist/index.js"]
