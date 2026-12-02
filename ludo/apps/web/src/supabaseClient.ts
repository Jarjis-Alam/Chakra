import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { inspectSupabaseConfig, normalizeEnvValue, summarizeSupabaseConfig } from './supabaseConfig';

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

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const rawSupabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * The URL and key are validated once, at module load, before a client exists.
 * A value that would make supabase-js build a broken auth URL (a REST path, a
 * non-project host, a secret key, a missing key) leaves `supabase` null and is
 * reported to the user instead of being handed to the SDK.
 */
const supabaseConfig = inspectSupabaseConfig(rawSupabaseUrl, rawSupabaseKey);

/** Reasons Google sign-in is unavailable. Safe to show: no key material. */
export const supabaseConfigIssues = supabaseConfig.issues;

export const isSupabaseConfigured = supabaseConfig.ok;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseConfig.url, normalizeEnvValue(rawSupabaseKey), {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;

if (typeof console !== 'undefined') {
  if (!supabaseConfig.ok) {
    // Loud on purpose: this is the difference between a working sign-in button
    // and one that bounces the user to the Supabase API host.
    console.error('[supabase] Google sign-in is disabled — ' + supabaseConfig.issues.join(' '));
  } else if (supabaseConfig.warnings.length) {
    console.warn('[supabase] ' + supabaseConfig.warnings.join(' '));
  }
}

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
    const [firstIssue] = supabaseConfig.issues;
    return {
      ok: false,
      error: firstIssue
        ? `${firstIssue} Continue as Guest to play now.`
        : 'Google sign-in is not configured in this environment. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, or continue as Guest.',
    };
  }

  const redirectTo = buildOAuthRedirectUrl();
  // The OAuth hand-off is a plain browser navigation, so no headers go with it:
  // the API key rides on the SDK's own fetches only. If Supabase cannot match
  // this redirect URL, it falls back to the project's Site URL and the browser
  // lands on the Supabase API host, which answers "No API key found in request".
  // Logging the exact URL makes that allow-list entry copy-pasteable.
  if (import.meta.env.DEV) {
    console.info(
      `[supabase] OAuth redirectTo ${redirectTo} (${summarizeSupabaseConfig(supabaseConfig)}) — this exact URL must be listed under Authentication → URL Configuration.`
    );
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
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
