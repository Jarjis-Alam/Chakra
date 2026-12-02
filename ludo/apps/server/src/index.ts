import express, { type Express } from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { createPersistence } from './persistence.js';
import { AuthVerificationError, isSupabaseAuthConfigured } from './auth.js';
import { HttpRequestError, LudoService, type LudoServiceOptions } from './game-server.js';

export function parseOrigin(raw?: string): string | string[] {
  if (!raw) return 'http://localhost:5173';
  if (raw === '*') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'Insecure configuration: CLIENT_ORIGIN="*" is prohibited in production. ' +
        'Set CLIENT_ORIGIN to your exact frontend origin (e.g. CLIENT_ORIGIN=https://your-app.vercel.app).'
      );
    }
    return '*';
  }
  if (raw.includes(',')) {
    return raw.split(',').map((o) => o.trim()).filter(Boolean);
  }
  return raw;
}

export type LudoServer = { app: Express; httpServer: ReturnType<typeof createServer>; io: Server; service: LudoService };

export async function createLudoServer(
  persistence = createPersistence(),
  options?: LudoServiceOptions
): Promise<LudoServer> {
  const app = express();
  const rawOrigin = process.env.CLIENT_ORIGIN;
  const origin = parseOrigin(rawOrigin);
  const invitationOrigin =
    typeof origin === 'string' && origin !== '*'
      ? origin
      : Array.isArray(origin)
      ? origin[0]
      : 'http://localhost:5173';

  app.use(cors({ origin, credentials: true }));
  app.use(express.json({ limit: '64kb' }));
  app.get('/health', (_req, res) =>
    res.json({
      ok: true,
      service: 'ludo-server',
      version: '0.2.0',
      minPlayers: 2,
      maxPlayers: 4,
      supportedFeatures: ['2-4-players', 'dynamic-seat-skipping', 'monotonic-versioning', 'ai-bots', 'house-rules', 'leaderboard'],
      persistence: process.env.DATABASE_URL ? 'postgres' : 'memory-local',
      authConfigured: isSupabaseAuthConfigured(),
    })
  );

  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin, credentials: true },
    transports: ['websocket', 'polling'],
  });
  const service = new LudoService(persistence, {
    invitationOrigin,
    sessionGraceMs: options?.sessionGraceMs,
    botDelayMs: options?.botDelayMs,
    verifyAccessToken: options?.verifyAccessToken,
  });
  await service.init();
  service.bind(io);

  const bearerTokenOf = (req: express.Request): string => {
    const raw = req.headers.authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(raw);
    return match ? match[1].trim() : '';
  };

  const handleAuthHttpError = (res: express.Response, err: unknown) => {
    if (err instanceof AuthVerificationError) {
      const status = err.code === 'AUTH_NOT_CONFIGURED' ? 503 : 401;
      res.status(status).json({ ok: false, code: err.code, error: err.message });
      return;
    }
    if (err instanceof HttpRequestError) {
      res.status(err.statusCode).json({ ok: false, code: err.code, error: err.message });
      return;
    }
    res.status(500).json({ ok: false, error: (err as Error).message || 'Server error' });
  };

  app.get('/api/auth/status', (_req, res) => {
    res.json({
      ok: true,
      authConfigured: isSupabaseAuthConfigured(),
    });
  });

  app.get('/api/auth/me', async (req, res) => {
    try {
      const token = bearerTokenOf(req);
      if (!token) {
        return res.status(401).json({ ok: false, code: 'MISSING_TOKEN', error: 'Missing Bearer access token' });
      }
      const verified = await service.authenticateHttpToken(token);
      const bundle = await service.getHttpProfileBundle(verified);
      res.json({ ok: true, ...bundle });
    } catch (err) {
      handleAuthHttpError(res, err);
    }
  });

  app.post('/api/auth/session', async (req, res) => {
    try {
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
    } catch (err) {
      handleAuthHttpError(res, err);
    }
  });

  app.post('/api/auth/link-resolve', async (req, res) => {
    try {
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
    } catch (err) {
      handleAuthHttpError(res, err);
    }
  });

  app.patch('/api/profile', async (req, res) => {
    try {
      const token = bearerTokenOf(req);
      if (!token) {
        return res.status(401).json({ ok: false, code: 'MISSING_TOKEN', error: 'Authentication required to update profile' });
      }
      const verified = await service.authenticateHttpToken(token);
      const body = typeof req.body === 'object' && req.body !== null ? (req.body as Record<string, unknown>) : {};
      const bundle = await service.updateVerifiedHttpProfile(verified, body);
      res.json({ ok: true, ...bundle });
    } catch (err) {
      handleAuthHttpError(res, err);
    }
  });

  app.get('/api/profile/me/history', async (req, res) => {
    try {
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
    } catch (err) {
      handleAuthHttpError(res, err);
    }
  });

  app.get('/api/leaderboard', async (req, res) => {
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const entries = await service.getLeaderboard(limit);
    res.json({ ok: true, entries });
  });

  app.get('/api/stats/:playerId', async (req, res) => {
    const stats = await service.getPlayerStatsRecord(req.params.playerId);
    res.json({ ok: true, stats });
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
