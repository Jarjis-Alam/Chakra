import { useEffect, useState } from 'react';
import {
  DEFAULT_TURN_DURATION_MS,
  type BotDifficulty,
  type CaptureTag,
  type GameRules,
  type GameState,
} from '@ludo/game-engine';

export type Token = { kind: 'base' | 'path' | 'home'; progress: number };

export type ClientPlayer = {
  id: string;
  name: string;
  color: string;
  seat: number;
  connected?: boolean;
  isBot?: boolean;
  botDifficulty?: BotDifficulty;
  avatarId?: string;
};

export type DailyQuestItem = {
  questDate: string;
  key: 'daily_skirmish' | 'daily_hunter' | 'daily_victor';
  title: string;
  description: string;
  progress: number;
  target: number;
  xpBonus: number;
  completed: boolean;
  claimed: boolean;
};

export type MatchAwardItem = {
  key: 'hunter' | 'fortress' | 'lucky_sixes' | 'blitz_mvp';
  title: string;
  description: string;
  seat: number;
  playerName: string;
  xpBonus: number;
};

export type PlayerStatsRecord = {
  id: string;
  name: string;
  avatarId: string;
  matchesPlayed: number;
  wins: number;
  podiums: number;
  captures: number;
  xp: number;
  updatedAt: number;
};

export type TableReaction = {
  id: string;
  seat: number;
  isSpectator?: boolean;
  playerId: string;
  playerName: string;
  reactionId: string;
  emoji: string;
  label: string;
  timestamp: number;
};

export const TABLE_REACTION_PRESETS = [
  { id: 'nice_roll', emoji: '🎲', label: 'Nice!' },
  { id: 'watch_out', emoji: '⚔️', label: 'Watch out!' },
  { id: 'lucky', emoji: '🍀', label: 'Lucky!' },
  { id: 'gg', emoji: '👑', label: 'GG!' },
  { id: 'hurry', emoji: '⏳', label: 'Your move!' },
  { id: 'clap', emoji: '👏', label: 'Well played!' },
] as const;

export type LastNotice = {
  type: 'timeout' | 'three_sixes' | 'auto_pass' | 'extra_turn' | 'podium_finish' | 'auto_move' | 'blitz_end' | 'pity_six';
  seat: number;
  message: string;
  timestamp: number;
  dice?: number;
  autoReason?: 'single' | 'timeout';
  captureTag?: CaptureTag;
  capturedSeat?: number;
};

export type Snapshot = {
  roomCode: string;
  status: 'lobby' | 'playing' | 'finished';
  players: ClientPlayer[];
  currentPlayer: number;
  dice: number | null;
  consecutiveSixes?: number;
  turnExpiresAt: number | null;
  /** Server clock at snapshot time; absent on legacy/mock snapshots. */
  serverNow?: number;
  /** Turn clock the host picked in the lobby, in ms; absent on legacy/mock snapshots. */
  turnDurationMs?: number;
  rules?: GameRules;
  capturedSeats?: boolean[];
  lastCapturedBy?: (number | null)[];
  scores?: number[];
  blitzEndsAt?: number | null;
  deadRolls?: number[];
  winningTeam?: 0 | 1 | null;
  autopilotSeats?: boolean[];
  spectatorCount?: number;
  awards?: MatchAwardItem[];
  rematchReadyIds?: string[];
  /** Per-match counters for the victory screen; absent on legacy/mock snapshots. */
  matchStats?: {
    startedAt: number;
    finishedAt?: number;
    rolls: number;
    captures: number;
    safeMoves: number;
  };
  tokens: Token[][];
  winner: number | null;
  rankings?: number[];
  host: string;
  version: number;
  lastNotice?: LastNotice;
};

export const SEAT_COLOR_ORDER = [
  'red',
  'green',
  'yellow',
  'blue',
  'purple',
  'orange',
  'teal',
  'pink',
] as const;

