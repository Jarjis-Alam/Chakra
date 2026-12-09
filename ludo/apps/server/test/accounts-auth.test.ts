import { afterEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import { SignJWT } from 'jose';
import { Pool } from 'pg';
import type { AddressInfo } from 'node:net';
import { createLudoServer, type LudoServer } from '../src/index.js';
import { MemoryPersistence, PostgresPersistence } from '../src/persistence.js';
import { AuthVerificationError, createSupabaseTokenVerifier } from '../src/auth.js';

const TEST_JWT_SECRET = 'chakra-test-supabase-jwt-secret-minimum-32-chars-ok';
const DB_URL = process.env.DATABASE_URL || 'postgresql:///ludo_db';

type SocketClient = {
  socket: Socket;
  session: any;
};

const activeSockets: Socket[] = [];
const activeServers: LudoServer[] = [];

async function signTestGoogleJwt(opts: {
  sub: string;
  email: string;
  name?: string;
  googleSub?: string;
  expiresInSeconds?: number;
  secret?: string;
}) {
  const secretBytes = new TextEncoder().encode(opts.secret ?? TEST_JWT_SECRET);
  const now = Math.floor(Date.now() / 1000);
  const exp = now + (opts.expiresInSeconds ?? 3600);
  return new SignJWT({
    aud: 'authenticated',
    role: 'authenticated',
    email: opts.email,
    user_metadata: {
      full_name: opts.name ?? 'Chakra Player',
      provider_id: opts.googleSub ?? `google-sub-${opts.sub}`,
      avatar_url: 'https://example.com/avatar.png',
    },
  })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(opts.sub)
    .setIssuedAt(now - 60)
    .setExpirationTime(exp)
    .sign(secretBytes);
}

async function startTestServer(persistence = new MemoryPersistence(), botDelayMs = 25) {
  process.env.SUPABASE_JWT_SECRET = TEST_JWT_SECRET;
  const server = await createLudoServer(persistence, {
    botDelayMs,
    sessionGraceMs: 4000,
    verifyAccessToken: createSupabaseTokenVerifier(),
  });
  await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
  activeServers.push(server);
  const port = (server.httpServer.address() as AddressInfo).port;
  return { server, url: `http://127.0.0.1:${port}` };
}

async function connectSocket(
  url: string,
  auth?: { sessionToken?: string; accessToken?: string }
): Promise<SocketClient & { authErrors: Array<{ code: string; message: string }> }> {
  const socket = connect(url, {
    autoConnect: false,
    auth: auth || {},
  });
  activeSockets.push(socket);
  const authErrors: Array<{ code: string; message: string }> = [];
  socket.on('auth_error', (err) => authErrors.push(err));
  const sessionPromise = new Promise<any>((resolve) => {
    socket.once('session', resolve);
  });
  socket.connect();
  const session = await sessionPromise;
  return { socket, session, authErrors };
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
  delete process.env.SUPABASE_JWT_SECRET;
});

