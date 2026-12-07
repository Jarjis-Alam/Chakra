export type PlayerIndex = 0 | 1 | 2 | 3;
export type TokenPosition =
  | { kind: 'base' }
  | { kind: 'path'; progress: number }
  | { kind: 'home'; progress: number };
export type GameMode = 'classic' | 'team' | 'blitz';
export type BotDifficulty = 'casual' | 'balanced' | 'hunter';

export type Player = {
  id: string;
  name: string;
  color: string;
  seat: PlayerIndex;
  isBot?: boolean;
  botDifficulty?: BotDifficulty;
  avatarId?: string;
};

export type CaptureTag = 'revenge' | 'bounty';

export type TurnNotice = {
  type: 'timeout' | 'auto_pass' | 'three_sixes' | 'extra_turn' | 'podium_finish' | 'auto_move' | 'blitz_end' | 'pity_six';
  message: string;
  seat: PlayerIndex;
  playerName?: string;
  dice?: number;
  autoReason?: 'single' | 'timeout';
  captureTag?: CaptureTag;
  capturedSeat?: PlayerIndex;
  timestamp: number;
};

export type GameRules = {
  /** Match mode: classic FFA, 2v2 opposite-corner team, or 5-minute timed blitz. */
  mode?: GameMode;
  /** Deploy 1 pawn per active seat onto its starting cell at match start. */
  quickStart?: boolean;
  /** Three consecutive 6s forfeit the roll. Defaults to true (classic). */
  strictThreeSixes?: boolean;
  /** Require at least one capture before a seat may enter its home lane. */
  captureToEnterHome?: boolean;
  /** Award an extra roll when a pawn reaches center home goal. Defaults to true. */
  homeBonusRoll?: boolean;
  /** Shield 2+ friendly pawns stacked on a non-safe cell from capture. */
  pairFortress?: boolean;
  /** Allow deploying a pawn out of base on a roll of 1 or 6. */
  deployOnOneOrSix?: boolean;
  /** Guarantee a 6 after this many consecutive dead rolls with all pawns in base (0 disables). */
  pitySixThreshold?: number;
  /** Duration of blitz mode in ms. Defaults to 300_000 (5 minutes). */
  blitzDurationMs?: number;
};

export type ResolvedGameRules = {
  mode: GameMode;
  quickStart: boolean;
  strictThreeSixes: boolean;
  captureToEnterHome: boolean;
  homeBonusRoll: boolean;
  pairFortress: boolean;
  deployOnOneOrSix: boolean;
  pitySixThreshold: number;
  blitzDurationMs: number;
};

export const DEFAULT_BLITZ_DURATION_MS = 300_000;

export const DEFAULT_GAME_RULES: {
  quickStart: boolean;
  strictThreeSixes: boolean;
  captureToEnterHome: boolean;
} = {
  quickStart: false,
  strictThreeSixes: true,
  captureToEnterHome: false,
};

export const resolveGameRules = (rules?: GameRules): ResolvedGameRules => ({
  mode: rules?.mode === 'team' || rules?.mode === 'blitz' ? rules.mode : 'classic',
  quickStart: Boolean(rules?.quickStart),
  strictThreeSixes: rules?.strictThreeSixes !== false,
  captureToEnterHome: Boolean(rules?.captureToEnterHome),
  homeBonusRoll: rules?.homeBonusRoll !== false,
  pairFortress: Boolean(rules?.pairFortress),
  deployOnOneOrSix: Boolean(rules?.deployOnOneOrSix),
  pitySixThreshold:
    typeof rules?.pitySixThreshold === 'number' && Number.isFinite(rules.pitySixThreshold) && rules.pitySixThreshold > 0
      ? Math.min(12, Math.max(2, Math.round(rules.pitySixThreshold)))
      : 0,
  blitzDurationMs:
    typeof rules?.blitzDurationMs === 'number' && Number.isFinite(rules.blitzDurationMs) && rules.blitzDurationMs >= 30_000
      ? Math.min(1_800_000, Math.round(rules.blitzDurationMs))
      : DEFAULT_BLITZ_DURATION_MS,
});

/**
 * Normalizes rules while preserving classic 3-key shape when no variant options are set.
 */
export const normalizeRules = (rules?: GameRules): GameRules & {
  quickStart: boolean;
  strictThreeSixes: boolean;
  captureToEnterHome: boolean;
} => {
  const resolved = resolveGameRules(rules);
  const out: GameRules & {
    quickStart: boolean;
    strictThreeSixes: boolean;
    captureToEnterHome: boolean;
  } = {
    quickStart: resolved.quickStart,
    strictThreeSixes: resolved.strictThreeSixes,
    captureToEnterHome: resolved.captureToEnterHome,
  };
  if (resolved.mode !== 'classic') out.mode = resolved.mode;
  if (!resolved.homeBonusRoll) out.homeBonusRoll = false;
  if (resolved.pairFortress) out.pairFortress = true;
  if (resolved.deployOnOneOrSix) out.deployOnOneOrSix = true;
  if (resolved.pitySixThreshold > 0) out.pitySixThreshold = resolved.pitySixThreshold;
  if (resolved.mode === 'blitz' && resolved.blitzDurationMs !== DEFAULT_BLITZ_DURATION_MS) {
    out.blitzDurationMs = resolved.blitzDurationMs;
  }
  return out;
};

