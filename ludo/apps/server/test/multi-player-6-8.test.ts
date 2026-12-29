import { afterEach, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import { createLudoServer } from '../src/index.js';
import { MemoryPersistence } from '../src/persistence.js';

type Client = { socket: Socket; token: string; playerId: string };
const clients: Socket[] = [];
const cleanups: Array<() => Promise<void>> = [];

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

afterEach(async () => {
  for (const socket of clients.splice(0)) {
    socket.disconnect();
  }
  while (cleanups.length > 0) {
    const fn = cleanups.pop();
    if (fn) await fn();
  }
});

describe('6-player and 8-player multiplayer server support', () => {
  it('creates an 8-player room, accepts 8 joins, rejects the 9th, and supports seat swapping & AI fill', async () => {
    const server = await createLudoServer(new MemoryPersistence(), { botDelayMs: 20 });
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    cleanups.push(async () => {
      await server.io.close();
      server.httpServer.close();
    });
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const host = await makeClient(url);
    const created = await emit(host.socket, 'create_room', {
      name: 'Host8P',
      rules: { boardSize: 8 },
    });
    expect(created.ok).toBe(true);
    expect(created.state.rules.boardSize).toBe(8);
    expect(created.state.tokens).toHaveLength(8);

    // Swap host from seat 0 to seat 6
    const swapped = await emit(host.socket, 'swap_seats', {
      roomCode: created.roomCode,
      fromSeat: 0,
      toSeat: 6,
    });
    expect(swapped.ok).toBe(true);
    expect(swapped.state.players[0].seat).toBe(6);
    expect(swapped.state.players[0].color).toBe('teal');

    // Shrinking boardSize to 6 fails when seat 6 cannot fit -> actually update_rules compacts seats if players.length <= 6
    const shrunk = await emit(host.socket, 'update_rules', {
      roomCode: created.roomCode,
      rules: { boardSize: 6 },
    });
    expect(shrunk.ok).toBe(true);
    expect(shrunk.state.rules.boardSize).toBe(6);
    expect(shrunk.state.players[0].seat).toBe(0);

    // Expand back to 8P and fill remaining 7 seats with AI bots
    const expanded = await emit(host.socket, 'update_rules', {
      roomCode: created.roomCode,
      rules: { boardSize: 8, mode: 'team' },
    });
    expect(expanded.ok).toBe(true);
    const filled = await emit(host.socket, 'fill_bots', {
      roomCode: created.roomCode,
      botDifficulty: 'balanced',
    });
    expect(filled.ok).toBe(true);
    expect(filled.state.players).toHaveLength(8);
    expect(filled.state.players.map((p: any) => p.color)).toEqual([
      'red',
      'green',
      'yellow',
      'blue',
      'purple',
      'orange',
      'teal',
      'pink',
    ]);

    // 9th player cannot join full 8P room
    const ninth = await makeClient(url);
    const rejected = await emit(ninth.socket, 'join_room', {
      roomCode: created.roomCode,
      name: 'NinthPlayer',
    });
    expect(rejected.ok).toBe(false);

    // Start 4v4 Team game cleanly with all 8 players
    const started = await emit(host.socket, 'start_game', { roomCode: created.roomCode });
    expect(started.ok).toBe(true);
    expect(started.state.status).toBe('playing');
    expect(started.state.tokens).toHaveLength(8);
  });

  it('supports 6-player solo vs AI room and 6-player Team 3v3 validation', async () => {
    const server = await createLudoServer(new MemoryPersistence(), { botDelayMs: 25 });
    await new Promise<void>((res) => server.httpServer.listen(0, res));
    cleanups.push(async () => {
      await server.io.close();
      server.httpServer.close();
    });
    const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;

    const soloHost = await makeClient(url);
    const solo = await emit(soloHost.socket, 'create_solo_room', {
      name: 'SoloHex',
      botCount: 5,
      botDifficulty: 'balanced',
      rules: { boardSize: 6 },
    });
    expect(solo.ok).toBe(true);
    expect(solo.state.status).toBe('playing');
    expect(solo.state.players).toHaveLength(6);
    expect(solo.state.rules.boardSize).toBe(6);

    // Team 3v3 lobby rejects start with only 4 players, then accepts 6
    const teamHost = await makeClient(url);
    const lobby = await emit(teamHost.socket, 'create_room', {
      name: 'Team3v3Host',
      rules: { boardSize: 6, mode: 'team' },
    });
    expect(lobby.ok).toBe(true);
    await emit(teamHost.socket, 'add_bot', { roomCode: lobby.roomCode });
    await emit(teamHost.socket, 'add_bot', { roomCode: lobby.roomCode });
    await emit(teamHost.socket, 'add_bot', { roomCode: lobby.roomCode });

    const tooFew = await emit(teamHost.socket, 'start_game', { roomCode: lobby.roomCode });
    expect(tooFew.ok).toBe(false);
    expect(tooFew.error).toContain('6');

    const fillRes = await emit(teamHost.socket, 'fill_bots', { roomCode: lobby.roomCode });
    expect(fillRes.ok).toBe(true);
    expect(fillRes.state.players).toHaveLength(6);

    const startRes = await emit(teamHost.socket, 'start_game', { roomCode: lobby.roomCode });
    expect(startRes.ok).toBe(true);
    expect(startRes.state.status).toBe('playing');
  });
});
