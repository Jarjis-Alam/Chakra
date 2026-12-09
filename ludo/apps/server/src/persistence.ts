import { readFileSync } from 'node:fs';
import { Pool, type PoolConfig } from 'pg';
import type { GameState, Player } from '@ludo/game-engine';

export type AccountType = 'guest' | 'google';

export type PersistedRoom = {
  code: string;
  host: string;
  players: Player[];
  state: GameState;
  matchId?: string;
  lastPersistedAt?: number;
};

export type PersistedSession = {
  id: string;
  /** Canonical durable profile ID (matches `id` until guest is linked to a Google account). */
  playerId?: string;
  authUserId?: string;
  name: string;
  tokenHash: string;
  avatarId?: string;
};

export type PlayerProfile = {
  id: string;
  authUserId?: string;
  googleSub?: string;
  email?: string;
  accountType: AccountType;
  username: string;
  avatarId: string;
  xp: number;
  level: number;
  totalGames: number;
  wins: number;
  losses: number;
  podiums: number;
  captures: number;
  winRate: number;
  mergedFromGuestIds: string[];
  createdAt: number;
  lastActiveAt: number;
};

export type PlayerStatsRecord = {
  id: string;
  name: string;
  avatarId: string;
  accountType?: AccountType;
  level?: number;
  matchesPlayed: number;
  wins: number;
  losses?: number;
  winRate?: number;
  podiums: number;
  captures: number;
  xp: number;
  updatedAt: number;
};

export type AchievementRecord = {
  key: string;
  title: string;
  description: string;
  xpBonus: number;
  unlockedAt: number;
};

export type DailyQuestKey = 'daily_skirmish' | 'daily_hunter' | 'daily_victor';

export type DailyQuestRecord = {
  questDate: string;
  key: DailyQuestKey;
  title: string;
  description: string;
  progress: number;
  target: number;
  xpBonus: number;
  completed: boolean;
  completedAt?: number | null;
  claimed: boolean;
  claimedAt?: number | null;
};

export type MatchParticipantResult = {
  playerId: string;
  seat: number;
  username: string;
  color: string;
  isBot: boolean;
  isWinner: boolean;
  rank: number | null;
  captures: number;
  xpEarned: number;
};

export type MatchOutcomeInput = {
  matchId: string;
  roomCode: string;
  winnerPlayerId?: string;
  winnerSeat: number | null;
  rankings: number[];
  totalTurns: number;
  totalCaptures: number;
  durationSeconds: number;
  participants: MatchParticipantResult[];
};

export type MatchHistoryRecord = {
  matchId: string;
  roomCode: string;
  seat: number;
  color: string;
  isWinner: boolean;
  rank: number | null;
  captures: number;
  xpAwarded: number;
  totalTurns: number;
  durationSeconds: number;
  finishedAt: number;
};

export type LinkAccountInput = {
  guestPlayerId?: string;
  authUserId: string;
  googleSub?: string;
  email?: string;
  suggestedName?: string;
  avatarId?: string;
  decision?: 'auto' | 'merge_guest' | 'use_account';
};

export type LinkAccountResponse = {
  status: 'linked_new' | 'merged' | 'signed_in' | 'created' | 'conflict';
  profile: PlayerProfile;
  guestProfile?: PlayerProfile;
  linkedFromGuestId?: string;
  requiresDecision?: boolean;
};

export const ACHIEVEMENT_CATALOG: ReadonlyArray<{
  key: string;
  title: string;
  description: string;
  xpBonus: number;
  test: (p: PlayerProfile) => boolean;
}> = [
  {
    key: 'first_match',
    title: 'Palace Debut',
    description: 'Complete your first Chakra match',
    xpBonus: 25,
    test: (p) => p.totalGames >= 1,
  },
  {
    key: 'first_win',
    title: 'Royal Victor',
    description: 'Win your first Chakra match',
    xpBonus: 50,
    test: (p) => p.wins >= 1,
  },
  {
    key: 'capture_ace',
    title: 'Tactical Striker',
    description: 'Capture 5 opponent pawns across matches',
    xpBonus: 60,
    test: (p) => p.captures >= 5,
  },
  {
    key: 'veteran_5',
    title: 'Court Regular',
    description: 'Play 5 Chakra matches',
    xpBonus: 75,
    test: (p) => p.totalGames >= 5,
  },
  {
    key: 'crown_collector',
    title: "Maharaja's Favor",
    description: 'Reach 5 victories',
    xpBonus: 120,
    test: (p) => p.wins >= 5,
  },
  {
    key: 'level_5',
    title: 'High Noble',
    description: 'Reach Player Level 5',
    xpBonus: 100,
    test: (p) => p.level >= 5,
  },
];

export const DAILY_QUEST_CATALOG: ReadonlyArray<{
  key: DailyQuestKey;
  title: string;
  description: string;
  target: number;
  xpBonus: number;
  increment: (part: MatchParticipantResult) => number;
}> = [
  {
    key: 'daily_skirmish',
    title: 'Daily Skirmish',
    description: 'Complete 2 Chakra matches today',
    target: 2,
    xpBonus: 60,
    increment: () => 1,
  },
  {
    key: 'daily_hunter',
    title: 'Arena Hunter',
    description: 'Capture 2 opponent pawns today',
    target: 2,
    xpBonus: 75,
    increment: (part) => Math.max(0, part.captures),
  },
  {
    key: 'daily_victor',
    title: 'Royal Crown',
    description: 'Win 1 Chakra match today',
    target: 1,
    xpBonus: 100,
    increment: (part) => (part.isWinner ? 1 : 0),
  },
];

export const todayUtcDateKey = (now = Date.now()): string => new Date(now).toISOString().slice(0, 10);

export const buildDefaultDailyQuests = (questDate = todayUtcDateKey()): DailyQuestRecord[] =>
  DAILY_QUEST_CATALOG.map((def) => ({
    questDate,
    key: def.key,
    title: def.title,
    description: def.description,
    progress: 0,
    target: def.target,
    xpBonus: def.xpBonus,
    completed: false,
    completedAt: null,
    claimed: false,
    claimedAt: null,
  }));

export const computeLevel = (xp: number): number => 1 + Math.floor(Math.max(0, xp) / 150);

export const computeWinRate = (wins: number, totalGames: number): number =>
  totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

const sanitizeUsername = (raw?: string, fallback = 'Guest'): string => {
  const clean = String(raw ?? '').trim().replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 16);
  return clean || fallback;
};

const hasMeaningfulGuestProgress = (guest: PlayerProfile, guestAchievements: number): boolean =>
  guest.totalGames > 0 || guest.xp > 0 || guest.wins > 0 || guest.captures > 0 || guestAchievements > 0;

const toStatsRecord = (p: PlayerProfile): PlayerStatsRecord => ({
  id: p.id,
  name: p.username,
  avatarId: p.avatarId,
  accountType: p.accountType,
  level: p.level,
  matchesPlayed: p.totalGames,
  wins: p.wins,
  losses: p.losses,
  winRate: p.winRate,
  podiums: p.podiums,
  captures: p.captures,
  xp: p.xp,
  updatedAt: p.lastActiveAt,
});

export interface Persistence {
  init(): Promise<void>;
  saveRoom(room: PersistedRoom): Promise<void>;
  loadRooms(): Promise<PersistedRoom[]>;
  deleteRoom(code: string): Promise<void>;
  saveSession(session: PersistedSession): Promise<void>;
  loadSession(tokenHash: string): Promise<PersistedSession | null>;
  loadSessions?(): Promise<PersistedSession[]>;
  deleteSession?(tokenHash: string): Promise<void>;
  touchSession(id: string, name?: string, avatarId?: string): Promise<void>;
  bindSessionToAccount?(sessionId: string, canonicalPlayerId: string, authUserId?: string): Promise<void>;
  ensureProfile?(input: {
    id: string;
    username: string;
    avatarId?: string;
    accountType?: AccountType;
    authUserId?: string;
    googleSub?: string;
    email?: string;
  }): Promise<PlayerProfile>;
  getProfile?(playerId: string): Promise<PlayerProfile | null>;
  getProfileByAuthUserId?(authUserId: string): Promise<PlayerProfile | null>;
  updateProfileDetails?(playerId: string, updates: { username?: string; avatarId?: string }): Promise<PlayerProfile | null>;
  getAchievements?(playerId: string): Promise<AchievementRecord[]>;
  getDailyQuests?(playerId: string): Promise<DailyQuestRecord[]>;
  claimDailyQuest?(
    playerId: string,
    key: DailyQuestKey
  ): Promise<{ ok: boolean; xpBonus: number; profile: PlayerProfile | null; quests: DailyQuestRecord[]; error?: string }>;
  getMatchHistory?(playerId: string, limit?: number): Promise<MatchHistoryRecord[]>;
  recordMatchOutcome?(input: MatchOutcomeInput): Promise<void>;
  linkGuestToGoogleAccount?(input: LinkAccountInput): Promise<LinkAccountResponse>;
  getPlayerStats?(id: string): Promise<PlayerStatsRecord | null>;
  upsertPlayerStats?(stats: PlayerStatsRecord): Promise<void>;
  getLeaderboard?(limit?: number): Promise<PlayerStatsRecord[]>;
  close?(): Promise<void>;
}

export class MemoryPersistence implements Persistence {
  private rooms = new Map<string, PersistedRoom>();
  private sessionsByHash = new Map<string, PersistedSession>();
  private sessionsById = new Map<string, PersistedSession>();
  private profiles = new Map<string, PlayerProfile>();
  private achievements = new Map<string, AchievementRecord[]>();
  private dailyQuests = new Map<string, DailyQuestRecord[]>();
  private matchResults = new Map<string, MatchOutcomeInput>();
  private matchHistoryByPlayer = new Map<string, MatchHistoryRecord[]>();

  async init() { }

