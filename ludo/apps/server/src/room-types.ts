import { createHmac, randomBytes } from 'node:crypto';
import type {
  BotDifficulty,
  GameMode,
  GameRules,
  GameState,
  Player,
  PlayerIndex,
} from '@ludo/game-engine';
import type {
  AccountType,
  AchievementRecord,
  DailyQuestRecord,
  LinkAccountResponse,
  MatchHistoryRecord,
  PlayerProfile,
  PlayerStatsRecord,
} from './persistence.js';
import type { AccessTokenVerifier } from './auth.js';

export const DEFAULT_MAX_HOSTED_ROOMS_PER_SESSION = 3;
export const DEFAULT_MAX_TOTAL_ROOMS = 2_000;
export const DEFAULT_MAX_FAILED_JOINS = 10;
export const DEFAULT_FAILED_JOIN_LOCK_MS = 30_000;
export const DEFAULT_MAX_SOCKET_CONNECTS_PER_WINDOW = 60;
export const DEFAULT_CONNECT_WINDOW_MS = 10_000;
export const DEFAULT_LOBBY_IDLE_TTL_MS = 15 * 60_000;
export const DEFAULT_FINISHED_ROOM_TTL_MS = 60 * 60_000;
export const DEFAULT_PLAYING_IDLE_TTL_MS = 2 * 60 * 60_000;
export const CLEANUP_SWEEP_INTERVAL_MS = 60_000;

export const COLORS = ['red', 'green', 'yellow', 'blue', 'purple', 'orange', 'teal', 'pink'] as const;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const SESSION_GRACE_MS = 60_000;
export const TURN_DISCONNECT_MAX_WAIT_MS = 5_000;
export const MAX_PROCESSED_ACTIONS = 2_000;
export const MAX_HISTORY_SNAPSHOTS = 100;
export const SESSION_SECRET_MIN_LENGTH = 32;

export const VALID_AVATARS = new Set(['raja', 'rani', 'prince', 'scholar', 'warrior', 'mystic']);
export const BOT_PROFILES: ReadonlyArray<{ name: string; avatarId: string }> = [
  { name: 'Maharaja Bot', avatarId: 'raja' },
  { name: 'Rani Bot', avatarId: 'rani' },
  { name: 'Vikram Bot', avatarId: 'warrior' },
  { name: 'Meera Bot', avatarId: 'mystic' },
  { name: 'Arjun Bot', avatarId: 'prince' },
  { name: 'Kavya Bot', avatarId: 'scholar' },
  { name: 'Dev Bot', avatarId: 'warrior' },
  { name: 'Tara Bot', avatarId: 'rani' },
];
export const TABLE_REACTIONS: Record<string, { emoji: string; label: string }> = {
  nice_roll: { emoji: '🎲', label: 'Nice roll!' },
  watch_out: { emoji: '⚔️', label: 'Watch out!' },
  lucky: { emoji: '🍀', label: 'Lucky!' },
  gg: { emoji: '👑', label: 'GG!' },
  hurry: { emoji: '⏳', label: 'Your move!' },
  clap: { emoji: '👏', label: 'Well played!' },
};

export const cleanAvatarId = (value: unknown, fallback = 'raja'): string => {
  const id = String(value ?? '').trim().toLowerCase();
  return VALID_AVATARS.has(id) ? id : fallback;
};

export const cleanBotDifficulty = (value: unknown): BotDifficulty =>
  value === 'casual' || value === 'hunter' ? value : 'balanced';

export const PUBLIC_QUEUE_WAIT_MS = () =>
  Math.max(1_000, Number(process.env.PUBLIC_QUEUE_WAIT_MS || 12_000));

/** Placeholders that must never reach production, even if they are long enough. */
export const INSECURE_SESSION_SECRETS = new Set([
  'ludo-secret-session-key-development',
  'replace-for-local-development',
  'change-me',
  'changeme',
  'secret',
]);

