export type BoardSize = 4 | 6 | 8;
export type PlayerIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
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
  /** Board seat capacity: 4-arm square (default), 6-arm hexagon, or 8-arm octagon. */
  boardSize?: BoardSize;
  /** Match mode: classic FFA, alternating team (2v2 / 3v3 / 4v4), or 5-minute timed blitz. */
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
  boardSize: BoardSize;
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

export function resolveBoardSize(
  boardSize?: number,
  players?: ReadonlyArray<{ seat: number }>
): BoardSize {
  const maxSeat =
    players && players.length > 0 ? Math.max(...players.map((p) => Number(p.seat) || 0)) : -1;
  if (boardSize === 8 || maxSeat >= 6) return 8;
  if (boardSize === 6 || maxSeat >= 4) return 6;
  return 4;
}

export const resolveGameRules = (rules?: GameRules): ResolvedGameRules => ({
  boardSize: resolveBoardSize(rules?.boardSize),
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
  if (resolved.boardSize !== 4) out.boardSize = resolved.boardSize;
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

export const COLORS = ['red', 'green', 'yellow', 'blue', 'purple', 'orange', 'teal', 'pink'] as const;
export const CELLS_PER_ARM = 13;
export const PATH_LENGTH = 52;
export const MAX_PATH_PROGRESS = 50;
export const HOME_LENGTH = 6;
export const START_OFFSETS = [0, 13, 26, 39] as const;
export const SAFE_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export function pathLengthFor(boardSize: BoardSize = 4): number {
  return boardSize * CELLS_PER_ARM;
}

export function maxPathProgressFor(boardSize: BoardSize = 4): number {
  return boardSize * CELLS_PER_ARM - 2;
}

export function startOffsetFor(seat: number): number {
  return seat * CELLS_PER_ARM;
}

const SAFE_CELLS_CACHE: Record<BoardSize, Set<number>> = {
  4: SAFE_CELLS,
  6: new Set(Array.from({ length: 6 }, (_, i) => [i * CELLS_PER_ARM, i * CELLS_PER_ARM + 8]).flat()),
  8: new Set(Array.from({ length: 8 }, (_, i) => [i * CELLS_PER_ARM, i * CELLS_PER_ARM + 8]).flat()),
};

export function safeCellsFor(boardSize: BoardSize = 4): Set<number> {
  return SAFE_CELLS_CACHE[boardSize] ?? SAFE_CELLS;
}

export function stateBoardSize(state: Pick<GameState, 'rules' | 'players' | 'tokens'>): BoardSize {
  const fromRulesOrPlayers = resolveBoardSize(state.rules?.boardSize, state.players);
  if (fromRulesOrPlayers === 8 || state.tokens.length >= 7) return 8;
  if (fromRulesOrPlayers === 6 || state.tokens.length >= 5) return 6;
  return 4;
}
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
 * In Team mode (2v2, 3v3, 4v4), a finished player automatically controls their next
 * clockwise unfinished teammate's pawns on future turns.
 */
export function effectiveActionSeat(state: GameState, seat: PlayerIndex): PlayerIndex {
  if (resolveGameRules(state.rules).mode !== 'team') return seat;
  if (!isPlayerFinished(state.tokens[seat] ?? [])) return seat;
  const boardSize = stateBoardSize(state);
  const myTeam = teamOf(seat);
  const activeMap = new Map(state.players.map((p) => [p.seat, p]));
  for (let offset = 1; offset < boardSize; offset += 1) {
    const candidate = ((seat + offset) % boardSize) as PlayerIndex;
    if (teamOf(candidate) !== myTeam) continue;
    if (activeMap.has(candidate) && !isPlayerFinished(state.tokens[candidate] ?? [])) {
      return candidate;
    }
  }
  return seat;
}

export function seatTotalProgress(tokens: TokenPosition[], boardSize: BoardSize = 4): number {
  const maxProg = maxPathProgressFor(boardSize);
  let total = 0;
  for (const pos of tokens) {
    if (pos.kind === 'path') total += pos.progress + 1;
    else if (pos.kind === 'home') total += maxProg + 1 + pos.progress;
  }
  return total;
}

export function isPlayerFinished(tokens: TokenPosition[]): boolean {
  return tokens.length === 4 && tokens.every((p) => p.kind === 'home' && p.progress === HOME_LENGTH);
}

export function getRemainingSeats(state: GameState): PlayerIndex[] {
  const boardSize = stateBoardSize(state);
  const activeSeats =
    state.players && state.players.length > 0
      ? state.players.map((p) => p.seat)
      : (Array.from({ length: boardSize }, (_, i) => i) as PlayerIndex[]);
  const finishedSet = new Set(state.rankings || []);
  if (resolveGameRules(state.rules).mode === 'team') {
    return activeSeats.filter((seat) => {
      if (!finishedSet.has(seat)) return true;
      return activeSeats.some(
        (other) => other !== seat && teamOf(other) === teamOf(seat) && !finishedSet.has(other)
      );
    });
  }
  return activeSeats.filter((seat) => !finishedSet.has(seat));
}

export function getNextPlayer(
  current: PlayerIndex,
  activeSeats: PlayerIndex[] | Set<PlayerIndex>,
  boardSize?: BoardSize
): PlayerIndex {
  const seats = activeSeats instanceof Set ? activeSeats : new Set(activeSeats);
  if (seats.size === 0) return current;
  let span = boardSize ?? 4;
  for (const s of seats) {
    if (s >= span) span = s + 1;
  }
  if (current >= span) span = current + 1;
  let next = ((current + 1) % span) as PlayerIndex;
  for (let i = 0; i < span; i++) {
    if (seats.has(next)) return next;
    next = ((next + 1) % span) as PlayerIndex;
  }
  return current;
}

export function initialState(
  players: Player[],
  initialVersion = 0,
  turnDurationMs = DEFAULT_TURN_DURATION_MS,
  rules?: GameRules
): GameState {
  const boardSize = resolveBoardSize(rules?.boardSize, players);
  const normalizedRules = rules ? normalizeRules({ ...rules, boardSize }) : undefined;
  const activeSeats = new Set(players.map((p) => p.seat));
  const tokens: TokenPosition[][] = Array.from({ length: boardSize }, (_, seat) =>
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
    ...(normalizedRules ? { rules: normalizedRules } : {}),
  };
}

export function startGame(state: GameState, now = Date.now()): GameState {
  const firstPlayer = state.players[0]?.seat ?? 0;
  const turnDurationMs = state.turnDurationMs || DEFAULT_TURN_DURATION_MS;
  const boardSize = stateBoardSize(state);
  const rules = resolveGameRules({ ...state.rules, boardSize });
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
    capturedSeats: Array.from({ length: boardSize }, () => false),
    ...(rules.mode === 'blitz'
      ? { scores: Array.from({ length: boardSize }, () => 0), blitzEndsAt: now + rules.blitzDurationMs }
      : {}),
    ...(rules.pitySixThreshold > 0 ? { deadRolls: Array.from({ length: boardSize }, () => 0) } : {}),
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
  const boardSize = stateBoardSize(state);
  const seats = candidateSeats ?? getRemainingSeats(state);
  const nextPlayer = getNextPlayer(state.currentPlayer, seats, boardSize);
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

export function absoluteCell(player: PlayerIndex, progress: number, boardSize: BoardSize = 4): number {
  const len = pathLengthFor(boardSize);
  return (((player * CELLS_PER_ARM + progress) % len) + len) % len;
}

export function canLeaveBase(dice: number, rules?: GameRules): boolean {
  if (dice === 6) return true;
  return Boolean(rules?.deployOnOneOrSix && dice === 1);
}

export function stepsToFinish(pos: TokenPosition, boardSize: BoardSize = 4): number {
  if (pos.kind === 'base') return Infinity;
  if (pos.kind === 'path') {
    return (maxPathProgressFor(boardSize) - pos.progress) + HOME_LENGTH;
  }
  return HOME_LENGTH - pos.progress;
}

export function isLegalMove(
  pos: TokenPosition,
  dice: number,
  rules?: GameRules,
  boardSize?: BoardSize
): boolean {
  if (!Number.isInteger(dice) || dice < 1 || dice > 6) return false;
  if (pos.kind === 'base') return canLeaveBase(dice, rules);
  const bs = resolveBoardSize(boardSize ?? rules?.boardSize);
  return dice <= stepsToFinish(pos, bs);
}

export function canTokenAdvanceWithState(
  state: GameState,
  player: PlayerIndex,
  pos: TokenPosition,
  dice: number
): boolean {
  const boardSize = stateBoardSize(state);
  const rules = resolveGameRules(state.rules);
  if (!isLegalMove(pos, dice, rules, boardSize)) return false;
  const maxProg = maxPathProgressFor(boardSize);
  if (rules.captureToEnterHome && !state.capturedSeats?.[player]) {
    if (pos.kind === 'path' && pos.progress + dice > maxProg) {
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
  const boardSize = stateBoardSize(state);
  const rules = resolveGameRules(state.rules);
  if (!rules.pairFortress || safeCellsFor(boardSize).has(cell)) return false;
  let alliesAtCell = 0;
  for (const p of state.players) {
    if (!isSameTeam(p.seat, defenderSeat, rules)) continue;
    for (const pos of state.tokens[p.seat] || []) {
      if (pos.kind === 'path' && absoluteCell(p.seat, pos.progress, boardSize) === cell) {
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
  const boardSize = stateBoardSize(state);
  const maxProg = maxPathProgressFor(boardSize);
  const scores = state.scores ?? Array.from({ length: boardSize }, () => 0);
  const progressWeight = (seat: PlayerIndex) => {
    let sum = 0;
    let homeCount = 0;
    for (const t of state.tokens[seat] || []) {
      if (t.kind === 'path') sum += t.progress + 1;
      else if (t.kind === 'home') {
        sum += maxProg + 1 + t.progress;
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
  const boardSize = stateBoardSize(state);
  const maxProg = maxPathProgressFor(boardSize);
  const safeSet = safeCellsFor(boardSize);
  const rules = resolveGameRules({ ...state.rules, boardSize });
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
    if (old.progress + dice <= maxProg) {
      next[actionSeat][token] = { kind: 'path', progress: old.progress + dice };
    } else {
      const homeStep = (old.progress + dice) - maxProg;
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
  const preMoveSeatProgress = Array.from({ length: boardSize }, (_, s) =>
    seatTotalProgress(state.tokens[s] || [], boardSize)
  );
  const maxOverallProgress = Math.max(...preMoveSeatProgress);
  const landed = next[actionSeat][token];
  if (landed.kind === 'path') {
    const destCell = absoluteCell(actionSeat, landed.progress, boardSize);
    if (!safeSet.has(destCell)) {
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
          if (tokenPos.kind === 'path' && absoluteCell(opponent, tokenPos.progress, boardSize) === destCell) {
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
    // 2-player ends at 1st finish; 3-4 players at 2nd finish; 5-8 players at 3rd podium finish (or 1 left).
    const podiumCap = totalPlayers <= 2 ? 1 : totalPlayers <= 4 ? 2 : 3;
    isMatchFinished = updatedRankings.length >= podiumCap || unfinishedSeats.length <= 1;
  }

  const nextScores =
    rules.mode === 'blitz'
      ? Array.from({ length: boardSize }, (_, idx) => state.scores?.[idx] ?? 0)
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
    nextPlayer = getNextPlayer(player, remainingTurnSeats, boardSize);
  } else if (captured || dice === 6 || (rules.homeBonusRoll && pawnReachedHome)) {
    earnsExtraTurn = true;
    nextPlayer = player;
  } else {
    nextPlayer = getNextPlayer(player, remainingTurnSeats, boardSize);
  }

  const turnDurationMs = state.turnDurationMs || DEFAULT_TURN_DURATION_MS;
  const playerName = state.players.find((p) => p.seat === player)?.name || `Player ${player + 1}`;
  const teamLabel =
    boardSize === 4
      ? winningTeam === 0
        ? 'Team Gold (Red & Yellow)'
        : 'Team Emerald (Green & Blue)'
      : winningTeam === 0
        ? `Team Gold (${boardSize === 6 ? '3v3' : '4v4'})`
        : `Team Emerald (${boardSize === 6 ? '3v3' : '4v4'})`;

  let notice: TurnNotice | null = null;
  if (isMatchFinished) {
    if (rules.mode === 'team' && winningTeam !== undefined && winningTeam !== null) {
      notice = {
        type: 'podium_finish',
        message: `${teamLabel} wins Team ${boardSize === 6 ? '3v3' : boardSize === 8 ? '4v4' : '2v2'}!`,
        seat: player,
        playerName,
        timestamp: now,
      };
    } else if (justFinished && playerRank && playerRank >= 2) {
      const ord = playerRank === 2 ? '2nd' : `${playerRank}th`.replace('3th', '3rd');
      notice = {
        type: 'podium_finish',
        message: `${playerName} finished in ${ord} Place! Match complete.`,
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
    const ord = playerRank === 1 ? '1st' : playerRank === 2 ? '2nd' : `${playerRank ?? 1}th`;
    notice = {
      type: 'podium_finish',
      message:
        rules.mode === 'team'
          ? `${playerName} finished all 4 pawns! Now assisting teammate on future turns.`
          : `${playerName} finished in ${ord} Place! 🏆 Play continues for podium finishes.`,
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

  const nextCapturedSeats = Array.from({ length: boardSize }, (_, idx) => Boolean(state.capturedSeats?.[idx]));
  if (captured) {
    nextCapturedSeats[player] = true;
    nextCapturedSeats[actionSeat] = true;
  }

  const nextLastCapturedBy: (PlayerIndex | null)[] = Array.from(
    { length: boardSize },
    (_, idx) => state.lastCapturedBy?.[idx] ?? null
  );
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
  const boardSize = stateBoardSize(state);
  const sixes = value === 6 ? state.consecutiveSixes + 1 : 0;
  const remainingSeats = getRemainingSeats(state);
  const turnDurationMs = state.turnDurationMs || DEFAULT_TURN_DURATION_MS;
  const playerName = state.players.find((p) => p.seat === player)?.name || `Player ${player + 1}`;
  const rules = resolveGameRules({ ...state.rules, boardSize });

  const nextDeadRolls =
    rules.pitySixThreshold > 0 ? Array.from({ length: boardSize }, (_, idx) => state.deadRolls?.[idx] ?? 0) : undefined;
  const allBase = (state.tokens[actionSeat] || []).every((t) => t.kind === 'base');

  if (rules.strictThreeSixes && sixes >= 3) {
    if (nextDeadRolls) nextDeadRolls[player] = 0;
    return {
      ...state,
      currentPlayer: getNextPlayer(player, remainingSeats, boardSize),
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
    const nextPlayer = getNextPlayer(player, remainingSeats, boardSize);
    return {
      ...state,
      currentPlayer: nextPlayer,
      dice: null,
      consecutiveSixes: 0,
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
export function previewTokenDestination(
  pos: TokenPosition,
  dice: number,
  rules?: GameRules,
  boardSize?: BoardSize
): TokenPosition | null {
  const bs = resolveBoardSize(boardSize ?? rules?.boardSize);
  const maxProg = maxPathProgressFor(bs);
  if (!isLegalMove(pos, dice, rules, bs)) return null;
  if (pos.kind === 'base') return { kind: 'path', progress: 0 };
  if (pos.kind === 'path') {
    if (pos.progress + dice <= maxProg) {
      return { kind: 'path', progress: pos.progress + dice };
    }
    return { kind: 'home', progress: pos.progress + dice - maxProg };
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
  const boardSize = stateBoardSize(state);
  const safeSet = safeCellsFor(boardSize);
  if (safeSet.has(cell)) return false;
  const maxProg = maxPathProgressFor(boardSize);
  const pathLen = pathLengthFor(boardSize);
  const rules = resolveGameRules({ ...state.rules, boardSize });
  for (const opp of state.players) {
    if (isSameTeam(opp.seat, seat, rules)) continue;
    const oppTokens = state.tokens[opp.seat] || [];
    for (const oppPos of oppTokens) {
      if (oppPos.kind !== 'path' || oppPos.progress >= maxProg) continue;
      const oppCell = absoluteCell(opp.seat, oppPos.progress, boardSize);
      let dist = (cell - oppCell + pathLen) % pathLen;
      if (dist === 0) dist = pathLen;
      if (dist >= 1 && dist <= 6 && oppPos.progress + dist <= maxProg) {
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
  const boardSize = stateBoardSize(state);
  const safeSet = safeCellsFor(boardSize);
  const actionSeat = effectiveActionSeat(state, seat);
  const pos = state.tokens[actionSeat]?.[tokenIdx];
  const rules = resolveGameRules({ ...state.rules, boardSize });
  if (!pos || !canTokenAdvanceWithState(state, actionSeat, pos, dice)) return null;
  const destination = previewTokenDestination(pos, dice, rules, boardSize);
  if (!destination) return null;

  let isCapture = false;
  let capturedFortressBlocked = false;
  let isSafe = false;
  let isThreatenedAfterMove = false;
  const isHomeLane = destination.kind === 'home' && destination.progress < HOME_LENGTH;
  const isGoal = destination.kind === 'home' && destination.progress >= HOME_LENGTH;

  if (destination.kind === 'path') {
    const cell = absoluteCell(actionSeat, destination.progress, boardSize);
    isSafe = safeSet.has(cell);
    if (!isSafe) {
      for (const opp of state.players) {
        if (isSameTeam(opp.seat, actionSeat, rules)) continue;
        const hasOppOnCell = (state.tokens[opp.seat] || []).some(
          (oppPos) => oppPos.kind === 'path' && absoluteCell(opp.seat, oppPos.progress, boardSize) === cell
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

  const boardSize = stateBoardSize(state);
  const safeSet = safeCellsFor(boardSize);
  const actionSeat = effectiveActionSeat(state, seat);
  const rules = resolveGameRules({ ...state.rules, boardSize });
  const profileDifficulty =
    difficulty ?? state.players.find((p) => p.seat === seat)?.botDifficulty ?? 'balanced';

  let bestToken = legal[0];
  let bestScore = -Infinity;

  for (const tokenIdx of legal) {
    const cur = state.tokens[actionSeat]?.[tokenIdx];
    if (!cur) continue;
    const outcome = previewMoveOutcome(state, seat, tokenIdx, dice);
    const dest = outcome?.destination ?? previewTokenDestination(cur, dice, rules, boardSize);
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
      const destCell = absoluteCell(actionSeat, dest.progress, boardSize);
      if (outcome?.isCapture) {
        let capturedProgress = 0;
        for (const opp of state.players) {
          if (isSameTeam(opp.seat, actionSeat, rules)) continue;
          for (const oppPos of state.tokens[opp.seat] || []) {
            if (oppPos.kind === 'path' && absoluteCell(opp.seat, oppPos.progress, boardSize) === destCell) {
              capturedProgress = Math.max(capturedProgress, oppPos.progress);
            }
          }
        }
        const captureWeight = profileDifficulty === 'hunter' ? 8_500 : profileDifficulty === 'casual' ? 3_200 : 6_000;
        score += captureWeight + capturedProgress * 20;
      } else if (safeSet.has(destCell)) {
        score += profileDifficulty === 'hunter' ? 1_100 : 1_450;
      }

      // Bonus for forming a fortress pair when pairFortress is enabled
      if (rules.pairFortress && !safeSet.has(destCell)) {
        const allyOnCell = (state.tokens[actionSeat] || []).some(
          (pos, idx) => idx !== tokenIdx && pos.kind === 'path' && absoluteCell(actionSeat, pos.progress, boardSize) === destCell
        );
        if (allyOnCell) score += profileDifficulty === 'hunter' ? 2_400 : 1_600;
      }

      if (cur.kind === 'path') {
        const oldCell = absoluteCell(actionSeat, cur.progress, boardSize);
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