  async saveRoom(room: PersistedRoom) {
    const copy = structuredClone({
      ...room,
      lastPersistedAt: room.lastPersistedAt ?? Date.now(),
    });
    this.rooms.set(room.code, copy);
  }
  async loadRooms() { return [...this.rooms.values()].map((room) => structuredClone(room)); }
  async deleteRoom(code: string) { this.rooms.delete(code); }

  async saveSession(session: PersistedSession) {
    const copy = structuredClone({
      ...session,
      playerId: session.playerId || session.id,
    });
    this.sessionsByHash.set(copy.tokenHash, copy);
    this.sessionsById.set(copy.id, copy);
    await this.ensureProfile({
      id: copy.playerId!,
      username: copy.name,
      avatarId: copy.avatarId || 'raja',
      accountType: copy.authUserId ? 'google' : 'guest',
      authUserId: copy.authUserId,
    });
  }

  async loadSession(tokenHash: string) {
    const s = this.sessionsByHash.get(tokenHash);
    return s ? structuredClone(s) : null;
  }
  async deleteSession(tokenHash: string) {
    const existing = this.sessionsByHash.get(tokenHash);
    if (existing) {
      this.sessionsByHash.delete(tokenHash);
      if (this.sessionsById.get(existing.id)?.tokenHash === tokenHash) {
        this.sessionsById.delete(existing.id);
      }
    }
  }

  async loadSessions(): Promise<PersistedSession[]> {
    return [...this.sessionsByHash.values()].map((s) => structuredClone(s));
  }

  async touchSession(id: string, name?: string, avatarId?: string) {
    const s = this.sessionsById.get(id);
    if (s) {
      if (name) s.name = name;
      if (avatarId) s.avatarId = avatarId;
      const targetId = s.playerId || s.id;
      const prof = this.profiles.get(targetId);
      if (prof) {
        if (name) prof.username = name;
        if (avatarId) prof.avatarId = avatarId;
        prof.lastActiveAt = Date.now();
      }
    }
  }

  async bindSessionToAccount(sessionId: string, canonicalPlayerId: string, authUserId?: string): Promise<void> {
    const s = this.sessionsById.get(sessionId);
    if (s) {
      s.playerId = canonicalPlayerId;
      if (authUserId) s.authUserId = authUserId;
    }
  }

  async ensureProfile(input: {
    id: string;
    username: string;
    avatarId?: string;
    accountType?: AccountType;
    authUserId?: string;
    googleSub?: string;
    email?: string;
  }): Promise<PlayerProfile> {
    const existing = this.profiles.get(input.id);
    if (existing) {
      existing.lastActiveAt = Date.now();
      if (input.authUserId && !existing.authUserId) existing.authUserId = input.authUserId;
      if (input.googleSub && !existing.googleSub) existing.googleSub = input.googleSub;
      if (input.email && !existing.email) existing.email = input.email;
      return structuredClone(existing);
    }
    const now = Date.now();
    const profile: PlayerProfile = {
      id: input.id,
      ...(input.authUserId ? { authUserId: input.authUserId } : {}),
      ...(input.googleSub ? { googleSub: input.googleSub } : {}),
      ...(input.email ? { email: input.email } : {}),
      accountType: input.accountType || (input.authUserId ? 'google' : 'guest'),
      username: sanitizeUsername(input.username, 'Guest'),
      avatarId: input.avatarId || 'raja',
      xp: 0,
      level: 1,
      totalGames: 0,
      wins: 0,
      losses: 0,
      podiums: 0,
      captures: 0,
      winRate: 0,
      mergedFromGuestIds: [],
      createdAt: now,
      lastActiveAt: now,
    };
    this.profiles.set(profile.id, profile);
    return structuredClone(profile);
  }

  async getProfile(playerId: string): Promise<PlayerProfile | null> {
    const prof = this.profiles.get(playerId);
    return prof ? structuredClone(prof) : null;
  }

  async getProfileByAuthUserId(authUserId: string): Promise<PlayerProfile | null> {
    for (const p of this.profiles.values()) {
      if (p.authUserId === authUserId || p.id === authUserId) {
        return structuredClone(p);
      }
    }
    return null;
  }

  async updateProfileDetails(
    playerId: string,
    updates: { username?: string; avatarId?: string }
  ): Promise<PlayerProfile | null> {
    const prof = this.profiles.get(playerId);
    if (!prof) return null;
    if (updates.username !== undefined) prof.username = sanitizeUsername(updates.username, prof.username);
    if (updates.avatarId !== undefined) prof.avatarId = updates.avatarId;
    prof.lastActiveAt = Date.now();
    for (const sess of this.sessionsById.values()) {
      if ((sess.playerId || sess.id) === playerId) {
        sess.name = prof.username;
        sess.avatarId = prof.avatarId;
      }
    }
    return structuredClone(prof);
  }

  async getAchievements(playerId: string): Promise<AchievementRecord[]> {
    return structuredClone(this.achievements.get(playerId) || []);
  }

  async getDailyQuests(playerId: string): Promise<DailyQuestRecord[]> {
    const today = todayUtcDateKey();
    const existing = this.dailyQuests.get(playerId);
    if (!existing || existing.length === 0 || existing[0]?.questDate !== today) {
      const fresh = buildDefaultDailyQuests(today);
      this.dailyQuests.set(playerId, fresh);
      return structuredClone(fresh);
    }
    return structuredClone(existing);
  }

  private advanceDailyQuestsSync(playerId: string, part: MatchParticipantResult, now: number): void {
    const today = todayUtcDateKey(now);
    const current = this.dailyQuests.get(playerId);
    const list =
      !current || current.length === 0 || current[0]?.questDate !== today
        ? buildDefaultDailyQuests(today)
        : current.map((q) => ({ ...q }));

    for (const def of DAILY_QUEST_CATALOG) {
      const quest = list.find((q) => q.key === def.key);
      if (!quest) continue;
      const delta = def.increment(part);
      if (delta > 0 && !quest.completed) {
        quest.progress = Math.min(quest.target, quest.progress + delta);
        if (quest.progress >= quest.target) {
          quest.completed = true;
          quest.completedAt = now;
        }
      }
    }
    this.dailyQuests.set(playerId, list);
  }

  async claimDailyQuest(
    playerId: string,
    key: DailyQuestKey
  ): Promise<{ ok: boolean; xpBonus: number; profile: PlayerProfile | null; quests: DailyQuestRecord[]; error?: string }> {
    const quests = await this.getDailyQuests(playerId);
    const quest = quests.find((q) => q.key === key);
    if (!quest) return { ok: false, xpBonus: 0, profile: this.profiles.get(playerId) ?? null, quests, error: 'Quest not found' };
    if (!quest.completed) return { ok: false, xpBonus: 0, profile: this.profiles.get(playerId) ?? null, quests, error: 'Quest not yet completed' };
    if (quest.claimed) return { ok: false, xpBonus: 0, profile: this.profiles.get(playerId) ?? null, quests, error: 'Reward already claimed' };

    const now = Date.now();
    quest.claimed = true;
    quest.claimedAt = now;
    this.dailyQuests.set(playerId, quests);

    const prof = await this.ensureProfile({ id: playerId, username: 'Guest' });
    prof.xp += quest.xpBonus;
    prof.level = computeLevel(prof.xp);
    prof.lastActiveAt = now;
    this.evaluateAchievementsSync(prof);
    this.profiles.set(prof.id, prof);

    return { ok: true, xpBonus: quest.xpBonus, profile: structuredClone(prof), quests: structuredClone(quests) };
  }

  async getMatchHistory(playerId: string, limit = 20): Promise<MatchHistoryRecord[]> {
    const rows = this.matchHistoryByPlayer.get(playerId) || [];
    return structuredClone([...rows].sort((a, b) => b.finishedAt - a.finishedAt).slice(0, limit));
  }

  private evaluateAchievementsSync(profile: PlayerProfile): number {
    const list = this.achievements.get(profile.id) || [];
    const unlocked = new Set(list.map((a) => a.key));
    let bonus = 0;
    const now = Date.now();
    for (const def of ACHIEVEMENT_CATALOG) {
      if (!unlocked.has(def.key) && def.test(profile)) {
        list.push({
          key: def.key,
          title: def.title,
          description: def.description,
          xpBonus: def.xpBonus,
          unlockedAt: now,
        });
        bonus += def.xpBonus;
        unlocked.add(def.key);
      }
    }
    this.achievements.set(profile.id, list);
    return bonus;
  }

  async recordMatchOutcome(input: MatchOutcomeInput): Promise<void> {
    if (this.matchResults.has(input.matchId)) return;
    this.matchResults.set(input.matchId, structuredClone(input));
    const finishedAt = Date.now();

    for (const part of input.participants) {
      if (part.isBot) continue;
      const history = this.matchHistoryByPlayer.get(part.playerId) || [];
      if (history.some((h) => h.matchId === input.matchId)) continue;

      const prof = await this.ensureProfile({
        id: part.playerId,
        username: part.username,
      });

      const isPodium = part.isWinner || (part.rank !== null && part.rank <= 2);
      prof.totalGames += 1;
      if (part.isWinner) prof.wins += 1;
      else prof.losses += 1;
      if (isPodium) prof.podiums += 1;
      prof.captures += Math.max(0, part.captures);
      prof.xp += Math.max(0, part.xpEarned);
      prof.level = computeLevel(prof.xp);
      prof.winRate = computeWinRate(prof.wins, prof.totalGames);
      prof.lastActiveAt = finishedAt;
      this.profiles.set(prof.id, prof);

      this.advanceDailyQuestsSync(prof.id, part, finishedAt);
      let achBonus = this.evaluateAchievementsSync(prof);
      if (achBonus > 0) {
        prof.xp += achBonus;
        prof.level = computeLevel(prof.xp);
        // Evaluate level achievement again if bonus pushed over level threshold
        const secondBonus = this.evaluateAchievementsSync(prof);
        if (secondBonus > 0) {
          prof.xp += secondBonus;
          prof.level = computeLevel(prof.xp);
          achBonus += secondBonus;
        }
      }

      history.unshift({
        matchId: input.matchId,
        roomCode: input.roomCode,
        seat: part.seat,
        color: part.color,
        isWinner: part.isWinner,
        rank: part.rank,
        captures: part.captures,
        xpAwarded: part.xpEarned + achBonus,
        totalTurns: input.totalTurns,
        durationSeconds: input.durationSeconds,
        finishedAt,
      });
      this.matchHistoryByPlayer.set(prof.id, history.slice(0, 50));
    }
  }