export type GameState = {
  players: Player[];
  tokens: TokenPosition[][];
  currentPlayer: PlayerIndex;
  dice: number | null;
  consecutiveSixes: number;
  status: 'lobby' | 'playing' | 'finished';
  winner: PlayerIndex | null;
  rankings: PlayerIndex[];
  version: number;
  turnExpiresAt?: number | null;
  turnDurationMs?: number;
  lastNotice?: TurnNotice | null;
  rules?: GameRules;
  /** Per-seat flag set true once that seat captures an opponent pawn. */
  capturedSeats?: boolean[];
  /** Per-seat index indicating which opponent seat most recently captured one of their pawns. */
  lastCapturedBy?: (PlayerIndex | null)[];
  /** Blitz mode scores by seat. */
  scores?: number[];
  /** Epoch ms deadline for Royal Blitz matches. */
  blitzEndsAt?: number | null;
  /** Consecutive no-legal-move rolls with all pawns in base, by seat. */
  deadRolls?: number[];
  /** Winning team index in 2v2 mode (0 = seats 0+2, 1 = seats 1+3). */
  winningTeam?: 0 | 1 | null;
};

export const COLORS = ['red', 'green', 'yellow', 'blue'] as const;
export const PATH_LENGTH = 52;
export const MAX_PATH_PROGRESS = 50;
export const HOME_LENGTH = 6;
export const START_OFFSETS = [0, 13, 26, 39] as const;
export const SAFE_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
export const DEFAULT_TURN_DURATION_MS = 30_000;
/** Turn clocks the lobby offers, in seconds. */
export const TURN_DURATION_OPTIONS = [15, 30, 60] as const;

export function teamOf(seat: PlayerIndex): 0 | 1 {
  return (seat % 2) as 0 | 1;
}

export function partnerSeatOf(seat: PlayerIndex): PlayerIndex {
  return ((seat + 2) % 4) as PlayerIndex;
}

export function isSameTeam(seatA: PlayerIndex, seatB: PlayerIndex, rules?: GameRules): boolean {
  if (resolveGameRules(rules).mode !== 'team') return seatA === seatB;
  return teamOf(seatA) === teamOf(seatB);
}

/**
 * In Team 2v2 mode, a finished player automatically controls their unfinished
 * opposite-corner partner's pawns on their turns.
 */
export function effectiveActionSeat(state: GameState, seat: PlayerIndex): PlayerIndex {
  if (resolveGameRules(state.rules).mode !== 'team') return seat;
  if (!isPlayerFinished(state.tokens[seat] ?? [])) return seat;
  const partner = partnerSeatOf(seat);
  const partnerActive = state.players.some((p) => p.seat === partner);
  if (partnerActive && !isPlayerFinished(state.tokens[partner] ?? [])) {
    return partner;
  }
  return seat;
}

export function seatTotalProgress(tokens: TokenPosition[]): number {
  let total = 0;
  for (const pos of tokens) {
    if (pos.kind === 'path') total += pos.progress + 1;
    else if (pos.kind === 'home') total += MAX_PATH_PROGRESS + 1 + pos.progress;
  }
  return total;
}

export function isPlayerFinished(tokens: TokenPosition[]): boolean {
  return tokens.length === 4 && tokens.every((p) => p.kind === 'home' && p.progress === HOME_LENGTH);
}

export function getRemainingSeats(state: GameState): PlayerIndex[] {
  const activeSeats = state.players && state.players.length > 0 ? state.players.map((p) => p.seat) : ([0, 1, 2, 3] as PlayerIndex[]);
  const finishedSet = new Set(state.rankings || []);
  if (resolveGameRules(state.rules).mode === 'team') {
    return activeSeats.filter((seat) => {
      if (!finishedSet.has(seat)) return true;
      const partner = partnerSeatOf(seat);
      return activeSeats.includes(partner) && !finishedSet.has(partner);
    });
  }
  return activeSeats.filter((seat) => !finishedSet.has(seat));
}

export function getNextPlayer(current: PlayerIndex, activeSeats: PlayerIndex[] | Set<PlayerIndex>): PlayerIndex {
  const seats = activeSeats instanceof Set ? activeSeats : new Set(activeSeats);
  if (seats.size === 0) return current;
  let next = ((current + 1) % 4) as PlayerIndex;
  for (let i = 0; i < 4; i++) {
    if (seats.has(next)) return next;
    next = ((next + 1) % 4) as PlayerIndex;
  }
  return current;
}

