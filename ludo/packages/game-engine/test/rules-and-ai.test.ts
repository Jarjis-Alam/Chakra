import { describe, it, expect } from 'vitest';
import {
  chooseBotMove,
  initialState,
  legalTokens,
  moveToken,
  normalizeRules,
  previewTokenDestination,
  roll,
  startGame,
  type Player,
} from '../src/index';

const makePlayers = (count = 2): Player[] =>
  Array.from({ length: count }, (_, seat) => ({
    id: `p${seat}`,
    name: seat === 0 ? 'Human' : `Bot ${seat}`,
    color: ['red', 'green', 'yellow', 'blue'][seat],
    seat: seat as 0 | 1 | 2 | 3,
    isBot: seat > 0,
  }));

describe('house rules and AI bot engine helpers', () => {
  it('defaults normalizeRules to classic settings', () => {
    expect(normalizeRules()).toEqual({
      quickStart: false,
      strictThreeSixes: true,
      captureToEnterHome: false,
    });
  });

  it('quickStart deploys 1 pawn onto the start square when the match begins', () => {
    const s = startGame(initialState(makePlayers(2), 0, 30_000, { quickStart: true }));
    expect(s.tokens[0][0]).toEqual({ kind: 'path', progress: 0 });
    expect(s.tokens[0].slice(1)).toEqual([{ kind: 'base' }, { kind: 'base' }, { kind: 'base' }]);
    expect(s.tokens[1][0]).toEqual({ kind: 'path', progress: 0 });
    expect(legalTokens(s, 0, 3)).toEqual([0]);
  });

  it('strictThreeSixes: false lets a player continue after rolling three sixes', () => {
    let s = startGame(initialState(makePlayers(2), 0, 30_000, { strictThreeSixes: false }));
    s = moveToken(roll(s, 0, 6), 0, 0, 6).state;
    s = moveToken(roll(s, 0, 6), 0, 1, 6).state;
    s = roll(s, 0, 6);
    expect(s.currentPlayer).toBe(0);
    expect(s.dice).toBe(6);
    expect(s.consecutiveSixes).toBe(3);
  });

  it('captureToEnterHome requires capturing before entering the home lane', () => {
    let s = startGame(initialState(makePlayers(2), 0, 30_000, { captureToEnterHome: true }));
    s = {
      ...s,
      tokens: [
        [
          { kind: 'path', progress: 49 },
          { kind: 'path', progress: 26 },
          { kind: 'base' },
          { kind: 'base' },
        ],
        [
          { kind: 'path', progress: 14 }, // abs cell 27 -> red progress 27
          { kind: 'base' },
          { kind: 'base' },
          { kind: 'base' },
        ],
        [],
        [],
      ],
    };

    // Token 0 at progress 49 cannot enter home stretch with dice 2 without a prior capture.
    expect(legalTokens(s, 0, 2)).toEqual([1]);

    // Token 1 captures opponent at progress 27 -> unlocks home stretch for seat 0.
    const capRes = moveToken({ ...s, dice: 1 }, 0, 1, 1);
    expect(capRes.captured).toBe(true);
    expect(capRes.state.capturedSeats?.[0]).toBe(true);
    expect(legalTokens(capRes.state, 0, 2)).toEqual([0, 1]);
  });

  it('previewTokenDestination computes exact next token position', () => {
    expect(previewTokenDestination({ kind: 'base' }, 5)).toBeNull();
    expect(previewTokenDestination({ kind: 'base' }, 6)).toEqual({ kind: 'path', progress: 0 });
    expect(previewTokenDestination({ kind: 'path', progress: 49 }, 3)).toEqual({ kind: 'home', progress: 2 });
    expect(previewTokenDestination({ kind: 'home', progress: 5 }, 2)).toBeNull();
    expect(previewTokenDestination({ kind: 'home', progress: 5 }, 1)).toEqual({ kind: 'home', progress: 6 });
  });

  it('chooseBotMove prioritizes finishing goal and captures cleanly', () => {
    const base = startGame(initialState(makePlayers(2)));

    // 1. Finishing goal vs regular path advance
    const goalState = {
      ...base,
      currentPlayer: 1 as const,
      dice: 2,
      tokens: [
        [{ kind: 'path', progress: 12 }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
        [
          { kind: 'path', progress: 15 },
          { kind: 'home', progress: 4 }, // +2 finishes to goal (progress 6)
          { kind: 'base' },
          { kind: 'base' },
        ],
        [],
        [],
      ],
    };
    expect(chooseBotMove(goalState, 1, 2)).toBe(1);

    // 2. Capture opponent vs regular advance
    const captureState = {
      ...base,
      currentPlayer: 1 as const,
      dice: 3,
      tokens: [
        [{ kind: 'path', progress: 29 }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }], // abs 29
        [
          { kind: 'path', progress: 13 }, // abs (13 + 13) = 26 -> +3 = 29 (captures red!)
          { kind: 'path', progress: 2 },
          { kind: 'base' },
          { kind: 'base' },
        ],
        [],
        [],
      ],
    };
    expect(chooseBotMove(captureState, 1, 3)).toBe(0);
  });
});
