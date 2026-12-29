import { describe, expect, it } from 'vitest';
import {
  absoluteCell,
  COLORS,
  effectiveActionSeat,
  initialState,
  legalTokens,
  maxPathProgressFor,
  moveToken,
  pathLengthFor,
  roll,
  safeCellsFor,
  startGame,
  startOffsetFor,
  teamOf,
  type Player,
  type PlayerIndex,
} from '../src/index';

const makePlayers = (count: number): Player[] =>
  Array.from({ length: count }, (_, seat) => ({
    id: `p${seat}`,
    name: `Player ${seat + 1}`,
    color: COLORS[seat],
    seat: seat as PlayerIndex,
  }));

describe('6-player and 8-player board support', () => {
  it('uses 78 track cells and maxPathProgress=76 on a 6-player board', () => {
    expect(pathLengthFor(6)).toBe(78);
    expect(maxPathProgressFor(6)).toBe(76);
    expect(startOffsetFor(5)).toBe(65);
    expect(safeCellsFor(6)).toEqual(new Set([0, 8, 13, 21, 26, 34, 39, 47, 52, 60, 65, 73]));
  });

  it('uses 104 track cells and maxPathProgress=102 on an 8-player board', () => {
    expect(pathLengthFor(8)).toBe(104);
    expect(maxPathProgressFor(8)).toBe(102);
    expect(startOffsetFor(7)).toBe(91);
    expect(safeCellsFor(8)).toEqual(
      new Set([0, 8, 13, 21, 26, 34, 39, 47, 52, 60, 65, 73, 78, 86, 91, 99])
    );
  });

  it('supports captures across wrap-around tracks on 6P and 8P boards', () => {
    const players6 = makePlayers(6);
    let s = startGame(initialState(players6, 0, undefined, { boardSize: 6 }));
    // Seat 5 starts at abs 65; progress 14 => (65 + 14) % 78 = abs 1.
    // Seat 0 starts at abs 0; rolling 1 lands at abs 1 and captures seat 5.
    s = {
      ...s,
      tokens: s.tokens.map((ts, seat) => {
        if (seat === 0) return [{ kind: 'path', progress: 0 }, ...ts.slice(1)];
        if (seat === 5) return [{ kind: 'path', progress: 14 }, ...ts.slice(1)];
        return ts;
      }),
    };
    const out = moveToken(roll(s, 0, 1), 0, 0, 1);
    expect(out.captured).toBe(true);
    expect(out.state.tokens[5][0]).toEqual({ kind: 'base' });
    expect(out.state.currentPlayer).toBe(0);

    const players8 = makePlayers(8);
    let s8 = startGame(initialState(players8, 0, undefined, { boardSize: 8 }));
    expect(absoluteCell(7, 15, 8)).toBe(2);
    s8 = {
      ...s8,
      tokens: s8.tokens.map((ts, seat) => {
        if (seat === 0) return [{ kind: 'path', progress: 1 }, ...ts.slice(1)];
        if (seat === 7) return [{ kind: 'path', progress: 15 }, ...ts.slice(1)];
        return ts;
      }),
    };
    const out8 = moveToken(roll(s8, 0, 1), 0, 0, 1);
    expect(out8.captured).toBe(true);
    expect(out8.state.tokens[7][0]).toEqual({ kind: 'base' });
  });

  it('requires exact Top 3 podium finishes before ending a 6P or 8P FFA match', () => {
    const players6 = makePlayers(6);
    let s = startGame(initialState(players6, 0, undefined, { boardSize: 6 }));
    s = {
      ...s,
      tokens: s.tokens.map((ts, seat) => {
        if (seat === 0 || seat === 1 || seat === 2) {
          return [
            { kind: 'home', progress: 6 },
            { kind: 'home', progress: 6 },
            { kind: 'home', progress: 6 },
            { kind: 'home', progress: 5 },
          ];
        }
        return seat < 6 ? [{ kind: 'path', progress: 10 }, ...ts.slice(1)] : ts;
      }),
    };

    const fin1 = moveToken(roll(s, 0, 1), 0, 3, 1);
    expect(fin1.rank).toBe(1);
    expect(fin1.state.status).toBe('playing');

    const fin2 = moveToken(roll(fin1.state, 1, 1), 1, 3, 1);
    expect(fin2.rank).toBe(2);
    expect(fin2.state.status).toBe('playing');

    const fin3 = moveToken(roll(fin2.state, 2, 1), 2, 3, 1);
    expect(fin3.rank).toBe(3);
    expect(fin3.winner).toBe(true);
    expect(fin3.state.status).toBe('finished');
    expect(fin3.state.rankings).toEqual([0, 1, 2]);
  });

  it('supports 3v3 (6P) and 4v4 (8P) team modes with clockwise unfinished teammate assist', () => {
    const players6 = makePlayers(6);
    let s = startGame(initialState(players6, 0, undefined, { boardSize: 6, mode: 'team' }));
    expect(teamOf(0)).toBe(0);
    expect(teamOf(2)).toBe(0);
    expect(teamOf(4)).toBe(0);
    expect(teamOf(1)).toBe(1);

    // Seat 0 already finished all 4 tokens; seat 2 has tokens in play.
    s = {
      ...s,
      tokens: s.tokens.map((ts, seat) =>
        seat === 0
          ? Array(4).fill({ kind: 'home', progress: 6 })
          : seat === 2
            ? [{ kind: 'path', progress: 10 }, ...ts.slice(1)]
            : ts
      ),
    };

    // Seat 0 acts for clockwise unfinished teammate Seat 2!
    expect(effectiveActionSeat(s, 0)).toBe(2);
    expect(legalTokens(s, 0, 3)).toEqual([0]);

    const assisted = moveToken(roll(s, 0, 3), 0, 0, 3);
    expect(assisted.state.tokens[2][0]).toEqual({ kind: 'path', progress: 13 });
    expect(assisted.state.status).toBe('playing');

    // Verify 4v4 finishes when all 4 even-seat teammates finish
    const players8 = makePlayers(8);
    let s8 = startGame(initialState(players8, 0, undefined, { boardSize: 8, mode: 'team' }));
    s8 = {
      ...s8,
      rankings: [0, 2, 4],
      tokens: s8.tokens.map((ts, seat) => {
        if (seat === 0 || seat === 2 || seat === 4) return Array(4).fill({ kind: 'home', progress: 6 });
        if (seat === 6) {
          return [
            { kind: 'home', progress: 6 },
            { kind: 'home', progress: 6 },
            { kind: 'home', progress: 6 },
            { kind: 'home', progress: 5 },
          ];
        }
        return ts;
      }),
    };
    const teamWin = moveToken(roll({ ...s8, currentPlayer: 6 }, 6, 1), 6, 3, 1);
    expect(teamWin.winner).toBe(true);
    expect(teamWin.state.status).toBe('finished');
    expect(teamWin.state.winningTeam).toBe(0);
    expect(teamWin.state.winner).toBe(0);
  });
});
