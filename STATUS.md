# Engineering Status

Last reviewed: 2026-12-01

This document replaces the earlier internal release-candidate report. It records what the repository
contains, what has actually been verified, and what is still open. Nothing here is a marketing claim:
each line is either something re-run in this repository or something implemented in the code cited.

## Where the project stands

The pnpm workspace is the repository root; the application packages live under `ludo/`:

| Area | State |
| :--- | :--- |
| Rules engine (`ludo/packages/game-engine`) | Complete: deployment, movement, captures, safe cells, home lanes, exact finish, bonus turns, ranking. |
| Realtime server (`ludo/apps/server`) | Complete for a single process: rooms, seats, turns, timers, reconnects, optional PostgreSQL persistence. |
| Web client (`ludo/apps/web`) | Complete for landing, lobby, match and victory screens; responsive from 320 px to 1440 px. |
| Deployment | Vercel (static client) + Render (realtime API) + optional Supabase/PostgreSQL, documented in [DEPLOYMENT.md](DEPLOYMENT.md). |

## Verified on this revision

| Check | Command | Result |
| :--- | :--- | :--- |
| Production build | `pnpm build` | Passed — engine, server and client built. |
| Engine rules | `pnpm test:engine` | 48 tests passed (3 files). |
| Server integration, netcode, turn clock, auto-play, persistence, mid-match leave | `pnpm test:server` | 42 tests passed (8 files). |
| Combined suite | `pnpm test:all` | 90 tests passed. |
| Concurrent schema setup | `pnpm --filter @ludo/server exec vitest run test/postgres-persistence.test.ts` | Four `PostgresPersistence.init()` calls against a freshly created schema all succeed; removing the advisory lock from `init` makes the same test fail with `duplicate key value violates unique constraint "pg_type_typname_nsp_index"`. |
| Client typecheck | `pnpm typecheck` | Passed — `tsc` over `apps/web/src` with React 18 types and `vite/client`. |
| Layout stability | Browser measurement at 320/360/375/390/430 px | The board's bounding box was identical across turn changes, dice results, long notices, timers crossing zero and automatic-move notices. |
| Mobile scrolling (physical iPhone, Safari) | Manual device run | Home and lobby scroll to their exact maximum; the match screen fits without a scroll container; no horizontal overflow. |
| Pawn flight geometry (physical iPhone, Safari) | Manual device run | Flights started within 0.03 % of the origin cell centre and landed within 0.03 % of the destination cell centre. |

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and on pull requests:

| Job | What it does |
| :--- | :--- |
| `verify` | Starts a `postgres:16` service container, then installs, builds, typechecks the client and runs the full suite with `DATABASE_URL` pointed at that container, so the persistence and restart-recovery test talks to a real database. It then installs Chromium and runs all seven Playwright audits against a production build. |
| `container` | Builds `ludo/apps/server/Dockerfile` into `ludo-server:ci`, starts it in production mode, polls `GET /health` for 60 seconds and fails the job unless it returns `200`; container logs are printed on failure. |

There is no container runtime on the development machine, so the image is only exercised in that second job. The last green run (`aebd6a4`) reported `/health` as `{"ok":true,…,"persistence":"memory-local"}` and printed all seven `PASSED` audit banners, including the 933-check visual layout audit.

## Implemented but not re-verified in this review

- **Simulation suites** — `pnpm sim:20` (20 seeded matches) and `test/simulation-100-matches.mts`. These are not part of CI.
- **Browser coverage beyond CI** — the audits cover Chromium at 8 viewports; landscape phone layout and Safari/Firefox geometries are not in the matrix.
- **Production deployment** — Vercel/Render configuration is committed; no deployment was performed or verified in this review.

## Security posture

- No credentials, API keys or database URLs are committed. `.env.example` contains placeholders only, and a scan of the full Git history found no secret material (only the placeholder example file was ever committed).
- `SESSION_SECRET` is mandatory in production: the server throws at startup when it is missing, shorter than 32 characters, or a known placeholder. Development uses an ephemeral random key, so no signing key is baked into the repository.
- `CLIENT_ORIGIN=*` is rejected when `NODE_ENV=production`; CORS and Socket.IO share the same allow-list.
- Socket actions are rate limited (35 per second per socket by default) and deduplicated by `actionId` per room.
- Test scripts write screenshots to `LUDO_ARTIFACT_DIR` (default `docs/artifacts`, git-ignored) instead of any absolute path.

## Open limitations

1. **Single-process rooms.** Room state lives in the Node process; horizontal scaling needs a shared room store or sticky routing.
2. **Guest identity only.** Sessions are bearer tokens; there are no accounts, password reset or cross-device login.
3. **Persistence is optional.** Without `DATABASE_URL`, an API restart drops rooms and sessions.
4. **Browser coverage.** Verified manually in Chromium and on one physical iPhone (iOS 18.7, Safari 27.2). Landscape phone layout and other browsers are not covered by an automated matrix.
5. **No social features.** No in-match chat, spectators or global leaderboard; the leaderboard entry on the landing page is a placeholder.
6. **Bundle shape.** The client's entry is one ~574 kB chunk (180 kB gzip) plus a 42 kB (13 kB gzip) Socket.IO chunk; PixiJS splits its renderer into lazily loaded chunks totalling ~285 kB (80 kB gzip). The app is a single route, so there is no route-level splitting.
7. **Decorated mock states.** The visual audit drives lobby, match and victory through `__SET_MOCK_SNAPSHOT__`; a mock has no signed-in seat, so the legal-move preview check is skipped there rather than exercised.

## Browser audits

The Playwright audits were moved onto the Rollverse landing page (entry sheet, `.rv-*` hero) and the current victory screen, and now pass against this revision:

| Script | Scope | Result |
| :--- | :--- | :--- |
| `test/verify-homepage-redesign.mts` | Hero copy, board artwork, 320–430 px stacking, entry sheet, room creation | Passed |
| `test/verify-visual-layout.mts` | 825 rendered-geometry checks across 8 viewports (home, lobby, match, victory, pawn motion) | Passed |
| `test/verify-modals-viewport.mts` | Settings, leave confirmation, share/QR and lobby layout across 7 viewports | Passed |
| `test/verify-layout-alignment.mts` | 320–430 px homepage and 2/3/4-player board alignment | Passed |
| `test/e2e-mobile-polish.mts` | Mobile share, settings toggles, gameplay polish | Passed |
| `test/e2e-quality-of-life.mts` | Auto-move, bonus turns, two-podium lifecycle | Passed |
| `test/e2e-real-multiplayer-home-lane.mts` | Two real clients through home lanes to the centre goal | Passed |

They need a production build (`pnpm build`) and one Playwright browser install (`pnpm exec playwright install chromium`). Run them all with `pnpm --filter @ludo/server test:audits`; CI does exactly this on every push. The audit server keeps its data in memory, so those runs do not touch the CI PostgreSQL container.

## Licence

MIT — see [LICENSE](LICENSE). Every workspace manifest declares `"license": "MIT"`.

## Historical audits

Details behind the behaviour above are kept in:

- [Game Rules Audit](docs/game-rules-audit.md)
- [Gameplay & Animation Audit](docs/gameplay-animation-audit.md)
- [Quality of Life Audit](docs/quality-of-life-audit.md)
- [Mobile UX Audit](ludo/docs/mobile-ux-audit.md)
- [UI/UX Redesign Docs](docs/ui-ux-redesign/)
