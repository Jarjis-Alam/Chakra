import { describe, it, expect } from 'vitest';
import {
  chooseBotMove,
  effectiveActionSeat,
  finishBlitzGame,
  initialState,
  legalTokens,
  moveToken,
  normalizeRules,
  previewMoveOutcome,
  previewTokenDestination,
  roll,
  shouldTriggerPitySix,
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

  it('supports Team 2v2 peaceful overlap, partner assist after finish, and team victory', () => {
    const fourPlayers = makePlayers(4);
    let s = startGame(initialState(fourPlayers, 0, 30_000, { mode: 'team' }));

    // Teammates seat 0 (Red) and seat 2 (Yellow): Yellow at abs cell 5 (yellow progress 31 => (26+31)%52 = 5)
    s = {
      ...s,
      tokens: [
        [{ kind: 'path', progress: 2 }, { kind: 'home', progress: 6 }, { kind: 'home', progress: 6 }, { kind: 'home', progress: 6 }],
        [{ kind: 'base' }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
        [{ kind: 'path', progress: 31 }, { kind: 'home', progress: 6 }, { kind: 'home', progress: 6 }, { kind: 'home', progress: 6 }],
        [{ kind: 'base' }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
      ],
    };

    // Red rolls 3 and lands on abs cell 5 where teammate Yellow sits -> NO capture!
    const teamOverlap = moveToken({ ...s, dice: 3 }, 0, 0, 3);
    expect(teamOverlap.captured).toBe(false);
    expect(teamOverlap.state.tokens[2][0]).toEqual({ kind: 'path', progress: 31 });

    // Now make Red seat 0 completely finished while partner Yellow seat 2 has 1 pawn at home(5)
    const assistBase = {
      ...s,
      currentPlayer: 0 as const,
      dice: 1,
      rankings: [0 as const],
      tokens: [
        [{ kind: 'home', progress: 6 }, { kind: 'home', progress: 6 }, { kind: 'home', progress: 6 }, { kind: 'home', progress: 6 }],
        [{ kind: 'base' }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
        [{ kind: 'home', progress: 5 }, { kind: 'home', progress: 6 }, { kind: 'home', progress: 6 }, { kind: 'home', progress: 6 }],
        [{ kind: 'base' }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
      ],
    };
    expect(effectiveActionSeat(assistBase, 0)).toBe(2);
    expect(legalTokens(assistBase, 0, 1)).toEqual([0]);
    const finishRes = moveToken(assistBase, 0, 0, 1);
    expect(finishRes.winner).toBe(true);
    expect(finishRes.state.status).toBe('finished');
    expect(finishRes.state.winningTeam).toBe(0);
    expect(finishRes.state.rankings).toEqual([0, 2]);
  });

  it('tracks Royal Blitz points and resolves timer expiration rankings', () => {
    let s = startGame(initialState(makePlayers(2), 0, 30_000, { mode: 'blitz', blitzDurationMs: 120_000 }), 1000);
    expect(s.scores).toEqual([0, 0, 0, 0]);
    expect(s.blitzEndsAt).toBe(121_000);

    // Seat 0 deploys (+2) then advances 4 (+4) and captures seat 1 (+25)
    s = moveToken(roll(s, 0, 6, 2000), 0, 0, 6, 2000).state;
    expect(s.scores?.[0]).toBe(2);

    s = {
      ...s,
      tokens: [
        [{ kind: 'path', progress: 11 }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
        [{ kind: 'path', progress: 2 }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }], // abs 15
        [],
        [],
      ],
    };
    const cap = moveToken(roll(s, 0, 4, 3000), 0, 0, 4, 3000);
    expect(cap.captured).toBe(true);
    expect(cap.state.scores?.[0]).toBe(2 + 4 + 25);

    const ended = finishBlitzGame(cap.state, 121_000);
    expect(ended.status).toBe('finished');
    expect(ended.winner).toBe(0);
    expect(ended.rankings).toEqual([0, 1]);
  });

  it('shields stacked pairs with pairFortress and reports fortress preview outcome', () => {
    let s = startGame(initialState(makePlayers(2), 0, 30_000, { pairFortress: true }));
    s = {
      ...s,
      currentPlayer: 0 as const,
      dice: 4,
      tokens: [
        [{ kind: 'path', progress: 11 }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
        [{ kind: 'path', progress: 2 }, { kind: 'path', progress: 2 }, { kind: 'base' }, { kind: 'base' }], // 2 green on cell 15
        [],
        [],
      ],
    };

    const preview = previewMoveOutcome(s, 0, 0, 4);
    expect(preview?.isCapture).toBe(false);
    expect(preview?.capturedFortressBlocked).toBe(true);

    const moved = moveToken(s, 0, 0, 4);
    expect(moved.captured).toBe(false);
    expect(moved.state.tokens[1][0]).toEqual({ kind: 'path', progress: 2 });
    expect(moved.state.tokens[1][1]).toEqual({ kind: 'path', progress: 2 });
  });

  it('supports deployOnOneOrSix, configurable homeBonusRoll, pitySixThreshold, and bot difficulties', () => {
    const depState = startGame(initialState(makePlayers(2), 0, 30_000, { deployOnOneOrSix: true, homeBonusRoll: false }));
    expect(legalTokens(depState, 0, 1)).toEqual([0, 1, 2, 3]);
    expect(previewTokenDestination({ kind: 'base' }, 1, depState.rules)).toEqual({ kind: 'path', progress: 0 });

    const noBonusHome = {
      ...depState,
      currentPlayer: 0 as const,
      dice: 1,
      tokens: [
        [{ kind: 'home', progress: 5 }, { kind: 'path', progress: 2 }, { kind: 'base' }, { kind: 'base' }],
        [{ kind: 'base' }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
        [],
        [],
      ],
    };
    const homeMove = moveToken(noBonusHome, 0, 0, 1);
    expect(homeMove.pawnReachedHome).toBe(true);
    expect(homeMove.state.currentPlayer).toBe(1); // turn passed because homeBonusRoll: false

    // Pity-Six dead rolls tracker
    let pity = startGame(initialState(makePlayers(2), 0, 30_000, { pitySixThreshold: 3 }));
    pity = roll(pity, 0, 2); // seat 0 deadRolls = 1, passes to 1
    pity = roll(pity, 1, 2); // seat 1 deadRolls = 1, passes to 0
    pity = roll(pity, 0, 3); // seat 0 deadRolls = 2
    pity = roll(pity, 1, 3);
    pity = roll(pity, 0, 4); // seat 0 deadRolls = 3 -> pity 6 armed
    expect(shouldTriggerPitySix(pity, 0)).toBe(true);

    // Bot difficulties
    const hunterChoice = chooseBotMove(pity, 0, 6, 'hunter');
    expect([0, 1, 2, 3]).toContain(hunterChoice);
  });

  it('tracks lastCapturedBy and emits REVENGE! and LEADER BOUNTY! capture tags', () => {
    // 1. Leader Bounty: Green (seat 1) leads in progress and Red knocks down Green's furthest pawn.
    //    Green pawn 0 at progress 28 (abs 41) & pawn 1 at progress 2 (abs 15); Red at progress 40 (will move 1 -> abs 41).
    let s = startGame(initialState(makePlayers(2), 0, 30_000));
    s = {
      ...s,
      currentPlayer: 0 as const,
      dice: 1,
      tokens: [
        [{ kind: 'path', progress: 40 }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }], // total = 41
        [{ kind: 'path', progress: 28 }, { kind: 'path', progress: 15 }, { kind: 'base' }, { kind: 'base' }], // total = 29 + 16 = 45 (leader!)
        [],
        [],
      ],
    };
    const bountyCap = moveToken(s, 0, 0, 1);
    expect(bountyCap.captured).toBe(true);
    expect(bountyCap.isBounty).toBe(true);
    expect(bountyCap.captureTag).toBe('bounty');
    expect(bountyCap.state.lastCapturedBy?.[1]).toBe(0);
    expect(bountyCap.state.lastNotice?.captureTag).toBe('bounty');
    expect(bountyCap.state.lastNotice?.message).toContain('LEADER BOUNTY!');

    // 2. Trailing pawn capture when Green is NOT the leader or trailing pawn isn't furthest -> standard CAPTURED (no bounty)
    const nonLeaderState = {
      ...bountyCap.state,
      currentPlayer: 0 as const,
      dice: 1,
      lastCapturedBy: [null, null, null, null],
      tokens: [
        [{ kind: 'path', progress: 27 }, { kind: 'home', progress: 6 }, { kind: 'base' }, { kind: 'base' }], // Red leads (57 + 28 = 85)
        [{ kind: 'path', progress: 15 }, { kind: 'path', progress: 30 }, { kind: 'base' }, { kind: 'base' }], // Green trails, abs 28 is trailing pawn
        [],
        [],
      ],
    };
    const plainCap = moveToken(nonLeaderState, 0, 0, 1);
    expect(plainCap.captured).toBe(true);
    expect(plainCap.captureTag).toBeUndefined();
    expect(plainCap.state.lastCapturedBy?.[1]).toBe(0);

    // 3. Revenge: Now Green (lastCapturedBy[1] === 0) captures Red back!
    //    Green pawn at progress 27 -> abs (13+27)=40; rolls 2 -> abs 42. Red pawn at progress 42 (abs 42).
    const revengeReady = {
      ...plainCap.state,
      currentPlayer: 1 as const,
      dice: 2,
      tokens: [
        [{ kind: 'path', progress: 42 }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
        [{ kind: 'path', progress: 27 }, { kind: 'base' }, { kind: 'base' }, { kind: 'base' }],
        [],
        [],
      ],
    };
    const revCap = moveToken(revengeReady, 1, 0, 2);
    expect(revCap.captured).toBe(true);
    expect(revCap.isRevenge).toBe(true);
    expect(revCap.captureTag).toBe('revenge');
    expect(revCap.state.lastCapturedBy?.[1]).toBeNull(); // Green's grudge settled!
    expect(revCap.state.lastCapturedBy?.[0]).toBe(1);    // Red is now marked as last captured by Green!
    expect(revCap.state.lastNotice?.captureTag).toBe('revenge');
    expect(revCap.state.lastNotice?.message).toContain('REVENGE!');
  });
});