/**
 * Resolves the HMAC key used to hash session tokens.
 *
 * Production must supply a strong secret: a missing, short or placeholder value
 * aborts startup instead of silently signing tokens with a published key.
 * Outside production an ephemeral random key is generated when none is usable,
 * so local runs never depend on a constant baked into the repository. Sessions
 * signed with the ephemeral key end with the process, which matches the
 * in-memory session store used in development.
 */
export function resolveSessionSecret(): string {
  const raw = process.env.SESSION_SECRET?.trim();
  const isProduction = process.env.NODE_ENV === 'production';
  const usable = !!raw && raw.length >= SESSION_SECRET_MIN_LENGTH && !INSECURE_SESSION_SECRETS.has(raw);

  if (usable) return raw!;

  if (isProduction) {
    throw new Error(
      'SESSION_SECRET is missing or too weak for production. ' +
        `Set SESSION_SECRET to at least ${SESSION_SECRET_MIN_LENGTH} random characters ` +
        '(for example: openssl rand -hex 32). Refusing to start.'
    );
  }

  if (process.env.NODE_ENV !== 'test') {
    console.warn(
      raw
        ? '[ludo] SESSION_SECRET is a placeholder or shorter than 32 characters; using an ephemeral development key instead.'
        : '[ludo] SESSION_SECRET is not set; using an ephemeral development key (sessions end when the process restarts).'
    );
  }
  return randomBytes(32).toString('hex');
}

export const SESSION_SECRET = resolveSessionSecret();

export type RoomPlayer = Player & { connected: boolean; socketId?: string; lastSeenAt: number };

/** Per-match counters for the victory screen. They live on the room, not in the engine. */
export type MatchStats = {
  startedAt: number;
  finishedAt?: number;
  /** Dice rolls, i.e. turns taken. */
  rolls: number;
  captures: number;
  /** Moves that landed on a safe cell where no capture can happen. */
  safeMoves: number;
};

export const makeMatchStats = (): MatchStats => ({ startedAt: Date.now(), rolls: 0, captures: 0, safeMoves: 0 });

export type MatchAward = {
  key: 'hunter' | 'fortress' | 'lucky_sixes' | 'blitz_mvp';
  title: string;
  description: string;
  seat: PlayerIndex;
  playerName: string;
  xpBonus: number;
};

export type RoomSnapshot = GameState & {
  roomCode: string;
  host: string;
  invitationPath: string;
  players: RoomPlayer[];
  /** Server wall clock at snapshot time; clients pair it with turnExpiresAt to ignore device clock skew. */
  serverNow: number;
  matchStats: MatchStats;
  rematchReadyIds?: string[];
  autopilotSeats?: boolean[];
  spectatorCount?: number;
  awards?: MatchAward[];
};

export type Session = {
  id: string;
  sessionRowId: string;
  authUserId?: string;
  accountType: AccountType;
  name: string;
  avatarId: string;
  tokenHash: string;
  roomCode?: string;
};

export type ActionResult = {
  ok: boolean;
  error?: string;
  version?: number;
  value?: number;
  state?: RoomSnapshot;
  history?: RoomSnapshot[];
  reconnected?: boolean;
  spectating?: boolean;
  roomCode?: string;
  autoMoved?: boolean;
  autoToken?: number;
  autoReason?: 'single' | 'timeout';
};

export type LudoServiceOptions = {
  invitationOrigin?: string;
  sessionGraceMs?: number;
  botDelayMs?: number;
  verifyAccessToken?: AccessTokenVerifier;
  maxHostedRoomsPerSession?: number;
  maxTotalRooms?: number;
  maxFailedJoins?: number;
  failedJoinLockMs?: number;
  maxSocketConnectsPerWindow?: number;
  lobbyIdleTtlMs?: number;
  finishedRoomTtlMs?: number;
  playingIdleTtlMs?: number;
};

