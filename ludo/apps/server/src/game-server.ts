import { createHmac, randomBytes, randomInt } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import {
  initialState,
  startGame,
  roll,
  moveToken,
  forfeitTurn,
  getNextPlayer,
  chooseBotMove,
  effectiveActionSeat,
  finishBlitzGame,
  normalizeRules,
  resolveGameRules,
  shouldTriggerPitySix,
  teamOf,
  type BotDifficulty,
  type GameMode,
  type GameRules,
  type GameState,
  type Player,
  type PlayerIndex,
  type TokenPosition,
  legalTokens,
  absoluteCell,
  SAFE_CELLS,
  DEFAULT_TURN_DURATION_MS,
  TURN_DURATION_OPTIONS,
} from '@ludo/game-engine';
import type {
  AccountType,
  AchievementRecord,
  DailyQuestKey,
  DailyQuestRecord,
  LinkAccountResponse,
  MatchHistoryRecord,
  MatchParticipantResult,
  Persistence,
  PersistedRoom,
  PlayerProfile,
  PlayerStatsRecord,
} from './persistence.js';
import { computeLevel, computeWinRate } from './persistence.js';
import {
  AuthVerificationError,
  createSupabaseTokenVerifier,
  isSupabaseAuthConfigured,
  type AccessTokenVerifier,
  type VerifiedAuthUser,
} from './auth.js';

const DEFAULT_MAX_HOSTED_ROOMS_PER_SESSION = 3;
const DEFAULT_MAX_TOTAL_ROOMS = 2_000;
const DEFAULT_MAX_FAILED_JOINS = 10;
const DEFAULT_FAILED_JOIN_LOCK_MS = 30_000;
const DEFAULT_MAX_SOCKET_CONNECTS_PER_WINDOW = 60;
const DEFAULT_CONNECT_WINDOW_MS = 10_000;
const DEFAULT_LOBBY_IDLE_TTL_MS = 15 * 60_000;
const DEFAULT_FINISHED_ROOM_TTL_MS = 60 * 60_000;
const DEFAULT_PLAYING_IDLE_TTL_MS = 2 * 60 * 60_000;
const CLEANUP_SWEEP_INTERVAL_MS = 60_000;

const COLORS = ['red', 'green', 'yellow', 'blue'] as const;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 4;
const SESSION_GRACE_MS = 60_000;
const TURN_DISCONNECT_MAX_WAIT_MS = 5_000;
const MAX_PROCESSED_ACTIONS = 2_000;
const MAX_HISTORY_SNAPSHOTS = 100;
const SESSION_SECRET_MIN_LENGTH = 32;

const VALID_AVATARS = new Set(['raja', 'rani', 'prince', 'scholar', 'warrior', 'mystic']);
const BOT_PROFILES: ReadonlyArray<{ name: string; avatarId: string }> = [
  { name: 'Maharaja Bot', avatarId: 'raja' },
  { name: 'Rani Bot', avatarId: 'rani' },
  { name: 'Vikram Bot', avatarId: 'warrior' },
  { name: 'Meera Bot', avatarId: 'mystic' },
];
const TABLE_REACTIONS: Record<string, { emoji: string; label: string }> = {
  nice_roll: { emoji: '🎲', label: 'Nice roll!' },
  watch_out: { emoji: '⚔️', label: 'Watch out!' },
  lucky: { emoji: '🍀', label: 'Lucky!' },
  gg: { emoji: '👑', label: 'GG!' },
  hurry: { emoji: '⏳', label: 'Your move!' },
  clap: { emoji: '👏', label: 'Well played!' },
};

const cleanAvatarId = (value: unknown, fallback = 'raja'): string => {
  const id = String(value ?? '').trim().toLowerCase();
  return VALID_AVATARS.has(id) ? id : fallback;
};

const cleanBotDifficulty = (value: unknown): BotDifficulty =>
  value === 'casual' || value === 'hunter' ? value : 'balanced';

const PUBLIC_QUEUE_WAIT_MS = () =>
  Math.max(1_000, Number(process.env.PUBLIC_QUEUE_WAIT_MS || 12_000));