export function initialState(
  players: Player[],
  initialVersion = 0,
  turnDurationMs = DEFAULT_TURN_DURATION_MS,
  rules?: GameRules
): GameState {
  const activeSeats = new Set(players.map((p) => p.seat));
  const tokens: TokenPosition[][] = Array.from({ length: 4 }, (_, seat) =>
    activeSeats.has(seat as PlayerIndex)
      ? Array.from({ length: 4 }, () => ({ kind: 'base' } as TokenPosition))
      : []
  );
  const firstPlayer = players[0]?.seat ?? 0;
  return {
    players,
    tokens,
    currentPlayer: firstPlayer,
    dice: null,
    consecutiveSixes: 0,
    status: 'lobby',
    winner: null,
    rankings: [],
    version: initialVersion,
    turnExpiresAt: null,
    turnDurationMs,
    lastNotice: null,
    ...(rules ? { rules: normalizeRules(rules) } : {}),
  };
}

export function startGame(state: GameState, now = Date.now()): GameState {
  const firstPlayer = state.players[0]?.seat ?? 0;
  const turnDurationMs = state.turnDurationMs || DEFAULT_TURN_DURATION_MS;
  const rules = resolveGameRules(state.rules);
  const tokens = rules.quickStart
    ? state.tokens.map((seatTokens) => {
        if (seatTokens.length === 4 && seatTokens.every((t) => t.kind === 'base')) {
          return [{ kind: 'path', progress: 0 } as TokenPosition, ...seatTokens.slice(1).map((t) => ({ ...t }))];
        }
        return seatTokens.map((t) => ({ ...t }));
      })
    : state.tokens;

  return {
    ...state,
    tokens,
    status: 'playing',
    currentPlayer: firstPlayer,
    dice: null,
    consecutiveSixes: 0,
    winner: null,
    rankings: [],
    capturedSeats: [false, false, false, false],
    ...(rules.mode === 'blitz' ? { scores: [0, 0, 0, 0], blitzEndsAt: now + rules.blitzDurationMs } : {}),
    ...(rules.pitySixThreshold > 0 ? { deadRolls: [0, 0, 0, 0] } : {}),
    ...(rules.mode === 'team' ? { winningTeam: null } : {}),
    version: state.version + 1,
    turnExpiresAt: now + turnDurationMs,
    lastNotice: null,
  };
}

export function forfeitTurn(
  state: GameState,
  candidateSeats?: PlayerIndex[] | Set<PlayerIndex>,
  now = Date.now(),
  notice?: TurnNotice
): GameState {
  if (state.status !== 'playing') return state;
  const seats = candidateSeats ?? getRemainingSeats(state);
  const nextPlayer = getNextPlayer(state.currentPlayer, seats);
  const turnDurationMs = state.turnDurationMs || DEFAULT_TURN_DURATION_MS;
  const playerName = state.players.find((p) => p.seat === state.currentPlayer)?.name || `Player ${state.currentPlayer + 1}`;
  const defaultNotice: TurnNotice = notice ?? {
    type: 'timeout',
    message: `${playerName} timed out. Turn forfeited.`,
    seat: state.currentPlayer,
    playerName,
    dice: state.dice ?? undefined,
    timestamp: now,
  };

  return {
    ...state,
    currentPlayer: nextPlayer,
    dice: null,
    consecutiveSixes: 0,
    version: state.version + 1,
    turnExpiresAt: now + turnDurationMs,
    lastNotice: defaultNotice,
  };
}

export function absoluteCell(player: PlayerIndex, progress: number): number {
  return (START_OFFSETS[player] + progress) % PATH_LENGTH;
}

export function canLeaveBase(dice: number, rules?: GameRules): boolean {
  if (dice === 6) return true;
  return Boolean(rules?.deployOnOneOrSix && dice === 1);
}

export function stepsToFinish(pos: TokenPosition): number {
  if (pos.kind === 'base') return Infinity;
  if (pos.kind === 'path') {
    return (MAX_PATH_PROGRESS - pos.progress) + HOME_LENGTH;
  }
  return HOME_LENGTH - pos.progress;
}

export function isLegalMove(pos: TokenPosition, dice: number, rules?: GameRules): boolean {
  if (!Number.isInteger(dice) || dice < 1 || dice > 6) return false;
  if (pos.kind === 'base') return canLeaveBase(dice, rules);
  return dice <= stepsToFinish(pos);
}

export function canTokenAdvanceWithState(
  state: GameState,
  player: PlayerIndex,
  pos: TokenPosition,
  dice: number
): boolean {
  const rules = resolveGameRules(state.rules);
  if (!isLegalMove(pos, dice, rules)) return false;
  if (rules.captureToEnterHome && !state.capturedSeats?.[player]) {
    if (pos.kind === 'path' && pos.progress + dice > MAX_PATH_PROGRESS) {
      return false;
    }
  }
  return true;
}

export function legalTokens(state: GameState, player: PlayerIndex, dice: number): number[] {
  const targetSeat = effectiveActionSeat(state, player);
  if (!state.tokens[targetSeat]) return [];
  return state.tokens[targetSeat]
    .map((p, i) => (canTokenAdvanceWithState(state, targetSeat, p, dice) ? i : -1))
    .filter((i) => i >= 0);
}

