import { describe, expect, it, afterEach } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import { createLudoServer } from '../src/index.js';

const clients: Socket[] = [];

async function client(url: string) {
  const socket = connect(url, { autoConnect: false });
  clients.push(socket);
  const session = new Promise<{ sessionToken: string; playerId: string }>((resolve) => {
    socket.once('session', resolve);
  });
  socket.connect();
  return { socket, ...(await session) };
}

function ask<T = any>(socket: Socket, event: string, ...args: unknown[]): Promise<T> {
  return new Promise<T>((resolve) => socket.emit(event, ...args, resolve));
}

async function startServer() {
  const server = await createLudoServer();
  await new Promise<void>((resolve) => server.httpServer.listen(0, resolve));
  const url = `http://127.0.0.1:${(server.httpServer.address() as any).port}`;
  return { server, url };
}

/** Creates a room with `count` seated, connected players and the match started. */
async function startedMatch(url: string, count: number) {
  const seats = await Promise.all(Array.from({ length: count }, () => client(url)));
  const room = await ask<any>(seats[0].socket, 'create_room', { name: 'Host' });
  for (let i = 1; i < count; i += 1) {
    await ask(seats[i].socket, 'join_room', { roomCode: room.roomCode, name: `P${i}` });
  }
  const started = await ask<any>(seats[0].socket, 'start_game', room.roomCode);
  expect(started.ok).toBe(true);
  expect(started.state.currentPlayer).toBe(0);
  return { seats, roomCode: room.roomCode as string };
}

async function snapshotFrom(socket: Socket, roomCode: string) {
  const result = await ask<any>(socket, 'request_game_state', roomCode);
  expect(result.ok).toBe(true);
  return result.state;
}

afterEach(() => {
  for (const socket of clients.splice(0)) socket.disconnect();
});

describe('a player leaving a live match', () => {
  it('closes the vacant seat instead of giving it a turn clock every rotation', async () => {
    const { server, url } = await startServer();
    const { seats, roomCode } = await startedMatch(url, 3);

    await ask(seats[2].socket, 'leave_room', roomCode);
    const afterLeave = await snapshotFrom(seats[1].socket, roomCode);

    expect(afterLeave.status).toBe('playing');
    expect(afterLeave.players.map((player: any) => player.seat)).toEqual([0, 1]);
    expect(afterLeave.tokens[2]).toEqual([]);
    expect(afterLeave.currentPlayer).toBe(0);

    // The rotation is 0 -> 1 -> 0; seat 2 never comes back around.
    const roll0 = await ask<any>(seats[0].socket, 'roll_dice', { roomCode, deterministicDice: 3 });
    expect(roll0.state.currentPlayer).toBe(1);
    const roll1 = await ask<any>(seats[1].socket, 'roll_dice', { roomCode, deterministicDice: 2 });
    expect(roll1.state.currentPlayer).toBe(0);

    server.httpServer.close();
  });

  it('hands the turn on immediately when the current player leaves', async () => {
    const { server, url } = await startServer();
    const { seats, roomCode } = await startedMatch(url, 3);

    await ask(seats[0].socket, 'leave_room', roomCode);
    const afterLeave = await snapshotFrom(seats[1].socket, roomCode);

    expect(afterLeave.status).toBe('playing');
    expect(afterLeave.players.map((player: any) => player.seat)).toEqual([1, 2]);
    expect(afterLeave.tokens[0]).toEqual([]);
    expect(afterLeave.currentPlayer).toBe(1);
    expect(afterLeave.turnExpiresAt).toBeGreaterThan(afterLeave.serverNow);
    expect(afterLeave.turnExpiresAt - afterLeave.serverNow).toBeLessThanOrEqual(
      afterLeave.turnDurationMs + 1000
    );

    // The next seat can act without waiting for the departed player's clock.
    const roll = await ask<any>(seats[1].socket, 'roll_dice', { roomCode, deterministicDice: 2 });
    expect(roll.ok).toBe(true);
    expect(roll.state.currentPlayer).toBe(2);

    server.httpServer.close();
  });

  it('ends the match in favour of the remaining player when their opponent leaves', async () => {
    const { server, url } = await startServer();
    const { seats, roomCode } = await startedMatch(url, 2);

    await ask(seats[0].socket, 'leave_room', roomCode);
    const afterLeave = await snapshotFrom(seats[1].socket, roomCode);

    expect(afterLeave.status).toBe('finished');
    expect(afterLeave.winner).toBe(1);
    expect(afterLeave.rankings).toEqual([1]);
    expect(afterLeave.turnExpiresAt).toBeNull();
    expect(afterLeave.players).toHaveLength(1);
    expect(afterLeave.tokens[0]).toEqual([]);

    server.httpServer.close();
  });
});