describe('CHAKRA Accounts, Google OAuth, Linking & Recovery', () => {
  it('verifies Supabase JWTs cryptographically and rejects expired/invalid tokens on REST and Socket.IO', async () => {
    const persistence = new MemoryPersistence();
    const { url } = await startTestServer(persistence);

    const verifier = createSupabaseTokenVerifier();
    const validToken = await signTestGoogleJwt({
      sub: '00000000-0000-4000-8000-000000000101',
      email: 'arjun@example.com',
      name: 'Arjun',
    });
    const verified = await verifier(validToken);
    expect(verified.authUserId).toBe('00000000-0000-4000-8000-000000000101');
    expect(verified.email).toBe('arjun@example.com');

    const expiredToken = await signTestGoogleJwt({
      sub: '00000000-0000-4000-8000-000000000101',
      email: 'arjun@example.com',
      expiresInSeconds: -120,
    });
    await expect(verifier(expiredToken)).rejects.toMatchObject({
      code: 'SESSION_EXPIRED',
    } satisfies Partial<AuthVerificationError>);

    const tamperedToken = await signTestGoogleJwt({
      sub: '00000000-0000-4000-8000-000000000101',
      email: 'arjun@example.com',
      secret: 'wrong-secret-012345678901234567890123456789',
    });
    await expect(verifier(tamperedToken)).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    } satisfies Partial<AuthVerificationError>);

    // REST unauthorized & expired checks
    const unauthRes = await fetch(`${url}/api/auth/me`);
    expect(unauthRes.status).toBe(401);

    const expiredRes = await fetch(`${url}/api/auth/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    expect(expiredRes.status).toBe(401);
    const expiredBody = await expiredRes.json();
    expect(expiredBody.code).toBe('SESSION_EXPIRED');

    // Socket handshake with expired token emits auth_error while keeping guest session usable
    const c = await connectSocket(url, { accessToken: expiredToken });
    expect(c.session.accountType).toBe('guest');
    expect(c.authErrors.length).toBe(1);
    expect(c.authErrors[0].code).toBe('SESSION_EXPIRED');
  });

  it('allows full guest play without login and links guest progress to a new Google account without duplication', async () => {
    const persistence = new MemoryPersistence();
    const { url } = await startTestServer(persistence);

    // 1. Play & win/capture as Guest
    const g1 = await connectSocket(url);
    expect(g1.session.accountType).toBe('guest');
    await emitAck(g1.socket, 'update_profile', { name: 'RajaGuest', avatarId: 'warrior' });

    const createRes = await emitAck(g1.socket, 'create_room', { name: 'RajaGuest', avatarId: 'warrior' });
    expect(createRes.ok).toBe(true);
    const roomCode = createRes.roomCode;

    // 2nd guest joins & leaves during match to award guest 1 a server-authoritative victory
    const g2 = await connectSocket(url);
    const joinRes = await emitAck(g2.socket, 'join_room', { roomCode, name: 'BotChallenger' });
    expect(joinRes.ok).toBe(true);
    const startRes = await emitAck(g1.socket, 'start_game', { roomCode });
    expect(startRes.ok).toBe(true);

    await emitAck(g2.socket, 'leave_room', roomCode);

    const guestBundle = await emitAck(g1.socket, 'get_profile_stats');
    expect(guestBundle.ok).toBe(true);
    expect(guestBundle.profile.username).toBe('RajaGuest');
    expect(guestBundle.profile.avatarId).toBe('warrior');
    expect(guestBundle.profile.totalGames).toBe(1);
    expect(guestBundle.profile.wins).toBe(1);
    expect(guestBundle.profile.xp).toBeGreaterThanOrEqual(150);
    expect(guestBundle.achievements.some((a: any) => a.key === 'first_win')).toBe(true);
    expect(guestBundle.matchHistory.length).toBe(1);

    // 2. Guest now signs in with a brand-new Google account
    const googleId = '00000000-0000-4000-8000-000000000202';
    const googleToken = await signTestGoogleJwt({
      sub: googleId,
      email: 'raja.vikram@example.com',
      name: 'Google Display',
    });

    const linkRes = await emitAck(g1.socket, 'auth_sync', { accessToken: googleToken });
    expect(linkRes.ok).toBe(true);
    expect(linkRes.status).toBe('linked_new');
    expect(linkRes.profile.id).toBe(googleId);
    expect(linkRes.profile.accountType).toBe('google');
    // Custom guest username and avatar preserved cleanly!
    expect(linkRes.profile.username).toBe('RajaGuest');
    expect(linkRes.profile.avatarId).toBe('warrior');
    expect(linkRes.profile.wins).toBe(1);
    expect(linkRes.profile.totalGames).toBe(1);
    expect(linkRes.profile.xp).toBe(guestBundle.profile.xp);
    expect(linkRes.achievements.some((a: any) => a.key === 'first_win')).toBe(true);
    expect(linkRes.matchHistory.length).toBe(1);

    // Calling auth_sync again (refresh / second sync) signs into existing profile without creating duplicates
    const secondSync = await emitAck(g1.socket, 'auth_sync', { accessToken: googleToken });
    expect(secondSync.ok).toBe(true);
    expect(secondSync.status).toBe('signed_in');
    expect(secondSync.profile.xp).toBe(guestBundle.profile.xp);
    expect(secondSync.profile.wins).toBe(1);
  });

  it('prevents silently overwriting an existing Google account on conflict and supports merge_guest vs use_account', async () => {
    const persistence = new MemoryPersistence();
    const { url } = await startTestServer(persistence);

    const googleId = '00000000-0000-4000-8000-000000000303';
    const googleToken = await signTestGoogleJwt({
      sub: googleId,
      email: 'meera@example.com',
      name: 'MeeraQueen',
    });

    // Establish existing Google account with 200 XP and 1 win
    await persistence.ensureProfile({
      id: googleId,
      username: 'MeeraQueen',
      avatarId: 'mystic',
      accountType: 'google',
      authUserId: googleId,
      email: 'meera@example.com',
    });
    await persistence.recordMatchOutcome({
      matchId: 'match-existing-google-1',
      roomCode: 'M11111',
      winnerPlayerId: googleId,
      winnerSeat: 0,
      rankings: [0, 1],
      totalTurns: 20,
      totalCaptures: 1,
      durationSeconds: 120,
      participants: [
        { playerId: googleId, seat: 0, username: 'MeeraQueen', color: 'red', isBot: false, isWinner: true, rank: 1, captures: 1, xpEarned: 170 },
        { playerId: 'bot-1', seat: 1, username: 'Bot', color: 'green', isBot: true, isWinner: false, rank: 2, captures: 0, xpEarned: 0 },
      ],
    });
    const initialGoogleProfile = (await persistence.getProfile(googleId))!;
    const initialXp = initialGoogleProfile.xp;

    // Guest A plays offline and earns 1 match loss / XP
    const guestClient = await connectSocket(url);
    await persistence.recordMatchOutcome({
      matchId: 'match-guest-conflict-1',
      roomCode: 'G22222',
      winnerPlayerId: undefined,
      winnerSeat: 1,
      rankings: [1, 0],
      totalTurns: 18,
      totalCaptures: 2,
      durationSeconds: 95,
      participants: [
        { playerId: guestClient.session.playerId, seat: 0, username: 'GuestWarrior', color: 'red', isBot: false, isWinner: false, rank: 2, captures: 2, xpEarned: 130 },
        { playerId: 'bot-2', seat: 1, username: 'Bot', color: 'green', isBot: true, isWinner: false, rank: 1, captures: 0, xpEarned: 0 },
      ],
    });

    // Auto sign-in detects conflict instead of overwriting either account!
    const conflictRes = await emitAck(guestClient.socket, 'auth_sync', { accessToken: googleToken });
    expect(conflictRes.ok).toBe(true);
    expect(conflictRes.status).toBe('conflict');
    expect(conflictRes.requiresDecision).toBe(true);
    expect(conflictRes.profile.id).toBe(googleId);
    expect(conflictRes.guestProfile.id).toBe(guestClient.session.playerId);

    // Existing Google profile remains completely unmodified while awaiting user decision
    const untouchedRes = await fetch(`${url}/api/auth/me`, {
      headers: { Authorization: `Bearer ${googleToken}` },
    });
    const untouchedBody = await untouchedRes.json();
    expect(untouchedBody.profile.xp).toBe(initialXp);
    expect(untouchedBody.profile.totalGames).toBe(1);

    // Another browser Guest with progress chooses 'use_account' (discard/ignore guest merge)
    const guestClient2 = await connectSocket(url);
    await persistence.recordMatchOutcome({
      matchId: 'match-guest-conflict-2',
      roomCode: 'G33333',
      winnerSeat: 1,
      rankings: [1, 0],
      totalTurns: 10,
      totalCaptures: 0,
      durationSeconds: 60,
      participants: [
        { playerId: guestClient2.session.playerId, seat: 0, username: 'TempGuest', color: 'red', isBot: false, isWinner: false, rank: 2, captures: 0, xpEarned: 45 },
        { playerId: 'bot-3', seat: 1, username: 'Bot', color: 'green', isBot: true, isWinner: false, rank: 1, captures: 0, xpEarned: 0 },
      ],
    });
    const useAcctRes = await emitAck(guestClient2.socket, 'resolve_account_link', {
      accessToken: googleToken,
      decision: 'use_account',
    });
    expect(useAcctRes.ok).toBe(true);
    expect(useAcctRes.status).toBe('signed_in');
    expect(useAcctRes.profile.xp).toBe(initialXp);
    expect(useAcctRes.profile.totalGames).toBe(1);

    // Guest A chooses 'merge_guest' -> safely combines stats, captures, XP & match history
    const mergeRes = await emitAck(guestClient.socket, 'resolve_account_link', {
      accessToken: googleToken,
      decision: 'merge_guest',
    });
    expect(mergeRes.ok).toBe(true);
    expect(mergeRes.status).toBe('merged');
    expect(mergeRes.profile.totalGames).toBe(2);
    expect(mergeRes.profile.wins).toBe(1);
    expect(mergeRes.profile.captures).toBe(3);
    expect(mergeRes.profile.xp).toBeGreaterThanOrEqual(initialXp + 130);
    expect(mergeRes.matchHistory.length).toBe(2);

    // Replay protection: repeating merge for the already-merged guest ID must NOT double-count!
    const repeatMerge = await persistence.linkGuestToGoogleAccount({
      guestPlayerId: guestClient.session.playerId,
      authUserId: googleId,
      decision: 'merge_guest',
    });
    expect(repeatMerge.profile.totalGames).toBe(2);
    expect(repeatMerge.profile.xp).toBe(mergeRes.profile.xp);
  });

  it('recovers authoritative match state across disconnect, page refresh, and server restart for authenticated and guest accounts', async () => {
    const persistence = new MemoryPersistence();
    const { url: url1, server: server1 } = await startTestServer(persistence, 200);

    const googleToken = await signTestGoogleJwt({
      sub: '00000000-0000-4000-8000-000000000404',
      email: 'vikram@example.com',
      name: 'Vikram',
    });

    const p1 = await connectSocket(url1, { accessToken: googleToken });
    const p2 = await connectSocket(url1);
    const created = await emitAck(p1.socket, 'create_room', { name: 'Vikram', avatarId: 'raja' });
    expect(created.ok).toBe(true);
    const roomCode = created.roomCode;
    await emitAck(p2.socket, 'join_room', { roomCode, name: 'Opponent' });
    const started = await emitAck(p1.socket, 'start_game', { roomCode });
    expect(started.ok).toBe(true);
    const expectedVersion = started.version;

    // Simulate abrupt disconnect + full backend restart sharing the same persistence
    p1.socket.disconnect();
    p2.socket.disconnect();
    server1.io.close();
    await new Promise<void>((resolve) => server1.httpServer.close(() => resolve()));

    const { url: url2 } = await startTestServer(persistence, 200);

    // Player 1 signs in from a brand-new device/tab (no local guest token, ONLY Google JWT!)
    const recoveredClient = await connectSocket(url2, { accessToken: googleToken });
    expect(recoveredClient.session.activeMatch).toBeTruthy();
    expect(recoveredClient.session.activeMatch.roomCode).toBe(roomCode);
    expect(recoveredClient.session.activeMatch.status).toBe('playing');

    const recoveredState = await emitAck(recoveredClient.socket, 'request_game_state', { roomCode });
    expect(recoveredState.ok).toBe(true);
    expect(recoveredState.state.roomCode).toBe(roomCode);
    expect(recoveredState.state.version).toBeGreaterThanOrEqual(expectedVersion);
    expect(recoveredState.state.status).toBe('playing');
    expect(recoveredState.state.turnExpiresAt).toBeTypeOf('number');

    // Unauthorized random user cannot inspect or hijack the active room
    const intruder = await connectSocket(url2);
    const intruderRes = await emitAck(intruder.socket, 'request_game_state', { roomCode });
    expect(intruderRes.ok).toBe(false);
    expect(intruderRes.error).toBe('Not in room');
  });

  it('prevents duplicate match result processing, rejects client-forged XP/wins, and supports secure logout', async () => {
    const persistence = new MemoryPersistence();
    const { url } = await startTestServer(persistence);

    const googleId = '00000000-0000-4000-8000-000000000505';
    const googleToken = await signTestGoogleJwt({
      sub: googleId,
      email: 'security@example.com',
      name: 'SecCheck',
    });

    const client = await connectSocket(url, { accessToken: googleToken });
    expect(client.session.accountType).toBe('google');

    // Duplicate matchId processing only records once
    const outcome = {
      matchId: 'match-idempotent-999',
      roomCode: 'IDEM01',
      winnerPlayerId: googleId,
      winnerSeat: 0,
      rankings: [0, 1],
      totalTurns: 25,
      totalCaptures: 2,
      durationSeconds: 180,
      participants: [
        { playerId: googleId, seat: 0, username: 'SecCheck', color: 'red', isBot: false, isWinner: true, rank: 1, captures: 2, xpEarned: 190 },
        { playerId: 'bot-sec', seat: 1, username: 'Bot', color: 'green', isBot: true, isWinner: false, rank: 2, captures: 0, xpEarned: 0 },
      ],
    };
    await persistence.recordMatchOutcome(outcome);
    await persistence.recordMatchOutcome(outcome);
    const profAfterDup = (await persistence.getProfile(googleId))!;
    expect(profAfterDup.totalGames).toBe(1);
    expect(profAfterDup.wins).toBe(1);
    // 190 base XP + 25 (first_match) + 50 (first_win) = 265 XP (never doubled!)
    expect(profAfterDup.xp).toBe(265);

    // Client cannot directly award XP, wins, level, or spoof playerId via PATCH /api/profile
    for (const forgedBody of [
      { xp: 999999 },
      { wins: 50 },
      { level: 99 },
      { playerId: 'someone-else' },
    ]) {
      const resp = await fetch(`${url}/api/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${googleToken}`,
        },
        body: JSON.stringify(forgedBody),
      });
      expect(resp.status).toBe(403);
    }

    // Valid username/avatar PATCH succeeds cleanly
    const patchOk = await fetch(`${url}/api/profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${googleToken}`,
      },
      body: JSON.stringify({ username: 'MaharaniSec', avatarId: 'rani' }),
    });
    expect(patchOk.status).toBe(200);
    const patchedBody = await patchOk.json();
    expect(patchedBody.profile.username).toBe('MaharaniSec');
    expect(patchedBody.profile.avatarId).toBe('rani');
    expect(patchedBody.profile.xp).toBe(265);

    // Secure logout detaches auth user and rotates socket back to an isolated guest session
    const logoutAck = await emitAck(client.socket, 'auth_logout');
    expect(logoutAck.ok).toBe(true);
    expect(logoutAck.playerId).not.toBe(googleId);
    const postLogoutUpdate = await emitAck(client.socket, 'update_profile', { name: 'AfterLogout' });
    expect(postLogoutUpdate.ok).toBe(true);

    // Google account username was NOT altered by post-logout guest update
    const googleCheck = await persistence.getProfile(googleId);
    expect(googleCheck?.username).toBe('MaharaniSec');
  });

  it('revokes the previous sessionToken on auth_logout, blocks cross-account rebinding, and enforces JWT issuer/alg rules', async () => {
    const persistence = new MemoryPersistence();
    const { url } = await startTestServer(persistence);

    const userA = '00000000-0000-4000-8000-000000000701';
    const userB = '00000000-0000-4000-8000-000000000702';
    const tokenA = await signTestGoogleJwt({ sub: userA, email: 'usera@example.com', name: 'PlayerA' });
    const tokenB = await signTestGoogleJwt({ sub: userB, email: 'userb@example.com', name: 'PlayerB' });

    const clientA = await connectSocket(url, { accessToken: tokenA });
    const tokenASession = String(clientA.session.sessionToken);
    expect(clientA.session.accountType).toBe('google');
    expect(clientA.session.playerId).toBe(userA);

    // Cross-account session binding via HTTP is rejected with 409 ACCOUNT_MISMATCH
    const hijackHttpRes = await fetch(`${url}/api/auth/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenB}`,
      },
      body: JSON.stringify({ sessionToken: tokenASession, decision: 'auto' }),
    });
    expect(hijackHttpRes.status).toBe(409);
    const hijackHttpBody = await hijackHttpRes.json();
    expect(hijackHttpBody.code).toBe('ACCOUNT_MISMATCH');

    // Cross-account session binding via Socket.IO is rejected and leaves session A untouched
    const hijackSockRes = await emitAck(clientA.socket, 'auth_sync', { accessToken: tokenB });
    expect(hijackSockRes.ok).toBe(false);
    expect(hijackSockRes.code).toBe('ACCOUNT_MISMATCH');

    // Logout revokes tokenASession so reconnecting with the old sessionToken cannot recover User A
    const logoutAck = await emitAck(clientA.socket, 'auth_logout');
    expect(logoutAck.ok).toBe(true);
    expect(logoutAck.sessionToken).not.toBe(tokenASession);

    const replayClient = await connectSocket(url, { sessionToken: tokenASession });
    expect(replayClient.session.accountType).toBe('guest');
    expect(replayClient.session.playerId).not.toBe(userA);
    expect(replayClient.session.sessionToken).not.toBe(tokenASession);

    // Algorithm downgrade & wrong-issuer rejection when SUPABASE_URL is set
    const verifier = createSupabaseTokenVerifier();
    const secretBytes = new TextEncoder().encode(TEST_JWT_SECRET);
    const hs384Token = await new SignJWT({ aud: 'authenticated', role: 'authenticated' })
      .setProtectedHeader({ alg: 'HS384', typ: 'JWT' })
      .setSubject(userA)
      .setIssuedAt()
      .setExpirationTime('1h')
      .sign(secretBytes);
    await expect(verifier(hs384Token)).rejects.toMatchObject({ code: 'INVALID_TOKEN' });

    const algNoneToken = `${Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url')}.${Buffer.from(
      JSON.stringify({ sub: userA, aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })
    ).toString('base64url')}.`;
    await expect(verifier(algNoneToken)).rejects.toMatchObject({ code: 'INVALID_TOKEN' });

    process.env.SUPABASE_URL = 'https://example-project.supabase.co';
    try {
      const wrongIssuerJwt = await new SignJWT({ aud: 'authenticated' })
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setSubject(userA)
        .setIssuer('https://evil.example.com/auth/v1')
        .setIssuedAt()
        .setExpirationTime('1h')
        .sign(secretBytes);
      await expect(verifier(wrongIssuerJwt)).rejects.toMatchObject({ code: 'INVALID_TOKEN' });

      const validIssuerJwt = await new SignJWT({ aud: 'authenticated', email: 'issuer@example.com' })
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setSubject(userA)
        .setIssuer('https://example-project.supabase.co/auth/v1')
        .setIssuedAt()
        .setExpirationTime('1h')
        .sign(secretBytes);
      const okUser = await verifier(validIssuerJwt);
      expect(okUser.authUserId).toBe(userA);
    } finally {
      delete process.env.SUPABASE_URL;
    }
  });
});

describe('PostgreSQL Account Linking, Progression & Match History Persistence', () => {
  it('persists profiles, guest->google links, idempotent match outcomes, and room recovery in PostgreSQL', async () => {
    const schema = `acct_test_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const admin = new Pool({ connectionString: DB_URL });
    await admin.query(`CREATE SCHEMA "${schema}"`);
    const pool = new Pool({ connectionString: DB_URL, options: `-c search_path=${schema}` });
    try {
      const pgPersistence = new PostgresPersistence(pool);
      const { url } = await startTestServer(pgPersistence);

      // Guest earns a real match win in Postgres
      const g1 = await connectSocket(url);
      const g2 = await connectSocket(url);
      const created = await emitAck(g1.socket, 'create_room', { name: 'PgGuest', avatarId: 'prince' });
      expect(created.ok).toBe(true);
      await emitAck(g2.socket, 'join_room', { roomCode: created.roomCode, name: 'PgOpponent' });
      await emitAck(g1.socket, 'start_game', { roomCode: created.roomCode });
      await emitAck(g2.socket, 'leave_room', created.roomCode);

      // Link Guest -> Google in Postgres
      const pgGoogleId = '00000000-0000-4000-8000-000000000606';
      const pgGoogleJwt = await signTestGoogleJwt({
        sub: pgGoogleId,
        email: 'pgplayer@example.com',
        name: 'PgGoogle',
      });
      const syncRes = await emitAck(g1.socket, 'auth_sync', { accessToken: pgGoogleJwt });
      expect(syncRes.ok).toBe(true);
      expect(syncRes.status).toBe('linked_new');
      expect(syncRes.profile.id).toBe(pgGoogleId);
      expect(syncRes.profile.wins).toBe(1);
      expect(syncRes.profile.username).toBe('PgGuest');

      // Re-verify persisted directly in PostgreSQL tables
      const profileRow = await pool.query('SELECT id, username, account_type, wins, xp FROM player_profiles WHERE id = $1', [
        pgGoogleId,
      ]);
      expect(profileRow.rows.length).toBe(1);
      expect(profileRow.rows[0].account_type).toBe('google');
      expect(Number(profileRow.rows[0].wins)).toBe(1);
      expect(Number(profileRow.rows[0].xp)).toBeGreaterThanOrEqual(150);

      const achRows = await pool.query('SELECT achievement_key FROM player_achievements WHERE player_id = $1', [pgGoogleId]);
      expect(achRows.rows.some((r) => r.achievement_key === 'first_win')).toBe(true);

      const histRows = await pool.query(
        `SELECT mp.match_id, mr.room_code, mp.is_winner
         FROM match_participants mp
         JOIN match_results mr ON mr.match_id = mp.match_id
         WHERE mp.player_id = $1`,
        [pgGoogleId]
      );
      expect(histRows.rows.length).toBe(1);
      expect(histRows.rows[0].room_code).toBe(created.roomCode);
      expect(histRows.rows[0].is_winner).toBe(true);

      // Duplicate match outcome in Postgres is idempotent
      const dupMatch = {
        matchId: 'pg-dup-match-1',
        roomCode: 'PGDUP1',
        winnerPlayerId: pgGoogleId,
        winnerSeat: 0,
        rankings: [0, 1],
        totalTurns: 12,
        totalCaptures: 1,
        durationSeconds: 70,
        participants: [
          { playerId: pgGoogleId, seat: 0, username: 'PgGuest', color: 'red', isBot: false, isWinner: true, rank: 1, captures: 1, xpEarned: 170 },
          { playerId: 'bot-pg', seat: 1, username: 'Bot', color: 'green', isBot: true, isWinner: false, rank: 2, captures: 0, xpEarned: 0 },
        ],
      };
      await pgPersistence.recordMatchOutcome(dupMatch);
      await pgPersistence.recordMatchOutcome(dupMatch);
      const afterDup = (await pgPersistence.getProfile(pgGoogleId))!;
      expect(afterDup.totalGames).toBe(2);
      expect(afterDup.wins).toBe(2);

      // Conflict detection + merge_guest in Postgres
      const gConflict = await connectSocket(url);
      await pgPersistence.recordMatchOutcome({
        matchId: 'pg-guest-match-1',
        roomCode: 'PGGST1',
        winnerSeat: 1,
        rankings: [1, 0],
        totalTurns: 10,
        totalCaptures: 3,
        durationSeconds: 50,
        participants: [
          { playerId: gConflict.session.playerId, seat: 0, username: 'GuestPG2', color: 'red', isBot: false, isWinner: false, rank: 2, captures: 3, xpEarned: 105 },
          { playerId: 'bot-pg2', seat: 1, username: 'Bot', color: 'green', isBot: true, isWinner: false, rank: 1, captures: 0, xpEarned: 0 },
        ],
      });
      const conflictPg = await emitAck(gConflict.socket, 'auth_sync', { accessToken: pgGoogleJwt });
      expect(conflictPg.ok).toBe(true);
      expect(conflictPg.status).toBe('conflict');
      expect(conflictPg.requiresDecision).toBe(true);

      const mergedPg = await emitAck(gConflict.socket, 'resolve_account_link', {
        accessToken: pgGoogleJwt,
        decision: 'merge_guest',
      });
      expect(mergedPg.ok).toBe(true);
      expect(mergedPg.status).toBe('merged');
      expect(mergedPg.profile.totalGames).toBe(3);
      expect(mergedPg.profile.captures).toBeGreaterThanOrEqual(4);
    } finally {
      for (const s of activeSockets.splice(0)) {
        s.disconnect();
      }
      for (const srv of activeServers.splice(0)) {
        srv.service.close();
        srv.io.close();
        await srv.service.flushPersistence();
        await new Promise<void>((resolve) => srv.httpServer.close(() => resolve()));
      }
      await pool.end();
      await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
      await admin.end();
    }
  }, 20000);
});