export function isCellFortressForDefender(
  state: GameState,
  defenderSeat: PlayerIndex,
  cell: number
): boolean {
  const rules = resolveGameRules(state.rules);
  if (!rules.pairFortress || SAFE_CELLS.has(cell)) return false;
  let alliesAtCell = 0;
  for (const p of state.players) {
    if (!isSameTeam(p.seat, defenderSeat, rules)) continue;
    for (const pos of state.tokens[p.seat] || []) {
      if (pos.kind === 'path' && absoluteCell(p.seat, pos.progress) === cell) {
        alliesAtCell += 1;
        if (alliesAtCell >= 2) return true;
      }
    }
  }
  return false;
}

export function shouldTriggerPitySix(state: GameState, seat: PlayerIndex): boolean {
  const rules = resolveGameRules(state.rules);
  if (!rules.pitySixThreshold) return false;
  const actionSeat = effectiveActionSeat(state, seat);
  const tokens = state.tokens[actionSeat] || [];
  if (tokens.length === 0 || !tokens.every((t) => t.kind === 'base')) return false;
  return (state.deadRolls?.[seat] ?? 0) >= rules.pitySixThreshold;
}

export function finishBlitzGame(state: GameState, now = Date.now()): GameState {
  if (state.status !== 'playing') return state;
  const scores = state.scores ?? [0, 0, 0, 0];
  const progressWeight = (seat: PlayerIndex) => {
    let sum = 0;
    let homeCount = 0;
    for (const t of state.tokens[seat] || []) {
      if (t.kind === 'path') sum += t.progress + 1;
      else if (t.kind === 'home') {
        sum += MAX_PATH_PROGRESS + 1 + t.progress;
        if (t.progress >= HOME_LENGTH) homeCount += 1;
      }
    }
    return { homeCount, sum };
  };

  const rankings = [...state.players]
    .map((p) => ({ seat: p.seat, score: scores[p.seat] ?? 0, ...progressWeight(p.seat) }))
    .sort((a, b) => b.score - a.score || b.homeCount - a.homeCount || b.sum - a.sum || a.seat - b.seat)
    .map((entry) => entry.seat);

  const winnerSeat = rankings[0] ?? null;
  const winnerName = state.players.find((p) => p.seat === winnerSeat)?.name || 'Leader';

  return {
    ...state,
    status: 'finished',
    winner: winnerSeat,
    rankings,
    dice: null,
    turnExpiresAt: null,
    version: state.version + 1,
    lastNotice: {
      type: 'blitz_end',
      message: `⏱️ Time up! ${winnerName} wins Royal Blitz (${scores[winnerSeat ?? 0] ?? 0} pts).`,
      seat: winnerSeat ?? state.currentPlayer,
      playerName: winnerName,
      timestamp: now,
    },
  };
}