  private repointRoomsInMemory(oldId: string, nextProfile: PlayerProfile) {
    for (const room of this.rooms.values()) {
      let changed = false;
      if (room.host === oldId) {
        room.host = nextProfile.id;
        changed = true;
      }
      room.players = room.players.map((p) => {
        if (p.id !== oldId) return p;
        changed = true;
        return { ...p, id: nextProfile.id, name: nextProfile.username, avatarId: nextProfile.avatarId };
      });
      if (changed && room.state.players) {
        room.state.players = room.state.players.map((p) =>
          p.id === oldId
            ? { ...p, id: nextProfile.id, name: nextProfile.username, avatarId: nextProfile.avatarId }
            : p
        );
      }
    }
  }

  async linkGuestToGoogleAccount(input: LinkAccountInput): Promise<LinkAccountResponse> {
    const decision = input.decision || 'auto';
    const existingGoogle = await this.getProfileByAuthUserId(input.authUserId);
    const guest =
      input.guestPlayerId && input.guestPlayerId !== input.authUserId
        ? this.profiles.get(input.guestPlayerId) || null
        : null;
    const guestAchs = guest ? this.achievements.get(guest.id) || [] : [];

    if (existingGoogle) {
      const stored = this.profiles.get(existingGoogle.id)!;
      if (input.googleSub && !stored.googleSub) stored.googleSub = input.googleSub;
      if (input.email && !stored.email) stored.email = input.email;
      stored.lastActiveAt = Date.now();

      if (guest && guest.accountType === 'guest' && !stored.mergedFromGuestIds.includes(guest.id)) {
        const hasProgress = hasMeaningfulGuestProgress(guest, guestAchs.length);
        if (hasProgress && decision === 'auto') {
          return {
            status: 'conflict',
            profile: structuredClone(stored),
            guestProfile: structuredClone(guest),
            requiresDecision: true,
          };
        }

        if (hasProgress && decision === 'merge_guest') {
          stored.mergedFromGuestIds.push(guest.id);
          stored.xp += guest.xp;
          stored.totalGames += guest.totalGames;
          stored.wins += guest.wins;
          stored.losses += guest.losses;
          stored.podiums += guest.podiums;
          stored.captures += guest.captures;
          if (stored.username === 'Guest' && guest.username && guest.username !== 'Guest') {
            stored.username = guest.username;
          }
          stored.level = computeLevel(stored.xp);
          stored.winRate = computeWinRate(stored.wins, stored.totalGames);

          // Transfer unique achievements
          const targetAchs = this.achievements.get(stored.id) || [];
          const haveKeys = new Set(targetAchs.map((a) => a.key));
          for (const a of guestAchs) {
            if (!haveKeys.has(a.key)) {
              targetAchs.push({ ...a });
              haveKeys.add(a.key);
            }
          }
          this.achievements.set(stored.id, targetAchs);
          this.evaluateAchievementsSync(stored);

          // Transfer match history cleanly (deduped by matchId)
          const targetHist = this.matchHistoryByPlayer.get(stored.id) || [];
          const seenMatches = new Set(targetHist.map((h) => h.matchId));
          for (const h of this.matchHistoryByPlayer.get(guest.id) || []) {
            if (!seenMatches.has(h.matchId)) {
              targetHist.push({ ...h });
              seenMatches.add(h.matchId);
            }
          }
          targetHist.sort((a, b) => b.finishedAt - a.finishedAt);
          this.matchHistoryByPlayer.set(stored.id, targetHist.slice(0, 50));

          this.profiles.delete(guest.id);
          this.achievements.delete(guest.id);
          this.dailyQuests.delete(guest.id);
          this.matchHistoryByPlayer.delete(guest.id);
          this.repointRoomsInMemory(guest.id, stored);
          for (const s of this.sessionsById.values()) {
            if ((s.playerId || s.id) === guest.id) {
              s.playerId = stored.id;
              s.authUserId = input.authUserId;
              s.name = stored.username;
              s.avatarId = stored.avatarId;
            }
          }
          return {
            status: 'merged',
            profile: structuredClone(stored),
            linkedFromGuestId: guest.id,
          };
        }

        // Either guest had zero progress or user explicitly chose 'use_account'
        if (!hasProgress) {
          this.profiles.delete(guest.id);
          this.achievements.delete(guest.id);
          this.dailyQuests.delete(guest.id);
          this.matchHistoryByPlayer.delete(guest.id);
        }
        this.repointRoomsInMemory(guest.id, stored);
        for (const s of this.sessionsById.values()) {
          if ((s.playerId || s.id) === guest.id) {
            s.playerId = stored.id;
            s.authUserId = input.authUserId;
            s.name = stored.username;
            s.avatarId = stored.avatarId;
          }
        }
      }

      return {
        status: 'signed_in',
        profile: structuredClone(stored),
        ...(guest ? { linkedFromGuestId: guest.id } : {}),
      };
    }

    // First-time Google sign-in: link and upgrade the guest profile directly
    if (guest && guest.accountType === 'guest') {
      const upgraded: PlayerProfile = {
        ...structuredClone(guest),
        id: input.authUserId,
        authUserId: input.authUserId,
        ...(input.googleSub ? { googleSub: input.googleSub } : {}),
        ...(input.email ? { email: input.email } : {}),
        accountType: 'google',
        username:
          guest.username && guest.username !== 'Guest'
            ? guest.username
            : sanitizeUsername(input.suggestedName, 'Player'),
        mergedFromGuestIds: guest.mergedFromGuestIds.includes(guest.id)
          ? [...guest.mergedFromGuestIds]
          : [...guest.mergedFromGuestIds, guest.id],
        lastActiveAt: Date.now(),
      };
      this.profiles.delete(guest.id);
      this.profiles.set(upgraded.id, upgraded);

      const gAchs = this.achievements.get(guest.id);
      if (gAchs) {
        this.achievements.set(upgraded.id, gAchs);
        this.achievements.delete(guest.id);
      }
      const gQuests = this.dailyQuests.get(guest.id);
      if (gQuests) {
        this.dailyQuests.set(upgraded.id, gQuests);
        this.dailyQuests.delete(guest.id);
      }
      const gHist = this.matchHistoryByPlayer.get(guest.id);
      if (gHist) {
        this.matchHistoryByPlayer.set(upgraded.id, gHist);
        this.matchHistoryByPlayer.delete(guest.id);
      }
      for (const m of this.matchResults.values()) {
        if (m.winnerPlayerId === guest.id) m.winnerPlayerId = upgraded.id;
        m.participants.forEach((p) => {
          if (p.playerId === guest.id) p.playerId = upgraded.id;
        });
      }
      this.repointRoomsInMemory(guest.id, upgraded);
      for (const s of this.sessionsById.values()) {
        if ((s.playerId || s.id) === guest.id) {
          s.playerId = upgraded.id;
          s.authUserId = input.authUserId;
          s.name = upgraded.username;
          s.avatarId = upgraded.avatarId;
        }
      }
      return {
        status: 'linked_new',
        profile: structuredClone(upgraded),
        linkedFromGuestId: guest.id,
      };
    }

    // Brand new Google account without prior guest session
    const created = await this.ensureProfile({
      id: input.authUserId,
      authUserId: input.authUserId,
      googleSub: input.googleSub,
      email: input.email,
      accountType: 'google',
      username: sanitizeUsername(input.suggestedName, 'Player'),
      avatarId: input.avatarId || 'raja',
    });
    return {
      status: 'created',
      profile: created,
    };
  }

  async getPlayerStats(id: string): Promise<PlayerStatsRecord | null> {
    const prof = this.profiles.get(id);
    return prof ? toStatsRecord(prof) : null;
  }

  async upsertPlayerStats(stats: PlayerStatsRecord): Promise<void> {
    const existing = this.profiles.get(stats.id);
    if (existing) {
      existing.username = sanitizeUsername(stats.name, existing.username);
      existing.avatarId = stats.avatarId || existing.avatarId;
      existing.totalGames = stats.matchesPlayed;
      existing.wins = stats.wins;
      existing.losses = Math.max(0, stats.matchesPlayed - stats.wins);
      existing.podiums = stats.podiums;
      existing.captures = stats.captures;
      existing.xp = stats.xp;
      existing.level = computeLevel(stats.xp);
      existing.winRate = computeWinRate(stats.wins, stats.matchesPlayed);
      existing.lastActiveAt = stats.updatedAt || Date.now();
    } else {
      const now = Date.now();
      this.profiles.set(stats.id, {
        id: stats.id,
        accountType: stats.accountType || 'guest',
        username: sanitizeUsername(stats.name, 'Guest'),
        avatarId: stats.avatarId || 'raja',
        xp: stats.xp,
        level: computeLevel(stats.xp),
        totalGames: stats.matchesPlayed,
        wins: stats.wins,
        losses: Math.max(0, stats.matchesPlayed - stats.wins),
        podiums: stats.podiums,
        captures: stats.captures,
        winRate: computeWinRate(stats.wins, stats.matchesPlayed),
        mergedFromGuestIds: [],
        createdAt: now,
        lastActiveAt: stats.updatedAt || now,
      });
    }
  }

