import { afterEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { AddressInfo } from 'node:net';
import { createLudoServer, parseOrigin, type LudoServer, type LudoServerOptions } from '../src/index.js';
import { MemoryPersistence, type Persistence } from '../src/persistence.js';

const activeSockets: Socket[] = [];
const activeServers: LudoServer[] = [];

async function startServer(persistence: Persistence = new MemoryPersistence(), options?: LudoServerOptions) {
  const server = await createLudoServer(persistence, options);
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  activeServers.push(server);
  const port = (server.httpServer.address() as AddressInfo).port;
  return { server, url: `http://127.0.0.1:${port}` };
}

async function connectClient(url: string, sessionToken?: string) {
  const socket = connect(url, {
    autoConnect: false,
    auth: sessionToken ? { sessionToken } : {},
  });
  activeSockets.push(socket);
  const sessionPromise = new Promise<any>((resolve) => {
    socket.once('session', resolve);
  });
  socket.connect();
  const session = await sessionPromise;
  return { socket, session };
}

function emitAck(socket: Socket, event: string, payload?: unknown): Promise<any> {
  return new Promise((resolve) => {
    socket.emit(event, payload === undefined ? {} : payload, resolve);
  });
}

afterEach(async () => {
  for (const s of activeSockets.splice(0)) {
    s.disconnect();
  }
  for (const srv of activeServers.splice(0)) {
    srv.service.close();
    srv.io.close();
    await srv.service.flushPersistence();
    await new Promise<void>((resolve) => srv.httpServer.close(() => resolve()));
  }
});

describe('CHAKRA Security Headers, Error Handling & CORS', () => {
  it('sets Helmet security headers, hides X-Powered-By, validates input, and hides internal 500 error details', async () => {
    const { url } = await startServer(new MemoryPersistence(), {
      verifyAccessToken: async () => {
        throw new Error('pg: password authentication failed at /srv/app/secret-db.ts:42');
      },
    });

    // Security headers on API response
    const healthRes = await fetch(`${url}/health`);
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('x-powered-by')).toBeNull();
    expect(healthRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(healthRes.headers.get('x-frame-options')).toBe('DENY');
    expect(healthRes.headers.get('referrer-policy')).toBe('no-referrer');
    expect(healthRes.headers.get('content-security-policy')).toContain("default-src 'none'");

    // Unhandled async route error hits global error handler and returns generic message (zero leak!)
    const authFail = await fetch(`${url}/api/auth/me`, {
      headers: { Authorization: 'Bearer trigger-internal-error' },
    });
    expect(authFail.status).toBe(500);
    const authFailBody = await authFail.json();
    expect(authFailBody).toEqual({
      ok: false,
      code: 'INTERNAL_ERROR',
      error: 'Internal server error',
    });

    // Invalid playerId param rejected with 400
    const badId = await fetch(`${url}/api/stats/${encodeURIComponent('bad id!<>')}`);
    expect(badId.status).toBe(400);
    expect((await badId.json()).code).toBe('INVALID_PLAYER_ID');

    // Malformed JSON rejected cleanly without leaking parser stack
    const badJson = await fetch(`${url}/api/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer dummy' },
      body: '{"broken": ',
    });
    expect(badJson.status).toBe(400);
    expect((await badJson.json()).code).toBe('INVALID_JSON');

    // Non-numeric leaderboard limit safely falls back without SQL error
    const lb = await fetch(`${url}/api/leaderboard?limit=notanumber`);
    expect(lb.status).toBe(200);
    expect((await lb.json()).ok).toBe(true);
  });

  it('rejects wildcard and whitespace-padded wildcard origins in production CORS', () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      expect(() => parseOrigin('*')).toThrow(/prohibited in production/);
      expect(() => parseOrigin(' * ')).toThrow(/prohibited in production/);
      expect(() => parseOrigin('https://ok.example.com, *')).toThrow(/wildcard/);
      expect(() => parseOrigin('not-a-valid-url')).toThrow(/Invalid CLIENT_ORIGIN/);
      expect(parseOrigin('https://chakra.vercel.app')).toBe('https://chakra.vercel.app');
      expect(parseOrigin('https://a.example.com, https://b.example.com')).toEqual([
        'https://a.example.com',
        'https://b.example.com',
      ]);
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  it('enforces per-IP HTTP rate limiting on authentication/profile endpoints', async () => {
    const { url } = await startServer(new MemoryPersistence(), { httpAuthRateLimitMax: 3 });

    for (let i = 0; i < 3; i++) {
      const r = await fetch(`${url}/api/auth/me`);
      expect(r.status).toBe(401);
    }

    const blocked = await fetch(`${url}/api/auth/me`);
    expect(blocked.status).toBe(429);
    const body = await blocked.json();
    expect(body.code).toBe('RATE_LIMITED');
  });
});

describe('CHAKRA Socket.IO Abuse Protection & Room Cleanup', () => {
  it('persists failed room join lockouts across socket disconnects/reconnects', async () => {
    const { url } = await startServer(new MemoryPersistence(), {
      maxFailedJoins: 3,
      failedJoinLockMs: 10_000,
    });

    const c1 = await connectClient(url);
    const tok = c1.session.sessionToken;

    for (let i = 0; i < 3; i++) {
      const res = await emitAck(c1.socket, 'join_room', { roomCode: 'ZZZZZZ', name: 'Scanner' });
      expect(res.ok).toBe(false);
    }
    c1.socket.disconnect();

    // Fresh socket from same IP / session cannot bypass failed-join lockout
    const c2 = await connectClient(url, tok);
    const lockedRes = await emitAck(c2.socket, 'join_room', { roomCode: 'YYYYYY', name: 'Scanner' });
    expect(lockedRes.ok).toBe(false);
    expect(lockedRes.error).toContain('Too many failed join attempts');
  });

  it('caps concurrent hosted active rooms per session and cleans up abandoned rooms', async () => {
    const persistence = new MemoryPersistence();
    const { server, url } = await startServer(persistence, {
      maxHostedRoomsPerSession: 2,
      lobbyIdleTtlMs: 50,
      finishedRoomTtlMs: 50,
    });

    const host = await connectClient(url);
    const r1 = await emitAck(host.socket, 'create_room', { name: 'Host1' });
    const r2 = await emitAck(host.socket, 'create_room', { name: 'Host1' });
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);

    // 3rd simultaneous active room from same session is blocked
    const r3 = await emitAck(host.socket, 'create_room', { name: 'Host1' });
    expect(r3.ok).toBe(false);
    expect(r3.error).toContain('Too many active rooms');

    // Leaving room 1 frees capacity
    await emitAck(host.socket, 'leave_room', r1.roomCode);
    const r3Retry = await emitAck(host.socket, 'create_room', { name: 'Host1' });
    expect(r3Retry.ok).toBe(true);

    // Abandoned disconnected lobby room gets swept after idle TTL
    host.socket.disconnect();
    await new Promise((r) => setTimeout(r, 80));
    const roomObj = (server.service as any).rooms.get(r2.roomCode);
    for (const p of roomObj.players.values()) p.connected = false;
    roomObj.lastActivityAt = Date.now() - 1000;

    const cleaned = await server.service.cleanupAbandonedRooms(Date.now());
    expect(cleaned).toBeGreaterThanOrEqual(1);
    expect((server.service as any).rooms.has(r2.roomCode)).toBe(false);
    const persistedAfter = await persistence.loadRooms();
    expect(persistedAfter.some((rm) => rm.code === r2.roomCode)).toBe(false);
  });

  it('rejects excessive Socket.IO connection bursts per IP', async () => {
    const { url } = await startServer(new MemoryPersistence(), {
      maxSocketConnectsPerWindow: 2,
    });

    await connectClient(url);
    await connectClient(url);

    const thirdSocket = connect(url, { autoConnect: false, reconnection: false });
    activeSockets.push(thirdSocket);
    const errMsg = await new Promise<string>((resolve) => {
      thirdSocket.once('connect_error', (err) => resolve(err.message));
      thirdSocket.connect();
    });
    expect(errMsg).toContain('Too many connection attempts');
  });
});