export function moveToken(
  state: GameState,
  player: PlayerIndex,
  token: number,
  dice: number,
  now = Date.now()
): {
  state: GameState;
  captured: boolean;
  capturedSeat?: PlayerIndex;
  isRevenge?: boolean;
  isBounty?: boolean;
  captureTag?: CaptureTag;
  winner: boolean;
  finished: boolean;
  pawnReachedHome: boolean;
  rank?: number;
  actedSeat?: PlayerIndex;
} {
  const rules = resolveGameRules(state.rules);
  if (state.status !== 'playing' || state.currentPlayer !== player) throw new Error('not your turn');
  if (state.rankings && state.rankings.includes(player) && effectiveActionSeat(state, player) === player) {
    throw new Error('player already finished');
  }
  const actionSeat = effectiveActionSeat(state, player);
  if (
    !Number.isInteger(token) ||
    token < 0 ||
    token > 3 ||
    !state.tokens[actionSeat]?.[token] ||
    !canTokenAdvanceWithState(state, actionSeat, state.tokens[actionSeat][token], dice)
  ) {
    throw new Error('illegal token move');
  }

  const next = state.tokens.map((ts) => ts.map((p) => ({ ...p } as TokenPosition)));
  const old = next[actionSeat][token];
  if (old.kind === 'base') {
    next[actionSeat][token] = { kind: 'path', progress: 0 };
  } else if (old.kind === 'path') {
    if (old.progress + dice <= MAX_PATH_PROGRESS) {
      next[actionSeat][token] = { kind: 'path', progress: old.progress + dice };
    } else {
      const homeStep = (old.progress + dice) - MAX_PATH_PROGRESS;
      next[actionSeat][token] = { kind: 'home', progress: homeStep };
    }
  } else {
    next[actionSeat][token] = { kind: 'home', progress: old.progress + dice };
  }

  let captured = false;
  let capturedSeat: PlayerIndex | undefined;
  let isRevenge = false;
  let isBounty = false;
  const capturedOpponents: PlayerIndex[] = [];
  const preMoveSeatProgress = ([0, 1, 2, 3] as const).map((s) =>
    seatTotalProgress(state.tokens[s] || [])
  );
  const maxOverallProgress = Math.max(...preMoveSeatProgress);
  const landed = next[actionSeat][token];
  if (landed.kind === 'path') {
    const destCell = absoluteCell(actionSeat, landed.progress);
    if (!SAFE_CELLS.has(destCell)) {
      for (const p of state.players) {
        if (isSameTeam(p.seat, actionSeat, rules)) continue;
        const opponent = p.seat;
        const oppTokens = next[opponent];
        if (!oppTokens) continue;
        if (rules.pairFortress && isCellFortressForDefender({ ...state, tokens: state.tokens }, opponent, destCell)) {
          continue;
        }
        const preOppTokens = state.tokens[opponent] || [];
        let oppFurthestPath = -1;
        for (const tPos of preOppTokens) {
          if (tPos.kind === 'path' && tPos.progress > oppFurthestPath) {
            oppFurthestPath = tPos.progress;
          }
        }
        const oppIsLeader =
          preMoveSeatProgress[opponent] > 0 && preMoveSeatProgress[opponent] === maxOverallProgress;

        for (let i = 0; i < oppTokens.length; i++) {
          const tokenPos = oppTokens[i];
          if (tokenPos.kind === 'path' && absoluteCell(opponent, tokenPos.progress) === destCell) {
            const capturedProgress = tokenPos.progress;
            oppTokens[i] = { kind: 'base' };
            captured = true;
            if (capturedSeat === undefined) capturedSeat = opponent;
            if (!capturedOpponents.includes(opponent)) capturedOpponents.push(opponent);
            if (state.lastCapturedBy?.[actionSeat] === opponent) {
              isRevenge = true;
            }
            if (oppIsLeader && capturedProgress === oppFurthestPath) {
              isBounty = true;
            }
          }
        }
      }
    }
  }
  const captureTag: CaptureTag | undefined = isRevenge ? 'revenge' : isBounty ? 'bounty' : undefined;

  const playerFinished = isPlayerFinished(next[actionSeat]);
  const updatedRankings = [...(state.rankings || [])];
  let justFinished = false;
  let playerRank: number | undefined = undefined;

  if (playerFinished && !updatedRankings.includes(actionSeat)) {
    updatedRankings.push(actionSeat);
    justFinished = true;
    playerRank = updatedRankings.length;
  }

  const pawnReachedHome =
    landed.kind === 'home' &&
    landed.progress === HOME_LENGTH &&
    (old.kind !== 'home' || old.progress !== HOME_LENGTH);

  const totalPlayers = state.players.length;
  const activeStateAfter: GameState = { ...state, tokens: next, rankings: updatedRankings };
  const remainingTurnSeats = getRemainingSeats(activeStateAfter);
  const unfinishedSeats = state.players.map((p) => p.seat).filter((s) => !updatedRankings.includes(s));

  let isMatchFinished = false;
  let winningTeam: 0 | 1 | null | undefined = state.winningTeam;
  if (rules.mode === 'team') {
    const team0Unfinished = unfinishedSeats.filter((s) => teamOf(s) === 0);
    const team1Unfinished = unfinishedSeats.filter((s) => teamOf(s) === 1);
    if (team0Unfinished.length === 0 || team1Unfinished.length === 0) {
      isMatchFinished = true;
      winningTeam = team0Unfinished.length === 0 ? 0 : 1;
      // Add partner onto rankings cleanly if finished or trailing
      for (const s of state.players.map((p) => p.seat)) {
        if (teamOf(s) === winningTeam && !updatedRankings.includes(s)) updatedRankings.push(s);
      }
    }
  } else {
    // 2-player ends when 1st place finishes; 3+ player ends when 2 players finish or only 1 player remains
    isMatchFinished =
      totalPlayers <= 2
        ? updatedRankings.length >= 1
        : updatedRankings.length >= 2 || unfinishedSeats.length <= 1;
  }

  const nextScores =
    rules.mode === 'blitz'
      ? [...(state.scores ?? [0, 0, 0, 0])]
      : undefined;
  if (nextScores) {
    let pts = old.kind === 'base' ? 2 : dice;
    if (captured) pts += 25;
    if (pawnReachedHome) pts += 50;
    nextScores[player] = (nextScores[player] ?? 0) + pts;
  }

  if (isMatchFinished && rules.mode === 'blitz' && nextScores && !justFinished) {
    // preserve finish ordering
  }

  const matchWinner = updatedRankings[0] ?? null;

  let nextPlayer: PlayerIndex;
  let earnsExtraTurn = false;

  if (isMatchFinished) {
    nextPlayer = player;
  } else if (justFinished && rules.mode !== 'team') {
    nextPlayer = getNextPlayer(player, remainingTurnSeats);
  } else if (captured || dice === 6 || (rules.homeBonusRoll && pawnReachedHome)) {
    earnsExtraTurn = true;
    nextPlayer = player;
  } else {
    nextPlayer = getNextPlayer(player, remainingTurnSeats);
  }

  const turnDurationMs = state.turnDurationMs || DEFAULT_TURN_DURATION_MS;
  const playerName = state.players.find((p) => p.seat === player)?.name || `Player ${player + 1}`;
  const teamLabel = winningTeam === 0 ? 'Team Gold (Red & Yellow)' : 'Team Emerald (Green & Blue)';

  let notice: TurnNotice | null = null;
  if (isMatchFinished) {
    if (rules.mode === 'team' && winningTeam !== undefined && winningTeam !== null) {
      notice = {
        type: 'podium_finish',
        message: `${teamLabel} wins Team 2v2!`,
        seat: player,
        playerName,
        timestamp: now,
      };
    } else if (justFinished && playerRank === 2) {
      notice = {
        type: 'podium_finish',
        message: `${playerName} finished in 2nd Place! Match complete.`,
        seat: player,
        playerName,
        timestamp: now,
      };
    } else {
      notice = {
        type: 'podium_finish',
        message: `${playerName} won 1st Place! Match complete.`,
        seat: player,
        playerName,
        timestamp: now,
      };
    }
  } else if (justFinished) {
    notice = {
      type: 'podium_finish',
      message:
        rules.mode === 'team'
          ? `${playerName} finished all 4 pawns! Now assisting partner on future turns.`
          : `${playerName} finished in 1st Place! 🏆 Play continues for 2nd place.`,
      seat: player,
      playerName,
      timestamp: now,
    };
  } else if (earnsExtraTurn) {
    if (pawnReachedHome && rules.homeBonusRoll) {
      notice = {
        type: 'extra_turn',
        message: `Pawn reached home — Bonus turn!`,
        seat: player,
        playerName,
        dice,
        timestamp: now,
      };
    } else if (captured && dice === 6) {
      notice = {
        type: 'extra_turn',
        message:
          captureTag === 'revenge'
            ? `REVENGE! Captured ${state.players.find((p) => p.seat === capturedSeat)?.name || 'opponent'} & rolled 6! Extra turn awarded.`
            : captureTag === 'bounty'
              ? `LEADER BOUNTY! Knocked down leader & rolled 6! Extra turn awarded.`
              : `Captured opponent and rolled 6! Extra turn awarded.`,
        seat: player,
        playerName,
        dice,
        ...(captureTag ? { captureTag } : {}),
        ...(capturedSeat !== undefined ? { capturedSeat } : {}),
        timestamp: now,
      };
    } else if (captured) {
      notice = {
        type: 'extra_turn',
        message:
          captureTag === 'revenge'
            ? `REVENGE! Settled the score — Bonus turn awarded.`
            : captureTag === 'bounty'
              ? `LEADER BOUNTY! Knocked down leader's furthest pawn! Bonus turn.`
              : `Captured an opponent token! Bonus turn awarded.`,
        seat: player,
        playerName,
        dice,
        ...(captureTag ? { captureTag } : {}),
        ...(capturedSeat !== undefined ? { capturedSeat } : {}),
        timestamp: now,
      };
    } else {
      notice = {
        type: 'extra_turn',
        message: `Rolled a 6! Extra turn awarded.`,
        seat: player,
        playerName,
        dice,
        timestamp: now,
      };
    }
  }

  const nextCapturedSeats = [...(state.capturedSeats ?? [false, false, false, false])];
  if (captured) {
    nextCapturedSeats[player] = true;
    nextCapturedSeats[actionSeat] = true;
  }

  const nextLastCapturedBy: (PlayerIndex | null)[] = [
    ...(state.lastCapturedBy ?? [null, null, null, null]),
  ];
  while (nextLastCapturedBy.length < 4) nextLastCapturedBy.push(null);
  if (captured) {
    if (isRevenge) {
      nextLastCapturedBy[actionSeat] = null;
    }
    for (const opp of capturedOpponents) {
      nextLastCapturedBy[opp] = actionSeat;
    }
  }

  return {
    state: {
      ...state,
      tokens: next,
      currentPlayer: nextPlayer,
      dice: null,
      consecutiveSixes: nextPlayer === player && dice === 6 ? state.consecutiveSixes : 0,
      status: isMatchFinished ? 'finished' : 'playing',
      winner: matchWinner,
      rankings: updatedRankings,
      capturedSeats: nextCapturedSeats,
      ...(captured || state.lastCapturedBy ? { lastCapturedBy: nextLastCapturedBy } : {}),
      ...(nextScores ? { scores: nextScores } : {}),
      ...(rules.mode === 'team' ? { winningTeam: winningTeam ?? null } : {}),
      version: state.version + 1,
      turnExpiresAt: isMatchFinished ? null : now + turnDurationMs,
      lastNotice: notice,
    },
    captured,
    capturedSeat,
    ...(isRevenge ? { isRevenge: true } : {}),
    ...(isBounty ? { isBounty: true } : {}),
    ...(captureTag ? { captureTag } : {}),
    winner: isMatchFinished,
    finished: justFinished,
    pawnReachedHome,
    rank: playerRank,
    actedSeat: actionSeat,
  };
}