  async getLeaderboard(limit = 20): Promise<PlayerStatsRecord[]> {
    return [...this.profiles.values()]
      .sort(
        (a, b) =>
          b.xp - a.xp ||
          b.wins - a.wins ||
          b.captures - a.captures ||
          b.lastActiveAt - a.lastActiveAt
      )
      .slice(0, limit)
      .map(toStatsRecord);
  }
}

/** Shared by every process that sets up this schema; the value itself is arbitrary. */
const SCHEMA_LOCK_ID = 732_001_411;

export class PostgresPersistence implements Persistence {
  constructor(private readonly pool: Pool) { }

  private mapProfileRow(row: Record<string, any>): PlayerProfile {
    const totalGames = Number(row.total_games || 0);
    const wins = Number(row.wins || 0);
    const xp = Number(row.xp || 0);
    return {
      id: String(row.id),
      ...(row.auth_user_id ? { authUserId: String(row.auth_user_id) } : {}),
      ...(row.google_sub ? { googleSub: String(row.google_sub) } : {}),
      ...(row.email ? { email: String(row.email) } : {}),
      accountType: row.account_type === 'google' ? 'google' : 'guest',
      username: String(row.username || 'Guest'),
      avatarId: String(row.avatar_id || 'raja'),
      xp,
      level: Math.max(1, Number(row.level || computeLevel(xp))),
      totalGames,
      wins,
      losses: Math.max(0, Number(row.losses ?? Math.max(0, totalGames - wins))),
      podiums: Number(row.podiums || 0),
      captures: Number(row.captures || 0),
      winRate: computeWinRate(wins, totalGames),
      mergedFromGuestIds: Array.isArray(row.merged_from_guest_ids)
        ? row.merged_from_guest_ids.map(String)
        : [],
      createdAt: Number(row.created_at_ms || Date.now()),
      lastActiveAt: Number(row.last_active_at_ms || Date.now()),
    };
  }

  async init() {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1)', [SCHEMA_LOCK_ID]);