export const colorHex: Record<string, string> = {
  red: '#ED3945',
  green: '#08A66A',
  yellow: '#FFAA13',
  blue: '#3978F6',
  purple: '#8B5CF6',
  orange: '#F97316',
  teal: '#06B6D4',
  pink: '#EC4899',
};

export const LOCAL_PASSPLAY_STORAGE_KEY = 'ludo_local_passplay_match_v1';

export const readStoredLocalMatch = (): { state: GameState; undoStack: GameState[] } | null => {
  try {
    const raw = localStorage.getItem(LOCAL_PASSPLAY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !parsed.state ||
      parsed.state.status !== 'playing' ||
      !Array.isArray(parsed.state.players) ||
      parsed.state.players.length < 2
    ) {
      return null;
    }
    const turnDuration = parsed.state.turnDurationMs || DEFAULT_TURN_DURATION_MS;
    return {
      state: {
        ...parsed.state,
        turnExpiresAt: Date.now() + turnDuration,
      },
      undoStack: Array.isArray(parsed.undoStack) ? parsed.undoStack : [],
    };
  } catch {
    return null;
  }
};

export const ACHIEVEMENT_MILESTONES: ReadonlyArray<{ key: string; title: string; description: string }> = [
  { key: 'first_match', title: 'Palace Debut', description: 'Complete your first Chakra match' },
  { key: 'first_win', title: 'Royal Victor', description: 'Win your first Chakra match' },
  { key: 'capture_ace', title: 'Tactical Striker', description: 'Capture 5 opponent pawns' },
  { key: 'veteran_5', title: 'Court Regular', description: 'Play 5 Chakra matches' },
  { key: 'crown_collector', title: "Maharaja's Favor", description: 'Reach 5 victories' },
  { key: 'level_5', title: 'High Noble', description: 'Reach Player Level 5' },
];

export const formatShortDate = (ms?: number): string => {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return '—';
  }
};

export const triggerHaptic = (style: 'light' | 'medium' | 'heavy' | 'success' | 'warning' = 'light') => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      if (style === 'light') navigator.vibrate(10);
      else if (style === 'medium') navigator.vibrate(25);
      else if (style === 'heavy') navigator.vibrate(45);
      else if (style === 'success') navigator.vibrate([20, 40, 20]);
      else if (style === 'warning') navigator.vibrate([30, 50, 30]);
    } catch {
      // Ignore vibration errors
    }
  }
};

type WakeLockSentinelLike = {
  release: () => Promise<void>;
  addEventListener?: (type: 'release', listener: () => void) => void;
};

/**
 * Holds a screen wake lock for the duration of a live match so a phone does not
 * sleep mid-turn. The lock is released when the match ends or the page is hidden,
 * and re-acquired when the page becomes visible again.
 */
export function useScreenWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || typeof document === 'undefined') return;
    const wakeLock = (
      navigator as unknown as {
        wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      }
    ).wakeLock;
    if (!wakeLock) return;

    let sentinel: WakeLockSentinelLike | null = null;
    let disposed = false;

    const acquire = async () => {
      if (disposed || document.visibilityState !== 'visible') return;
      try {
        const lock = await wakeLock.request('screen');
        if (disposed) {
          void lock.release();
          return;
        }
        sentinel = lock;
        lock.addEventListener?.('release', () => {
          if (sentinel === lock) sentinel = null;
        });
      } catch {
        // Denied, unsupported or battery-saver mode: keep playing without it.
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void acquire();
        return;
      }
      const lock = sentinel;
      sentinel = null;
      if (lock) {
        try {
          void lock.release();
        } catch {
          // Already released by the browser.
        }
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      const lock = sentinel;
      sentinel = null;
      if (lock) {
        try {
          void lock.release();
        } catch {
          // Already released by the browser.
        }
      }
    };
  }, [active]);
}

/** Tracks the 1024px desktop split so only the active match chrome mounts controls. */
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}