export function roll(state: GameState, player: PlayerIndex, value: number, now = Date.now()): GameState {
  if (state.status !== 'playing' || state.currentPlayer !== player || state.dice !== null) throw new Error('cannot roll now');
  const actionSeat = effectiveActionSeat(state, player);
  if (state.rankings && state.rankings.includes(player) && actionSeat === player) throw new Error('player already finished');
  if (!Number.isInteger(value) || value < 1 || value > 6) throw new Error('invalid dice');
  const sixes = value === 6 ? state.consecutiveSixes + 1 : 0;
  const remainingSeats = getRemainingSeats(state);
  const turnDurationMs = state.turnDurationMs || DEFAULT_TURN_DURATION_MS;
  const playerName = state.players.find((p) => p.seat === player)?.name || `Player ${player + 1}`;
  const rules = resolveGameRules(state.rules);

  const nextDeadRolls = rules.pitySixThreshold > 0 ? [...(state.deadRolls ?? [0, 0, 0, 0])] : undefined;
  const allBase = (state.tokens[actionSeat] || []).every((t) => t.kind === 'base');

  if (rules.strictThreeSixes && sixes >= 3) {
    if (nextDeadRolls) nextDeadRolls[player] = 0;
    return {
      ...state,
      currentPlayer: getNextPlayer(player, remainingSeats),
      dice: null,
      consecutiveSixes: 0,
      ...(nextDeadRolls ? { deadRolls: nextDeadRolls } : {}),
      version: state.version + 1,
      turnExpiresAt: now + turnDurationMs,
      lastNotice: {
        type: 'three_sixes',
        message: `Three consecutive sixes! ${playerName} forfeited turn.`,
        seat: player,
        playerName,
        timestamp: now,
      },
    };
  }

  const moves = legalTokens(state, player, value);
  if (moves.length === 0) {
    if (nextDeadRolls) {
      nextDeadRolls[player] = allBase ? (nextDeadRolls[player] ?? 0) + 1 : 0;
    }
    const nextPlayer = value === 6 ? player : getNextPlayer(player, remainingSeats);
    return {
      ...state,
      currentPlayer: nextPlayer,
      dice: null,
      consecutiveSixes: sixes,
      ...(nextDeadRolls ? { deadRolls: nextDeadRolls } : {}),
      version: state.version + 1,
      turnExpiresAt: now + turnDurationMs,
      lastNotice: {
        type: 'auto_pass',
        message: `${playerName} rolled ${value} with no legal moves. Passing turn.`,
        seat: player,
        playerName,
        dice: value,
        timestamp: now,
      },
    };
  }

  if (nextDeadRolls) {
    nextDeadRolls[player] = 0;
  }

  return {
    ...state,
    dice: value,
    consecutiveSixes: sixes,
    ...(nextDeadRolls ? { deadRolls: nextDeadRolls } : {}),
    version: state.version + 1,
    turnExpiresAt: now + turnDurationMs,
    lastNotice:
      value === 6
        ? {
            type: 'extra_turn',
            message: `${playerName} rolled a 6! Extra turn awarded.`,
            seat: player,
            playerName,
            dice: 6,
            timestamp: now,
          }
        : null,
  };
}