      await client.query(`
        CREATE TABLE IF NOT EXISTS player_profiles (
          id TEXT PRIMARY KEY,
          auth_user_id TEXT UNIQUE,
          google_sub TEXT UNIQUE,
          email TEXT,
          account_type TEXT NOT NULL DEFAULT 'guest' CHECK (account_type IN ('guest', 'google')),
          username VARCHAR(16) NOT NULL,
          avatar_id VARCHAR(32) NOT NULL DEFAULT 'raja',
          xp INT NOT NULL DEFAULT 0 CHECK (xp >= 0),
          level INT NOT NULL DEFAULT 1 CHECK (level >= 1),
          total_games INT NOT NULL DEFAULT 0 CHECK (total_games >= 0),
          wins INT NOT NULL DEFAULT 0 CHECK (wins >= 0),
          losses INT NOT NULL DEFAULT 0 CHECK (losses >= 0),
          podiums INT NOT NULL DEFAULT 0 CHECK (podiums >= 0),
          captures INT NOT NULL DEFAULT 0 CHECK (captures >= 0),
          merged_from_guest_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          last_active_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      await client.query(`
        CREATE INDEX IF NOT EXISTS player_profiles_auth_user_idx ON player_profiles(auth_user_id);
        CREATE INDEX IF NOT EXISTS player_profiles_xp_idx ON player_profiles(xp DESC, wins DESC, total_games DESC);
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS player_sessions (
          id TEXT PRIMARY KEY,
          session_token_hash TEXT UNIQUE NOT NULL,
          username VARCHAR(16) NOT NULL,
          avatar_id VARCHAR(32) NOT NULL DEFAULT 'raja',
          player_id TEXT,
          auth_user_id TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      await client.query(`ALTER TABLE player_sessions ADD COLUMN IF NOT EXISTS avatar_id VARCHAR(32) NOT NULL DEFAULT 'raja';`);
      await client.query(`ALTER TABLE player_sessions ADD COLUMN IF NOT EXISTS player_id TEXT;`);
      await client.query(`ALTER TABLE player_sessions ADD COLUMN IF NOT EXISTS auth_user_id TEXT;`);
      await client.query(`UPDATE player_sessions SET player_id = id WHERE player_id IS NULL;`);

      await client.query(`
        CREATE TABLE IF NOT EXISTS player_stats (
          player_id TEXT PRIMARY KEY,
          username VARCHAR(16) NOT NULL,
          avatar_id VARCHAR(32) NOT NULL DEFAULT 'raja',
          matches_played INT NOT NULL DEFAULT 0,
          wins INT NOT NULL DEFAULT 0,
          podiums INT NOT NULL DEFAULT 0,
          captures INT NOT NULL DEFAULT 0,
          xp INT NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS player_achievements (
          id BIGSERIAL PRIMARY KEY,
          player_id TEXT NOT NULL,
          achievement_key VARCHAR(64) NOT NULL,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          xp_bonus INT NOT NULL DEFAULT 0,
          unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          UNIQUE (player_id, achievement_key)
        );
      `);
      await client.query(`CREATE INDEX IF NOT EXISTS player_achievements_player_idx ON player_achievements(player_id, unlocked_at DESC);`);

      await client.query(`
        CREATE TABLE IF NOT EXISTS player_daily_quests (
          player_id TEXT NOT NULL,
          quest_date VARCHAR(10) NOT NULL,
          quest_key VARCHAR(40) NOT NULL,
          progress INT NOT NULL DEFAULT 0,
          target INT NOT NULL,
          xp_bonus INT NOT NULL,
          completed BOOLEAN NOT NULL DEFAULT false,
          completed_at TIMESTAMPTZ,
          claimed BOOLEAN NOT NULL DEFAULT false,
          claimed_at TIMESTAMPTZ,
          PRIMARY KEY (player_id, quest_date, quest_key)
        );
      `);
      await client.query(`ALTER TABLE player_daily_quests ADD COLUMN IF NOT EXISTS claimed BOOLEAN NOT NULL DEFAULT false;`);
      await client.query(`ALTER TABLE player_daily_quests ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ;`);
      await client.query(`CREATE INDEX IF NOT EXISTS player_daily_quests_date_idx ON player_daily_quests(player_id, quest_date DESC);`);

      await client.query(`
        CREATE TABLE IF NOT EXISTS match_results (
          match_id TEXT PRIMARY KEY,
          room_code VARCHAR(6) NOT NULL,
          winner_player_id TEXT,
          winner_seat SMALLINT,
          rankings JSONB NOT NULL DEFAULT '[]'::jsonb,
          total_turns INT NOT NULL DEFAULT 0,
          total_captures INT NOT NULL DEFAULT 0,
          duration_seconds INT NOT NULL DEFAULT 0,
          finished_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS match_participants (
          match_id TEXT NOT NULL,
          player_id TEXT NOT NULL,
          seat SMALLINT NOT NULL,
          username VARCHAR(16) NOT NULL,
          color VARCHAR(16) NOT NULL,
          is_bot BOOLEAN NOT NULL DEFAULT false,
          is_winner BOOLEAN NOT NULL DEFAULT false,
          rank SMALLINT,
          captures INT NOT NULL DEFAULT 0,
          xp_awarded INT NOT NULL DEFAULT 0,
          finished_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (match_id, player_id)
        );
      `);
      await client.query(`CREATE INDEX IF NOT EXISTS match_participants_player_idx ON match_participants(player_id, finished_at DESC);`);

      await client.query(`
        CREATE TABLE IF NOT EXISTS game_rooms (
          id BIGSERIAL PRIMARY KEY,
          room_code VARCHAR(6) UNIQUE NOT NULL,
          host_player_id TEXT NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('lobby','playing','finished')),
          snapshot JSONB NOT NULL,
          match_id TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      await client.query(`ALTER TABLE game_rooms ADD COLUMN IF NOT EXISTS match_id TEXT;`);
      await client.query(`CREATE INDEX IF NOT EXISTS game_rooms_updated_at_idx ON game_rooms(updated_at);`);
      await client.query(`CREATE INDEX IF NOT EXISTS player_sessions_token_hash_idx ON player_sessions(session_token_hash);`);
      await client.query(`CREATE INDEX IF NOT EXISTS player_stats_xp_idx ON player_stats(xp DESC, wins DESC);`);

      // Enable Supabase RLS automatically when running inside a real Supabase project (`auth` schema present)
      const hasAuthSchema = await client.query(
        `SELECT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') AS present`
      );
      if (hasAuthSchema.rows[0]?.present) {
        await client.query(`
          ALTER TABLE player_profiles ENABLE ROW LEVEL SECURITY;
          ALTER TABLE player_sessions ENABLE ROW LEVEL SECURITY;
          ALTER TABLE player_stats ENABLE ROW LEVEL SECURITY;
          ALTER TABLE player_achievements ENABLE ROW LEVEL SECURITY;
          ALTER TABLE player_daily_quests ENABLE ROW LEVEL SECURITY;
          ALTER TABLE match_results ENABLE ROW LEVEL SECURITY;
          ALTER TABLE match_participants ENABLE ROW LEVEL SECURITY;
          ALTER TABLE game_rooms ENABLE ROW LEVEL SECURITY;
        `);
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  async saveRoom(room: PersistedRoom) {
    const payload = {
      ...room,
      lastPersistedAt: room.lastPersistedAt ?? Date.now(),
    };
    await this.pool.query(
      `INSERT INTO game_rooms (room_code, host_player_id, status, snapshot, match_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (room_code) DO UPDATE
       SET host_player_id = EXCLUDED.host_player_id,
           status = EXCLUDED.status,
           snapshot = EXCLUDED.snapshot,
           match_id = EXCLUDED.match_id,
           updated_at = now()`,
      [room.code, room.host, room.state.status, JSON.stringify(payload), room.matchId || null]
    );
  }

  async loadRooms() {
    const result = await this.pool.query(
      `SELECT snapshot, EXTRACT(EPOCH FROM updated_at) * 1000 AS updated_at_ms
       FROM game_rooms WHERE updated_at > now() - interval '24 hours'`
    );
    return result.rows.map((row) => ({
      ...(row.snapshot as PersistedRoom),
      lastPersistedAt: Number((row.snapshot as PersistedRoom).lastPersistedAt || row.updated_at_ms || Date.now()),
    }));
  }

  async deleteRoom(code: string) {
    await this.pool.query(`DELETE FROM game_rooms WHERE room_code = $1`, [code]);
  }

  async saveSession(session: PersistedSession) {
    const playerId = session.playerId || session.id;
    await this.pool.query(
      `INSERT INTO player_sessions (id, session_token_hash, username, avatar_id, player_id, auth_user_id, last_seen_at)
       VALUES ($1, $2, $3, $4, $5, $6, now())
       ON CONFLICT (id) DO UPDATE
       SET session_token_hash = EXCLUDED.session_token_hash,
           username = EXCLUDED.username,
           avatar_id = EXCLUDED.avatar_id,
           player_id = EXCLUDED.player_id,
           auth_user_id = EXCLUDED.auth_user_id,
           last_seen_at = now()`,
      [session.id, session.tokenHash, session.name, session.avatarId || 'raja', playerId, session.authUserId || null]
    );
    await this.ensureProfile({
      id: playerId,
      username: session.name,
      avatarId: session.avatarId || 'raja',
      accountType: session.authUserId ? 'google' : 'guest',
      authUserId: session.authUserId,
    });
  }

  async loadSession(tokenHash: string) {
    const result = await this.pool.query(
      `SELECT id, username, avatar_id, player_id, auth_user_id, session_token_hash
       FROM player_sessions WHERE session_token_hash = $1`,
      [tokenHash]
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      playerId: row.player_id || row.id,
      ...(row.auth_user_id ? { authUserId: row.auth_user_id } : {}),
      name: row.username,
      avatarId: row.avatar_id || 'raja',
      tokenHash: row.session_token_hash,
    };
  }

  async loadSessions(): Promise<PersistedSession[]> {
    const result = await this.pool.query(
      `SELECT id, username, avatar_id, player_id, auth_user_id, session_token_hash
       FROM player_sessions WHERE last_seen_at > now() - interval '30 days'`
    );
    return result.rows.map((row) => ({
      id: row.id,
      playerId: row.player_id || row.id,
      ...(row.auth_user_id ? { authUserId: row.auth_user_id } : {}),
      name: row.username,
      avatarId: row.avatar_id || 'raja',
      tokenHash: row.session_token_hash,
    }));
  }

  async deleteSession(tokenHash: string): Promise<void> {
    await this.pool.query(`DELETE FROM player_sessions WHERE session_token_hash = $1`, [tokenHash]);
  }

  async touchSession(id: string, name?: string, avatarId?: string) {
    let targetProfileId = id;
    if (name && avatarId) {
      const res = await this.pool.query(
        `UPDATE player_sessions SET username = $2, avatar_id = $3, last_seen_at = now() WHERE id = $1 RETURNING player_id`,
        [id, name, avatarId]
      );
      if (res.rows[0]?.player_id) targetProfileId = res.rows[0].player_id;
      await this.pool.query(
        `UPDATE player_profiles SET username = $2, avatar_id = $3, last_active_at = now() WHERE id = $1 AND account_type = 'guest'`,
        [targetProfileId, name, avatarId]
      );
      await this.pool.query(
        `UPDATE player_stats ps SET username = $2, avatar_id = $3, updated_at = now()
         FROM player_profiles pp WHERE ps.player_id = pp.id AND ps.player_id = $1 AND pp.account_type = 'guest'`,
        [targetProfileId, name, avatarId]
      );
    } else if (name) {
      const res = await this.pool.query(
        `UPDATE player_sessions SET username = $2, last_seen_at = now() WHERE id = $1 RETURNING player_id`,
        [id, name]
      );
      if (res.rows[0]?.player_id) targetProfileId = res.rows[0].player_id;
      await this.pool.query(
        `UPDATE player_profiles SET username = $2, last_active_at = now() WHERE id = $1 AND account_type = 'guest'`,
        [targetProfileId, name]
      );
      await this.pool.query(
        `UPDATE player_stats ps SET username = $2, updated_at = now()
         FROM player_profiles pp WHERE ps.player_id = pp.id AND ps.player_id = $1 AND pp.account_type = 'guest'`,
        [targetProfileId, name]
      );
    } else if (avatarId) {
      const res = await this.pool.query(
        `UPDATE player_sessions SET avatar_id = $2, last_seen_at = now() WHERE id = $1 RETURNING player_id`,
        [id, avatarId]
      );
      if (res.rows[0]?.player_id) targetProfileId = res.rows[0].player_id;
      await this.pool.query(
        `UPDATE player_profiles SET avatar_id = $2, last_active_at = now() WHERE id = $1 AND account_type = 'guest'`,
        [targetProfileId, avatarId]
      );
      await this.pool.query(
        `UPDATE player_stats ps SET avatar_id = $2, updated_at = now()
         FROM player_profiles pp WHERE ps.player_id = pp.id AND ps.player_id = $1 AND pp.account_type = 'guest'`,
        [targetProfileId, avatarId]
      );
    } else {
      await this.pool.query(
        `UPDATE player_sessions SET last_seen_at = now() WHERE id = $1`,
        [id]
      );
    }
  }

  async bindSessionToAccount(sessionId: string, canonicalPlayerId: string, authUserId?: string): Promise<void> {
    await this.pool.query(
      `UPDATE player_sessions SET player_id = $2, auth_user_id = COALESCE($3, auth_user_id), last_seen_at = now() WHERE id = $1`,
      [sessionId, canonicalPlayerId, authUserId || null]
    );
  }

  async ensureProfile(input: {
    id: string;
    username: string;
    avatarId?: string;
    accountType?: AccountType;
    authUserId?: string;
    googleSub?: string;
    email?: string;
  }): Promise<PlayerProfile> {
    const clean = sanitizeUsername(input.username, 'Guest');
    const avatar = input.avatarId || 'raja';
    const accountType: AccountType = input.accountType || (input.authUserId ? 'google' : 'guest');
    const result = await this.pool.query(
      `INSERT INTO player_profiles (id, auth_user_id, google_sub, email, account_type, username, avatar_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE
       SET auth_user_id = COALESCE(player_profiles.auth_user_id, EXCLUDED.auth_user_id),
           google_sub = COALESCE(player_profiles.google_sub, EXCLUDED.google_sub),
           email = COALESCE(player_profiles.email, EXCLUDED.email),
           last_active_at = now()
       RETURNING *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms`,
      [input.id, input.authUserId || null, input.googleSub || null, input.email || null, accountType, clean, avatar]
    );
    return this.mapProfileRow(result.rows[0]);
  }

  async getProfile(playerId: string): Promise<PlayerProfile | null> {
    const result = await this.pool.query(
      `SELECT *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms
       FROM player_profiles WHERE id = $1`,
      [playerId]
    );
    return result.rows.length ? this.mapProfileRow(result.rows[0]) : null;
  }

  async getProfileByAuthUserId(authUserId: string): Promise<PlayerProfile | null> {
    const result = await this.pool.query(
      `SELECT *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms
       FROM player_profiles WHERE auth_user_id = $1 OR id = $1 LIMIT 1`,
      [authUserId]
    );
    return result.rows.length ? this.mapProfileRow(result.rows[0]) : null;
  }

  async updateProfileDetails(
    playerId: string,
    updates: { username?: string; avatarId?: string }
  ): Promise<PlayerProfile | null> {
    const current = await this.getProfile(playerId);
    if (!current) return null;
    const nextName = updates.username !== undefined ? sanitizeUsername(updates.username, current.username) : current.username;
    const nextAvatar = updates.avatarId !== undefined ? updates.avatarId : current.avatarId;

    const result = await this.pool.query(
      `UPDATE player_profiles
       SET username = $2, avatar_id = $3, last_active_at = now()
       WHERE id = $1
       RETURNING *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms`,
      [playerId, nextName, nextAvatar]
    );
    await this.pool.query(
      `UPDATE player_sessions SET username = $2, avatar_id = $3, last_seen_at = now() WHERE player_id = $1`,
      [playerId, nextName, nextAvatar]
    );
    await this.pool.query(
      `UPDATE player_stats SET username = $2, avatar_id = $3, updated_at = now() WHERE player_id = $1`,
      [playerId, nextName, nextAvatar]
    );
    return this.mapProfileRow(result.rows[0]);
  }

  async getAchievements(playerId: string): Promise<AchievementRecord[]> {
    const result = await this.pool.query(
      `SELECT achievement_key, title, description, xp_bonus, EXTRACT(EPOCH FROM unlocked_at) * 1000 AS unlocked_at_ms
       FROM player_achievements WHERE player_id = $1 ORDER BY unlocked_at DESC`,
      [playerId]
    );
    return result.rows.map((r) => ({
      key: r.achievement_key,
      title: r.title,
      description: r.description,
      xpBonus: Number(r.xp_bonus || 0),
      unlockedAt: Number(r.unlocked_at_ms || Date.now()),
    }));
  }

  async getDailyQuests(playerId: string): Promise<DailyQuestRecord[]> {
    const today = todayUtcDateKey();
    const res = await this.pool.query(
      `SELECT quest_key, progress, target, xp_bonus, completed, claimed,
              EXTRACT(EPOCH FROM completed_at) * 1000 AS completed_at_ms,
              EXTRACT(EPOCH FROM claimed_at) * 1000 AS claimed_at_ms
       FROM player_daily_quests
       WHERE player_id = $1 AND quest_date = $2`,
      [playerId, today]
    );
    const byKey = new Map<string, any>();
    for (const row of res.rows) byKey.set(String(row.quest_key), row);
    return DAILY_QUEST_CATALOG.map((def) => {
      const row = byKey.get(def.key);
      return {
        questDate: today,
        key: def.key,
        title: def.title,
        description: def.description,
        progress: row ? Math.min(def.target, Number(row.progress || 0)) : 0,
        target: def.target,
        xpBonus: def.xpBonus,
        completed: Boolean(row?.completed),
        completedAt: row?.completed_at_ms ? Number(row.completed_at_ms) : null,
        claimed: Boolean(row?.claimed),
        claimedAt: row?.claimed_at_ms ? Number(row.claimed_at_ms) : null,
      };
    });
  }

  private async advanceAndInsertDailyQuests(
    client: any,
    playerId: string,
    part: MatchParticipantResult
  ): Promise<void> {
    const today = todayUtcDateKey();
    for (const def of DAILY_QUEST_CATALOG) {
      const delta = def.increment(part);
      await client.query(
        `INSERT INTO player_daily_quests (player_id, quest_date, quest_key, progress, target, xp_bonus, completed, completed_at)
         VALUES ($1, $2, $3, LEAST($4::int, $5::int), $5::int, $6::int, $4::int >= $5::int, CASE WHEN $4::int >= $5::int THEN now() ELSE NULL END)
         ON CONFLICT (player_id, quest_date, quest_key) DO UPDATE
         SET progress = LEAST(player_daily_quests.target, player_daily_quests.progress + $4::int),
             completed = player_daily_quests.completed OR (player_daily_quests.progress + $4::int) >= player_daily_quests.target,
             completed_at = COALESCE(
               player_daily_quests.completed_at,
               CASE WHEN (player_daily_quests.progress + $4::int) >= player_daily_quests.target THEN now() ELSE NULL END
             )`,
        [playerId, today, def.key, delta, def.target, def.xpBonus]
      );
    }
  }

  async claimDailyQuest(
    playerId: string,
    key: DailyQuestKey
  ): Promise<{ ok: boolean; xpBonus: number; profile: PlayerProfile | null; quests: DailyQuestRecord[]; error?: string }> {
    const def = DAILY_QUEST_CATALOG.find((q) => q.key === key);
    if (!def) {
      return { ok: false, xpBonus: 0, profile: await this.getProfile(playerId), quests: await this.getDailyQuests(playerId), error: 'Unknown quest' };
    }
    const today = todayUtcDateKey();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const curRes = await client.query(
        `SELECT completed, claimed FROM player_daily_quests WHERE player_id = $1 AND quest_date = $2 AND quest_key = $3 FOR UPDATE`,
        [playerId, today, key]
      );
      const row = curRes.rows[0];
      if (!row || !row.completed) {
        await client.query('COMMIT');
        return { ok: false, xpBonus: 0, profile: await this.getProfile(playerId), quests: await this.getDailyQuests(playerId), error: 'Quest not yet completed' };
      }
      if (row.claimed) {
        await client.query('COMMIT');
        return { ok: false, xpBonus: 0, profile: await this.getProfile(playerId), quests: await this.getDailyQuests(playerId), error: 'Reward already claimed' };
      }

      await client.query(
        `UPDATE player_daily_quests SET claimed = true, claimed_at = now() WHERE player_id = $1 AND quest_date = $2 AND quest_key = $3`,
        [playerId, today, key]
      );
      const profRes = await client.query(
        `UPDATE player_profiles
         SET xp = xp + $2, last_active_at = now()
         WHERE id = $1
         RETURNING *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms`,
        [playerId, def.xpBonus]
      );
      let prof = profRes.rows[0] ? this.mapProfileRow(profRes.rows[0]) : null;
      if (prof) {
        const achBonus = await this.evaluateAndInsertAchievements(client, prof);
        const totalXp = prof.xp + achBonus;
        const nextLevel = computeLevel(totalXp);
        await client.query(`UPDATE player_profiles SET xp = $2, level = $3 WHERE id = $1`, [playerId, totalXp, nextLevel]);
        prof = { ...prof, xp: totalXp, level: nextLevel };
        await client.query(
          `UPDATE player_stats SET xp = $2, updated_at = now() WHERE player_id = $1`,
          [playerId, totalXp]
        );
      }
      await client.query('COMMIT');
      return { ok: true, xpBonus: def.xpBonus, profile: prof, quests: await this.getDailyQuests(playerId) };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  async getMatchHistory(playerId: string, limit = 20): Promise<MatchHistoryRecord[]> {
    const result = await this.pool.query(
      `SELECT mp.match_id, COALESCE(mr.room_code, '') AS room_code, mp.seat, mp.color, mp.is_winner, mp.rank, mp.captures, mp.xp_awarded,
              COALESCE(mr.total_turns, 0) AS total_turns, COALESCE(mr.duration_seconds, 0) AS duration_seconds,
              EXTRACT(EPOCH FROM mp.finished_at) * 1000 AS finished_at_ms
       FROM match_participants mp
       LEFT JOIN match_results mr ON mr.match_id = mp.match_id
       WHERE mp.player_id = $1
       ORDER BY mp.finished_at DESC
       LIMIT $2`,
      [playerId, limit]
    );
    return result.rows.map((r) => ({
      matchId: String(r.match_id),
      roomCode: String(r.room_code),
      seat: Number(r.seat),
      color: String(r.color),
      isWinner: Boolean(r.is_winner),
      rank: r.rank === null || r.rank === undefined ? null : Number(r.rank),
      captures: Number(r.captures || 0),
      xpAwarded: Number(r.xp_awarded || 0),
      totalTurns: Number(r.total_turns || 0),
      durationSeconds: Number(r.duration_seconds || 0),
      finishedAt: Number(r.finished_at_ms || Date.now()),
    }));
  }

  private async evaluateAndInsertAchievements(
    client: any,
    profile: PlayerProfile
  ): Promise<number> {
    const existingRes = await client.query(
      `SELECT achievement_key FROM player_achievements WHERE player_id = $1`,
      [profile.id]
    );
    const unlocked = new Set<string>(existingRes.rows.map((r: any) => String(r.achievement_key)));
    let bonusTotal = 0;

    for (const def of ACHIEVEMENT_CATALOG) {
      if (!unlocked.has(def.key) && def.test(profile)) {
        const ins = await client.query(
          `INSERT INTO player_achievements (player_id, achievement_key, title, description, xp_bonus)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (player_id, achievement_key) DO NOTHING`,
          [profile.id, def.key, def.title, def.description, def.xpBonus]
        );
        if ((ins.rowCount ?? 0) > 0) {
          bonusTotal += def.xpBonus;
          unlocked.add(def.key);
        }
      }
    }
    return bonusTotal;
  }

  async recordMatchOutcome(input: MatchOutcomeInput): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const insertMatch = await client.query(
        `INSERT INTO match_results (match_id, room_code, winner_player_id, winner_seat, rankings, total_turns, total_captures, duration_seconds)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (match_id) DO NOTHING`,
        [
          input.matchId,
          input.roomCode,
          input.winnerPlayerId || null,
          input.winnerSeat,
          JSON.stringify(input.rankings),
          input.totalTurns,
          input.totalCaptures,
          input.durationSeconds,
        ]
      );
      if ((insertMatch.rowCount ?? 0) === 0) {
        await client.query('COMMIT');
        return;
      }

      for (const part of input.participants) {
        if (part.isBot) continue;

        await client.query(
          `INSERT INTO player_profiles (id, account_type, username, avatar_id)
           VALUES ($1, 'guest', $2, 'raja')
           ON CONFLICT (id) DO NOTHING`,
          [part.playerId, sanitizeUsername(part.username, 'Guest')]
        );

        const insPart = await client.query(
          `INSERT INTO match_participants (match_id, player_id, seat, username, color, is_bot, is_winner, rank, captures, xp_awarded)
           VALUES ($1, $2, $3, $4, $5, false, $6, $7, $8, $9)
           ON CONFLICT (match_id, player_id) DO NOTHING`,
          [
            input.matchId,
            part.playerId,
            part.seat,
            sanitizeUsername(part.username, 'Guest'),
            part.color,
            part.isWinner,
            part.rank,
            part.captures,
            part.xpEarned,
          ]
        );
        if ((insPart.rowCount ?? 0) === 0) continue;

        const isPodium = part.isWinner || (part.rank !== null && part.rank <= 2);
        const updRes = await client.query(
          `UPDATE player_profiles
           SET total_games = total_games + 1,
               wins = wins + $2,
               losses = losses + $3,
               podiums = podiums + $4,
               captures = captures + $5,
               xp = xp + $6,
               last_active_at = now()
           WHERE id = $1
           RETURNING *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms`,
          [
            part.playerId,
            part.isWinner ? 1 : 0,
            part.isWinner ? 0 : 1,
            isPodium ? 1 : 0,
            Math.max(0, part.captures),
            Math.max(0, part.xpEarned),
          ]
        );
        let prof = this.mapProfileRow(updRes.rows[0]);
        prof.level = computeLevel(prof.xp);

        await this.advanceAndInsertDailyQuests(client, prof.id, part);
        let achBonus = await this.evaluateAndInsertAchievements(client, prof);
        if (achBonus > 0) {
          const nextXp = prof.xp + achBonus;
          prof = { ...prof, xp: nextXp, level: computeLevel(nextXp) };
          const secondBonus = await this.evaluateAndInsertAchievements(client, prof);
          if (secondBonus > 0) {
            achBonus += secondBonus;
            const afterSecond = prof.xp + secondBonus;
            prof = { ...prof, xp: afterSecond, level: computeLevel(afterSecond) };
          }
        }

        const finalXp = prof.xp;
        const finalLevel = computeLevel(finalXp);
        await client.query(`UPDATE player_profiles SET xp = $2, level = $3 WHERE id = $1`, [
          part.playerId,
          finalXp,
          finalLevel,
        ]);
        if (achBonus > 0) {
          await client.query(
            `UPDATE match_participants SET xp_awarded = xp_awarded + $3 WHERE match_id = $1 AND player_id = $2`,
            [input.matchId, part.playerId, achBonus]
          );
        }

        await client.query(
          `INSERT INTO player_stats (player_id, username, avatar_id, matches_played, wins, podiums, captures, xp, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
           ON CONFLICT (player_id) DO UPDATE
           SET username = EXCLUDED.username,
               avatar_id = EXCLUDED.avatar_id,
               matches_played = EXCLUDED.matches_played,
               wins = EXCLUDED.wins,
               podiums = EXCLUDED.podiums,
               captures = EXCLUDED.captures,
               xp = EXCLUDED.xp,
               updated_at = now()`,
          [
            prof.id,
            prof.username,
            prof.avatarId,
            prof.totalGames,
            prof.wins,
            prof.podiums,
            prof.captures,
            finalXp,
          ]
        );
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  private async cascadePlayerIdInRooms(client: any, oldId: string, nextProfile: PlayerProfile) {
    const roomsRes = await client.query(`SELECT room_code, host_player_id, snapshot FROM game_rooms`);
    for (const row of roomsRes.rows) {
      const snap = row.snapshot as PersistedRoom;
      let changed = false;
      const hostId = snap.host === oldId ? nextProfile.id : snap.host;
      if (snap.host === oldId) changed = true;

      const updatedPlayers = (snap.players || []).map((p) => {
        if (p.id !== oldId) return p;
        changed = true;
        return { ...p, id: nextProfile.id, name: nextProfile.username, avatarId: nextProfile.avatarId };
      });
      if (changed) {
        snap.host = hostId;
        snap.players = updatedPlayers;
        if (snap.state?.players) {
          snap.state.players = snap.state.players.map((p) =>
            p.id === oldId
              ? { ...p, id: nextProfile.id, name: nextProfile.username, avatarId: nextProfile.avatarId }
              : p
          );
        }
        await client.query(
          `UPDATE game_rooms SET host_player_id = $2, snapshot = $3, updated_at = now() WHERE room_code = $1`,
          [row.room_code, hostId, JSON.stringify(snap)]
        );
      }
    }
  }

  async linkGuestToGoogleAccount(input: LinkAccountInput): Promise<LinkAccountResponse> {
    const decision = input.decision || 'auto';
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const existingRes = await client.query(
        `SELECT *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms
         FROM player_profiles WHERE auth_user_id = $1 OR id = $1 FOR UPDATE`,
        [input.authUserId]
      );
      const existingGoogle = existingRes.rows.length ? this.mapProfileRow(existingRes.rows[0]) : null;

      let guest: PlayerProfile | null = null;
      if (input.guestPlayerId && input.guestPlayerId !== input.authUserId) {
        const gRes = await client.query(
          `SELECT *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms
           FROM player_profiles WHERE id = $1 FOR UPDATE`,
          [input.guestPlayerId]
        );
        if (gRes.rows.length) guest = this.mapProfileRow(gRes.rows[0]);
      }

      if (existingGoogle) {
        if (guest && guest.accountType === 'guest' && !existingGoogle.mergedFromGuestIds.includes(guest.id)) {
          const gAchRes = await client.query(
            `SELECT achievement_key, title, description, xp_bonus, unlocked_at FROM player_achievements WHERE player_id = $1`,
            [guest.id]
          );
          const hasProgress = hasMeaningfulGuestProgress(guest, gAchRes.rows.length);

          if (hasProgress && decision === 'auto') {
            await client.query('COMMIT');
            return {
              status: 'conflict',
              profile: existingGoogle,
              guestProfile: guest,
              requiresDecision: true,
            };
          }

          if (hasProgress && decision === 'merge_guest') {
            const mergedIds = [...existingGoogle.mergedFromGuestIds, guest.id];
            const totalGames = existingGoogle.totalGames + guest.totalGames;
            const wins = existingGoogle.wins + guest.wins;
            const losses = existingGoogle.losses + guest.losses;
            const podiums = existingGoogle.podiums + guest.podiums;
            const captures = existingGoogle.captures + guest.captures;
            const mergedXp = existingGoogle.xp + guest.xp;
            const mergedName =
              existingGoogle.username === 'Guest' && guest.username && guest.username !== 'Guest'
                ? guest.username
                : existingGoogle.username;
            const mergedLevel = computeLevel(mergedXp);

            const upd = await client.query(
              `UPDATE player_profiles
               SET username = $2,
                   google_sub = COALESCE(google_sub, $3),
                   email = COALESCE(email, $4),
                   xp = $5, level = $6, total_games = $7, wins = $8, losses = $9, podiums = $10, captures = $11,
                   merged_from_guest_ids = $12,
                   last_active_at = now()
               WHERE id = $1
               RETURNING *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms`,
              [
                existingGoogle.id,
                mergedName,
                input.googleSub || null,
                input.email || null,
                mergedXp,
                mergedLevel,
                totalGames,
                wins,
                losses,
                podiums,
                captures,
                JSON.stringify(mergedIds),
              ]
            );
            let mergedProf = this.mapProfileRow(upd.rows[0]);

            for (const row of gAchRes.rows) {
              await client.query(
                `INSERT INTO player_achievements (player_id, achievement_key, title, description, xp_bonus, unlocked_at)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 ON CONFLICT (player_id, achievement_key) DO NOTHING`,
                [mergedProf.id, row.achievement_key, row.title, row.description, row.xp_bonus, row.unlocked_at]
              );
            }
            const extraAchBonus = await this.evaluateAndInsertAchievements(client, mergedProf);
            if (extraAchBonus > 0) {
              const nextXp = mergedProf.xp + extraAchBonus;
              const nextLvl = computeLevel(nextXp);
              await client.query(`UPDATE player_profiles SET xp = $2, level = $3 WHERE id = $1`, [
                mergedProf.id,
                nextXp,
                nextLvl,
              ]);
              mergedProf = { ...mergedProf, xp: nextXp, level: nextLvl };
            }

            await client.query(
              `INSERT INTO match_participants (match_id, player_id, seat, username, color, is_bot, is_winner, rank, captures, xp_awarded, finished_at)
               SELECT match_id, $2, seat, username, color, is_bot, is_winner, rank, captures, xp_awarded, finished_at
               FROM match_participants WHERE player_id = $1
               ON CONFLICT (match_id, player_id) DO NOTHING`,
              [guest.id, mergedProf.id]
            );
            await client.query(`DELETE FROM match_participants WHERE player_id = $1`, [guest.id]);
            await client.query(`UPDATE match_results SET winner_player_id = $2 WHERE winner_player_id = $1`, [
              guest.id,
              mergedProf.id,
            ]);
            await client.query(`DELETE FROM player_achievements WHERE player_id = $1`, [guest.id]);
            await client.query(`DELETE FROM player_daily_quests WHERE player_id = $1`, [guest.id]);
            await client.query(`DELETE FROM player_stats WHERE player_id = $1`, [guest.id]);
            await client.query(`DELETE FROM player_profiles WHERE id = $1`, [guest.id]);

            await client.query(
              `INSERT INTO player_stats (player_id, username, avatar_id, matches_played, wins, podiums, captures, xp, updated_at)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
               ON CONFLICT (player_id) DO UPDATE
               SET username = EXCLUDED.username, avatar_id = EXCLUDED.avatar_id, matches_played = EXCLUDED.matches_played,
                   wins = EXCLUDED.wins, podiums = EXCLUDED.podiums, captures = EXCLUDED.captures, xp = EXCLUDED.xp, updated_at = now()`,
              [
                mergedProf.id,
                mergedProf.username,
                mergedProf.avatarId,
                mergedProf.totalGames,
                mergedProf.wins,
                mergedProf.podiums,
                mergedProf.captures,
                mergedProf.xp,
              ]
            );

            await client.query(
              `UPDATE player_sessions SET player_id = $2, auth_user_id = $3, username = $4, avatar_id = $5, last_seen_at = now()
               WHERE player_id = $1`,
              [guest.id, mergedProf.id, input.authUserId, mergedProf.username, mergedProf.avatarId]
            );
            await this.cascadePlayerIdInRooms(client, guest.id, mergedProf);
            await client.query('COMMIT');
            return { status: 'merged', profile: mergedProf, linkedFromGuestId: guest.id };
          }

          // 'use_account' or empty guest: re-point session cleanly without overwriting account
          if (!hasProgress) {
            await client.query(`DELETE FROM player_stats WHERE player_id = $1`, [guest.id]);
            await client.query(`DELETE FROM player_profiles WHERE id = $1`, [guest.id]);
          }
          await client.query(
            `UPDATE player_sessions SET player_id = $2, auth_user_id = $3, username = $4, avatar_id = $5, last_seen_at = now()
             WHERE player_id = $1`,
            [guest.id, existingGoogle.id, input.authUserId, existingGoogle.username, existingGoogle.avatarId]
          );
          await this.cascadePlayerIdInRooms(client, guest.id, existingGoogle);
        }

        const touched = await client.query(
          `UPDATE player_profiles
           SET google_sub = COALESCE(google_sub, $2),
               email = COALESCE(email, $3),
               last_active_at = now()
           WHERE id = $1
           RETURNING *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms`,
          [existingGoogle.id, input.googleSub || null, input.email || null]
        );
        await client.query('COMMIT');
        return {
          status: 'signed_in',
          profile: this.mapProfileRow(touched.rows[0]),
          ...(guest ? { linkedFromGuestId: guest.id } : {}),
        };
      }

      // First-time Google sign-in: link guest row directly to durable Google authUserId
      if (guest && guest.accountType === 'guest') {
        const finalName =
          guest.username && guest.username !== 'Guest'
            ? guest.username
            : sanitizeUsername(input.suggestedName, 'Player');
        const mergedIds = guest.mergedFromGuestIds.includes(guest.id)
          ? guest.mergedFromGuestIds
          : [...guest.mergedFromGuestIds, guest.id];

        // Insert durable profile first, transfer child tables, then delete old guest row (safe with FKs & unique email)
        const ins = await client.query(
          `INSERT INTO player_profiles (
             id, auth_user_id, google_sub, email, account_type, username, avatar_id,
             xp, level, total_games, wins, losses, podiums, captures, merged_from_guest_ids, created_at, last_active_at
           )
           SELECT $2, $2, $3, $4, 'google', $5, avatar_id,
                  xp, level, total_games, wins, losses, podiums, captures, $6, created_at, now()
           FROM player_profiles WHERE id = $1
           RETURNING *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms`,
          [guest.id, input.authUserId, input.googleSub || null, input.email || null, finalName, JSON.stringify(mergedIds)]
        );
        const upgraded = this.mapProfileRow(ins.rows[0]);

        await client.query(`UPDATE player_achievements SET player_id = $2 WHERE player_id = $1`, [
          guest.id,
          upgraded.id,
        ]);
        await client.query(`UPDATE player_daily_quests SET player_id = $2 WHERE player_id = $1`, [
          guest.id,
          upgraded.id,
        ]);
        await client.query(`UPDATE match_participants SET player_id = $2 WHERE player_id = $1`, [
          guest.id,
          upgraded.id,
        ]);
        await client.query(`UPDATE match_results SET winner_player_id = $2 WHERE winner_player_id = $1`, [
          guest.id,
          upgraded.id,
        ]);
        await client.query(
          `UPDATE player_sessions SET player_id = $2, auth_user_id = $2, username = $3, last_seen_at = now() WHERE player_id = $1`,
          [guest.id, upgraded.id, finalName]
        );
        await client.query(`DELETE FROM player_stats WHERE player_id = $1`, [guest.id]);
        await client.query(
          `INSERT INTO player_stats (player_id, username, avatar_id, matches_played, wins, podiums, captures, xp, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
           ON CONFLICT (player_id) DO UPDATE
           SET username = EXCLUDED.username, avatar_id = EXCLUDED.avatar_id, matches_played = EXCLUDED.matches_played,
               wins = EXCLUDED.wins, podiums = EXCLUDED.podiums, captures = EXCLUDED.captures, xp = EXCLUDED.xp, updated_at = now()`,
          [
            upgraded.id,
            upgraded.username,
            upgraded.avatarId,
            upgraded.totalGames,
            upgraded.wins,
            upgraded.podiums,
            upgraded.captures,
            upgraded.xp,
          ]
        );
        await client.query(`DELETE FROM player_profiles WHERE id = $1`, [guest.id]);
        await this.cascadePlayerIdInRooms(client, guest.id, upgraded);
        await client.query('COMMIT');
        return {
          status: 'linked_new',
          profile: upgraded,
          linkedFromGuestId: guest.id,
        };
      }

      // Brand-new Google user with no prior guest record
      const freshName = sanitizeUsername(input.suggestedName, 'Player');
      const ins = await client.query(
        `INSERT INTO player_profiles (id, auth_user_id, google_sub, email, account_type, username, avatar_id)
         VALUES ($1, $1, $2, $3, 'google', $4, $5)
         RETURNING *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms`,
        [input.authUserId, input.googleSub || null, input.email || null, freshName, input.avatarId || 'raja']
      );
      const created = this.mapProfileRow(ins.rows[0]);
      await client.query('COMMIT');
      return {
        status: 'created',
        profile: created,
      };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  async getPlayerStats(id: string): Promise<PlayerStatsRecord | null> {
    const prof = await this.getProfile(id);
    if (prof) return toStatsRecord(prof);
    const result = await this.pool.query(
      `SELECT player_id, username, avatar_id, matches_played, wins, podiums, captures, xp, EXTRACT(EPOCH FROM updated_at) * 1000 AS updated_at_ms
       FROM player_stats WHERE player_id = $1`,
      [id]
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    const matches = Number(row.matches_played || 0);
    const wins = Number(row.wins || 0);
    const xp = Number(row.xp || 0);
    return {
      id: row.player_id,
      name: row.username,
      avatarId: row.avatar_id || 'raja',
      level: computeLevel(xp),
      matchesPlayed: matches,
      wins,
      losses: Math.max(0, matches - wins),
      winRate: computeWinRate(wins, matches),
      podiums: Number(row.podiums || 0),
      captures: Number(row.captures || 0),
      xp,
      updatedAt: Number(row.updated_at_ms || Date.now()),
    };
  }

  async upsertPlayerStats(stats: PlayerStatsRecord): Promise<void> {
    const level = computeLevel(stats.xp);
    const losses = Math.max(0, stats.matchesPlayed - stats.wins);
    await this.pool.query(
      `INSERT INTO player_profiles (id, username, avatar_id, xp, level, total_games, wins, losses, podiums, captures, last_active_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())
       ON CONFLICT (id) DO UPDATE
       SET username = EXCLUDED.username,
           avatar_id = EXCLUDED.avatar_id,
           xp = EXCLUDED.xp,
           level = EXCLUDED.level,
           total_games = EXCLUDED.total_games,
           wins = EXCLUDED.wins,
           losses = EXCLUDED.losses,
           podiums = EXCLUDED.podiums,
           captures = EXCLUDED.captures,
           last_active_at = now()`,
      [
        stats.id,
        sanitizeUsername(stats.name, 'Guest'),
        stats.avatarId || 'raja',
        stats.xp,
        level,
        stats.matchesPlayed,
        stats.wins,
        losses,
        stats.podiums,
        stats.captures,
      ]
    );
    await this.pool.query(
      `INSERT INTO player_stats (player_id, username, avatar_id, matches_played, wins, podiums, captures, xp, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
       ON CONFLICT (player_id) DO UPDATE
       SET username = EXCLUDED.username,
           avatar_id = EXCLUDED.avatar_id,
           matches_played = EXCLUDED.matches_played,
           wins = EXCLUDED.wins,
           podiums = EXCLUDED.podiums,
           captures = EXCLUDED.captures,
           xp = EXCLUDED.xp,
           updated_at = now()`,
      [stats.id, stats.name, stats.avatarId || 'raja', stats.matchesPlayed, stats.wins, stats.podiums, stats.captures, stats.xp]
    );
  }

  async getLeaderboard(limit = 20): Promise<PlayerStatsRecord[]> {
    const result = await this.pool.query(
      `SELECT *, EXTRACT(EPOCH FROM created_at) * 1000 AS created_at_ms, EXTRACT(EPOCH FROM last_active_at) * 1000 AS last_active_at_ms
       FROM player_profiles
       ORDER BY xp DESC, wins DESC, captures DESC, last_active_at DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows.map((row) => toStatsRecord(this.mapProfileRow(row)));
  }

  async close() {
    await this.pool.end();
  }
}

const isLoopbackDatabaseHost = (databaseUrl: string): boolean => {
  if (databaseUrl.startsWith('postgresql:///') || databaseUrl.startsWith('postgres:///')) {
    return true;
  }
  try {
    const parsed = new URL(databaseUrl);
    const host = parsed.hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '::1';
  } catch {
    return false;
  }
};

const stripSslModeQuery = (databaseUrl: string): string => {
  try {
    const parsed = new URL(databaseUrl);
    if (parsed.searchParams.has('sslmode')) {
      parsed.searchParams.delete('sslmode');
      return parsed.toString();
    }
    return databaseUrl;
  } catch {
    return databaseUrl;
  }
};

export function resolveDatabasePoolConfig(
  databaseUrl: string,
  env: NodeJS.ProcessEnv = process.env
): PoolConfig {
  const isProduction = env.NODE_ENV === 'production';
  const loopback = isLoopbackDatabaseHost(databaseUrl);
  const sslModeMatch = /[?&]sslmode=([^&]+)/i.exec(databaseUrl);
  const sslMode = sslModeMatch?.[1]?.trim().toLowerCase();

  if (isProduction && !loopback && (sslMode === 'disable' || sslMode === 'allow' || sslMode === 'prefer')) {
    throw new Error(
      `Insecure PostgreSQL TLS configuration ("sslmode=${sslMode}") is prohibited in production.`
    );
  }

  const requiresSsl =
    databaseUrl.includes('supabase.co') ||
    databaseUrl.includes('pooler.supabase.com') ||
    databaseUrl.includes('render.com') ||
    sslMode === 'require' ||
    sslMode === 'verify-ca' ||
    sslMode === 'verify-full' ||
    (isProduction && !loopback);

  const rawCa = env.DATABASE_SSL_CA?.trim();
  const caFile = env.DATABASE_SSL_CA_FILE?.trim() || env.PGSSLROOTCERT?.trim();

  let ca: string | undefined;
  if (rawCa) {
    ca = rawCa.includes('\\n') ? rawCa.replace(/\\n/g, '\n') : rawCa;
  } else if (caFile) {
    try {
      ca = readFileSync(caFile, 'utf8');
    } catch (err) {
      throw new Error(`Failed to read PostgreSQL CA certificate file "${caFile}": ${(err as Error).message}`);
    }
  }

  if (ca !== undefined && !ca.includes('-----BEGIN CERTIFICATE-----')) {
    throw new Error('PostgreSQL CA certificate is invalid: expected PEM format containing BEGIN CERTIFICATE.');
  }

  if (!requiresSsl) {
    return { connectionString: databaseUrl, max: 5 };
  }

  return {
    connectionString: stripSslModeQuery(databaseUrl),
    max: 5,
    ssl: {
      rejectUnauthorized: true,
      ...(ca ? { ca } : {}),
    },
  };
}

export function createPersistence(databaseUrl = process.env.DATABASE_URL): Persistence {
  if (!databaseUrl) return new MemoryPersistence();
  const pool = new Pool(resolveDatabasePoolConfig(databaseUrl));

  pool.on('error', (err) => {
    console.error('Unexpected error on idle PostgreSQL client:', err);
  });

  return new PostgresPersistence(pool);
}
