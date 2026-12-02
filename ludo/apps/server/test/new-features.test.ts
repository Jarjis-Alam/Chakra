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

describe('Bots, House Rules, Stats, Reactions & Rematch Readiness', () => {
  it('supports lobby add_bot, fill_bots, remove_bot, update_rules, and profile avatar updates', async () => {
    const server = await createLudoServer(new MemoryPersistence(), { botDelayMs: 25 });
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const host = await makeClient(url);
    const profRes = await emit(host.socket, 'update_profile', { name: 'Akbar', avatarId: 'warrior' });
    expect(profRes.ok).toBe(true);
    expect(profRes.profile.avatarId).toBe('warrior');

    const created = await emit(host.socket, 'create_room', { name: 'Akbar', avatarId: 'warrior' });
    expect(created.ok).toBe(true);
    expect(created.state.players[0].avatarId).toBe('warrior');

    const added = await emit(host.socket, 'add_bot', { roomCode: created.roomCode });
    expect(added.ok).toBe(true);
    expect(added.state.players).toHaveLength(2);
    const bot = added.state.players.find((p: any) => p.isBot);
    expect(bot).toBeTruthy();

    const removed = await emit(host.socket, 'remove_bot', { roomCode: created.roomCode, botId: bot.id });
    expect(removed.ok).toBe(true);
    expect(removed.state.players).toHaveLength(1);

    const filled = await emit(host.socket, 'fill_bots', { roomCode: created.roomCode });
    expect(filled.ok).toBe(true);
    expect(filled.state.players).toHaveLength(4);
    expect(filled.state.players.filter((p: any) => p.isBot)).toHaveLength(3);

    const rulesRes = await emit(host.socket, 'update_rules', {
      roomCode: created.roomCode,
      rules: { quickStart: true, strictThreeSixes: false, captureToEnterHome: true },
    });
    expect(rulesRes.ok).toBe(true);
    expect(rulesRes.state.rules).toEqual({
      quickStart: true,
      strictThreeSixes: false,
      captureToEnterHome: true,
    });

    const started = await emit(host.socket, 'start_game', { roomCode: created.roomCode });
    expect(started.ok).toBe(true);
    expect(started.state.tokens[0][0]).toEqual({ kind: 'path', progress: 0 });
    expect(started.state.tokens[1][0]).toEqual({ kind: 'path', progress: 0 });

    server.service.close();
    server.httpServer.close();
  });

  it('creates solo AI match and automatically executes bot turns when turn reaches AI', async () => {
    const server = await createLudoServer(new MemoryPersistence(), { botDelayMs: 25 });
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const human = await makeClient(url);
    const solo = await emit(human.socket, 'create_solo_room', {
      name: 'SoloHero',
      avatarId: 'prince',
      botCount: 1,
    });
    expect(solo.ok).toBe(true);
    expect(solo.state.status).toBe('playing');
    expect(solo.state.players).toHaveLength(2);
    expect(solo.state.players[1].isBot).toBe(true);

    // Human rolls non-6 -> passes turn to Bot (seat 1) -> Bot automatically rolls and resolves its turn
    const botRolled = new Promise<any>((resolve) => {
      const handler = (evt: any) => {
        if (evt.seat === 1) {
          human.socket.off('dice_rolled', handler);
          resolve(evt);
        }
      };
      human.socket.on('dice_rolled', handler);
    });
    const rollRes = await emit(human.socket, 'roll_dice', {
      roomCode: solo.roomCode,
      deterministicDice: 3,
      expectedVersion: solo.state.version,
    });
    expect(rollRes.ok).toBe(true);
    expect(rollRes.state.currentPlayer).toBe(1);

    const botDiceEvt = await botRolled;
    expect(botDiceEvt.seat).toBe(1);
    await wait(140);

    const req = await emit(human.socket, 'request_game_state', solo.roomCode);
    expect(req.ok).toBe(true);
    expect(req.state.version).toBeGreaterThan(rollRes.state.version);

    server.service.close();
    server.httpServer.close();
  });

  it('broadcasts table reactions, tracks rematch_ready, and persists leaderboard stats on finish', async () => {
    const persistence = new MemoryPersistence();
    const server = await createLudoServer(persistence);
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const [p0, p1] = await Promise.all([makeClient(url), makeClient(url)]);
    const created = await emit(p0.socket, 'create_room', { name: 'Alice', avatarId: 'rani' });
    const code = created.roomCode;
    await emit(p1.socket, 'join_room', { roomCode: code, name: 'Bob', avatarId: 'scholar' });
    await emit(p0.socket, 'start_game', { roomCode: code });

    // Reaction broadcast test
    const rxPromise = onceEvent(p1.socket, 'table_reaction');
    const rxAck = await emit(p0.socket, 'send_reaction', { roomCode: code, reactionId: 'nice_roll' });
    expect(rxAck.ok).toBe(true);
    const rx = await rxPromise;
    expect(rx.seat).toBe(0);
    expect(rx.emoji).toBe('🎲');

    // Finish match directly on final step so stats persist
    const room = (server.service as any).rooms.get(code);
    room.state.tokens[0] = [
      { kind: 'home', progress: 6 },
      { kind: 'home', progress: 6 },
      { kind: 'home', progress: 6 },
      { kind: 'home', progress: 5 },
    ];
    const rollWin = await emit(p0.socket, 'roll_dice', {
      roomCode: code,
      deterministicDice: 1,
      expectedVersion: room.state.version,
    });
    expect(rollWin.ok).toBe(true);
    expect(rollWin.state.status).toBe('finished');
    expect(rollWin.state.winner).toBe(0);

    // Persisted stats & REST leaderboard check
    const statsRes = await emit(p0.socket, 'get_profile_stats', {});
    expect(statsRes.ok).toBe(true);
    expect(statsRes.stats.wins).toBe(1);
    expect(statsRes.stats.matchesPlayed).toBe(1);
    expect(statsRes.stats.xp).toBeGreaterThanOrEqual(150);

    const lbRes = await emit(p1.socket, 'get_leaderboard', { limit: 10 });
    expect(lbRes.ok).toBe(true);
    expect(lbRes.entries[0].id).toBe(p0.playerId);

    const httpLb = await fetch(`${url}/api/leaderboard`).then((r) => r.json());
    expect(httpLb.ok).toBe(true);
    expect(httpLb.entries.length).toBeGreaterThanOrEqual(2);

    // Rematch readiness toggle
    const readyRes = await emit(p1.socket, 'rematch_ready', { roomCode: code });
    expect(readyRes.ok).toBe(true);
    expect(readyRes.state.rematchReadyIds).toContain(p1.playerId);

    // Request rematch clears ready ids
    const rematchRes = await emit(p0.socket, 'request_rematch', { roomCode: code });
    expect(rematchRes.ok).toBe(true);
    expect(rematchRes.state.status).toBe('playing');
    expect(rematchRes.state.rematchReadyIds).toEqual([]);

    server.service.close();
    server.httpServer.close();
  });

  it('shortens active turn deadline to <= 5s when the active turn owner disconnects', async () => {
    const server = await createLudoServer(new MemoryPersistence(), { sessionGraceMs: 60_000 });
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const [p0, p1] = await Promise.all([makeClient(url), makeClient(url)]);
    const created = await emit(p0.socket, 'create_room', { name: 'Alice' });
    const code = created.roomCode;
    await emit(p1.socket, 'join_room', { roomCode: code, name: 'Bob' });
    await emit(p0.socket, 'set_turn_duration', { roomCode: code, seconds: 60 });
    await emit(p0.socket, 'start_game', { roomCode: code });

    const dcPromise = onceEvent(p1.socket, 'player_disconnected');
    p0.socket.disconnect();
    const dcSnap = await dcPromise;
    const remainingMs = dcSnap.turnExpiresAt - dcSnap.serverNow;
    expect(remainingMs).toBeLessThanOrEqual(5_500);

    server.service.close();
    server.httpServer.close();
  });
});