/**
 * Pure helper computing where `pos` would land if moved by `dice`,
 * without enforcing extra match-level constraints such as `captureToEnterHome`.
 */
export function previewTokenDestination(pos: TokenPosition, dice: number, rules?: GameRules): TokenPosition | null {
  if (!isLegalMove(pos, dice, rules)) return null;
  if (pos.kind === 'base') return { kind: 'path', progress: 0 };
  if (pos.kind === 'path') {
    if (pos.progress + dice <= MAX_PATH_PROGRESS) {
      return { kind: 'path', progress: pos.progress + dice };
    }
    return { kind: 'home', progress: pos.progress + dice - MAX_PATH_PROGRESS };
  }
  return { kind: 'home', progress: pos.progress + dice };
}

export type MovePreviewOutcome = {
  token: number;
  destination: TokenPosition;
  isCapture: boolean;
  capturedFortressBlocked: boolean;
  isSafe: boolean;
  isGoal: boolean;
  isHomeLane: boolean;
  isThreatenedAfterMove: boolean;
};

/** Returns true if an opponent pawn is 1..6 steps behind `cell` and can legally capture it. */
export function isCellThreatenedByOpponent(state: GameState, seat: PlayerIndex, cell: number): boolean {
  if (SAFE_CELLS.has(cell)) return false;
  const rules = resolveGameRules(state.rules);
  for (const opp of state.players) {
    if (isSameTeam(opp.seat, seat, rules)) continue;
    const oppTokens = state.tokens[opp.seat] || [];
    for (const oppPos of oppTokens) {
      if (oppPos.kind !== 'path' || oppPos.progress >= MAX_PATH_PROGRESS) continue;
      const oppCell = absoluteCell(opp.seat, oppPos.progress);
      let dist = (cell - oppCell + PATH_LENGTH) % PATH_LENGTH;
      if (dist === 0) dist = PATH_LENGTH;
      if (dist >= 1 && dist <= 6 && oppPos.progress + dist <= MAX_PATH_PROGRESS) {
        return true;
      }
    }
  }
  return false;
}