export type RoomSpectator = {
  id: string;
  name: string;
  avatarId: string;
  socketId: string;
};

export type PublicQueueEntry = {
  bucketKey: string;
  mode: GameMode;
  targetCount: 2 | 4 | 6 | 8;
  sessionId: string;
  socketId: string;
  name: string;
  avatarId: string;
  rules?: GameRules;
  joinedAt: number;
};

export type Room = {
  code: string;
  matchId: string;
  host: string;
  players: Map<string, RoomPlayer>;
  spectators: Map<string, RoomSpectator>;
  state: GameState;
  expiryTimers: Map<string, NodeJS.Timeout>;
  turnTimer?: NodeJS.Timeout;
  turnTimerVersion?: number;
  botTimer?: NodeJS.Timeout;
  blitzTimer?: NodeJS.Timeout;
  actionTail: Promise<void>;
  processedActions: Map<string, ActionResult>;
  snapshotHistory: Map<number, RoomSnapshot>;
  matchStats: MatchStats;
  rematchReadyIds: Set<string>;
  seatCaptures: number[];
  seatSafeMoves: number[];
  seatSixes: number[];
  consecutiveTimeouts: number[];
  autopilotSeats: boolean[];
  awards?: MatchAward[];
  statsRecorded: boolean;
  kickedPlayerIds: Set<string>;
  lastActivityAt: number;
};

export type ActionEnvelope = {
  roomCode?: string;
  actionId?: string;
  token?: number;
  expectedVersion?: number;
  clientVersion?: number;
  deterministicDice?: number;
  avatarId?: string;
  name?: string;
  rules?: GameRules;
  botCount?: number;
  botId?: string;
  botDifficulty?: BotDifficulty;
  reactionId?: string;
  ready?: boolean;
  turnSeconds?: number;
};

export type ActiveMatchSummary = {
  roomCode: string;
  matchId: string;
  status: GameState['status'];
  version: number;
  seat: PlayerIndex;
  currentPlayer: PlayerIndex;
  turnExpiresAt?: number;
  turnDurationMs?: number;
  playerCount: number;
  lastPersistedAt: number;
};

export type ProfileBundle = {
  profile: PlayerProfile;
  stats: PlayerStatsRecord;
  achievements: AchievementRecord[];
  dailyQuests: DailyQuestRecord[];
  matchHistory: MatchHistoryRecord[];
  activeMatch: ActiveMatchSummary | null;
};

export type AccountSyncResult = {
  status: LinkAccountResponse['status'];
  profile: PlayerProfile;
  guestProfile?: PlayerProfile;
  linkedFromGuestId?: string;
  requiresDecision?: boolean;
  stats: PlayerStatsRecord;
  achievements: AchievementRecord[];
  dailyQuests: DailyQuestRecord[];
  matchHistory: MatchHistoryRecord[];
  activeMatch: ActiveMatchSummary | null;
};

export class HttpRequestError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'HttpRequestError';
  }
}

export const cleanName = (value: unknown) =>
  String(value ?? '').trim().replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 16);

export const makeCode = () => randomBytes(3).toString('hex').toUpperCase();

export const hashToken = (token: string) =>
  createHmac('sha256', SESSION_SECRET).update(token).digest('hex');

export const isValidCode = (code: string) => /^[A-Z0-9]{6}$/.test(code);

export const actionIdOf = (value: unknown): string | undefined => {
  if (typeof value === 'object' && value !== null && typeof (value as ActionEnvelope).actionId === 'string') {
    return (value as ActionEnvelope).actionId!.slice(0, 100);
  }
  return undefined;
};

export const roomCodeOf = (value: unknown): string => {
  if (typeof value === 'string') return value.trim().toUpperCase();
  if (typeof value === 'object' && value !== null) {
    return String((value as ActionEnvelope).roomCode || '').trim().toUpperCase();
  }
  return '';
};
