<div align="center">

<img src="docs/chakra-logo.png" width="230" alt="Chakra Logo" />

# Chakra

**A real-time, server-authoritative multiplayer Ludo game for private tables**

[![Node.js](https://img.shields.io/badge/Node.js-24.x_LTS-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=flat-square&logo=socket.io&logoColor=white)](https://socket.io/)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-2.1-6E9F18?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

</div>

---

## Overview

Chakra is a pnpm monorepo containing a deterministic Ludo rules engine, an authoritative Socket.IO server and a React client. One player creates a table, shares a six-character room code or QR invite, and the match starts once at least two of the four seats are filled. Every dice roll, move, capture and finish is validated on the server; clients render only confirmed state.

| Capability | Implementation |
| :--- | :--- |
| Authoritative rules | Rolls and moves are produced and validated by `@ludo/game-engine` on the server |
| Concurrency safety | Per-room FIFO action queue, idempotent `actionId` handling, monotonic state versions |
| Session recovery | Snapshot resynchronisation after a reconnect; optional persistent sessions when `DATABASE_URL` is set |
| Match lifecycle | 2-player matches end on the first finish; 3–4 player matches end when second place finishes |
| Persistence | In-memory by default; PostgreSQL when `DATABASE_URL` is present |
| Seasonal Themes | Reversible **Winter Edition** (frosted glass UI, sculpted snow caps, crystal icicles, background snowfall, snowy Pixi board & pawns) and **Classic Edition** (original Mughal palace theme) via Settings or Homepage pill |
| Presentation | Chakra palace landing, frosted Midnight Palace modals, lobby, match and victory screens, 2.5D tabletop tilt, 4 board materials, 4 pawn finishes, audio & haptics |

## Screenshots

| Winter Edition Home (1440×900) | Classic Edition Home (1440×900) |
| :---: | :---: |
| <img src="docs/screenshots/homepage.png" width="440" alt="Chakra Winter Edition landing page with falling snow, snow-covered pines, holly boughs, and sculpted snow caps" /> | <img src="docs/screenshots/classic-homepage.png" width="440" alt="Chakra Classic Edition landing page restored to warm Mughal stonework" /> |

| Create Room Modal (1440×900) | Join Room Modal (1440×900) |
| :---: | :---: |
| <img src="docs/screenshots/entry-create.png" width="440" alt="Frosted Midnight Palace Create Room modal with crimson cartouche and falling snow" /> | <img src="docs/screenshots/entry-join.png" width="440" alt="Frosted Midnight Palace Join Room modal with room code input and frosty crystal border" /> |

| Matchmaking Lobby (1440×900) | Table Settings Vault (1440×900) |
| :---: | :---: |
| <img src="docs/screenshots/lobby.png" width="440" alt="Chakra frosted Jharokha arch matchmaking lobby with four seats, AI difficulty, house rules, and turn clock" /> | <img src="docs/screenshots/settings-vault.png" width="440" alt="Table Settings modal with Seasonal Theme Edition, 3D table toggle, Board Material, Pawn Finish, and Live Palace Vault Preview" /> |

| Desktop Match — Winter Edition (1440×900) | Desktop Match — Classic Edition (1440×900) |
| :---: | :---: |
| <img src="docs/screenshots/desktop-gameplay.png" width="440" alt="Chakra Winter Edition match with frosted player pills, snow-cuffed board yards, icicle bezel, and snow-crowned 3D die" /> | <img src="docs/screenshots/classic-gameplay.png" width="440" alt="Chakra Classic Edition desktop match restored seamlessly from Settings" /> |

| 2.5D Midnight Onyx Tabletop (1440×900) | Victory Scene (1440×900) |
| :---: | :---: |
| <img src="docs/screenshots/desktop-midnight-3d.png" width="440" alt="2.5D angled Midnight Onyx tabletop with Cut Gemstone pawns and Winter frost frame" /> | <img src="docs/screenshots/victory.png" width="440" alt="Chakra Winter Edition Victory Scene with crowned hero pawn and podium strip" /> |

| Pawn Elimination — Desktop (1440×900) | Pawn Elimination — Mobile (390×844) |
| :---: | :---: |
| <img src="docs/screenshots/elimination-desktop.png" width="440" alt="Desktop pawn elimination overlay with impact starburst and Home portal" /> | <img src="docs/screenshots/elimination-mobile.png" width="240" alt="Mobile pawn elimination overlay on a 390x844 viewport" /> |

| Mobile Home (390×844) | Mobile Lobby (390×844) | Mobile Match (390×844) | Mobile Victory (390×844) |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/mobile-homepage.png" width="190" alt="Mobile Winter Edition landing page" /> | <img src="docs/screenshots/mobile-lobby.png" width="190" alt="Mobile Winter Edition Jharokha lobby" /> | <img src="docs/screenshots/mobile-gameplay.png" width="190" alt="Mobile Winter Edition match with pine-lantern horizon and frosted controls" /> | <img src="docs/screenshots/mobile-victory.png" width="190" alt="Mobile Winter Edition victory podium" /> |

## Features

### Gameplay

- **Server-authoritative dice and movement** — clients request an action; the server rolls, validates and broadcasts the resulting state.
- **Game modes & house rules** — supports Classic Ludo, Team 2v2, and 5-Min Royal Blitz, plus host-configurable rules (`Quick Start`, `Strict 3 Sixes`, `Capture to Home`, `Deploy 1 or 6`, `Pair Fortress`, `Home Bonus`, `Pity 6`) and AI opponent difficulties.
- **Full Ludo movement model** — a 52-cell circuit, six home-lane steps per colour, safe cells, captures and the exact roll needed to reach the centre goal.
- **Bonus turns & turn clock** — captures or home entries grant an extra roll; 15 s / 30 s / 60 s turn clock (host-selectable) handles authoritative timeouts and single-move auto-play.
- **Ranked multi-winner lifecycle** — finished players leave the turn rotation and take a podium place.

### Interface & Seasonal Themes

- **Reversible Seasonal Theme System (`Winter Edition` & `Classic Edition`)** — switch themes live from the Homepage chamber strip or Table Settings Vault (`chakra_seasonal_edition` persisted in `localStorage`) without affecting room state, gameplay, or preferences.
- **Winter Edition skin** — icy sky and midnight backdrop snowfall anchored behind foreground UI (`visibilitychange` pause/resume + `prefers-reduced-motion` support), frosted ice-glass cards with snowflake watermarks, multi-layered SVG snow caps, crystal bezel icicles, outer-yard snow cuffs on the Pixi board (leaving all playable cells unobstructed), and subtle snow crowns on pawns and the 3D die.
- **Classic Edition preserved** — warm cream Mughal parchment landing artwork, original gold-trimmed midnight palace modals, lobby, match, and victory chrome remain permanently restorable in one click.
- **Table customization & Vault preview** — four board materials (`Ivory Durbar`, `Midnight Onyx`, `Jaipur Rose`, `Royal Jade`), four Pixi pawn finishes (`Mughal Lacquer`, `Cut Gemstone`, `Royal Brass`, `Mother of Pearl`), optional **2.5D 3D table view**, capture threat hints, haptics, audio sliders, and a live preview strip in Settings.
- **Responsive layout & tactile FX** — fixed square Pixi board stage across `320 px` to `1440 px` viewports, kinetic pawn flights, `Pawn Eliminated!` knockback overlay, and accessible reduced-motion mode.

### Engineering

- **Deterministic engine** — a pure TypeScript reducer with no side effects, covered by unit tests.
- **Serialised room mutations** — every action runs through a promise tail, so concurrent events cannot interleave.
- **Versioned snapshots** — stale or duplicate client actions are rejected and resynchronised.
- **Optional PostgreSQL persistence** — rooms and guest sessions are reloaded on boot when a database is configured.
- **PixiJS board renderer** — the 2D board, pawns and move/capture animations render on a single WebGL canvas; the ticker owns pawn positions, so React updates never interrupt a move.
- **Playwright audits** — layout, mobile scrolling and end-to-end match scripts live in `ludo/apps/server/test/`.

## Architecture

```text
.
├── docs/                     # Audits and the curated screenshot set
├── ludo/                     # Workspace members
│   ├── packages/game-engine/ # Rules engine + unit tests
│   └── apps/
│       ├── server/           # Express + Socket.IO API, rooms, persistence, test suites
│       └── web/              # React 18 + Vite client
├── package.json              # Workspace scripts and shared dev tooling
├── pnpm-workspace.yaml       # The single pnpm workspace
├── render.yaml               # Render blueprint for the API
├── vercel.json               # Vercel configuration for the client (repository root project)
└── DEPLOYMENT.md             # Production walkthrough
```

| Package | Role | Key technologies |
| :--- | :--- | :--- |
| `@ludo/game-engine` | Pure rules, legal moves, state transitions, rankings | TypeScript, Vitest |
| `@ludo/server` | Authoritative realtime API and persistence | Node.js, Express, Socket.IO, Zod, PostgreSQL |
| `@ludo/web` | Responsive game client and design system | React 18, Vite, CSS, Web Audio |

### State synchronisation

```mermaid
sequenceDiagram
    autonumber
    actor Alice as Player (client)
    participant Srv as Chakra server
    participant Eng as @ludo/game-engine
    actor Bob as Opponent

    Alice->>Srv: roll_dice { roomCode, actionId }
    Note over Srv: Enqueue on the room's action tail<br/>Deduplicate by actionId
    Srv->>Eng: roll(state, seat)
    Eng-->>Srv: nextState (version + 1)
    Srv->>Alice: dice_rolled + room_state
    Srv->>Bob: dice_rolled + room_state

    Alice->>Srv: move_token { roomCode, token, actionId }
    Srv->>Eng: moveToken(state, seat, token, dice)
    Eng-->>Srv: state, captured, pawnReachedHome, winner
    note over Srv: Reset turn timer, update podium ranking
    Srv->>Alice: token_moved + room_state
    Srv->>Bob: token_moved + room_state
```

1. **Deterministic state** — identical inputs always produce identical state.
2. **Serialised mutations** — an action tail chains room mutations to remove races.
3. **Monotonic versions** — every mutation increments `state.version`; stale clients resynchronise.
4. **Authoritative timers** — the server owns turn deadlines and timeout forfeiture.

## Technology stack

| Layer | Choice |
| :--- | :--- |
| Runtime | Node.js 24 LTS (tested on 24.22.3) |
| Language | TypeScript 5.6 |
| Client | React 18.3, Vite 5.4, hand-written CSS design system |
| Realtime | Socket.IO 4.8 (server and client) |
| API | Express 4, Zod validation |
| Persistence | PostgreSQL 15+ via `pg`; in-memory fallback |
| Tests | Vitest 2.1 (unit/integration), Playwright (browser audits) |
| Tooling | pnpm 9.15 workspaces |

## Getting started

### Prerequisites

- Node.js 24.x LTS
- pnpm 9.x (`corepack enable` is the simplest way to match `packageManager: pnpm@9.15.0`)
- PostgreSQL — optional; the server keeps rooms in memory when `DATABASE_URL` is absent

### Install and run

```bash
git clone https://github.com/Jarjis-Alam/ludo-3d-multiplayer.git
cd ludo-3d-multiplayer

pnpm install
pnpm dev
```

| Service | URL |
| :--- | :--- |
| Web client | http://localhost:5173 |
| Realtime API | http://localhost:3001 |
| Health check | http://localhost:3001/health |

Open the client in two or more tabs, or on two devices on the same network, to play a real match. The Vite dev server binds to `0.0.0.0`, so a phone on the same Wi-Fi can join at `http://<your-lan-ip>:5173` once `VITE_SERVER_URL` points at `http://<your-lan-ip>:3001`.

### Production build

```bash
pnpm build
```

This builds the engine, the server (`ludo/apps/server/dist`) and the client (`ludo/apps/web/dist`).

## Environment variables

The server reads the process environment; it does not load `.env` files itself. Export the variables in your shell, or set them in your hosting provider's dashboard. [`.env.example`](.env.example) documents every variable.

| Variable | Used by | Required | Description |
| :--- | :--- | :---: | :--- |
| `PORT` | Server | No | HTTP/WebSocket port (default `3001`). |
| `CLIENT_ORIGIN` | Server | Production | Exact allowed frontend origin(s), comma-separated. `*` is rejected when `NODE_ENV=production`. |
| `DATABASE_URL` | Server | No | PostgreSQL connection string. Omit for in-memory rooms. |
| `SESSION_SECRET` | Server | Production | HMAC key for session-token hashes, at least 32 characters. Production refuses to start without it; development falls back to an ephemeral key. |
| `VITE_SERVER_URL` | Web build | Production | Public URL of the realtime API. Defaults to `http://localhost:3001`. |
| `SUPABASE_URL`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` | Server | No | Optional Supabase auth verification config. Guest mode works locally without them. |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_ENV_STRICT` | Web build | No | Optional Supabase public client keys enabling Google sign-in; build disables Google OAuth when omitted. |
| `LUDO_ARTIFACT_DIR` | Test scripts | No | Where Playwright audits write screenshots (defaults to `docs/artifacts`, which is git-ignored). |

## Testing

Verified against the current Winter Edition & Classic Edition build: `pnpm theme:check`, `pnpm typecheck`, `pnpm build`, and `pnpm test:all` pass with **115 passing tests** — **58** engine rules tests (4 files) and **57** server integration, netcode, turn-clock, auto-play, accounts-auth, leave-match, and persistence tests (11 files). Server tests drive real Socket.IO clients against the authoritative server.

```bash
pnpm theme:check     # Verify generated Astryx theme files match ludo-theme.ts
pnpm typecheck       # TypeScript check of the React client
pnpm test:engine     # Engine rules (58 tests)
pnpm test:server     # Server integration and netcode (57 tests)
pnpm test:all        # Complete workspace suite (115 tests)
```

`.github/workflows/ci.yml` runs the install, the workspace build, `pnpm typecheck`, `pnpm test:all` and the Playwright audits on every push to `main` and on pull requests. CI installs Chromium once (`pnpm exec playwright install --with-deps chromium`) before running the audits. The test suite runs against a `postgres:16` service container, because the persistence test needs a real database. A second job builds `ludo/apps/server/Dockerfile`, starts the image and fails unless `/health` answers 200, so the deployment image is exercised without a local container runtime.

Browser-level scripts require a production build and, for Playwright, one browser install:

```bash
pnpm exec playwright install chromium

# Every Playwright audit against the current landing page, lobby, match and victory screens
pnpm --filter @ludo/server test:audits

# Pixi pawn clickability, flight-overlap, capture-flight & reconnect recovery checks
pnpm --filter @ludo/server exec tsx test/verify-pawn-click-regression.mts

# Responsive layout audit over 8 viewports (writes captures to docs/layout-qa/after)
pnpm --filter @ludo/server test:visual

# Mobile scrolling and modal scroll-lock audit
pnpm --filter @ludo/server exec tsx test/verify-mobile-scroll.mts

# Two real browser clients playing a full match over Socket.IO
pnpm --filter @ludo/server exec tsx test/e2e-quality-of-life.mts

# 2 / 3 / 4-player rotation and lifecycle checks
pnpm qa:players

# 20 seeded simulated matches
pnpm sim:20
```

The seven audits behind `test:audits` (homepage, 8-viewport rendered geometry, modals and viewports, mobile polish, quality of life, real multiplayer home lanes) were run against this revision and pass. [STATUS.md](STATUS.md) records each audit's scope and result, together with the scripts that were not re-run.

## Deployment

Reference topology: a static client on Vercel, the Node.js realtime service on Render, and optional PostgreSQL on Supabase. Full walkthrough in [DEPLOYMENT.md](DEPLOYMENT.md).

| File | Use when |
| :--- | :--- |
| `vercel.json` (root) | **Canonical** Vercel project rooted at the repository root. |
| `ludo/apps/web/vercel.json` | Only if the Vercel project root is `ludo/apps/web`; the root layout above is preferred. |
| `render.yaml` | **Canonical** Render blueprint (`node ludo/apps/server/dist/index.js`, health check `/health`). |

Production requires `NODE_ENV=production`, `CLIENT_ORIGIN`, `VITE_SERVER_URL` and a `SESSION_SECRET` of at least 32 characters. `render.yaml` generates the secret for you; keep it stable across deploys.

## Known limitations

- Rooms live in a single server process; there is no multi-instance room coordination or sticky-session clustering.
- Without `DATABASE_URL`, restarting the API drops rooms and sessions.
- Without Supabase configuration (`SUPABASE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), the client runs in local guest mode with Google OAuth disabled.
- Browser coverage: automated Playwright audits run against Chromium across 8 viewports (`320 px` to `1440 px`); Safari and Firefox layout matrices are not automated in CI.

See [STATUS.md](STATUS.md) for the verification history behind these notes.

## Documentation

| Document | Contents |
| :--- | :--- |
| [STATUS.md](STATUS.md) | Current engineering status, verified checks and open limitations |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Vercel, Render and Supabase setup, post-deploy checks, free-tier behaviour |
| [Game Rules Audit](docs/game-rules-audit.md) | Board mathematics, safe cells, home lanes, finish rules |
| [Gameplay & Animation Audit](docs/gameplay-animation-audit.md) | Movement interpolation and home-lane verification |
| [Quality of Life Audit](docs/quality-of-life-audit.md) | Bonus turns, two-winner lifecycle, movement polish |
| [Mobile UX Audit](ludo/docs/mobile-ux-audit.md) | Viewport matrix, touch targets, square-board checks |
| [UI/UX Redesign Docs](docs/ui-ux-redesign/) | Product overview, screen inventory, journeys, responsive requirements |
| [Application Source](ludo/README.md) | Package layout and the scripts that run each one |

## License

[MIT](LICENSE) © 2026 Jarjis Alam.

You may use, modify and redistribute this code, including commercially, provided the copyright notice
and permission notice in [LICENSE](LICENSE) are kept with it. The software is provided without warranty.

Third-party dependencies keep their own licences; see their packages for details.