/** Computes complete tactical landing details for a pawn move preview. */
export function previewMoveOutcome(
  state: GameState,
  seat: PlayerIndex,
  tokenIdx: number,
  dice: number
): MovePreviewOutcome | null {
  const actionSeat = effectiveActionSeat(state, seat);
  const pos = state.tokens[actionSeat]?.[tokenIdx];
  const rules = resolveGameRules(state.rules);
  if (!pos || !canTokenAdvanceWithState(state, actionSeat, pos, dice)) return null;
  const destination = previewTokenDestination(pos, dice, rules);
  if (!destination) return null;

  let isCapture = false;
  let capturedFortressBlocked = false;
  let isSafe = false;
  let isThreatenedAfterMove = false;
  const isHomeLane = destination.kind === 'home' && destination.progress < HOME_LENGTH;
  const isGoal = destination.kind === 'home' && destination.progress >= HOME_LENGTH;

  if (destination.kind === 'path') {
    const cell = absoluteCell(actionSeat, destination.progress);
    isSafe = SAFE_CELLS.has(cell);
    if (!isSafe) {
      for (const opp of state.players) {
        if (isSameTeam(opp.seat, actionSeat, rules)) continue;
        const hasOppOnCell = (state.tokens[opp.seat] || []).some(
          (oppPos) => oppPos.kind === 'path' && absoluteCell(opp.seat, oppPos.progress) === cell
        );
        if (!hasOppOnCell) continue;
        if (rules.pairFortress && isCellFortressForDefender(state, opp.seat, cell)) {
          capturedFortressBlocked = true;
        } else {
          isCapture = true;
        }
      }
      isThreatenedAfterMove = isCellThreatenedByOpponent(state, actionSeat, cell);
    }
  }

  return {
    token: tokenIdx,
    destination,
    isCapture,
    capturedFortressBlocked,
    isSafe: isSafe || isHomeLane || isGoal,
    isGoal,
    isHomeLane,
    isThreatenedAfterMove,
  };
}

/**
 * Tactical heuristic for AI-controlled seats: prioritizes finishing pawns,
 * high-value captures, safe home-lane entry, deploying, fortress stacking,
 * and escaping immediate threats according to bot difficulty.
 */
export function chooseBotMove(
  state: GameState,
  seat: PlayerIndex,
  dice: number,
  difficulty?: BotDifficulty
): number | null {
  const legal = legalTokens(state, seat, dice);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  const actionSeat = effectiveActionSeat(state, seat);
  const rules = resolveGameRules(state.rules);
  const profileDifficulty =
    difficulty ?? state.players.find((p) => p.seat === seat)?.botDifficulty ?? 'balanced';

  let bestToken = legal[0];
  let bestScore = -Infinity;

  for (const tokenIdx of legal) {
    const cur = state.tokens[actionSeat]?.[tokenIdx];
    if (!cur) continue;
    const outcome = previewMoveOutcome(state, seat, tokenIdx, dice);
    const dest = outcome?.destination ?? previewTokenDestination(cur, dice, rules);
    if (!dest) continue;

    let score = 0;

    if (dest.kind === 'home' && dest.progress >= HOME_LENGTH) {
      score += 10_000;
    } else if (dest.kind === 'home') {
      score += cur.kind === 'path' ? 3_000 : 900 + dest.progress * 60;
    } else if (cur.kind === 'base' && dest.kind === 'path') {
      score += profileDifficulty === 'casual' ? 1_800 : 2_200;
    }

    if (dest.kind === 'path') {
      const destCell = absoluteCell(actionSeat, dest.progress);
      if (outcome?.isCapture) {
        let capturedProgress = 0;
        for (const opp of state.players) {
          if (isSameTeam(opp.seat, actionSeat, rules)) continue;
          for (const oppPos of state.tokens[opp.seat] || []) {
            if (oppPos.kind === 'path' && absoluteCell(opp.seat, oppPos.progress) === destCell) {
              capturedProgress = Math.max(capturedProgress, oppPos.progress);
            }
          }
        }
        const captureWeight = profileDifficulty === 'hunter' ? 8_500 : profileDifficulty === 'casual' ? 3_200 : 6_000;
        score += captureWeight + capturedProgress * 20;
      } else if (SAFE_CELLS.has(destCell)) {
        score += profileDifficulty === 'hunter' ? 1_100 : 1_450;
      }

      // Bonus for forming a fortress pair when pairFortress is enabled
      if (rules.pairFortress && !SAFE_CELLS.has(destCell)) {
        const allyOnCell = (state.tokens[actionSeat] || []).some(
          (pos, idx) => idx !== tokenIdx && pos.kind === 'path' && absoluteCell(actionSeat, pos.progress) === destCell
        );
        if (allyOnCell) score += profileDifficulty === 'hunter' ? 2_400 : 1_600;
      }

      if (cur.kind === 'path') {
        const oldCell = absoluteCell(actionSeat, cur.progress);
        const wasThreatened = isCellThreatenedByOpponent(state, actionSeat, oldCell);
        const nowThreatened = outcome?.isThreatenedAfterMove ?? isCellThreatenedByOpponent(state, actionSeat, destCell);
        if (profileDifficulty !== 'casual') {
          if (wasThreatened && !nowThreatened) score += profileDifficulty === 'hunter' ? 1_400 : 1_100;
          if (nowThreatened) score -= profileDifficulty === 'hunter' ? 950 : 650;
        }
        score += dest.progress * 12;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestToken = tokenIdx;
    }
  }

  return bestToken;
}