/** Placeholders that must never reach production, even if they are long enough. */
const INSECURE_SESSION_SECRETS = new Set([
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
function resolveSessionSecret(): string {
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

const SESSION_SECRET = resolveSessionSecret();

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

const makeMatchStats = (): MatchStats => ({ startedAt: Date.now(), rolls: 0, captures: 0, safeMoves: 0 });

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
type Session = {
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
type RoomSpectator = {
  id: string;
  name: string;
  avatarId: string;
  socketId: string;
};
type PublicQueueEntry = {
  bucketKey: string;
  mode: GameMode;
  targetCount: 2 | 4;
  sessionId: string;
  socketId: string;
  name: string;
  avatarId: string;
  rules?: GameRules;
  joinedAt: number;
};
type Room = {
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
  seatCaptures: [number, number, number, number];
  seatSafeMoves: [number, number, number, number];
  seatSixes: [number, number, number, number];
  consecutiveTimeouts: [number, number, number, number];
  autopilotSeats: [boolean, boolean, boolean, boolean];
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

const cleanName = (value: unknown) => String(value ?? '').trim().replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 16);
const makeCode = () => randomBytes(3).toString('hex').toUpperCase();
const hashToken = (token: string) => createHmac('sha256', SESSION_SECRET).update(token).digest('hex');
const isValidCode = (code: string) => /^[A-Z0-9]{6}$/.test(code);

const actionIdOf = (value: unknown): string | undefined => {
  if (typeof value === 'object' && value !== null && typeof (value as ActionEnvelope).actionId === 'string') {
    return (value as ActionEnvelope).actionId!.slice(0, 100);
  }
  return undefined;
};

const roomCodeOf = (value: unknown): string => {
  if (typeof value === 'string') return value.trim().toUpperCase();
  if (typeof value === 'object' && value !== null) {
    return String((value as ActionEnvelope).roomCode || '').trim().toUpperCase();
  }
  return '';
};

export class LudoService {
  private readonly rooms = new Map<string, Room>();
  private readonly sessions = new Map<string, Session>();
  private readonly socketSessions = new Map<string, Session>();
  private readonly socketRateLimits = new Map<string, { count: number; resetAt: number }>();
  private readonly failedJoins = new Map<string, { count: number; lockedUntil: number; updatedAt: number }>();
  private readonly connectAttempts = new Map<string, { count: number; resetAt: number }>();
  private readonly pendingPersistence = new Set<Promise<unknown>>();
  private readonly publicQueue = new Map<string, PublicQueueEntry>();
  private readonly queueTimers = new Map<string, NodeJS.Timeout>();
  private readonly queueWaitEndsAt = new Map<string, number>();
  private readonly socketIndex = new Map<string, Socket>();
  private cleanupTimer?: NodeJS.Timeout;
  private io?: Server;
  private readonly invitationOrigin: string;
  private readonly sessionGraceMs: number;
  private readonly botDelayMs: number;
  private readonly verifyAccessToken: AccessTokenVerifier;
  private readonly maxHostedRoomsPerSession: number;
  private readonly maxTotalRooms: number;
  private readonly maxFailedJoins: number;
  private readonly failedJoinLockMs: number;
  private readonly maxSocketConnectsPerWindow: number;
  private readonly lobbyIdleTtlMs: number;
  private readonly finishedRoomTtlMs: number;
  private readonly playingIdleTtlMs: number;
  private closed = false;

  constructor(private readonly persistence: Persistence, originOrOptions: string | LudoServiceOptions = 'http://localhost:5173') {
    if (typeof originOrOptions === 'string') {
      this.invitationOrigin = originOrOptions;
      this.sessionGraceMs = SESSION_GRACE_MS;
      this.botDelayMs = process.env.NODE_ENV === 'test' ? 40 : 750;
      this.verifyAccessToken = createSupabaseTokenVerifier();
      this.maxHostedRoomsPerSession = DEFAULT_MAX_HOSTED_ROOMS_PER_SESSION;
      this.maxTotalRooms = DEFAULT_MAX_TOTAL_ROOMS;
      this.maxFailedJoins = DEFAULT_MAX_FAILED_JOINS;
      this.failedJoinLockMs = DEFAULT_FAILED_JOIN_LOCK_MS;
      this.maxSocketConnectsPerWindow = DEFAULT_MAX_SOCKET_CONNECTS_PER_WINDOW;
      this.lobbyIdleTtlMs = DEFAULT_LOBBY_IDLE_TTL_MS;
      this.finishedRoomTtlMs = DEFAULT_FINISHED_ROOM_TTL_MS;
      this.playingIdleTtlMs = DEFAULT_PLAYING_IDLE_TTL_MS;
    } else {
      this.invitationOrigin = originOrOptions.invitationOrigin ?? 'http://localhost:5173';
      this.sessionGraceMs = originOrOptions.sessionGraceMs ?? SESSION_GRACE_MS;
      this.botDelayMs = originOrOptions.botDelayMs ?? (process.env.NODE_ENV === 'test' ? 40 : 750);
      this.verifyAccessToken = originOrOptions.verifyAccessToken ?? createSupabaseTokenVerifier();
      this.maxHostedRoomsPerSession = originOrOptions.maxHostedRoomsPerSession ?? DEFAULT_MAX_HOSTED_ROOMS_PER_SESSION;
      this.maxTotalRooms = originOrOptions.maxTotalRooms ?? DEFAULT_MAX_TOTAL_ROOMS;
      this.maxFailedJoins = originOrOptions.maxFailedJoins ?? DEFAULT_MAX_FAILED_JOINS;
      this.failedJoinLockMs = originOrOptions.failedJoinLockMs ?? DEFAULT_FAILED_JOIN_LOCK_MS;
      this.maxSocketConnectsPerWindow =
        originOrOptions.maxSocketConnectsPerWindow ?? DEFAULT_MAX_SOCKET_CONNECTS_PER_WINDOW;
      this.lobbyIdleTtlMs = originOrOptions.lobbyIdleTtlMs ?? DEFAULT_LOBBY_IDLE_TTL_MS;
      this.finishedRoomTtlMs = originOrOptions.finishedRoomTtlMs ?? DEFAULT_FINISHED_ROOM_TTL_MS;
      this.playingIdleTtlMs = originOrOptions.playingIdleTtlMs ?? DEFAULT_PLAYING_IDLE_TTL_MS;
    }
  }

  public trackPersistence<T>(promise: Promise<T>): Promise<T> {
    const p = promise.then(() => undefined, () => undefined);
    this.pendingPersistence.add(p);
    p.finally(() => this.pendingPersistence.delete(p));
    return promise;
  }

  public async flushPersistence(): Promise<void> {
    while (this.pendingPersistence.size > 0) {
      await Promise.all([...this.pendingPersistence]);
    }
  }

  private clearRoomTimers(room: Room): void {
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = undefined;
    }
    this.clearBotTimer(room);
    if (room.blitzTimer) {
      clearTimeout(room.blitzTimer);
      room.blitzTimer = undefined;
    }
    for (const timer of room.expiryTimers.values()) {
      clearTimeout(timer);
    }
    room.expiryTimers.clear();
  }

  private createRoomRecord(
    code: string,
    host: string,
    players: Map<string, RoomPlayer>,
    state: GameState,
    matchId = randomBytes(8).toString('hex')
  ): Room {
    return {
      code,
      matchId,
      host,
      players,
      spectators: new Map(),
      state,
      expiryTimers: new Map(),
      turnTimer: undefined,
      turnTimerVersion: undefined,
      botTimer: undefined,
      blitzTimer: undefined,
      actionTail: Promise.resolve(),
      processedActions: new Map(),
      snapshotHistory: new Map(),
      matchStats: makeMatchStats(),
      rematchReadyIds: new Set(),
      seatCaptures: [0, 0, 0, 0],
      seatSafeMoves: [0, 0, 0, 0],
      seatSixes: [0, 0, 0, 0],
      consecutiveTimeouts: [0, 0, 0, 0],
      autopilotSeats: [false, false, false, false],
      awards: undefined,
      statsRecorded: state.status === 'finished',
      kickedPlayerIds: new Set(),
      lastActivityAt: Date.now(),
    };
  }

  public close(): void {
    this.closed = true;
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = undefined;
    }
    for (const room of this.rooms.values()) {
      this.clearRoomTimers(room);
    }
    for (const timer of this.queueTimers.values()) {
      clearTimeout(timer);
    }
    this.queueTimers.clear();
    this.queueWaitEndsAt.clear();
    this.publicQueue.clear();
  }

  async init() {
    await this.persistence.init();
    if (this.persistence.loadSessions) {
      const savedSessions = await this.persistence.loadSessions();
      for (const s of savedSessions) {
        const canonicalId = s.playerId || s.id;
        this.sessions.set(s.tokenHash, {
          id: canonicalId,
          sessionRowId: s.id,
          ...(s.authUserId ? { authUserId: s.authUserId } : {}),
          accountType: s.authUserId ? 'google' : 'guest',
          name: s.name,
          avatarId: cleanAvatarId(s.avatarId),
          tokenHash: s.tokenHash,
        });
      }
    }
    for (const saved of await this.persistence.loadRooms()) {
      const players = new Map(
        saved.players.map((player) => [
          player.id,
          { ...player, connected: Boolean(player.isBot), lastSeenAt: Date.now() },
        ])
      );
      const room = this.createRoomRecord(saved.code, saved.host, players, saved.state, saved.matchId || undefined);
      this.recordSnapshot(room);
      this.rooms.set(saved.code, room);
    }
  }

  private socketIpOf(socket: Socket): string {
    const useForwarded = process.env.NODE_ENV === 'production' || process.env.TRUST_PROXY === '1';
    let raw = '';
    if (useForwarded) {
      const forwarded = socket.handshake.headers['x-forwarded-for'];
      const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
      if (first) raw = first.split(',')[0]?.trim() || '';
    }
    if (!raw) {
      raw = socket.handshake.address || 'unknown';
    }
    return raw.startsWith('::ffff:') ? raw.slice(7) : raw;
  }

  private checkConnectBurst(ip: string): boolean {
    const now = Date.now();
    const rec = this.connectAttempts.get(ip);
    if (!rec || now > rec.resetAt) {
      this.connectAttempts.set(ip, { count: 1, resetAt: now + DEFAULT_CONNECT_WINDOW_MS });
      return true;
    }
    rec.count += 1;
    return rec.count <= this.maxSocketConnectsPerWindow;
  }

  private checkRateLimit(socketId: string, maxPerSec = process.env.NODE_ENV === 'test' ? 1000 : 35): boolean {
    const now = Date.now();
    const record = this.socketRateLimits.get(socketId);
    if (!record || now > record.resetAt) {
      this.socketRateLimits.set(socketId, { count: 1, resetAt: now + 1000 });
      return true;
    }
    record.count++;
    return record.count <= maxPerSec;
  }

  private checkRoomAbuse(keys: string[]): { allowed: boolean; message?: string } {
    const now = Date.now();
    for (const key of keys) {
      const rec = this.failedJoins.get(key);
      if (rec && now < rec.lockedUntil) {
        return { allowed: false, message: 'Too many failed join attempts. Please wait.' };
      }
    }
    return { allowed: true };
  }

  private recordFailedJoin(keys: string[]) {
    const now = Date.now();
    for (const key of keys) {
      const rec = this.failedJoins.get(key) || { count: 0, lockedUntil: 0, updatedAt: now };
      if (now - rec.updatedAt > this.failedJoinLockMs && now >= rec.lockedUntil) {
        rec.count = 0;
      }
      rec.count += 1;
      rec.updatedAt = now;
      if (rec.count >= this.maxFailedJoins) {
        rec.lockedUntil = now + this.failedJoinLockMs;
        rec.count = 0;
      }
      this.failedJoins.set(key, rec);
    }
  }

  private countActiveHostedRooms(sessionId: string): number {
    let count = 0;
    for (const room of this.rooms.values()) {
      if (room.host === sessionId && room.state.status !== 'finished') {
        count += 1;
      }
    }
    return count;
  }

  private checkRoomCreationAllowed(sessionId: string): { allowed: boolean; error?: string } {
    if (this.rooms.size >= this.maxTotalRooms) {
      return { allowed: false, error: 'Server room capacity reached. Please try again shortly.' };
    }
    if (this.countActiveHostedRooms(sessionId) >= this.maxHostedRoomsPerSession) {
      return { allowed: false, error: 'Too many active rooms. Please close or finish an existing room first.' };
    }
    return { allowed: true };
  }

  public async cleanupAbandonedRooms(now = Date.now()): Promise<number> {
    let removed = 0;
    for (const [code, room] of this.rooms.entries()) {
      const hasConnectedHuman = [...room.players.values()].some((p) => !p.isBot && p.connected);
      const idleMs = now - room.lastActivityAt;

      let expired = false;
      if (room.state.status === 'finished') {
        expired = !hasConnectedHuman && idleMs >= this.finishedRoomTtlMs;
      } else if (room.state.status === 'lobby') {
        expired = !hasConnectedHuman && idleMs >= this.lobbyIdleTtlMs;
      } else if (room.state.status === 'playing') {
        expired = !hasConnectedHuman && idleMs >= this.playingIdleTtlMs;
      }

      if (!expired) continue;

      this.clearRoomTimers(room);
      this.rooms.delete(code);
      for (const sess of this.sessions.values()) {
        if (sess.roomCode === code) {
          sess.roomCode = undefined;
        }
      }
      for (const sess of this.socketSessions.values()) {
        if (sess.roomCode === code) {
          sess.roomCode = undefined;
        }
      }
      await this.trackPersistence(this.persistence.deleteRoom(code)).catch(() => {});
      removed += 1;
    }

    for (const [key, rec] of this.failedJoins.entries()) {
      if (now >= rec.lockedUntil && now - rec.updatedAt > Math.max(60_000, this.failedJoinLockMs * 2)) {
        this.failedJoins.delete(key);
      }
    }
    for (const [key, rec] of this.connectAttempts.entries()) {
      if (now > rec.resetAt) {
        this.connectAttempts.delete(key);
      }
    }
    for (const [key, rec] of this.socketRateLimits.entries()) {
      if (now > rec.resetAt) {
        this.socketRateLimits.delete(key);
      }
    }

    return removed;
  }

  public async getPlayerStatsRecord(playerId: string, fallbackName = 'Guest', fallbackAvatarId = 'raja'): Promise<PlayerStatsRecord> {
    const existing = this.persistence.getPlayerStats
      ? await this.persistence.getPlayerStats(playerId).catch(() => null)
      : null;
    if (existing) return existing;
    return {
      id: playerId,
      name: fallbackName,
      avatarId: cleanAvatarId(fallbackAvatarId),
      matchesPlayed: 0,
      wins: 0,
      podiums: 0,
      captures: 0,
      xp: 0,
      updatedAt: Date.now(),
    };
  }

  public async getLeaderboard(limit = 20): Promise<PlayerStatsRecord[]> {
    if (!this.persistence.getLeaderboard) return [];
    return this.persistence.getLeaderboard(limit).catch(() => []);
  }

  public findActiveRoomForPlayer(playerId: string): Room | null {
    let lobbyMatch: Room | null = null;
    for (const room of this.rooms.values()) {
      if (!room.players.has(playerId)) continue;
      if (room.state.status === 'playing') return room;
      if (room.state.status === 'lobby' && !lobbyMatch) {
        lobbyMatch = room;
      }
    }
    return lobbyMatch;
  }

  public getActiveMatchSummary(playerId: string): ActiveMatchSummary | null {
    const room = this.findActiveRoomForPlayer(playerId);
    if (!room) return null;
    const player = room.players.get(playerId);
    return {
      roomCode: room.code,
      matchId: room.matchId,
      status: room.state.status,
      version: room.state.version,
      seat: player?.seat ?? 0,
      currentPlayer: room.state.currentPlayer,
      turnExpiresAt: room.state.turnExpiresAt ?? undefined,
      turnDurationMs: room.state.turnDurationMs,
      playerCount: room.players.size,
      lastPersistedAt: Date.now(),
    };
  }

  private buildFallbackProfile(
    playerId: string,
    fallbackName = 'Guest',
    fallbackAvatarId = 'raja',
    stats?: PlayerStatsRecord,
    accountType: AccountType = 'guest'
  ): PlayerProfile {
    const totalGames = stats?.matchesPlayed ?? 0;
    const wins = stats?.wins ?? 0;
    const xp = stats?.xp ?? 0;
    const now = Date.now();
    return {
      id: playerId,
      accountType,
      username: stats?.name || fallbackName,
      avatarId: cleanAvatarId(stats?.avatarId, fallbackAvatarId),
      xp,
      level: computeLevel(xp),
      totalGames,
      wins,
      losses: Math.max(0, totalGames - wins),
      podiums: stats?.podiums ?? 0,
      captures: stats?.captures ?? 0,
      winRate: computeWinRate(wins, totalGames),
      mergedFromGuestIds: [],
      createdAt: stats?.updatedAt ?? now,
      lastActiveAt: stats?.updatedAt ?? now,
    };
  }

  public async getProfileBundle(
    playerId: string,
    fallbackName = 'Guest',
    fallbackAvatarId = 'raja',
    accountType: AccountType = 'guest'
  ): Promise<ProfileBundle> {
    const [profileRecord, stats, achievements, dailyQuests, matchHistory] = await Promise.all([
      this.persistence.getProfile ? this.persistence.getProfile(playerId).catch(() => null) : Promise.resolve(null),
      this.getPlayerStatsRecord(playerId, fallbackName, fallbackAvatarId),
      this.persistence.getAchievements ? this.persistence.getAchievements(playerId).catch(() => []) : Promise.resolve([]),
      this.persistence.getDailyQuests ? this.persistence.getDailyQuests(playerId).catch(() => []) : Promise.resolve([]),
      this.persistence.getMatchHistory ? this.persistence.getMatchHistory(playerId, 20).catch(() => []) : Promise.resolve([]),
    ]);
    const profile =
      profileRecord || this.buildFallbackProfile(playerId, fallbackName, fallbackAvatarId, stats, accountType);
    return {
      profile,
      stats,
      achievements,
      dailyQuests,
      matchHistory,
      activeMatch: this.getActiveMatchSummary(profile.id),
    };
  }

  private async rekeyActiveRoomPlayer(
    oldPlayerId: string,
    nextPlayerId: string,
    nextName: string,
    nextAvatarId: string
  ): Promise<void> {
    if (!oldPlayerId || !nextPlayerId || oldPlayerId === nextPlayerId) return;
    for (const room of this.rooms.values()) {
      const existing = room.players.get(oldPlayerId);
      if (!existing || room.players.has(nextPlayerId)) continue;

      room.players.delete(oldPlayerId);
      const updatedPlayer: RoomPlayer = {
        ...existing,
        id: nextPlayerId,
        name: nextName,
        avatarId: cleanAvatarId(nextAvatarId, existing.avatarId),
      };
      room.players.set(nextPlayerId, updatedPlayer);
      if (room.host === oldPlayerId) {
        room.host = nextPlayerId;
      }
      room.state = {
        ...room.state,
        players: room.state.players.map((p) =>
          p.id === oldPlayerId
            ? { ...p, id: nextPlayerId, name: nextName, avatarId: updatedPlayer.avatarId }
            : p
        ),
      };
      if (room.rematchReadyIds.delete(oldPlayerId)) {
        room.rematchReadyIds.add(nextPlayerId);
      }
      const timer = room.expiryTimers.get(oldPlayerId);
      if (timer) {
        room.expiryTimers.delete(oldPlayerId);
        room.expiryTimers.set(nextPlayerId, timer);
      }
      await this.save(room);
      this.emitRoom(this.io, room, room.state.status === 'lobby' ? 'lobby_updated' : 'room_state');
    }
  }

  private async applyVerifiedGoogleToSession(
    session: Session,
    verified: VerifiedAuthUser,
    decision: 'auto' | 'merge_guest' | 'use_account' = 'auto'
  ): Promise<LinkAccountResponse> {
    if (session.accountType === 'google' && session.authUserId && session.authUserId !== verified.authUserId) {
      throw new AuthVerificationError(
        'ACCOUNT_MISMATCH',
        'This session is already bound to a different Google account. Sign out before switching accounts.'
      );
    }

    if (this.persistence.ensureProfile) {
      await this.persistence.ensureProfile({
        id: session.id,
        username: session.name,
        avatarId: session.avatarId,
        accountType: session.accountType,
        authUserId: session.authUserId,
      });
    }

    if (session.accountType === 'google' && session.authUserId === verified.authUserId && this.persistence.getProfile) {
      const current = await this.persistence.getProfile(session.id);
      if (current) {
        session.name = current.username;
        session.avatarId = cleanAvatarId(current.avatarId, session.avatarId);
        return { status: 'signed_in', profile: current };
      }
    }

    if (!this.persistence.linkGuestToGoogleAccount) {
      const stats = await this.getPlayerStatsRecord(session.id, session.name, session.avatarId);
      const fallback = this.buildFallbackProfile(
        verified.authUserId,
        cleanName(verified.displayName) || session.name,
        session.avatarId,
        stats,
        'google'
      );
      return { status: 'signed_in', profile: fallback };
    }

    const linkResult = await this.persistence.linkGuestToGoogleAccount({
      guestPlayerId: session.accountType === 'guest' ? session.id : undefined,
      authUserId: verified.authUserId,
      googleSub: verified.googleSub,
      email: verified.email,
      suggestedName: cleanName(verified.displayName) || cleanName(session.name),
      avatarId: session.avatarId,
      decision,
    });

    if (linkResult.status === 'conflict') {
      return linkResult;
    }

    const oldPlayerId = session.id;
    session.id = linkResult.profile.id;
    session.authUserId = verified.authUserId;
    session.accountType = 'google';
    session.name = linkResult.profile.username;
    session.avatarId = cleanAvatarId(linkResult.profile.avatarId, session.avatarId);

    if (this.persistence.bindSessionToAccount) {
      await this.trackPersistence(
        this.persistence.bindSessionToAccount(session.sessionRowId, linkResult.profile.id, verified.authUserId)
      ).catch(() => {});
    }

    if (oldPlayerId !== linkResult.profile.id) {
      for (const candidate of this.sessions.values()) {
        if (candidate !== session && candidate.tokenHash === session.tokenHash) {
          candidate.id = linkResult.profile.id;
          candidate.authUserId = verified.authUserId;
          candidate.accountType = 'google';
          candidate.name = session.name;
          candidate.avatarId = session.avatarId;
        }
      }
      if (linkResult.status === 'linked_new' || linkResult.status === 'merged') {
        await this.rekeyActiveRoomPlayer(oldPlayerId, linkResult.profile.id, session.name, session.avatarId);
      }
    }

    const activeRoom = this.findActiveRoomForPlayer(session.id);
    if (activeRoom) {
      session.roomCode = activeRoom.code;
    }

    return linkResult;
  }

  private async emitSessionPayload(
    socket: Socket,
    sessionToken: string,
    session: Session,
    linkConflict?: LinkAccountResponse
  ) {
    const bundle = await this.getProfileBundle(session.id, session.name, session.avatarId, session.accountType);
    socket.emit('session', {
      sessionToken,
      playerId: session.id,
      authUserId: session.authUserId,
      accountType: session.accountType,
      name: session.name,
      avatarId: session.avatarId,
      profile: bundle.profile,
      stats: bundle.stats,
      achievements: bundle.achievements,
      dailyQuests: bundle.dailyQuests,
      matchHistory: bundle.matchHistory,
      activeMatch: bundle.activeMatch,
      ...(linkConflict ? { linkConflict } : {}),
    });
  }

  public async authenticateHttpToken(accessToken: string): Promise<VerifiedAuthUser> {
    return this.verifyAccessToken(accessToken, { checkRevocation: true });
  }

  public async syncHttpAuthSession(input: {
    accessToken: string;
    sessionToken?: string;
    decision?: 'auto' | 'merge_guest' | 'use_account';
  }): Promise<AccountSyncResult> {
    const verified = await this.verifyAccessToken(input.accessToken, { checkRevocation: true });
    let guestSession: Session | undefined;
    const rawSessionToken = String(input.sessionToken || '').trim();
    if (rawSessionToken) {
      const tokenHash = hashToken(rawSessionToken);
      guestSession = this.sessions.get(tokenHash);
      if (!guestSession && this.persistence.loadSession) {
        const persisted = await this.persistence.loadSession(tokenHash);
        if (persisted) {
          const canonicalId = persisted.playerId || persisted.id;
          guestSession = {
            id: canonicalId,
            sessionRowId: persisted.id,
            ...(persisted.authUserId ? { authUserId: persisted.authUserId } : {}),
            accountType: persisted.authUserId ? 'google' : 'guest',
            name: persisted.name,
            avatarId: cleanAvatarId(persisted.avatarId),
            tokenHash: persisted.tokenHash,
          };
          this.sessions.set(guestSession.tokenHash, guestSession);
        }
      }
    }

    let linkResult: LinkAccountResponse;
    if (guestSession) {
      linkResult = await this.applyVerifiedGoogleToSession(guestSession, verified, input.decision || 'auto');
    } else if (this.persistence.linkGuestToGoogleAccount) {
      linkResult = await this.persistence.linkGuestToGoogleAccount({
        authUserId: verified.authUserId,
        googleSub: verified.googleSub,
        email: verified.email,
        suggestedName: cleanName(verified.displayName) || 'Player',
        decision: input.decision || 'auto',
      });
    } else {
      throw new HttpRequestError(500, 'PERSISTENCE_UNAVAILABLE', 'Account persistence is not available');
    }

    const bundle = await this.getProfileBundle(
      linkResult.profile.id,
      linkResult.profile.username,
      linkResult.profile.avatarId,
      linkResult.profile.accountType
    );

    return {
      status: linkResult.status,
      profile: bundle.profile,
      ...(linkResult.guestProfile ? { guestProfile: linkResult.guestProfile } : {}),
      ...(linkResult.linkedFromGuestId ? { linkedFromGuestId: linkResult.linkedFromGuestId } : {}),
      ...(linkResult.requiresDecision ? { requiresDecision: linkResult.requiresDecision } : {}),
      stats: bundle.stats,
      achievements: bundle.achievements,
      dailyQuests: bundle.dailyQuests,
      matchHistory: bundle.matchHistory,
      activeMatch: bundle.activeMatch,
    };
  }

  public async getHttpProfileBundle(verified: VerifiedAuthUser): Promise<ProfileBundle> {
    let profile = this.persistence.getProfileByAuthUserId
      ? await this.persistence.getProfileByAuthUserId(verified.authUserId)
      : null;
    if (!profile && this.persistence.ensureProfile) {
      profile = await this.persistence.ensureProfile({
        id: verified.authUserId,
        username: cleanName(verified.displayName) || 'Player',
        avatarId: 'raja',
        accountType: 'google',
        authUserId: verified.authUserId,
        googleSub: verified.googleSub,
        email: verified.email,
      });
    }
    const targetId = profile?.id || verified.authUserId;
    return this.getProfileBundle(targetId, profile?.username || 'Player', profile?.avatarId || 'raja', 'google');
  }

  public async updateVerifiedHttpProfile(
    verified: VerifiedAuthUser,
    body: Record<string, unknown>
  ): Promise<ProfileBundle> {
    const forbiddenFields = ['xp', 'level', 'wins', 'losses', 'totalGames', 'matchesPlayed', 'podiums', 'captures', 'id', 'playerId', 'authUserId'];
    for (const key of forbiddenFields) {
      if (key in body) {
        throw new HttpRequestError(403, 'FORBIDDEN_FIELD', `Field "${key}" is server-authoritative and cannot be modified by clients`);
      }
    }

    const bundle = await this.getHttpProfileBundle(verified);
    const nextName = body.username !== undefined ? cleanName(body.username) : body.name !== undefined ? cleanName(body.name) : undefined;
    const nextAvatar = body.avatarId !== undefined ? cleanAvatarId(body.avatarId, bundle.profile.avatarId) : undefined;

    if (body.username !== undefined && !nextName) {
      throw new HttpRequestError(400, 'INVALID_USERNAME', 'Username must contain 1-16 valid characters');
    }

    if (this.persistence.updateProfileDetails && (nextName || nextAvatar)) {
      await this.persistence.updateProfileDetails(bundle.profile.id, {
        ...(nextName ? { username: nextName } : {}),
        ...(nextAvatar ? { avatarId: nextAvatar } : {}),
      });
    }

    for (const s of this.sessions.values()) {
      if (s.id === bundle.profile.id) {
        if (nextName) s.name = nextName;
        if (nextAvatar) s.avatarId = nextAvatar;
      }
    }

    const activeRoom = this.findActiveRoomForPlayer(bundle.profile.id);
    if (activeRoom && activeRoom.state.status === 'lobby') {
      const player = activeRoom.players.get(bundle.profile.id);
      if (player) {
        if (nextName) player.name = nextName;
        if (nextAvatar) player.avatarId = nextAvatar;
        activeRoom.state = initialState(
          [...activeRoom.players.values()],
          activeRoom.state.version,
          activeRoom.state.turnDurationMs,
          activeRoom.state.rules
        );
        await this.save(activeRoom);
        this.emitRoom(this.io, activeRoom, 'lobby_updated');
      }
    }

    return this.getHttpProfileBundle(verified);
  }

  private snapshot(room: Room): RoomSnapshot {
    const readyIds = new Set(room.rematchReadyIds);
    for (const p of room.players.values()) {
      if (p.isBot) readyIds.add(p.id);
    }
    const hasAutopilot = room.autopilotSeats.some(Boolean);
    return {
      ...room.state,
      roomCode: room.code,
      host: room.host,
      invitationPath: `${this.invitationOrigin}/?room=${room.code}`,
      players: [...room.players.values()],
      serverNow: Date.now(),
      matchStats: room.matchStats,
      rematchReadyIds: [...readyIds],
      ...(hasAutopilot ? { autopilotSeats: [...room.autopilotSeats] } : {}),
      ...(room.spectators.size > 0 ? { spectatorCount: room.spectators.size } : {}),
      ...(room.awards && room.awards.length > 0 ? { awards: room.awards } : {}),
    };
  }

  /** Rebuilds lobby state with players ordered by seat while preserving version, timer, and rules. */
  private rebuildLobbyState(room: Room, rules = room.state.rules) {
    const sortedPlayers = [...room.players.values()].sort((a, b) => a.seat - b.seat);
    room.players.clear();
    for (const p of sortedPlayers) {
      room.players.set(p.id, p);
    }
    room.state = initialState(sortedPlayers, room.state.version, room.state.turnDurationMs, rules);
  }

  private recordSnapshot(room: Room): RoomSnapshot {
    const snap = this.snapshot(room);
    room.snapshotHistory.set(snap.version, snap);
    while (room.snapshotHistory.size > MAX_HISTORY_SNAPSHOTS) {
      const oldest = room.snapshotHistory.keys().next().value;
      if (oldest !== undefined) room.snapshotHistory.delete(oldest);
    }
    return snap;
  }

  private async save(room: Room) {
    room.lastActivityAt = Date.now();
    await this.trackPersistence(
      this.persistence.saveRoom({
        code: room.code,
        matchId: room.matchId,
        host: room.host,
        players: [...room.players.values()].map(({ connected, socketId, lastSeenAt, ...player }) => player),
        state: room.state,
        lastPersistedAt: room.lastActivityAt,
      })
    );
  }

  private sendError(ack: ((value: ActionResult) => void) | undefined, error: string, isObjectCall = false, room?: Room) {
    if (isObjectCall && room) {
      ack?.({ ok: false, error, version: room.state.version, state: this.snapshot(room) });
    } else {
      ack?.({ ok: false, error });
    }
  }

  private emitRoom(io: Server | undefined, room: Room, event = 'room_state', extraPayload?: Record<string, unknown>) {
    room.lastActivityAt = Date.now();
    const targetIo = io || this.io;
    const snap = this.recordSnapshot(room);
    if (targetIo) {
      if (extraPayload) {
        targetIo.to(room.code).emit(event, { ...snap, state: snap, ...extraPayload });
      } else {
        targetIo.to(room.code).emit(event, snap);
      }
      if (event !== 'room_state') {
        targetIo.to(room.code).emit('room_state', snap);
      }
    }
  }

  private attach(socket: Socket, session: Session, room: Room) {
    const player = room.players.get(session.id);
    if (!player) return false;
    const wasDisconnected = !player.connected;
    player.connected = true;
    player.socketId = socket.id;
    player.lastSeenAt = Date.now();
    session.roomCode = room.code;
    socket.join(room.code);
    this.socketSessions.set(socket.id, session);

    const pendingExpiry = room.expiryTimers.get(session.id);
    if (pendingExpiry) {
      clearTimeout(pendingExpiry);
      room.expiryTimers.delete(session.id);
    }

    // If the active player reconnects during grace, restore a valid turn window
    // so they can act on their preserved state instead of timing out immediately.
    if (wasDisconnected && room.state.status === 'playing' && room.state.currentPlayer === player.seat) {
      const duration = room.state.turnDurationMs || DEFAULT_TURN_DURATION_MS;
      const now = Date.now();
      if (!room.state.turnExpiresAt || room.state.turnExpiresAt <= now + 500 || room.state.turnExpiresAt > now + duration) {
        room.state.turnExpiresAt = now + duration;
        this.resetTurnTimer(room);
      }
    }
    return true;
  }

  private async session(socket: Socket): Promise<Session> {
    const rawToken = String(socket.handshake.auth?.sessionToken || '').trim();
    const rawAccessToken = String(socket.handshake.auth?.accessToken || '').trim();
    let session: Session | null = null;
    let activeToken = rawToken;

    if (rawToken) {
      const tokenHash = hashToken(rawToken);
      session = this.sessions.get(tokenHash) || null;
      if (!session && this.persistence.loadSession) {
        const persisted = await this.persistence.loadSession(tokenHash);
        if (persisted) {
          const canonicalId = persisted.playerId || persisted.id;
          session = {
            id: canonicalId,
            sessionRowId: persisted.id,
            ...(persisted.authUserId ? { authUserId: persisted.authUserId } : {}),
            accountType: persisted.authUserId ? 'google' : 'guest',
            name: persisted.name,
            avatarId: cleanAvatarId(persisted.avatarId),
            tokenHash: persisted.tokenHash,
          };
          this.sessions.set(session.tokenHash, session);
        }
      }
    }

    if (!session) {
      const newToken = randomBytes(24).toString('hex');
      const tokenHash = hashToken(newToken);
      const guestId = randomBytes(8).toString('hex');
      session = {
        id: guestId,
        sessionRowId: guestId,
        accountType: 'guest',
        name: 'Guest',
        avatarId: 'raja',
        tokenHash,
      };
      this.sessions.set(session.tokenHash, session);
      await this.trackPersistence(
        this.persistence.saveSession({
          id: session.sessionRowId,
          playerId: session.id,
          name: session.name,
          avatarId: session.avatarId,
          tokenHash: session.tokenHash,
        })
      ).catch(() => {});
      activeToken = newToken;
    }

    let linkConflict: LinkAccountResponse | undefined;
    if (rawAccessToken) {
      try {
        const verified = await this.verifyAccessToken(rawAccessToken, { checkRevocation: true });
        const linkResult = await this.applyVerifiedGoogleToSession(session, verified, 'auto');
        if (linkResult.status === 'conflict') {
          linkConflict = linkResult;
        }
      } catch (err) {
        const authErr =
          err instanceof AuthVerificationError
            ? err
            : new AuthVerificationError('INVALID_TOKEN', 'Authentication token rejected');
        socket.emit('auth_error', { code: authErr.code, message: authErr.message });
      }
    }

    const activeRoom = this.findActiveRoomForPlayer(session.id);
    if (activeRoom) {
      session.roomCode = activeRoom.code;
    }

    this.socketSessions.set(socket.id, session);
    await this.emitSessionPayload(socket, activeToken, session, linkConflict);
    return session;
  }

  private queueAction(room: Room, actionId: string | undefined, action: () => Promise<ActionResult>): Promise<ActionResult> {
    const run = room.actionTail.then(async () => {
      if (actionId) {
        const previous = room.processedActions.get(actionId);
        if (previous) return previous;
      }
      try {
        const result = await action();
        if (actionId) {
          room.processedActions.set(actionId, result);
          while (room.processedActions.size > MAX_PROCESSED_ACTIONS) {
            const oldest = room.processedActions.keys().next().value;
            if (oldest !== undefined) room.processedActions.delete(oldest);
          }
        }
        return result;
      } catch (err) {
        return { ok: false, error: (err as Error).message };
      }
    });
    room.actionTail = run.then(() => undefined, () => undefined);
    return run;
  }

  private clearBotTimer(room: Room) {
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = undefined;
    }
  }

  private rollDiceValue(state: GameState, seat: PlayerIndex, deterministicDice?: number): { value: number; isPitySix: boolean } {
    if (
      process.env.NODE_ENV === 'test' &&
      typeof deterministicDice === 'number' &&
      deterministicDice >= 1 &&
      deterministicDice <= 6
    ) {
      return { value: deterministicDice, isPitySix: false };
    }
    if (shouldTriggerPitySix(state, seat)) {
      return { value: 6, isPitySix: true };
    }
    return { value: randomInt(1, 7), isPitySix: false };
  }

  private scheduleBotTurnIfNeeded(room: Room) {
    this.clearBotTimer(room);
    if (room.state.status !== 'playing') return;
    const active = [...room.players.values()].find((p) => p.seat === room.state.currentPlayer);
    const isAutopilot = active && (active.isBot || room.autopilotSeats[active.seat]);
    if (!isAutopilot) return;

    const expectedVersion = room.state.version;
    const delay = room.state.dice === null ? this.botDelayMs : Math.max(40, Math.round(this.botDelayMs * 0.7));
    room.botTimer = setTimeout(() => {
      this.runBotStep(room.code, expectedVersion).catch(() => {});
    }, delay);
  }

  private async runBotStep(roomCode: string, expectedVersion: number): Promise<void> {
    const room = this.rooms.get(roomCode);
    if (!room) return;

    await this.queueAction(room, undefined, async () => {
      if (room.state.status !== 'playing' || room.state.version !== expectedVersion) {
        return { ok: false, error: 'Stale bot timer' };
      }
      const actor = [...room.players.values()].find((p) => p.seat === room.state.currentPlayer);
      if (!actor || (!actor.isBot && !room.autopilotSeats[actor.seat])) {
        return { ok: false, error: 'Active seat is not controlled by AI' };
      }

      if (room.state.dice === null) {
        const { value, isPitySix } = this.rollDiceValue(room.state, actor.seat);
        room.state = roll(room.state, actor.seat, value);
        if (isPitySix && room.state.lastNotice) {
          room.state = {
            ...room.state,
            lastNotice: {
              type: 'pity_six',
              message: `🌟 Pity 6 awarded to ${actor.name}!`,
              seat: actor.seat,
              playerName: actor.name,
              dice: 6,
              timestamp: Date.now(),
            },
          };
        }
        room.matchStats.rolls += 1;
        if (value === 6) room.seatSixes[actor.seat] = (room.seatSixes[actor.seat] || 0) + 1;
        const postRollLegal =
          room.state.status === 'playing' && room.state.dice !== null
            ? legalTokens(room.state, actor.seat, room.state.dice)
            : [];

        this.resetTurnTimer(room);
        await this.save(room);
        this.emitRoom(this.io, room, 'dice_rolled', {
          seat: actor.seat,
          playerName: actor.name,
          value,
          hasLegalMoves: postRollLegal.length > 0,
          legalCount: postRollLegal.length,
          autoMoved: false,
          isExtraTurn: value === 6,
        });
        return { ok: true, value, version: room.state.version, state: this.snapshot(room) };
      }

      const activeDice = room.state.dice;
      const chosenToken = chooseBotMove(room.state, actor.seat, activeDice, actor.botDifficulty);
      if (chosenToken !== null) {
        return this.executeAuthoritativeMove(room, actor.seat, chosenToken);
      }
      return this.forfeitActiveTurn(room, actor.seat, actor.name);
    });
  }

  private createBotPlayer(
    seat: PlayerIndex,
    usedNames: Set<string>,
    botDifficulty: BotDifficulty = 'balanced'
  ): RoomPlayer {
    const profile = BOT_PROFILES[seat % BOT_PROFILES.length] ?? BOT_PROFILES[0];
    let botName = profile.name;
    let suffix = 2;
    while (usedNames.has(botName)) {
      botName = `${profile.name.replace(/ Bot$/, '')} ${suffix} Bot`.slice(0, 16);
      suffix += 1;
    }
    usedNames.add(botName);
    return {
      id: `bot_${seat}_${randomBytes(3).toString('hex')}`,
      name: botName,
      color: COLORS[seat],
      seat,
      isBot: true,
      botDifficulty,
      avatarId: profile.avatarId,
      connected: true,
      lastSeenAt: Date.now(),
    };
  }

  private scheduleBlitzTimer(room: Room) {
    if (room.blitzTimer) {
      clearTimeout(room.blitzTimer);
      room.blitzTimer = undefined;
    }
    if (room.state.status !== 'playing' || !room.state.blitzEndsAt) return;
    const delayMs = Math.max(0, room.state.blitzEndsAt - Date.now());
    const expectedMatchId = room.matchId;
    room.blitzTimer = setTimeout(() => {
      this.handleBlitzExpiration(room.code, expectedMatchId).catch(() => {});
    }, delayMs);
  }

  private async handleBlitzExpiration(roomCode: string, expectedMatchId: string): Promise<void> {
    const room = this.rooms.get(roomCode);
    if (!room) return;
    await this.queueAction(room, undefined, async () => {
      if (room.state.status !== 'playing' || room.matchId !== expectedMatchId) {
        return { ok: false, error: 'Stale blitz timer' };
      }
      room.state = finishBlitzGame(room.state, Date.now());
      if (!room.matchStats.finishedAt) room.matchStats.finishedAt = Date.now();
      this.clearRoomTimers(room);
      await this.recordFinishedMatchStats(room);
      await this.save(room);
      this.emitRoom(this.io, room, 'room_state');
      return { ok: true, version: room.state.version, state: this.snapshot(room) };
    });
  }

  private resetTurnTimer(room: Room) {
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = undefined;
    }
    if (room.state.status !== 'playing') {
      this.clearBotTimer(room);
      if (room.blitzTimer) {
        clearTimeout(room.blitzTimer);
        room.blitzTimer = undefined;
      }
      return;
    }

    const expectedVersion = room.state.version;
    room.turnTimerVersion = expectedVersion;
    const now = Date.now();
    const duration = room.state.turnDurationMs || (Number(process.env.TURN_TIMEOUT_SECONDS || 30) * 1000);
    let deadline = room.state.turnExpiresAt ?? (now + duration);

    const activePlayer = [...room.players.values()].find((p) => p.seat === room.state.currentPlayer);
    if (activePlayer && !activePlayer.connected && !activePlayer.isBot) {
      const disconnectWait = Math.min(this.sessionGraceMs, TURN_DISCONNECT_MAX_WAIT_MS);
      const disconnectDeadline = Math.max(now, activePlayer.lastSeenAt) + disconnectWait;
      if (deadline > disconnectDeadline) {
        deadline = disconnectDeadline;
        room.state.turnExpiresAt = deadline;
      }
    }

    const delayMs = Math.max(0, deadline - now);

    room.turnTimer = setTimeout(() => {
      this.handleTurnTimeout(room.code, expectedVersion).catch(() => {});
    }, delayMs);

    this.scheduleBlitzTimer(room);
    this.scheduleBotTurnIfNeeded(room);
  }

  public async forceTurnTimeout(roomCode: string): Promise<ActionResult> {
    const room = this.rooms.get(roomCode);
    if (!room) return { ok: false, error: 'Room not found' };
    return this.handleTurnTimeout(roomCode, room.state.version);
  }

  public setRoomTurnDuration(roomCode: string, durationMs: number): void {
    const room = this.rooms.get(roomCode);
    if (room) {
      room.state.turnDurationMs = durationMs;
      if (room.state.status === 'playing') {
        room.state.turnExpiresAt = Date.now() + durationMs;
        this.resetTurnTimer(room);
        this.emitRoom(this.io, room);
      }
    }
  }

  private computeMatchAwards(room: Room): MatchAward[] {
    const awards: MatchAward[] = [];
    const players = [...room.players.values()];
    if (players.length === 0) return awards;

    const rules = resolveGameRules(room.state.rules);
    const byCapture = [...players].sort(
      (a, b) => (room.seatCaptures[b.seat] || 0) - (room.seatCaptures[a.seat] || 0) || a.seat - b.seat
    );
    if ((room.seatCaptures[byCapture[0].seat] || 0) >= 1) {
      awards.push({
        key: 'hunter',
        title: 'Royal Hunter',
        description: `${room.seatCaptures[byCapture[0].seat]} capture${room.seatCaptures[byCapture[0].seat] > 1 ? 's' : ''}`,
        seat: byCapture[0].seat,
        playerName: byCapture[0].name,
        xpBonus: 25,
      });
    }

    const bySafe = [...players].sort(
      (a, b) => (room.seatSafeMoves[b.seat] || 0) - (room.seatSafeMoves[a.seat] || 0) || a.seat - b.seat
    );
    if ((room.seatSafeMoves[bySafe[0].seat] || 0) >= 3) {
      awards.push({
        key: 'fortress',
        title: 'Fortress Keeper',
        description: `${room.seatSafeMoves[bySafe[0].seat]} safe landings`,
        seat: bySafe[0].seat,
        playerName: bySafe[0].name,
        xpBonus: 15,
      });
    }

    const bySixes = [...players].sort(
      (a, b) => (room.seatSixes[b.seat] || 0) - (room.seatSixes[a.seat] || 0) || a.seat - b.seat
    );
    if ((room.seatSixes[bySixes[0].seat] || 0) >= 3) {
      awards.push({
        key: 'lucky_sixes',
        title: 'Golden Die',
        description: `${room.seatSixes[bySixes[0].seat]} sixes rolled`,
        seat: bySixes[0].seat,
        playerName: bySixes[0].name,
        xpBonus: 15,
      });
    }

    if (rules.mode === 'blitz' && room.state.scores) {
      const byScore = [...players].sort(
        (a, b) => (room.state.scores?.[b.seat] || 0) - (room.state.scores?.[a.seat] || 0) || a.seat - b.seat
      );
      const topScore = room.state.scores[byScore[0].seat] || 0;
      if (topScore > 0) {
        awards.push({
          key: 'blitz_mvp',
          title: 'Blitz Champion',
          description: `${topScore} Blitz points`,
          seat: byScore[0].seat,
          playerName: byScore[0].name,
          xpBonus: 25,
        });
      }
    }

    return awards;
  }

  private async recordFinishedMatchStats(room: Room) {
    if (room.state.status !== 'finished' || room.statsRecorded) {
      return;
    }
    room.statsRecorded = true;
    room.awards = this.computeMatchAwards(room);
    const awardsBySeat = new Map<number, number>();
    for (const award of room.awards) {
      awardsBySeat.set(award.seat, (awardsBySeat.get(award.seat) || 0) + award.xpBonus);
    }

    const rankings = room.state.rankings || [];
    const startedAt = room.matchStats?.startedAt || Date.now();
    const finishedAt = room.matchStats?.finishedAt || Date.now();
    const durationSeconds = Math.max(0, Math.round((finishedAt - startedAt) / 1000));
    const totalCaptures = room.seatCaptures.reduce((acc, n) => acc + n, 0);
    const rules = resolveGameRules(room.state.rules);
    const isTeamWinMode = rules.mode === 'team' && (room.state.winningTeam === 0 || room.state.winningTeam === 1);
    const winnerPlayer = [...room.players.values()].find((p) => p.seat === room.state.winner);

    const participants: MatchParticipantResult[] = [...room.players.values()].map((player) => {
      const isWinner = isTeamWinMode
        ? teamOf(player.seat) === room.state.winningTeam
        : room.state.winner === player.seat;
      const rankIdx = rankings.indexOf(player.seat);
      const rank = rankIdx >= 0 ? rankIdx + 1 : isWinner ? 1 : null;
      const isPodium = isWinner || rankIdx >= 0;
      const matchCaptures = room.seatCaptures[player.seat] || 0;
      const awardXp = awardsBySeat.get(player.seat) || 0;
      const xpEarned = player.isBot ? 0 : (isWinner ? 150 : isPodium ? 90 : 45) + matchCaptures * 20 + awardXp;
      return {
        playerId: player.id,
        seat: player.seat,
        username: player.name,
        color: player.color,
        isBot: Boolean(player.isBot),
        isWinner,
        rank,
        captures: matchCaptures,
        xpEarned,
      };
    });

    if (this.persistence.recordMatchOutcome) {
      await this.trackPersistence(
        this.persistence.recordMatchOutcome({
          matchId: room.matchId,
          roomCode: room.code,
          winnerPlayerId: winnerPlayer && !winnerPlayer.isBot ? winnerPlayer.id : undefined,
          winnerSeat: room.state.winner,
          rankings,
          totalTurns: room.matchStats?.rolls || 0,
          totalCaptures,
          durationSeconds,
          participants,
        })
      ).catch(() => {});
      return;
    }

    if (!this.persistence.upsertPlayerStats) {
      return;
    }
    for (const participant of participants) {
      if (participant.isBot) continue;
      const existing = await this.getPlayerStatsRecord(participant.playerId, participant.username, 'raja');
      const isPodium = participant.isWinner || rankings.includes(participant.seat as PlayerIndex);
      await this.trackPersistence(
        this.persistence.upsertPlayerStats({
          id: participant.playerId,
          name: participant.username,
          avatarId: existing.avatarId,
          matchesPlayed: existing.matchesPlayed + 1,
          wins: existing.wins + (participant.isWinner ? 1 : 0),
          podiums: existing.podiums + (isPodium ? 1 : 0),
          captures: existing.captures + participant.captures,
          xp: existing.xp + participant.xpEarned,
          updatedAt: Date.now(),
        })
      ).catch(() => {});
    }
  }

  private recordMoveStats(
    room: Room,
    seat: PlayerIndex,
    token: number,
    result: { captured: boolean; actedSeat?: PlayerIndex }
  ) {
    const stats = room.matchStats;
    if (!stats) return;
    if (result.captured) {
      stats.captures += 1;
      room.seatCaptures[seat] = (room.seatCaptures[seat] || 0) + 1;
    }
    const tokenSeat = result.actedSeat ?? seat;
    const landed = room.state.tokens[tokenSeat]?.[token];
    if (landed?.kind === 'path' && SAFE_CELLS.has(absoluteCell(tokenSeat, landed.progress))) {
      stats.safeMoves += 1;
      room.seatSafeMoves[seat] = (room.seatSafeMoves[seat] || 0) + 1;
    } else if (landed?.kind === 'home') {
      room.seatSafeMoves[seat] = (room.seatSafeMoves[seat] || 0) + 1;
    }
    if (room.state.status === 'finished' && !stats.finishedAt) {
      stats.finishedAt = Date.now();
    }
  }

  private pickRandomLegalToken(state: GameState, seat: PlayerIndex, dice: number): { token: number; legalCount: number } | null {
    const legal = legalTokens(state, seat, dice);
    if (legal.length === 0) return null;
    if (legal.length === 1) return { token: legal[0], legalCount: 1 };
    return { token: legal[randomInt(0, legal.length)], legalCount: legal.length };
  }

  private getTimeoutTargetSeats(room: Room): PlayerIndex[] {
    const finishedSet = new Set(room.state.rankings || []);
    const connectedSeats = [...room.players.values()]
      .filter((p) => p.connected && !finishedSet.has(p.seat))
      .map((p) => p.seat);
    const allOccupiedSeats = [...room.players.values()]
      .filter((p) => !finishedSet.has(p.seat))
      .map((p) => p.seat);
    return connectedSeats.length > 0 ? connectedSeats : allOccupiedSeats;
  }

  /**
   * Closes the seat of a player who left a live match.
   *
   * Deleting the player from `room.players` alone leaves their seat in the engine
   * state, so the rotation kept handing it a full turn clock that could only ever
   * time out (a dead 30 s every round), the seat still counted toward "two players
   * must finish", and its pawns stayed on the board. Dropping the seat from the
   * state — with its tokens — makes the rotation and the match-end rule skip it.
   * `rankings` is the podium order, so an unfinished leaver never enters it.
   */
  private retireSeat(room: Room, seat: PlayerIndex, playerId: string): void {
    const players = room.state.players.filter((player) => player.id !== playerId);
    const occupiedSeats = new Set(players.map((player) => player.seat));
    const rankings = (room.state.rankings || []).filter((ranked) => ranked !== seat);
    const remainingSeats = players.map((player) => player.seat).filter((s) => !rankings.includes(s));
    const lostTurn = room.state.currentPlayer === seat;

    let next: GameState = {
      ...room.state,
      players,
      tokens: room.state.tokens.map((tokens, index) =>
        occupiedSeats.has(index as PlayerIndex) ? tokens : []
      ),
      rankings,
      version: room.state.version + 1,
      dice: lostTurn ? null : room.state.dice,
      consecutiveSixes: lostTurn ? 0 : room.state.consecutiveSixes,
    };

    // The turn this seat was holding moves on at once instead of expiring later.
    const advanceTurn = lostTurn || !remainingSeats.includes(next.currentPlayer);
    if (advanceTurn && remainingSeats.length > 0) {
      next = {
        ...next,
        currentPlayer: getNextPlayer(next.currentPlayer, remainingSeats),
        dice: null,
        consecutiveSixes: 0,
      };
    }

    if (remainingSeats.length <= 1) {
      // Nobody is left to beat: the vacant seat cannot finish, so the match ends.
      const winnerSeat = remainingSeats[0];
      next = {
        ...next,
        status: 'finished',
        winner: winnerSeat ?? next.winner,
        rankings: winnerSeat === undefined ? rankings : [...rankings, winnerSeat],
        turnExpiresAt: null,
      };
      if (!room.matchStats.finishedAt) room.matchStats.finishedAt = Date.now();
    } else if (advanceTurn) {
      const duration = next.turnDurationMs || DEFAULT_TURN_DURATION_MS;
      next = { ...next, turnExpiresAt: Date.now() + duration };
    }

    room.state = next;
    this.resetTurnTimer(room);
  }

  private async executeAuthoritativeMove(
    room: Room,
    seat: PlayerIndex,
    token: number,
    options?: { autoReason?: 'single' | 'timeout' }
  ): Promise<ActionResult> {
    if (room.state.status !== 'playing') {
      return { ok: false, error: 'Game is not active', version: room.state.version, state: this.snapshot(room) };
    }
    if (room.state.currentPlayer !== seat) {
      return { ok: false, error: 'not your turn', version: room.state.version, state: this.snapshot(room) };
    }
    if (room.state.rankings && room.state.rankings.includes(seat) && effectiveActionSeat(room.state, seat) === seat) {
      return { ok: false, error: 'Player already finished', version: room.state.version, state: this.snapshot(room) };
    }
    const activeDice = room.state.dice;
    if (activeDice === null) {
      return { ok: false, error: 'No active dice', version: room.state.version, state: this.snapshot(room) };
    }

    const legal = legalTokens(room.state, seat, activeDice);
    if (!Number.isInteger(token) || !legal.includes(token)) {
      return { ok: false, error: 'illegal token move', version: room.state.version, state: this.snapshot(room) };
    }

    const playerName = [...room.players.values()].find((p) => p.seat === seat)?.name || `Player ${seat + 1}`;
    const moveResult = moveToken(room.state, seat, token, activeDice);
    room.state = moveResult.state;

    if (options?.autoReason && !moveResult.winner && !moveResult.finished) {
      room.state = {
        ...room.state,
        lastNotice:
          options.autoReason === 'single'
            ? {
                type: 'auto_move',
                autoReason: 'single',
                message: 'Only one legal move — moving automatically.',
                seat,
                playerName,
                dice: activeDice,
                ...(moveResult.captureTag ? { captureTag: moveResult.captureTag } : {}),
                ...(moveResult.capturedSeat !== undefined ? { capturedSeat: moveResult.capturedSeat } : {}),
                timestamp: Date.now(),
              }
            : {
                type: 'timeout',
                autoReason: 'timeout',
                message: "Time's up! A random legal move was selected.",
                seat,
                playerName,
                dice: activeDice,
                ...(moveResult.captureTag ? { captureTag: moveResult.captureTag } : {}),
                ...(moveResult.capturedSeat !== undefined ? { capturedSeat: moveResult.capturedSeat } : {}),
                timestamp: Date.now(),
              },
      };
    }

    this.recordMoveStats(room, seat, token, moveResult);
    this.resetTurnTimer(room);
    await this.recordFinishedMatchStats(room);
    await this.save(room);

    this.emitRoom(this.io, room, 'token_moved', {
      seat,
      playerName,
      token,
      dice: activeDice,
      captured: moveResult.captured,
      capturedSeat: moveResult.capturedSeat,
      ...(moveResult.captureTag ? { captureTag: moveResult.captureTag } : {}),
      ...(moveResult.isRevenge ? { isRevenge: true } : {}),
      ...(moveResult.isBounty ? { isBounty: true } : {}),
      winner: moveResult.winner,
      finished: moveResult.finished,
      pawnReachedHome: moveResult.pawnReachedHome,
      rank: moveResult.rank,
      auto: Boolean(options?.autoReason),
      ...(options?.autoReason ? { autoReason: options.autoReason } : {}),
    });

    return {
      ok: true,
      version: room.state.version,
      state: this.snapshot(room),
      ...(options?.autoReason ? { autoMoved: true, autoToken: token, autoReason: options.autoReason } : {}),
    };
  }

  private async forfeitActiveTurn(
    room: Room,
    timedOutSeat: PlayerIndex,
    timedOutPlayerName: string
  ): Promise<ActionResult> {
    const previousDice = room.state.dice;
    const targetSeats = this.getTimeoutTargetSeats(room);
    room.state = forfeitTurn(room.state, targetSeats, Date.now());
    this.resetTurnTimer(room);
    await this.save(room);

    this.emitRoom(this.io, room, 'turn_timeout', {
      timedOutSeat,
      timedOutPlayer: timedOutPlayerName,
      hadRolled: previousDice !== null,
      previousDice,
      autoMoved: false,
      nextPlayerSeat: room.state.currentPlayer,
    });

    return { ok: true, version: room.state.version, autoMoved: false, state: this.snapshot(room) };
  }

  private async handleTurnTimeout(roomCode: string, expectedVersion: number): Promise<ActionResult> {
    const room = this.rooms.get(roomCode);
    if (!room) return { ok: false, error: 'Room not found' };

    return this.queueAction(room, undefined, async () => {
      if (room.state.status !== 'playing' || room.state.version !== expectedVersion) {
        return { ok: false, error: 'Stale timer' };
      }

      const timedOutSeat = room.state.currentPlayer;
      const finishedSet = new Set(room.state.rankings || []);
      const timedOutPlayer = [...room.players.values()].find((p) => p.seat === timedOutSeat);
      const timedOutPlayerName = timedOutPlayer?.name || `Player ${timedOutSeat + 1}`;

      // Ineligible or removed players cannot receive automated token moves; advance cleanly.
      if (!timedOutPlayer || finishedSet.has(timedOutSeat)) {
        return this.forfeitActiveTurn(room, timedOutSeat, timedOutPlayerName);
      }

      // Apply reconnect grace before taking automated action on a disconnected player's turn.
      if (!timedOutPlayer.connected && !timedOutPlayer.isBot) {
        const now = Date.now();
        const turnGraceMs = Math.min(this.sessionGraceMs, TURN_DISCONNECT_MAX_WAIT_MS);
        const graceEndsAt = timedOutPlayer.lastSeenAt + turnGraceMs;
        if (now < graceEndsAt) {
          room.state.turnExpiresAt = graceEndsAt;
          this.resetTurnTimer(room);
          return {
            ok: false,
            error: 'Player disconnected within grace period',
            version: room.state.version,
            state: this.snapshot(room),
          };
        }
        return this.forfeitActiveTurn(room, timedOutSeat, timedOutPlayerName);
      }

      const activateAutopilotIfRepeated = async () => {
        if (
          room.state.status === 'playing' &&
          timedOutPlayer.connected &&
          !timedOutPlayer.isBot
        ) {
          room.consecutiveTimeouts[timedOutSeat] = (room.consecutiveTimeouts[timedOutSeat] || 0) + 1;
          if (room.consecutiveTimeouts[timedOutSeat] >= 2 && !room.autopilotSeats[timedOutSeat]) {
            room.autopilotSeats[timedOutSeat] = true;
            this.scheduleBotTurnIfNeeded(room);
            this.emitRoom(this.io, room, 'room_state');
          }
        }
      };

      const previousDice = room.state.dice;
      const pick = previousDice !== null ? this.pickRandomLegalToken(room.state, timedOutSeat, previousDice) : null;
      if (previousDice !== null && pick !== null) {
        try {
          const moveResult = await this.executeAuthoritativeMove(room, timedOutSeat, pick.token, {
            autoReason: 'timeout',
          });
          if (moveResult.ok) {
            this.emitRoom(this.io, room, 'turn_timeout', {
              timedOutSeat,
              timedOutPlayer: timedOutPlayerName,
              hadRolled: true,
              previousDice,
              autoMoved: true,
              autoToken: pick.token,
              autoReason: 'timeout',
              legalCount: pick.legalCount,
              nextPlayerSeat: room.state.currentPlayer,
            });
            await activateAutopilotIfRepeated();
            return moveResult;
          }
        } catch {
          // Fall through to the forfeit path if the auto move could not be applied.
        }
      }

      const forfeitRes = await this.forfeitActiveTurn(room, timedOutSeat, timedOutPlayerName);
      await activateAutopilotIfRepeated();
      return forfeitRes;
    });
  }

  private bucketEntries(bucketKey: string): PublicQueueEntry[] {
    return [...this.publicQueue.values()]
      .filter((e) => e.bucketKey === bucketKey)
      .sort((a, b) => a.joinedAt - b.joinedAt);
  }

  private emitQueueStatus(bucketKey: string): void {
    const entries = this.bucketEntries(bucketKey);
    const timer = this.queueTimers.get(bucketKey);
    if (entries.length === 0) {
      if (timer) {
        clearTimeout(timer);
        this.queueTimers.delete(bucketKey);
      }
      this.queueWaitEndsAt.delete(bucketKey);
      return;
    }
    const first = entries[0];
    const waitEndsAt = this.queueWaitEndsAt.get(bucketKey) ?? (Date.now() + PUBLIC_QUEUE_WAIT_MS());
    for (const entry of entries) {
      const sock = this.socketIndex.get(entry.socketId);
      sock?.emit('public_queue_status', {
        queued: true,
        bucketKey,
        mode: first.mode,
        targetCount: first.targetCount,
        waitingCount: entries.length,
        waitEndsAt,
        serverNow: Date.now(),
      });
    }
  }

  private removeFromPublicQueue(sessionId: string): void {
    const existing = this.publicQueue.get(sessionId);
    if (!existing) return;
    this.publicQueue.delete(sessionId);
    this.emitQueueStatus(existing.bucketKey);
  }

  private async launchPublicBucket(bucketKey: string, allowBots: boolean): Promise<ActionResult | null> {
    if (this.closed) return null;
    const entries = this.bucketEntries(bucketKey);
    if (entries.length === 0) return null;

    const template = entries[0];
    if (!allowBots && entries.length < template.targetCount) {
      return null;
    }

    const timer = this.queueTimers.get(bucketKey);
    if (timer) {
      clearTimeout(timer);
      this.queueTimers.delete(bucketKey);
    }
    this.queueWaitEndsAt.delete(bucketKey);

    const picked = entries.slice(0, template.targetCount);
    for (const entry of picked) {
      this.publicQueue.delete(entry.sessionId);
    }
    // Re-notify anyone remaining beyond targetCount if another match overflowed
    this.emitQueueStatus(bucketKey);

    let code = makeCode();
    while (this.rooms.has(code)) code = makeCode();

    const playersMap = new Map<string, RoomPlayer>();
    const usedNames = new Set<string>();
    const joinedSockets: Socket[] = [];

    picked.forEach((entry, idx) => {
      const seat = idx as PlayerIndex;
      usedNames.add(entry.name);
      const sock = this.socketIndex.get(entry.socketId);
      if (sock) joinedSockets.push(sock);
      const sess = [...this.sessions.values()].find((s) => s.id === entry.sessionId);
      if (sess) sess.roomCode = code;
      playersMap.set(entry.sessionId, {
        id: entry.sessionId,
        name: entry.name,
        avatarId: entry.avatarId,
        color: COLORS[seat],
        seat,
        connected: Boolean(sock && sock.connected),
        socketId: sock?.id,
        lastSeenAt: Date.now(),
      });
    });

    for (let s = picked.length; s < template.targetCount; s++) {
      const bot = this.createBotPlayer(s as PlayerIndex, usedNames, 'balanced');
      playersMap.set(bot.id, bot);
    }

    const mergedRules = normalizeRules({
      ...(template.rules ?? {}),
      mode: template.mode,
    });
    const hostId = picked[0].sessionId;
    const room = this.createRoomRecord(
      code,
      hostId,
      playersMap,
      startGame(initialState([...playersMap.values()], 0, DEFAULT_TURN_DURATION_MS, mergedRules))
    );
    this.rooms.set(code, room);
    for (const sock of joinedSockets) {
      sock.join(code);
    }
    this.resetTurnTimer(room);
    this.recordSnapshot(room);
    await this.save(room);

    const snap = this.snapshot(room);
    for (const sock of joinedSockets) {
      sock.emit('public_match_found', { ok: true, roomCode: code, state: snap });
    }
    this.emitRoom(this.io, room, 'game_started');
    return { ok: true, roomCode: code, state: snap };
  }

  bind(io: Server) {
    this.io = io;
    if (!this.cleanupTimer) {
      this.cleanupTimer = setInterval(() => {
        this.cleanupAbandonedRooms().catch(() => {});
      }, CLEANUP_SWEEP_INTERVAL_MS);
      this.cleanupTimer.unref();
    }

    io.use((socket, next) => {
      const ip = this.socketIpOf(socket);
      if (!this.checkConnectBurst(ip)) {
        return next(new Error('Too many connection attempts. Please wait.'));
      }
      next();
    });

    // Resume timers for any active games recovered from persistence
    for (const room of this.rooms.values()) {
      if (room.state.status === 'playing') {
        this.resetTurnTimer(room);
      }
    }

    io.on('connection', (socket) => {
      this.socketIndex.set(socket.id, socket);
      const sessionPromise = this.session(socket);
      const getSession = async (): Promise<Session> => {
        const live = this.socketSessions.get(socket.id);
        if (live) return live;
        return sessionPromise;
      };

      socket.on(
        'auth_sync',
        async (
          payload: { accessToken?: string; decision?: 'auto' | 'merge_guest' | 'use_account' } | undefined,
          ack?: (value: unknown) => void
        ) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const accessToken = String(payload?.accessToken || '').trim();
          const decision = payload?.decision === 'merge_guest' || payload?.decision === 'use_account' ? payload.decision : 'auto';
          try {
            const verified = await this.verifyAccessToken(accessToken, { checkRevocation: true });
            const linkResult = await this.applyVerifiedGoogleToSession(session, verified, decision);
            this.socketSessions.set(socket.id, session);
            const bundle = await this.getProfileBundle(
              linkResult.profile.id,
              linkResult.profile.username,
              linkResult.profile.avatarId,
              linkResult.profile.accountType
            );
            if (linkResult.status !== 'conflict') {
              const rawToken = String(socket.handshake.auth?.sessionToken || '').trim();
              await this.emitSessionPayload(socket, rawToken, session);
            }
            ack?.({
              ok: true,
              status: linkResult.status,
              requiresDecision: Boolean(linkResult.requiresDecision),
              profile: bundle.profile,
              ...(linkResult.guestProfile ? { guestProfile: linkResult.guestProfile } : {}),
              ...(linkResult.linkedFromGuestId ? { linkedFromGuestId: linkResult.linkedFromGuestId } : {}),
              stats: bundle.stats,
              achievements: bundle.achievements,
              matchHistory: bundle.matchHistory,
              activeMatch: bundle.activeMatch,
            });
          } catch (err) {
            const authErr =
              err instanceof AuthVerificationError
                ? err
                : new AuthVerificationError('INVALID_TOKEN', 'Authentication failed');
            ack?.({ ok: false, code: authErr.code, error: authErr.message });
          }
        }
      );

      socket.on(
        'resolve_account_link',
        async (
          payload: { accessToken?: string; decision?: 'merge_guest' | 'use_account' } | undefined,
          ack?: (value: unknown) => void
        ) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const decision = payload?.decision;
          if (decision !== 'merge_guest' && decision !== 'use_account') {
            return ack?.({ ok: false, code: 'INVALID_DECISION', error: 'Choose merge_guest or use_account' });
          }
          const accessToken = String(payload?.accessToken || '').trim();
          try {
            const verified = await this.verifyAccessToken(accessToken, { checkRevocation: true });
            const linkResult = await this.applyVerifiedGoogleToSession(session, verified, decision);
            this.socketSessions.set(socket.id, session);
            const rawToken = String(socket.handshake.auth?.sessionToken || '').trim();
            await this.emitSessionPayload(socket, rawToken, session);
            const bundle = await this.getProfileBundle(session.id, session.name, session.avatarId, session.accountType);
            ack?.({
              ok: true,
              status: linkResult.status,
              profile: bundle.profile,
              ...(linkResult.linkedFromGuestId ? { linkedFromGuestId: linkResult.linkedFromGuestId } : {}),
              stats: bundle.stats,
              achievements: bundle.achievements,
              matchHistory: bundle.matchHistory,
              activeMatch: bundle.activeMatch,
            });
          } catch (err) {
            const authErr =
              err instanceof AuthVerificationError
                ? err
                : new AuthVerificationError('INVALID_TOKEN', 'Authentication failed');
            ack?.({ ok: false, code: authErr.code, error: authErr.message });
          }
        }
      );

      socket.on('auth_logout', async (payloadOrAck?: unknown, maybeAck?: (value: unknown) => void) => {
        const ack = typeof payloadOrAck === 'function' ? (payloadOrAck as (value: unknown) => void) : maybeAck;
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const previousSession = await getSession();
        if (previousSession.roomCode) {
          socket.leave(previousSession.roomCode);
        }
        if (previousSession.tokenHash) {
          this.sessions.delete(previousSession.tokenHash);
          if (this.persistence.deleteSession) {
            await this.trackPersistence(this.persistence.deleteSession(previousSession.tokenHash)).catch(() => {});
          }
        }
        const newToken = randomBytes(24).toString('hex');
        const tokenHash = hashToken(newToken);
        const guestId = randomBytes(8).toString('hex');
        const guestSession: Session = {
          id: guestId,
          sessionRowId: guestId,
          accountType: 'guest',
          name: 'Guest',
          avatarId: 'raja',
          tokenHash,
        };
        this.sessions.set(tokenHash, guestSession);
        this.socketSessions.set(socket.id, guestSession);
        await this.trackPersistence(
          this.persistence.saveSession({
            id: guestSession.sessionRowId,
            playerId: guestSession.id,
            name: guestSession.name,
            avatarId: guestSession.avatarId,
            tokenHash: guestSession.tokenHash,
          })
        ).catch(() => {});
        await this.emitSessionPayload(socket, newToken, guestSession);
        const bundle = await this.getProfileBundle(guestSession.id, guestSession.name, guestSession.avatarId, 'guest');
        ack?.({ ok: true, sessionToken: newToken, playerId: guestSession.id, profile: bundle.profile, stats: bundle.stats });
      });

      socket.on('get_active_match', async (payloadOrAck?: unknown, maybeAck?: (value: unknown) => void) => {
        const ack = typeof payloadOrAck === 'function' ? (payloadOrAck as (value: unknown) => void) : maybeAck;
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        ack?.({ ok: true, activeMatch: this.getActiveMatchSummary(session.id) });
      });

      socket.on(
        'update_profile',
        async (payload: { name?: string; avatarId?: string }, ack?: (value: unknown) => void) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const nextName = payload?.name !== undefined ? cleanName(payload.name) : undefined;
          const nextAvatar = payload?.avatarId !== undefined ? cleanAvatarId(payload.avatarId, session.avatarId) : undefined;
          if (nextName) session.name = nextName;
          if (nextAvatar) session.avatarId = nextAvatar;
          await this.trackPersistence(
            this.persistence.touchSession(session.sessionRowId, nextName || undefined, nextAvatar || undefined)
          ).catch(() => {});

          if (this.persistence.updateProfileDetails && (nextName || nextAvatar)) {
            await this.trackPersistence(
              this.persistence.updateProfileDetails(session.id, {
                ...(nextName ? { username: nextName } : {}),
                ...(nextAvatar ? { avatarId: nextAvatar } : {}),
              })
            ).catch(() => {});
          } else if (this.persistence.getPlayerStats && this.persistence.upsertPlayerStats) {
            const cur = await this.getPlayerStatsRecord(session.id, session.name, session.avatarId);
            await this.trackPersistence(
              this.persistence.upsertPlayerStats({
                ...cur,
                name: session.name,
                avatarId: session.avatarId,
              })
            ).catch(() => {});
          }

          if (session.roomCode) {
            const room = this.rooms.get(session.roomCode);
            const player = room?.players.get(session.id);
            if (room && player && room.state.status === 'lobby') {
              player.name = session.name;
              player.avatarId = session.avatarId;
              room.state = initialState(
                [...room.players.values()],
                room.state.version,
                room.state.turnDurationMs,
                room.state.rules
              );
              await this.save(room);
              this.emitRoom(io, room, 'lobby_updated');
            }
          }
          const bundle = await this.getProfileBundle(session.id, session.name, session.avatarId, session.accountType);
          ack?.({
            ok: true,
            profile: {
              playerId: session.id,
              name: session.name,
              avatarId: session.avatarId,
              accountType: session.accountType,
              account: bundle.profile,
              stats: bundle.stats,
              achievements: bundle.achievements,
              dailyQuests: bundle.dailyQuests,
              matchHistory: bundle.matchHistory,
            },
          });
        }
      );

      socket.on('get_profile_stats', async (payloadOrAck?: unknown, maybeAck?: (value: unknown) => void) => {
        const ack = typeof payloadOrAck === 'function' ? (payloadOrAck as (value: unknown) => void) : maybeAck;
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const bundle = await this.getProfileBundle(session.id, session.name, session.avatarId, session.accountType);
        const leaderboard = await this.getLeaderboard(50);
        const idx = leaderboard.findIndex((entry) => entry.id === session.id);
        ack?.({
          ok: true,
          profile: bundle.profile,
          stats: bundle.stats,
          achievements: bundle.achievements,
          dailyQuests: bundle.dailyQuests,
          matchHistory: bundle.matchHistory,
          activeMatch: bundle.activeMatch,
          rank: idx >= 0 ? idx + 1 : null,
        });
      });

      socket.on('get_leaderboard', async (payload: { limit?: number } | undefined, ack?: (value: unknown) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const limit = Math.min(50, Math.max(1, Number(payload?.limit || 20)));
        const entries = await this.getLeaderboard(limit);
        ack?.({ ok: true, entries });
      });

      socket.on('claim_daily_quest', async (payload: { key?: DailyQuestKey } | undefined, ack?: (value: unknown) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const key = String(payload?.key || '').trim() as DailyQuestKey;
        if (!this.persistence.claimDailyQuest) {
          return this.sendError(ack, 'Daily quests unavailable');
        }
        const claimRes = await this.trackPersistence(this.persistence.claimDailyQuest(session.id, key));
        if (!claimRes.ok) {
          return this.sendError(ack, claimRes.error || 'Unable to claim quest');
        }
        const bundle = await this.getProfileBundle(session.id, session.name, session.avatarId, session.accountType);
        ack?.({
          ok: true,
          xpBonus: claimRes.xpBonus,
          profile: bundle.profile,
          stats: bundle.stats,
          achievements: bundle.achievements,
          dailyQuests: bundle.dailyQuests,
        });
      });

      socket.on(
        'create_room',
        async (
          payload: { name?: string; avatarId?: string; rules?: GameRules; turnSeconds?: number } | string,
          ack?: (value: unknown) => void
        ) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const createGate = this.checkRoomCreationAllowed(session.id);
          if (!createGate.allowed) return this.sendError(ack, createGate.error!);
          this.removeFromPublicQueue(session.id);
          const name = cleanName(typeof payload === 'string' ? payload : payload?.name) || 'Guest';
          const avatarId = cleanAvatarId(typeof payload === 'object' ? payload?.avatarId : undefined, session.avatarId);
          const rules = typeof payload === 'object' && payload?.rules ? normalizeRules(payload.rules) : undefined;
          const turnSeconds =
            typeof payload === 'object' && TURN_DURATION_OPTIONS.includes(Number(payload?.turnSeconds) as any)
              ? Number(payload.turnSeconds)
              : DEFAULT_TURN_DURATION_MS / 1000;
          session.name = name;
          session.avatarId = avatarId;
          await this.trackPersistence(this.persistence.touchSession(session.sessionRowId, name, avatarId)).catch(() => {});

          let code = makeCode();
          while (this.rooms.has(code)) code = makeCode();

          const player: RoomPlayer = {
            id: session.id,
            name,
            avatarId,
            color: COLORS[0],
            seat: 0,
            connected: true,
            socketId: socket.id,
            lastSeenAt: Date.now(),
          };
          const playersMap = new Map([[session.id, player]]);
          const room = this.createRoomRecord(
            code,
            session.id,
            playersMap,
            initialState([player], 0, turnSeconds * 1000, rules)
          );
          this.rooms.set(code, room);
          session.roomCode = code;
          socket.join(code);
          this.recordSnapshot(room);
          await this.save(room);
          ack?.({ ok: true, roomCode: code, state: this.snapshot(room) });
          this.emitRoom(io, room, 'lobby_updated');
        }
      );

      socket.on(
        'create_solo_room',
        async (
          payload:
            | {
                name?: string;
                avatarId?: string;
                botCount?: number;
                botDifficulty?: BotDifficulty;
                rules?: GameRules;
                turnSeconds?: number;
              }
            | undefined,
          ack?: (value: unknown) => void
        ) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const createGate = this.checkRoomCreationAllowed(session.id);
          if (!createGate.allowed) return this.sendError(ack, createGate.error!);
          this.removeFromPublicQueue(session.id);
          const name = cleanName(payload?.name) || 'Guest';
          const avatarId = cleanAvatarId(payload?.avatarId, session.avatarId);
          const botCount = Math.min(3, Math.max(1, Number(payload?.botCount ?? 3)));
          const botDifficulty = cleanBotDifficulty(payload?.botDifficulty);
          const rules = payload?.rules ? normalizeRules(payload.rules) : undefined;
          const turnSeconds = TURN_DURATION_OPTIONS.includes(Number(payload?.turnSeconds) as any)
            ? Number(payload?.turnSeconds)
            : DEFAULT_TURN_DURATION_MS / 1000;
          session.name = name;
          session.avatarId = avatarId;
          await this.trackPersistence(this.persistence.touchSession(session.sessionRowId, name, avatarId)).catch(() => {});

          let code = makeCode();
          while (this.rooms.has(code)) code = makeCode();

          const human: RoomPlayer = {
            id: session.id,
            name,
            avatarId,
            color: COLORS[0],
            seat: 0,
            connected: true,
            socketId: socket.id,
            lastSeenAt: Date.now(),
          };
          const playersMap = new Map<string, RoomPlayer>([[session.id, human]]);
          const usedNames = new Set([name]);
          for (let seat = 1; seat <= botCount; seat++) {
            const bot = this.createBotPlayer(seat as PlayerIndex, usedNames, botDifficulty);
            playersMap.set(bot.id, bot);
          }

          const room = this.createRoomRecord(
            code,
            session.id,
            playersMap,
            startGame(initialState([...playersMap.values()], 0, turnSeconds * 1000, rules))
          );
          this.rooms.set(code, room);
          session.roomCode = code;
          socket.join(code);
          this.resetTurnTimer(room);
          this.recordSnapshot(room);
          await this.save(room);
          ack?.({ ok: true, roomCode: code, state: this.snapshot(room) });
          this.emitRoom(io, room, 'game_started');
        }
      );

      socket.on(
        'join_room',
        async (payload: { roomCode?: string; name?: string; avatarId?: string }, ack?: (value: unknown) => void) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const abuseKeys = [`ip:${this.socketIpOf(socket)}`, `session:${session.id}`];
          const abuseCheck = this.checkRoomAbuse(abuseKeys);
          if (!abuseCheck.allowed) return this.sendError(ack, abuseCheck.message!);

          const code = String(payload?.roomCode || '').trim().toUpperCase();
          if (!isValidCode(code)) {
            this.recordFailedJoin(abuseKeys);
            return this.sendError(ack, 'Invalid room code');
          }

          const room = this.rooms.get(code);
          if (!room) {
            this.recordFailedJoin(abuseKeys);
            return this.sendError(ack, 'Room not found');
          }

          if (room.kickedPlayerIds.has(session.id)) {
            return this.sendError(ack, 'You were removed from this room by the host');
          }

          const name = cleanName(payload?.name) || 'Guest';
          const avatarId = cleanAvatarId(payload?.avatarId, session.avatarId);
          session.name = name;
          session.avatarId = avatarId;
          await this.trackPersistence(this.persistence.touchSession(session.sessionRowId, name, avatarId)).catch(() => {});

          if (room.players.has(session.id)) {
            const existing = room.players.get(session.id)!;
            existing.name = name;
            existing.avatarId = avatarId;
            this.attach(socket, session, room);
            await this.save(room);
            this.emitRoom(io, room, 'player_reconnected');
            return ack?.({ ok: true, roomCode: code, state: this.snapshot(room), reconnected: true });
          }

          if (room.state.status !== 'lobby') return this.sendError(ack, 'Game already started');
          if (room.players.size >= MAX_PLAYERS) return this.sendError(ack, 'Room is full');

          const takenSeats = new Set([...room.players.values()].map((p) => p.seat));
          let seat: PlayerIndex = 0;
          for (let s = 0; s < MAX_PLAYERS; s++) {
            if (!takenSeats.has(s as PlayerIndex)) {
              seat = s as PlayerIndex;
              break;
            }
          }
          const player: RoomPlayer = {
            id: session.id,
            name,
            avatarId,
            color: COLORS[seat],
            seat,
            connected: true,
            socketId: socket.id,
            lastSeenAt: Date.now(),
          };
          room.players.set(session.id, player);
          // Rebuilding the lobby state must keep the host's chosen turn clock and rules.
          this.rebuildLobbyState(room);
          this.attach(socket, session, room);
          this.recordSnapshot(room);
          await this.save(room);
          ack?.({ ok: true, roomCode: code, state: this.snapshot(room) });
          this.emitRoom(io, room, 'lobby_updated');
        }
      );

      socket.on('leave_room', async (roomCode: string, ack?: (value: unknown) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = String(roomCode || '').trim().toUpperCase();
        const room = this.rooms.get(code);
        if (!room) return this.sendError(ack, 'Room not found');
        if (room.kickedPlayerIds.has(session.id)) {
          return this.sendError(ack, 'You were removed from this room by the host');
        }

        await this.queueAction(room, undefined, async () => {
          if (room.spectators.delete(session.id) && !room.players.has(session.id)) {
            if (session.roomCode === code) session.roomCode = undefined;
            socket.leave(room.code);
            this.emitRoom(io, room, room.state.status === 'lobby' ? 'lobby_updated' : 'room_state');
            ack?.({ ok: true });
            return { ok: true };
          }
          const leaving = room.players.get(session.id);
          room.players.delete(session.id);
          room.rematchReadyIds.delete(session.id);
          session.roomCode = undefined;
          socket.leave(room.code);

          const remainingHumans = [...room.players.values()].filter((p) => !p.isBot);
          if (remainingHumans.length === 0) {
            this.clearRoomTimers(room);
            this.rooms.delete(room.code);
            await this.trackPersistence(this.persistence.deleteRoom(room.code));
          } else {
            const leavingTimer = room.expiryTimers.get(session.id);
            if (leavingTimer) {
              clearTimeout(leavingTimer);
              room.expiryTimers.delete(session.id);
            }
            if (room.host === session.id) room.host = remainingHumans[0].id;
            if (room.state.status === 'lobby') {
              // Rebuilding the lobby state must keep the host's chosen turn clock and rules.
              this.rebuildLobbyState(room);
            } else if (leaving && !(room.state.rankings || []).includes(leaving.seat)) {
              // A live match must not keep the vacant seat in its rotation.
              this.retireSeat(room, leaving.seat, leaving.id);
              await this.recordFinishedMatchStats(room);
            }
            this.recordSnapshot(room);
            await this.save(room);
            this.emitRoom(io, room, room.state.status === 'lobby' ? 'lobby_updated' : 'room_state');
          }
          ack?.({ ok: true });
          return { ok: true };
        });
      });

      socket.on(
        'add_bot',
        async (payload: { roomCode?: string; botDifficulty?: BotDifficulty } | string, ack?: (value: ActionResult) => void) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const code = roomCodeOf(payload);
          const room = this.rooms.get(code);
          if (!room) return this.sendError(ack, 'Room not found');

          const difficulty = typeof payload === 'object' ? cleanBotDifficulty(payload?.botDifficulty) : 'balanced';
          const result = await this.queueAction(room, undefined, async () => {
            if (room.host !== session.id) return { ok: false, error: 'Host only' };
            if (room.state.status !== 'lobby') return { ok: false, error: 'Match already started' };
            if (room.players.size >= MAX_PLAYERS) return { ok: false, error: 'Room is full' };

            const takenSeats = new Set([...room.players.values()].map((p) => p.seat));
            let seat: PlayerIndex | null = null;
            for (let s = 0; s < MAX_PLAYERS; s++) {
              if (!takenSeats.has(s as PlayerIndex)) {
                seat = s as PlayerIndex;
                break;
              }
            }
            if (seat === null) return { ok: false, error: 'No empty seats left' };

            const usedNames = new Set([...room.players.values()].map((p) => p.name));
            const bot = this.createBotPlayer(seat, usedNames, difficulty);
            room.players.set(bot.id, bot);
            this.rebuildLobbyState(room);
            await this.save(room);
            this.emitRoom(io, room, 'lobby_updated');
            return { ok: true, version: room.state.version, state: this.snapshot(room) };
          });
          ack?.(result);
        }
      );

      socket.on(
        'fill_bots',
        async (payload: { roomCode?: string; botDifficulty?: BotDifficulty } | string, ack?: (value: ActionResult) => void) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const code = roomCodeOf(payload);
          const room = this.rooms.get(code);
          if (!room) return this.sendError(ack, 'Room not found');

          const difficulty = typeof payload === 'object' ? cleanBotDifficulty(payload?.botDifficulty) : 'balanced';
          const result = await this.queueAction(room, undefined, async () => {
            if (room.host !== session.id) return { ok: false, error: 'Host only' };
            if (room.state.status !== 'lobby') return { ok: false, error: 'Match already started' };

            const takenSeats = new Set([...room.players.values()].map((p) => p.seat));
            const usedNames = new Set([...room.players.values()].map((p) => p.name));
            for (let s = 0; s < MAX_PLAYERS; s++) {
              if (!takenSeats.has(s as PlayerIndex)) {
                const bot = this.createBotPlayer(s as PlayerIndex, usedNames, difficulty);
                room.players.set(bot.id, bot);
              }
            }
            this.rebuildLobbyState(room);
            await this.save(room);
            this.emitRoom(io, room, 'lobby_updated');
            return { ok: true, version: room.state.version, state: this.snapshot(room) };
          });
          ack?.(result);
        }
      );

      socket.on(
        'set_bot_difficulty',
        async (payload: { roomCode?: string; botDifficulty?: BotDifficulty }, ack?: (value: ActionResult) => void) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const code = roomCodeOf(payload);
          const room = this.rooms.get(code);
          if (!room) return this.sendError(ack, 'Room not found');

          const difficulty = cleanBotDifficulty(payload?.botDifficulty);
          const result = await this.queueAction(room, undefined, async () => {
            if (room.host !== session.id) return { ok: false, error: 'Host only' };
            if (room.state.status !== 'lobby') return { ok: false, error: 'Match already started' };
            for (const p of room.players.values()) {
              if (p.isBot) p.botDifficulty = difficulty;
            }
            this.rebuildLobbyState(room);
            await this.save(room);
            this.emitRoom(io, room, 'lobby_updated');
            return { ok: true, version: room.state.version, state: this.snapshot(room) };
          });
          ack?.(result);
        }
      );

      socket.on('remove_bot', async (payload: { roomCode?: string; botId?: string }, ack?: (value: ActionResult) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        if (!room) return this.sendError(ack, 'Room not found');
        if (room.kickedPlayerIds.has(session.id)) {
          return this.sendError(ack, 'You were removed from this room by the host');
        }

        const result = await this.queueAction(room, undefined, async () => {
          if (room.host !== session.id) return { ok: false, error: 'Host only' };
          if (room.state.status !== 'lobby') return { ok: false, error: 'Match already started' };
          const botId = String(payload?.botId || '');
          const candidate = room.players.get(botId);
          if (!candidate || !candidate.isBot) return { ok: false, error: 'Bot not found' };

          room.players.delete(botId);
          this.rebuildLobbyState(room);
          await this.save(room);
          this.emitRoom(io, room, 'lobby_updated');
          return { ok: true, version: room.state.version, state: this.snapshot(room) };
        });
        ack?.(result);
      });

      socket.on(
        'swap_seats',
        async (
          payload: { roomCode?: string; fromSeat?: number; toSeat?: number },
          ack?: (value: ActionResult) => void
        ) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const code = roomCodeOf(payload);
          const room = this.rooms.get(code);
          if (!room) return this.sendError(ack, 'Room not found');

          const result = await this.queueAction(room, undefined, async () => {
            if (room.host !== session.id) return { ok: false, error: 'Host only' };
            if (room.state.status !== 'lobby') return { ok: false, error: 'Match already started' };

            const fromSeat = Number(payload?.fromSeat);
            const toSeat = Number(payload?.toSeat);
            if (
              !Number.isInteger(fromSeat) ||
              !Number.isInteger(toSeat) ||
              fromSeat < 0 ||
              fromSeat >= MAX_PLAYERS ||
              toSeat < 0 ||
              toSeat >= MAX_PLAYERS ||
              fromSeat === toSeat
            ) {
              return { ok: false, error: 'Invalid seat selection' };
            }

            const seatA = [...room.players.values()].find((p) => p.seat === fromSeat);
            const seatB = [...room.players.values()].find((p) => p.seat === toSeat);
            if (!seatA) return { ok: false, error: 'Source seat is empty' };

            seatA.seat = toSeat as PlayerIndex;
            seatA.color = COLORS[toSeat as PlayerIndex];
            if (seatB) {
              seatB.seat = fromSeat as PlayerIndex;
              seatB.color = COLORS[fromSeat as PlayerIndex];
            }

            this.rebuildLobbyState(room);
            this.recordSnapshot(room);
            await this.save(room);
            this.emitRoom(io, room, 'lobby_updated');
            return { ok: true, version: room.state.version, state: this.snapshot(room) };
          });
          ack?.(result);
        }
      );

      socket.on(
        'kick_player',
        async (
          payload: { roomCode?: string; playerId?: string },
          ack?: (value: ActionResult) => void
        ) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const code = roomCodeOf(payload);
          const room = this.rooms.get(code);
          if (!room) return this.sendError(ack, 'Room not found');

          const result = await this.queueAction(room, undefined, async () => {
            if (room.host !== session.id) return { ok: false, error: 'Host only' };
            if (room.state.status !== 'lobby') return { ok: false, error: 'Match already started' };

            const targetId = String(payload?.playerId || '').trim();
            const target = room.players.get(targetId);
            if (!target) return { ok: false, error: 'Player not found' };
            if (targetId === room.host || targetId === session.id) {
              return { ok: false, error: 'Cannot kick host' };
            }

            room.players.delete(targetId);
            room.rematchReadyIds.delete(targetId);
            const timer = room.expiryTimers.get(targetId);
            if (timer) {
              clearTimeout(timer);
              room.expiryTimers.delete(targetId);
            }

            if (!target.isBot) {
              room.kickedPlayerIds.add(targetId);
              for (const s of this.sessions.values()) {
                if (s.id === targetId && s.roomCode === room.code) {
                  s.roomCode = undefined;
                }
              }
              for (const [sockId, s] of this.socketSessions.entries()) {
                if (s.id === targetId) {
                  if (s.roomCode === room.code) s.roomCode = undefined;
                  const targetSock = this.socketIndex.get(sockId);
                  if (targetSock) {
                    targetSock.leave(room.code);
                    targetSock.emit('kicked_from_room', {
                      roomCode: room.code,
                      reason: 'You were removed from the lobby by the host.',
                    });
                  }
                }
              }
            }

            this.rebuildLobbyState(room);
            this.recordSnapshot(room);
            await this.save(room);
            this.emitRoom(io, room, 'lobby_updated');
            return { ok: true, version: room.state.version, state: this.snapshot(room) };
          });
          ack?.(result);
        }
      );

      socket.on('update_rules', async (payload: { roomCode?: string; rules?: GameRules }, ack?: (value: ActionResult) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        if (!room) return this.sendError(ack, 'Room not found');
        if (room.kickedPlayerIds.has(session.id)) {
          return this.sendError(ack, 'You were removed from this room by the host');
        }

        const result = await this.queueAction(room, undefined, async () => {
          if (room.host !== session.id) return { ok: false, error: 'Host only' };
          if (room.state.status !== 'lobby') return { ok: false, error: 'Match already started' };
          const nextRules = normalizeRules(payload?.rules);
          this.rebuildLobbyState(room, nextRules);
          await this.save(room);
          this.emitRoom(io, room, 'lobby_updated');
          return { ok: true, version: room.state.version, state: this.snapshot(room) };
        });
        ack?.(result);
      });

      socket.on('rematch_ready', async (payload: { roomCode?: string; ready?: boolean }, ack?: (value: ActionResult) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        if (!room || !room.players.has(session.id)) return this.sendError(ack, 'Not in room');

        const result = await this.queueAction(room, undefined, async () => {
          if (room.state.status !== 'finished') return { ok: false, error: 'Match is not finished' };
          const wantReady = payload?.ready !== false;
          if (wantReady) room.rematchReadyIds.add(session.id);
          else room.rematchReadyIds.delete(session.id);
          this.emitRoom(io, room, 'room_state');
          return { ok: true, version: room.state.version, state: this.snapshot(room) };
        });
        ack?.(result);
      });

      socket.on('send_reaction', async (payload: { roomCode?: string; reactionId?: string }, ack?: (value: unknown) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        const player = room?.players.get(session.id);
        const spectator = room?.spectators.get(session.id);
        if (!room || (!player && !spectator)) return this.sendError(ack, 'Not in room');

        const key = String(payload?.reactionId || '').trim();
        const preset = TABLE_REACTIONS[key];
        if (!preset) return this.sendError(ack, 'Unknown reaction');

        const reactionPayload = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          seat: player ? player.seat : -1,
          isSpectator: !player,
          playerId: player?.id ?? spectator!.id,
          playerName: player?.name ?? spectator!.name,
          reactionId: key,
          emoji: preset.emoji,
          label: preset.label,
          timestamp: Date.now(),
        };
        io.to(room.code).emit('table_reaction', reactionPayload);
        ack?.({ ok: true, reaction: reactionPayload });
      });

      socket.on('spectate_room', async (payload: { roomCode?: string; name?: string; avatarId?: string }, ack?: (value: unknown) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const abuseKeys = [`ip:${this.socketIpOf(socket)}`, `session:${session.id}`];
        const abuseCheck = this.checkRoomAbuse(abuseKeys);
        if (!abuseCheck.allowed) return this.sendError(ack, abuseCheck.message!);

        const code = roomCodeOf(payload);
        if (!isValidCode(code)) {
          this.recordFailedJoin(abuseKeys);
          return this.sendError(ack, 'Invalid room code');
        }
        const room = this.rooms.get(code);
        if (!room) {
          this.recordFailedJoin(abuseKeys);
          return this.sendError(ack, 'Room not found');
        }
        if (room.kickedPlayerIds.has(session.id)) {
          return this.sendError(ack, 'You were removed from this room by the host');
        }
        if (room.players.has(session.id)) {
          this.attach(socket, session, room);
          return ack?.({ ok: true, roomCode: code, spectating: false, state: this.snapshot(room) });
        }
        const name = cleanName(payload?.name) || session.name || 'Spectator';
        const avatarId = cleanAvatarId(payload?.avatarId, session.avatarId);
        room.spectators.set(session.id, { id: session.id, name, avatarId, socketId: socket.id });
        session.roomCode = code;
        socket.join(code);
        const snap = this.snapshot(room);
        this.emitRoom(io, room, room.state.status === 'lobby' ? 'lobby_updated' : 'room_state');
        ack?.({ ok: true, roomCode: code, spectating: true, state: snap });
      });

      socket.on('resume_from_afk', async (payload: { roomCode?: string } | string, ack?: (value: ActionResult) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        const player = room?.players.get(session.id);
        if (!room || !player) return this.sendError(ack, 'Not in room');
        const res = await this.queueAction(room, undefined, async () => {
          room.consecutiveTimeouts[player.seat] = 0;
          room.autopilotSeats[player.seat] = false;
          this.clearBotTimer(room);
          if (room.state.status === 'playing' && room.state.currentPlayer === player.seat) {
            this.resetTurnTimer(room);
          }
          this.emitRoom(io, room, 'room_state');
          return { ok: true, version: room.state.version, state: this.snapshot(room) };
        });
        ack?.(res);
      });

      socket.on(
        'join_public_queue',
        async (
          payloadOrAck?: { mode?: GameMode; playerCount?: number; name?: string; avatarId?: string; rules?: GameRules } | ((value: unknown) => void),
          maybeAck?: (value: unknown) => void
        ) => {
          const ack = typeof payloadOrAck === 'function' ? payloadOrAck : maybeAck;
          const payload = typeof payloadOrAck === 'function' ? undefined : payloadOrAck;
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const mode: GameMode =
            payload?.mode === 'team' || payload?.mode === 'blitz' ? payload.mode : 'classic';
          const targetCount: 2 | 4 = mode === 'team' ? 4 : payload?.playerCount === 2 ? 2 : 4;
          const bucketKey = `${mode}:${targetCount}`;
          const name = cleanName(payload?.name) || session.name || 'Guest';
          const avatarId = cleanAvatarId(payload?.avatarId, session.avatarId);
          session.name = name;
          session.avatarId = avatarId;

          this.removeFromPublicQueue(session.id);
          const entry: PublicQueueEntry = {
            bucketKey,
            mode,
            targetCount,
            sessionId: session.id,
            socketId: socket.id,
            name,
            avatarId,
            rules: payload?.rules,
            joinedAt: Date.now(),
          };
          this.publicQueue.set(session.id, entry);

          const entries = this.bucketEntries(bucketKey);
          if (entries.length >= targetCount) {
            const matched = await this.launchPublicBucket(bucketKey, false);
            ack?.(matched ?? { ok: true, queued: false });
            return;
          }

          if (!this.queueTimers.has(bucketKey)) {
            const waitMs = PUBLIC_QUEUE_WAIT_MS();
            this.queueWaitEndsAt.set(bucketKey, Date.now() + waitMs);
            const timer = setTimeout(() => {
              this.launchPublicBucket(bucketKey, true).catch(() => {});
            }, waitMs);
            this.queueTimers.set(bucketKey, timer);
          }

          this.emitQueueStatus(bucketKey);
          ack?.({
            ok: true,
            queued: true,
            bucketKey,
            mode,
            targetCount,
            waitingCount: entries.length,
            waitEndsAt: this.queueWaitEndsAt.get(bucketKey),
            serverNow: Date.now(),
          });
        }
      );

      socket.on('leave_public_queue', async (payloadOrAck?: unknown, maybeAck?: (value: unknown) => void) => {
        const ack = typeof payloadOrAck === 'function' ? (payloadOrAck as (value: unknown) => void) : maybeAck;
        const session = await getSession();
        this.removeFromPublicQueue(session.id);
        ack?.({ ok: true, queued: false });
      });

      socket.on('match_now_with_bots', async (payloadOrAck?: unknown, maybeAck?: (value: unknown) => void) => {
        const ack = typeof payloadOrAck === 'function' ? (payloadOrAck as (value: unknown) => void) : maybeAck;
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const entry = this.publicQueue.get(session.id);
        if (!entry) return this.sendError(ack, 'Not in public queue');
        const res = await this.launchPublicBucket(entry.bucketKey, true);
        ack?.(res ?? { ok: false, error: 'Unable to match right now' });
      });

      // Host picks how long each turn runs; it lives on the room state so joins,
      // leaves, rematches and reconnects all reuse the same clock.
      socket.on(
        'set_turn_duration',
        async (payload: { roomCode?: string; seconds?: number }, ack?: (value: ActionResult) => void) => {
          if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
          const session = await getSession();
          const code = String(payload?.roomCode || '').trim().toUpperCase();
          const room = this.rooms.get(code);
          if (!room) return this.sendError(ack, 'Room not found');

          const seconds = Number(payload?.seconds);
          if (!TURN_DURATION_OPTIONS.includes(seconds as (typeof TURN_DURATION_OPTIONS)[number])) {
            return this.sendError(ack, 'Turn clock must be 15, 30 or 60 seconds');
          }

          const result = await this.queueAction(room, undefined, async () => {
            if (room.host !== session.id) return { ok: false, error: 'Host only' };
            if (room.state.status !== 'lobby') return { ok: false, error: 'Match already started' };
            room.state.turnDurationMs = seconds * 1000;
            await this.save(room);
            this.emitRoom(io, room, 'lobby_updated');
            return { ok: true, version: room.state.version, state: this.snapshot(room) };
          });

          ack?.(result);
        }
      );

      socket.on('start_game', async (payload: string | ActionEnvelope, ack?: (value: ActionResult) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        if (!room) return this.sendError(ack, 'Room not found');
        if (room.kickedPlayerIds.has(session.id)) {
          return this.sendError(ack, 'You were removed from this room by the host');
        }

        const isObj = typeof payload === 'object';
        const actionId = actionIdOf(payload);

        const result = await this.queueAction(room, actionId, async () => {
          if (room.host !== session.id) return { ok: false, error: 'Host only' };
          if (room.players.size < MIN_PLAYERS) {
            return { ok: false, error: 'Need at least 2 players to start' };
          }
          if (room.players.size > MAX_PLAYERS) {
            return { ok: false, error: 'Room is full' };
          }
          if ([...room.players.values()].some((p) => !p.connected)) {
            return { ok: false, error: 'All players must be connected' };
          }
          if (room.state.status !== 'lobby') {
            return { ok: false, error: 'Game already started' };
          }
          const rules = resolveGameRules(room.state.rules);
          if (rules.mode === 'team' && room.players.size !== 4) {
            return { ok: false, error: 'Team 2v2 requires 4 seats (add AI bots for open seats)' };
          }
          const currentVer = room.state.version;
          room.state = startGame({
            ...initialState([...room.players.values()], currentVer, room.state.turnDurationMs, room.state.rules),
            players: [...room.players.values()],
            version: currentVer,
          });
          room.matchId = randomBytes(8).toString('hex');
          room.matchStats = makeMatchStats();
          room.rematchReadyIds.clear();
          room.seatCaptures = [0, 0, 0, 0];
          room.seatSafeMoves = [0, 0, 0, 0];
          room.seatSixes = [0, 0, 0, 0];
          room.consecutiveTimeouts = [0, 0, 0, 0];
          room.autopilotSeats = [false, false, false, false];
          room.awards = undefined;
          room.statsRecorded = false;
          this.resetTurnTimer(room);
          await this.save(room);
          this.emitRoom(io, room, 'game_started');
          return { ok: true, version: room.state.version, state: this.snapshot(room) };
        });

        if (!result.ok && !isObj) {
          ack?.({ ok: false, error: result.error });
        } else {
          ack?.(result);
        }
      });

      socket.on('request_rematch', async (payload: string | ActionEnvelope, ack?: (value: ActionResult) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        if (!room) return this.sendError(ack, 'Room not found');
        if (room.kickedPlayerIds.has(session.id)) {
          return this.sendError(ack, 'You were removed from this room by the host');
        }

        const isObj = typeof payload === 'object';
        const actionId = actionIdOf(payload);

        const result = await this.queueAction(room, actionId, async () => {
          if (room.host !== session.id) return { ok: false, error: 'Host only' };
          if (room.state.status !== 'finished') return { ok: false, error: 'Match is not finished' };
          if (room.players.size < MIN_PLAYERS || room.players.size > MAX_PLAYERS) {
            return { ok: false, error: 'Need at least 2 players to rematch' };
          }
          if ([...room.players.values()].some((p) => !p.connected)) {
            return { ok: false, error: 'All players must be connected' };
          }

          // MONOTONIC VERSION PRESERVATION: Keep current room version so rematch continues sequence
          const currentVer = room.state.version;
          room.state = startGame({
            ...initialState([...room.players.values()], currentVer, room.state.turnDurationMs, room.state.rules),
            players: [...room.players.values()],
            version: currentVer,
          });
          room.matchId = randomBytes(8).toString('hex');
          room.matchStats = makeMatchStats();
          room.rematchReadyIds.clear();
          room.seatCaptures = [0, 0, 0, 0];
          room.seatSafeMoves = [0, 0, 0, 0];
          room.seatSixes = [0, 0, 0, 0];
          room.consecutiveTimeouts = [0, 0, 0, 0];
          room.autopilotSeats = [false, false, false, false];
          room.awards = undefined;
          room.statsRecorded = false;

          this.resetTurnTimer(room);
          await this.save(room);
          this.emitRoom(io, room, 'rematch_started');
          return { ok: true, version: room.state.version, state: this.snapshot(room) };
        });

        if (!result.ok && !isObj) {
          ack?.({ ok: false, error: result.error });
        } else {
          ack?.(result);
        }
      });

      socket.on('roll_dice', async (payload: string | ActionEnvelope, ack?: (value: ActionResult) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        const player = room?.players.get(session.id);
        const isObj = typeof payload === 'object';
        if (!room || !player) return this.sendError(ack, 'Not in room', isObj, room);

        const envelope = isObj ? (payload as ActionEnvelope) : undefined;
        const actionId = actionIdOf(payload);

        const result = await this.queueAction(room, actionId, async () => {
          // Version gap or stale client check
          if (envelope?.expectedVersion !== undefined && envelope.expectedVersion !== room.state.version) {
            return {
              ok: false,
              error: 'Version mismatch',
              version: room.state.version,
              state: this.snapshot(room),
            };
          }

          if (room.state.rankings && room.state.rankings.includes(player.seat) && effectiveActionSeat(room.state, player.seat) === player.seat) {
            return isObj
              ? { ok: false, error: 'Player already finished', version: room.state.version, state: this.snapshot(room) }
              : { ok: false, error: 'Player already finished' };
          }

          if (room.state.currentPlayer !== player.seat || room.state.status !== 'playing' || room.state.dice !== null) {
            return isObj
              ? { ok: false, error: 'cannot roll now', version: room.state.version, state: this.snapshot(room) }
              : { ok: false, error: 'cannot roll now' };
          }

          room.consecutiveTimeouts[player.seat] = 0;
          room.autopilotSeats[player.seat] = false;

          const { value, isPitySix } = this.rollDiceValue(room.state, player.seat, envelope?.deterministicDice);

          try {
            room.state = roll(room.state, player.seat, value);
            if (isPitySix && room.state.lastNotice) {
              room.state = {
                ...room.state,
                lastNotice: {
                  type: 'pity_six',
                  message: `🌟 Pity 6 awarded to ${player.name}!`,
                  seat: player.seat,
                  playerName: player.name,
                  dice: 6,
                  timestamp: Date.now(),
                },
              };
            }
            room.matchStats.rolls += 1;
            if (value === 6) room.seatSixes[player.seat] = (room.seatSixes[player.seat] || 0) + 1;
            const postRollLegal =
              room.state.status === 'playing' && room.state.dice !== null
                ? legalTokens(room.state, player.seat, room.state.dice)
                : [];
            const willAutoMove = postRollLegal.length === 1;

            this.resetTurnTimer(room);
            await this.save(room);
            this.emitRoom(io, room, 'dice_rolled', {
              seat: player.seat,
              playerName: player.name,
              value,
              hasLegalMoves: postRollLegal.length > 0,
              legalCount: postRollLegal.length,
              autoMoved: willAutoMove,
              ...(willAutoMove ? { autoToken: postRollLegal[0], autoReason: 'single' } : {}),
              isExtraTurn: value === 6,
            });

            if (willAutoMove) {
              const autoResult = await this.executeAuthoritativeMove(room, player.seat, postRollLegal[0], {
                autoReason: 'single',
              });
              if (autoResult.ok) {
                return { ...autoResult, value };
              }
            }

            return { ok: true, value, version: room.state.version, state: this.snapshot(room) };
          } catch (error) {
            return isObj
              ? { ok: false, error: (error as Error).message, version: room.state.version, state: this.snapshot(room) }
              : { ok: false, error: (error as Error).message };
          }
        });

        ack?.(result);
      });

      socket.on('move_token', async (payload: ActionEnvelope, ack?: (value: ActionResult) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        const player = room?.players.get(session.id);
        const isObj = typeof payload === 'object';
        if (!room || !player) return this.sendError(ack, 'Not in room', isObj, room);

        const actionId = actionIdOf(payload);

        const result = await this.queueAction(room, actionId, async () => {
          if (payload.expectedVersion !== undefined && payload.expectedVersion !== room.state.version) {
            return {
              ok: false,
              error: 'Version mismatch',
              version: room.state.version,
              state: this.snapshot(room),
            };
          }

          try {
            room.consecutiveTimeouts[player.seat] = 0;
            room.autopilotSeats[player.seat] = false;
            const res = await this.executeAuthoritativeMove(room, player.seat, Number(payload.token));
            if (!res.ok && !isObj) {
              return { ok: false, error: res.error };
            }
            return res;
          } catch (error) {
            return isObj
              ? { ok: false, error: (error as Error).message, version: room.state.version, state: this.snapshot(room) }
              : { ok: false, error: (error as Error).message };
          }
        });

        ack?.(result);
      });

      socket.on('request_game_state', async (payload: string | { roomCode: string; sinceVersion?: number }, ack?: (value: ActionResult) => void) => {
        if (!this.checkRateLimit(socket.id)) return this.sendError(ack, 'Rate limit exceeded');
        const session = await getSession();
        const code = roomCodeOf(payload);
        const room = this.rooms.get(code);
        const isSpectator = Boolean(room?.spectators.has(session.id));
        if (room && (this.attach(socket, session, room) || isSpectator)) {
          if (isSpectator) {
            socket.join(room.code);
            const spec = room.spectators.get(session.id)!;
            spec.socketId = socket.id;
          }
          const snap = this.snapshot(room);
          socket.emit('state', snap);
          socket.emit('room_state', snap);
          if (!isSpectator) {
            socket.to(room.code).emit('player_reconnected', snap);
          }

          let history: RoomSnapshot[] | undefined;
          if (typeof payload === 'object' && typeof payload.sinceVersion === 'number') {
            history = [];
            for (let v = payload.sinceVersion + 1; v <= snap.version; v++) {
              const h = room.snapshotHistory.get(v);
              if (h) history.push(h);
            }
          }

          ack?.({ ok: true, version: snap.version, state: snap, spectating: isSpectator, history });
        } else {
          this.sendError(ack, 'Not in room');
        }
      });

      // Round-trip probe for the client's latency readout. It answers after the
      // same socket round-trip every other ack takes, and touches no room state.
      socket.on('latency_probe', (_payload: unknown, ack?: (value: { serverTime: number }) => void) => {
        ack?.({ serverTime: Date.now() });
      });

      socket.on('disconnect', async () => {
        this.socketRateLimits.delete(socket.id);
        this.socketIndex.delete(socket.id);
        if (this.closed) return;

        const current = await getSession();
        this.removeFromPublicQueue(current.id);
        if (!current?.roomCode) return;
        const room = this.rooms.get(current.roomCode);
        if (room?.spectators.delete(current.id) && !room.players.has(current.id)) {
          this.emitRoom(io, room, room.state.status === 'lobby' ? 'lobby_updated' : 'room_state');
          return;
        }
        const player = room?.players.get(current.id);
        if (!room || !player || player.socketId !== socket.id) return;

        player.connected = false;
        player.socketId = undefined;
        player.lastSeenAt = Date.now();

        if (room.host === current.id) {
          const connectedHuman = [...room.players.values()].find((candidate) => candidate.connected && !candidate.isBot);
          if (connectedHuman) room.host = connectedHuman.id;
        }

        if (room.state.status === 'playing' && room.state.currentPlayer === player.seat) {
          this.resetTurnTimer(room);
        }

        await this.save(room);
        this.emitRoom(io, room, 'player_disconnected');

        const existingExpiry = room.expiryTimers.get(current.id);
        if (existingExpiry) clearTimeout(existingExpiry);

        const disconnectAt = player.lastSeenAt;
        const expiryTimer = setTimeout(async () => {
          await this.queueAction(room, undefined, async () => {
            room.expiryTimers.delete(current.id);
            const currentPlayer = room.players.get(current.id);
            if (!currentPlayer || currentPlayer.connected || currentPlayer.lastSeenAt !== disconnectAt) {
              return { ok: false, error: 'Player reconnected' };
            }

            const removedSeat = currentPlayer.seat;
            room.players.delete(current.id);
            room.rematchReadyIds.delete(current.id);

            const remainingHumans = [...room.players.values()].filter((p) => !p.isBot);
            if (remainingHumans.length === 0) {
              this.clearRoomTimers(room);
              this.rooms.delete(room.code);
              await this.trackPersistence(this.persistence.deleteRoom(room.code));
              return { ok: true };
            }

            if (room.host === current.id) {
              room.host = remainingHumans[0].id;
            }

            if (room.state.status === 'lobby') {
              // Rebuilding the lobby state must keep the host's chosen turn clock and rules.
              room.state = initialState(
                [...room.players.values()],
                room.state.version,
                room.state.turnDurationMs,
                room.state.rules
              );
            }

            if (room.state.status === 'playing' && !(room.state.rankings || []).includes(removedSeat)) {
              // The grace period expired, so the seat is vacant rather than idle.
              this.retireSeat(room, removedSeat, current.id);
              await this.recordFinishedMatchStats(room);
            }

            await this.save(room);
            this.emitRoom(io, room, room.state.status === 'lobby' ? 'lobby_updated' : 'room_state');
            return { ok: true, version: room.state.version, state: this.snapshot(room) };
          });
        }, this.sessionGraceMs);

        room.expiryTimers.set(current.id, expiryTimer);
      });
    });
  }
}
