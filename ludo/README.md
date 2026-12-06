# Application Source

This directory contains the packages that make up Ludo Royal Arena. They are members of the pnpm
workspace declared at the repository root in `pnpm-workspace.yaml`, so install and run everything
from the repository root.

| Path | Package | Description |
| :--- | :--- | :--- |
| `packages/game-engine` | `@ludo/game-engine` | Pure, deterministic Ludo rules: legal moves, state transitions, home lanes and podium ranking. |
| `apps/server` | `@ludo/server` | Authoritative Node.js + Express + Socket.IO API with per-room action queues, turn timers and optional PostgreSQL persistence. |
| `apps/web` | `@ludo/web` | Mobile-first React 18 + Vite client implementing the Chakra palace design system, reversible **Winter Edition** & **Classic Edition** themes, PixiJS board renderer, and tactile audio. |

## Scripts

Run the following from the repository root (one directory up).

```bash
# Development — API on :3001, web client on :5173
pnpm dev

# Build the engine, client and server
pnpm build

# Verify Astryx theme tokens and type-check the React client
pnpm theme:check
pnpm typecheck

# Tests
pnpm test           # Game engine rules (58 tests)
pnpm test:server    # Server integration, netcode, turn clock and persistence (57 tests)
pnpm test:all       # Complete workspace suite (115 tests)

# All 7 Playwright E2E and responsive layout audits
pnpm --filter @ludo/server test:audits

# Pixi pawn clickability, flight-overlap & reconnect regression checks
pnpm --filter @ludo/server exec tsx test/verify-pawn-click-regression.mts

# Responsive visual layout audit (Playwright, 8 viewports, screenshots)
pnpm --filter @ludo/server test:visual

# Real multiplayer end-to-end match (Socket.IO + live browsers)
pnpm --filter @ludo/server exec tsx test/e2e-quality-of-life.mts

# QA and simulation
pnpm qa:players     # 2 / 3 / 4-player rotation and lifecycle checks
pnpm --filter @ludo/server exec tsx test/run-20-matches.mts
```

The visual audit requires the Chromium browser once:

```bash
pnpm exec playwright install chromium
```

Its screenshots are written to `docs/layout-qa/after/` at the repository root (that folder is
generated and git-ignored). Browser audit scripts write to `LUDO_ARTIFACT_DIR`, which defaults to
`docs/artifacts/`.

For the project overview, architecture, deployment guide and visual showcase, see the root
[README.md](../README.md); for verification history and open limitations, see [STATUS.md](../STATUS.md).
