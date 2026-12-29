import express, { type Express, type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { createPersistence } from './persistence.js';
import { AuthVerificationError, isSupabaseAuthConfigured } from './auth.js';
import { HttpRequestError, LudoService, type LudoServiceOptions } from './game-server.js';

export function parseOrigin(raw?: string): string | string[] {
  const trimmed = raw?.trim();
  if (!trimmed) return 'http://localhost:5173';
  if (trimmed === '*') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'Insecure configuration: CLIENT_ORIGIN="*" is prohibited in production. ' +
        'Set CLIENT_ORIGIN to your exact frontend origin (e.g. CLIENT_ORIGIN=https://your-app.vercel.app).'
      );
    }
    return '*';
  }
  const candidates = trimmed
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  for (const candidate of candidates) {
    if (candidate === '*') {
      throw new Error('Insecure configuration: wildcard "*" is not allowed inside CLIENT_ORIGIN list.');
    }
    try {
      new URL(candidate);
    } catch {
      throw new Error(`Invalid CLIENT_ORIGIN entry: "${candidate}". Expected full origin URL.`);
    }
  }
  return candidates.length === 1 ? candidates[0] : candidates;
}

const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export type LudoServerOptions = LudoServiceOptions & {
  httpAuthRateLimitMax?: number;
  httpPublicRateLimitMax?: number;
};

export type LudoServer = { app: Express; httpServer: ReturnType<typeof createServer>; io: Server; service: LudoService };

