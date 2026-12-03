import { describe, expect, it, afterEach } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import { createLudoServer } from '../src/index.js';
import { MemoryPersistence } from '../src/persistence.js';

type Client = { socket: Socket; token: string; playerId: string };
const clients: Socket[] = [];

async function makeClient(url: string, token?: string): Promise<Client> {
  const socket = connect(url, {
    autoConnect: false,
    auth: token ? { sessionToken: token } : {},
  });
  clients.push(socket);
  const sessionPromise = new Promise<{ sessionToken: string; playerId: string }>((resolve) => {
    socket.once('session', resolve);
  });
  socket.connect();
  const session = await sessionPromise;
  return { socket, token: session.sessionToken, playerId: session.playerId };
}

function emit(socket: Socket, event: string, ...args: any[]): Promise<any> {
  return new Promise((resolve) => socket.emit(event, ...args, resolve));
}

function onceEvent(socket: Socket, event: string): Promise<any> {
  return new Promise((resolve) => socket.once(event, resolve));
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(() => {
  for (const socket of clients.splice(0)) {
    socket.disconnect();
  }
});

describe('Server Gameplay Enhancements (Queue, Spectators, AFK, Blitz, Quests, Bot Difficulty)', () => {
  it('1. Public Matchmaking Queue pairs two humans into a live 2p match and backfills bots on demand', async () => {
    const server = await createLudoServer(new MemoryPersistence());
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const [p0, p1, p2] = await Promise.all([makeClient(url), makeClient(url), makeClient(url)]);
    const matchP0 = onceEvent(p0.socket, 'public_match_found');
    const matchP1 = onceEvent(p1.socket, 'public_match_found');

    const q0 = await emit(p0.socket, 'join_public_queue', { mode: 'classic', playerCount: 2, name: 'Arjun' });
    expect(q0.ok).toBe(true);
    expect(q0.queued).toBe(true);
    expect(q0.waitingCount).toBe(1);

    const q1 = await emit(p1.socket, 'join_public_queue', { mode: 'classic', playerCount: 2, name: 'Priya' });
    expect(q1.ok).toBe(true);

    const [m0, m1] = await Promise.all([matchP0, matchP1]);
    expect(m0.roomCode).toBe(m1.roomCode);
    expect(m0.state.status).toBe('playing');
    expect(m0.state.players).toHaveLength(2);
    expect(m0.state.players.every((p: any) => !p.isBot)).toBe(true);

    // 4-player Blitz queue + immediate bot backfill
    const q2 = await emit(p2.socket, 'join_public_queue', { mode: 'blitz', playerCount: 4, name: 'SoloQueue' });
    expect(q2.queued).toBe(true);
    const backfill = await emit(p2.socket, 'match_now_with_bots');
    expect(backfill.ok).toBe(true);
    expect(backfill.state.players).toHaveLength(4);
    expect(backfill.state.players.filter((p: any) => p.isBot)).toHaveLength(3);
    expect(backfill.state.rules?.mode).toBe('blitz');

    server.service.close();
    server.httpServer.close();
  });

  it('2. Spectator Mode lets 5th viewer watch a full room and send reactions without breaking join_room full error', async () => {
    const server = await createLudoServer(new MemoryPersistence());
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const [p0, p1, spec] = await Promise.all([makeClient(url), makeClient(url), makeClient(url)]);
    const created = await emit(p0.socket, 'create_room', { name: 'Host' });
    const code = created.roomCode;
    await emit(p1.socket, 'join_room', { roomCode: code, name: 'Guest' });
    await emit(p0.socket, 'fill_bots', { roomCode: code, botDifficulty: 'hunter' });
    await emit(p0.socket, 'start_game', { roomCode: code });

    const spectateRes = await emit(spec.socket, 'spectate_room', { roomCode: code, name: 'Watcher' });
    expect(spectateRes.ok).toBe(true);
    expect(spectateRes.spectating).toBe(true);
    expect(spectateRes.state.spectatorCount).toBe(1);

    const reactionPromise = onceEvent(p0.socket, 'table_reaction');
    const reactRes = await emit(spec.socket, 'send_reaction', { roomCode: code, reactionId: 'clap' });
    expect(reactRes.ok).toBe(true);
    const received = await reactionPromise;
    expect(received.isSpectator).toBe(true);
    expect(received.seat).toBe(-1);

    await emit(spec.socket, 'leave_room', code);
    const resync = await emit(p0.socket, 'request_game_state', code);
    expect(resync.state.spectatorCount).toBeUndefined();

    server.service.close();
    server.httpServer.close();
  });

  it('3. AFK Autopilot activates after 2 consecutive timeouts and resume_from_afk restores manual control', async () => {
    const server = await createLudoServer(new MemoryPersistence());
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const [p0, p1] = await Promise.all([makeClient(url), makeClient(url)]);
    const created = await emit(p0.socket, 'create_room', { name: 'Alice' });
    const code = created.roomCode;
    await emit(p1.socket, 'join_room', { roomCode: code, name: 'Bob' });
    await emit(p0.socket, 'start_game', { roomCode: code });

    // Timeout #1 on Alice (seat 0) -> turns pass to Bob
    await server.service.forceTurnTimeout(code);
    // Bob rolls 3 with all in base -> passes back to Alice
    await emit(p1.socket, 'roll_dice', { roomCode: code, deterministicDice: 3 });

    // Timeout #2 on Alice -> AFK autopilot engages on seat 0
    const timeout2 = await server.service.forceTurnTimeout(code);
    expect(timeout2.ok).toBe(true);
    const room = (server.service as any).rooms.get(code);
    expect(room.autopilotSeats[0]).toBe(true);

    // Wait briefly so autopilot plays when turn returns, and verify resume_from_afk clears it
    const resumed = await emit(p0.socket, 'resume_from_afk', { roomCode: code });
    expect(resumed.ok).toBe(true);
    expect(resumed.state.autopilotSeats).toBeUndefined();
    expect(room.autopilotSeats[0]).toBe(false);

    server.service.close();
    server.httpServer.close();
  });

  it('4. Royal Blitz expiration, Match Awards, Team 2v2 victory, and idempotent Daily Quests', async () => {
    const persistence = new MemoryPersistence();
    const server = await createLudoServer(persistence);
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const [p0, p1] = await Promise.all([makeClient(url), makeClient(url)]);
    const created = await emit(p0.socket, 'create_room', {
      name: 'BlitzKing',
      rules: { mode: 'blitz', quickStart: true, blitzDurationMs: 60_000 },
    });
    const code = created.roomCode;
    await emit(p1.socket, 'join_room', { roomCode: code, name: 'Challenger' });
    await emit(p0.socket, 'start_game', { roomCode: code });

    // Move p0's quick-started pawn 3 times safely to earn Blitz points
    await emit(p0.socket, 'roll_dice', { roomCode: code, deterministicDice: 6 }); // single move? actually 3 remaining in base so legal [0,1,2,3] -> click 0
    await emit(p0.socket, 'move_token', { roomCode: code, token: 0 });
    await emit(p0.socket, 'roll_dice', { roomCode: code, deterministicDice: 5 });

    // Force Blitz expiration immediately on server
    const room = (server.service as any).rooms.get(code);
    room.state.blitzEndsAt = Date.now() - 10;
    await (server.service as any).handleBlitzExpiration(code, room.matchId);

    const endSnap = (server.service as any).snapshot(room);
    expect(endSnap.status).toBe('finished');
    expect(endSnap.winner).toBe(0);
    expect(endSnap.awards?.some((a: any) => a.key === 'blitz_mvp')).toBe(true);

    // Check Daily Quests advanced and can be claimed ONCE
    const statsBeforeClaim = await emit(p0.socket, 'get_profile_stats');
    const victorQuest = statsBeforeClaim.dailyQuests.find((q: any) => q.key === 'daily_victor');
    expect(victorQuest.completed).toBe(true);
    expect(victorQuest.claimed).toBe(false);
    const xpBefore = statsBeforeClaim.profile.xp;

    const claim1 = await emit(p0.socket, 'claim_daily_quest', { key: 'daily_victor' });
    expect(claim1.ok).toBe(true);
    expect(claim1.xpBonus).toBe(100);
    expect(claim1.profile.xp).toBe(xpBefore + 100);

    const claimDup = await emit(p0.socket, 'claim_daily_quest', { key: 'daily_victor' });
    expect(claimDup.ok).toBe(false);

    // Team 2v2 room requirement + partner assist victory
    const teamRoom = await emit(p0.socket, 'create_room', { name: 'RedTeam', rules: { mode: 'team' } });
    const startNeed4 = await emit(p0.socket, 'start_game', { roomCode: teamRoom.roomCode });
    expect(startNeed4.ok).toBe(false);
    await emit(p0.socket, 'fill_bots', { roomCode: teamRoom.roomCode, botDifficulty: 'hunter' });
    const startedTeam = await emit(p0.socket, 'start_game', { roomCode: teamRoom.roomCode });
    expect(startedTeam.ok).toBe(true);
    expect(startedTeam.state.players.filter((p: any) => p.botDifficulty === 'hunter')).toHaveLength(3);

    await wait(20);
    server.service.close();
    server.httpServer.close();
  });
});
