import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

export type AccountType = 'guest' | 'google';

export type PlayerProfileAccount = {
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

export type AchievementItem = {
  key: string;
  title: string;
  description: string;
  xpBonus: number;
  unlockedAt: number;
};

export type MatchHistoryItem = {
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

export type ActiveMatchInfo = {
  roomCode: string;
  matchId: string;
  status: 'lobby' | 'playing' | 'finished';
  version: number;
  seat: number;
  currentPlayer: number;
  turnExpiresAt?: number;
  turnDurationMs?: number;
  playerCount: number;
  lastPersistedAt: number;
};

export type LinkConflictData = {
  status: 'conflict' | 'linked_new' | 'merged' | 'signed_in' | 'created';
  requiresDecision?: boolean;
  profile: PlayerProfileAccount;
  guestProfile?: PlayerProfileAccount;
  linkedFromGuestId?: string;
};

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;

export function buildOAuthRedirectUrl(): string {
  if (typeof window === 'undefined') return 'http://localhost:5173';
  const url = new URL(window.location.href);
  const room = url.searchParams.get('room');
  url.search = '';
  url.hash = '';
  if (room) {
    url.searchParams.set('room', room);
  }
  return url.toString();
}

export function consumeOAuthUrlFeedback(): { cancelled?: boolean; error?: string } | null {
  if (typeof window === 'undefined') return null;
  const search = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
  const hash = new URLSearchParams(rawHash);
  const errCode = search.get('error') || hash.get('error');
  const errDesc = search.get('error_description') || hash.get('error_description');
  if (!errCode && !errDesc) return null;

  const normalized = `${errCode || ''} ${errDesc || ''}`.toLowerCase();
  const isCancelled = normalized.includes('access_denied') || normalized.includes('cancel');

  // Clean OAuth error query/hash parameters after reading so refresh doesn't repeat stale errors.
  const cleaned = new URL(window.location.href);
  ['error', 'error_code', 'error_description'].forEach((k) => cleaned.searchParams.delete(k));
  if (rawHash.includes('error=')) {
    cleaned.hash = '';
  }
  window.history.replaceState({}, document.title, cleaned.toString());

  if (isCancelled) {
    return {
      cancelled: true,
      error: 'Google sign-in was cancelled. You can retry anytime or continue as Guest.',
    };
  }
  return {
    cancelled: false,
    error: errDesc ? decodeURIComponent(errDesc.replace(/\+/g, ' ')) : 'Unable to complete Google sign-in.',
  };
}

export async function signInWithGoogleOAuth(): Promise<{ ok: boolean; cancelled?: boolean; error?: string }> {
  if (!supabase) {
    return {
      ok: false,
      error:
        'Google sign-in is not yet configured in this environment. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable it, or continue as Guest.',
    };
  }
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: buildOAuthRedirectUrl(),
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });
  if (error) {
    const msg = error.message || 'Failed to start Google sign-in.';
    const cancelled = msg.toLowerCase().includes('cancel') || msg.toLowerCase().includes('denied');
    return { ok: false, cancelled, error: msg };
  }
  return { ok: true };
}

export async function signOutSupabase(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut().catch(() => {});
}

export type SupabaseAuthSession = Session;