export async function createLudoServer(
  persistence = createPersistence(),
  options?: LudoServerOptions
): Promise<LudoServer> {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.NODE_ENV === 'production' || process.env.TRUST_PROXY === '1') {
    app.set('trust proxy', 1);
  }

  const rawOrigin = process.env.CLIENT_ORIGIN;
  const origin = parseOrigin(rawOrigin);
  const invitationOrigin =
    typeof origin === 'string' && origin !== '*'
      ? origin
      : Array.isArray(origin)
      ? origin[0]
      : 'http://localhost:5173';

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
      xFrameOptions: { action: 'deny' },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      referrerPolicy: { policy: 'no-referrer' },
      hsts: process.env.NODE_ENV === 'production' ? { maxAge: 31536000, includeSubDomains: true } : false,
    })
  );
  app.use(cors({ origin, credentials: false }));
  app.use(express.json({ limit: '64kb' }));

  const authRateLimiter = rateLimit({
    windowMs: 60_000,
    max: options?.httpAuthRateLimitMax ?? Number(process.env.HTTP_AUTH_RATE_LIMIT || 40),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { ok: false, code: 'RATE_LIMITED', error: 'Too many requests. Please wait before trying again.' },
  });

  const publicRateLimiter = rateLimit({
    windowMs: 60_000,
    max: options?.httpPublicRateLimitMax ?? Number(process.env.HTTP_PUBLIC_RATE_LIMIT || 120),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { ok: false, code: 'RATE_LIMITED', error: 'Too many requests. Please slow down.' },
  });

  app.get('/health', (_req, res) =>
    res.json({
      ok: true,
      service: 'ludo-server',
      version: '0.2.0',
      minPlayers: 2,
      maxPlayers: 8,
      supportedFeatures: [
        '2-4-players',
        '6-player-hex',
        '8-player-oct',
        '2-8-players',
        'dynamic-seat-skipping',
        'monotonic-versioning',
        'ai-bots',
        'house-rules',
        'leaderboard',
      ],
      persistence: process.env.DATABASE_URL ? 'postgres' : 'memory-local',
      authConfigured: isSupabaseAuthConfigured(),
    })
  );

  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin, credentials: false },
    transports: ['websocket', 'polling'],
  });
  const service = new LudoService(persistence, {
    invitationOrigin,
    sessionGraceMs: options?.sessionGraceMs,
    botDelayMs: options?.botDelayMs,
    verifyAccessToken: options?.verifyAccessToken,
    maxHostedRoomsPerSession: options?.maxHostedRoomsPerSession,
    maxTotalRooms: options?.maxTotalRooms,
    maxFailedJoins: options?.maxFailedJoins,
    failedJoinLockMs: options?.failedJoinLockMs,
    maxSocketConnectsPerWindow: options?.maxSocketConnectsPerWindow,
    lobbyIdleTtlMs: options?.lobbyIdleTtlMs,
    finishedRoomTtlMs: options?.finishedRoomTtlMs,
    playingIdleTtlMs: options?.playingIdleTtlMs,
  });
  await service.init();
  service.bind(io);

  const bearerTokenOf = (req: Request): string => {
    const raw = req.headers.authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(raw);
    return match ? match[1].trim() : '';
  };

  app.get('/api/auth/status', publicRateLimiter, (_req, res) => {
    res.json({
      ok: true,
      authConfigured: isSupabaseAuthConfigured(),
    });
  });

  app.get(
    '/api/auth/me',
    authRateLimiter,
    asyncHandler(async (req, res) => {
      const token = bearerTokenOf(req);
      if (!token) {
        return res.status(401).json({ ok: false, code: 'MISSING_TOKEN', error: 'Missing Bearer access token' });
      }
      const verified = await service.authenticateHttpToken(token);
      const bundle = await service.getHttpProfileBundle(verified);
      res.json({ ok: true, ...bundle });
    })
  );

  app.post(
    '/api/auth/session',
    authRateLimiter,
    asyncHandler(async (req, res) => {
      const token = bearerTokenOf(req);
      if (!token) {
        return res.status(401).json({ ok: false, code: 'MISSING_TOKEN', error: 'Missing Bearer access token' });
      }
      const body = (req.body || {}) as { sessionToken?: string; decision?: 'auto' | 'merge_guest' | 'use_account' };
      const decision =
        body.decision === 'merge_guest' || body.decision === 'use_account' ? body.decision : 'auto';
      const result = await service.syncHttpAuthSession({
        accessToken: token,
        sessionToken: typeof body.sessionToken === 'string' ? body.sessionToken : undefined,
        decision,
      });
      res.json({ ok: true, ...result });
    })
  );

  app.post(
    '/api/auth/link-resolve',
    authRateLimiter,
    asyncHandler(async (req, res) => {
      const token = bearerTokenOf(req);
      if (!token) {
        return res.status(401).json({ ok: false, code: 'MISSING_TOKEN', error: 'Missing Bearer access token' });
      }
      const body = (req.body || {}) as { sessionToken?: string; decision?: string };
      if (body.decision !== 'merge_guest' && body.decision !== 'use_account') {
        return res.status(400).json({ ok: false, code: 'INVALID_DECISION', error: 'Choose merge_guest or use_account' });
      }
      const result = await service.syncHttpAuthSession({
        accessToken: token,
        sessionToken: typeof body.sessionToken === 'string' ? body.sessionToken : undefined,
        decision: body.decision,
      });
      res.json({ ok: true, ...result });
    })
  );

  app.patch(
    '/api/profile',
    authRateLimiter,
    asyncHandler(async (req, res) => {
      const token = bearerTokenOf(req);
      if (!token) {
        return res.status(401).json({ ok: false, code: 'MISSING_TOKEN', error: 'Authentication required to update profile' });
      }
      const verified = await service.authenticateHttpToken(token);
      const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
      const bundle = await service.updateVerifiedHttpProfile(verified, body);
      res.json({ ok: true, ...bundle });
    })
  );

  app.get(
    '/api/profile/me/history',
    authRateLimiter,
    asyncHandler(async (req, res) => {
      const token = bearerTokenOf(req);
      if (!token) {
        return res.status(401).json({ ok: false, code: 'MISSING_TOKEN', error: 'Authentication required' });
      }
      const verified = await service.authenticateHttpToken(token);
      const bundle = await service.getHttpProfileBundle(verified);
      res.json({
        ok: true,
        profile: bundle.profile,
        achievements: bundle.achievements,
        matchHistory: bundle.matchHistory,
        activeMatch: bundle.activeMatch,
      });
    })
  );

  app.get(
    '/api/leaderboard',
    publicRateLimiter,
    asyncHandler(async (req, res) => {
      const rawLimit = Number(req.query.limit);
      const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, Math.trunc(rawLimit))) : 20;
      const entries = await service.getLeaderboard(limit);
      res.json({ ok: true, entries });
    })
  );

  app.get(
    '/api/stats/:playerId',
    publicRateLimiter,
    asyncHandler(async (req, res) => {
      const playerId = String(req.params.playerId || '').trim();
      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(playerId)) {
        return res.status(400).json({ ok: false, code: 'INVALID_PLAYER_ID', error: 'Invalid player identifier' });
      }
      const stats = await service.getPlayerStatsRecord(playerId);
      res.json({ ok: true, stats });
    })
  );

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AuthVerificationError) {
      const status =
        err.code === 'AUTH_NOT_CONFIGURED' ? 503 : err.code === 'ACCOUNT_MISMATCH' ? 409 : 401;
      res.status(status).json({ ok: false, code: err.code, error: err.message });
      return;
    }
    if (err instanceof HttpRequestError) {
      res.status(err.statusCode).json({ ok: false, code: err.code, error: err.message });
      return;
    }
    if (typeof err === 'object' && err !== null && (err as { type?: string }).type === 'entity.parse.failed') {
      res.status(400).json({ ok: false, code: 'INVALID_JSON', error: 'Malformed JSON request body' });
      return;
    }
    console.error('[http] Unhandled server error:', err);
    res.status(500).json({ ok: false, code: 'INTERNAL_ERROR', error: 'Internal server error' });
  });

  return { app, httpServer, io, service };
}

const isDirectRun =
  process.argv[1]?.endsWith('/src/index.ts') ||
  process.argv[1]?.endsWith('/dist/index.js') ||
  process.argv[1]?.endsWith('/src/index.js');

if (isDirectRun && process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT || 3001);
  createLudoServer().then(({ httpServer }) =>
    httpServer.listen(port, '0.0.0.0', () => console.log(`Ludo server listening on ${port}`))
  );
}
