-- CHAKRA: Account System, Guest Linking, Progression & Row Level Security
-- Safe to run repeatedly in Supabase SQL Editor.

-- 1. Durable Player Profiles (both registered Google accounts and temporary guests)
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

CREATE INDEX IF NOT EXISTS player_profiles_auth_user_idx ON player_profiles(auth_user_id);
CREATE INDEX IF NOT EXISTS player_profiles_xp_idx ON player_profiles(xp DESC, wins DESC, total_games DESC);

-- 2. Extend existing player_sessions with durable player_id and auth_user_id linkage
ALTER TABLE player_sessions ADD COLUMN IF NOT EXISTS avatar_id VARCHAR(32) NOT NULL DEFAULT 'raja';
ALTER TABLE player_sessions ADD COLUMN IF NOT EXISTS player_id TEXT;
ALTER TABLE player_sessions ADD COLUMN IF NOT EXISTS auth_user_id TEXT;
UPDATE player_sessions SET player_id = id WHERE player_id IS NULL;

-- 3. Legacy/Leaderboard cache table compatibility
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
CREATE INDEX IF NOT EXISTS player_stats_xp_idx ON player_stats(xp DESC, wins DESC);

-- 4. Achievements unlocked server-side (unique per player + key)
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
CREATE INDEX IF NOT EXISTS player_achievements_player_idx ON player_achievements(player_id, unlocked_at DESC);

-- 5. Authoritative Match History & Idempotent Reward Ledger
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
CREATE INDEX IF NOT EXISTS match_participants_player_idx ON match_participants(player_id, finished_at DESC);

-- 6. Persistent Match Recovery metadata on game_rooms
ALTER TABLE game_rooms ADD COLUMN IF NOT EXISTS match_id TEXT;

-- 7. Public safe leaderboard view (omits email, google_sub, and internal tokens)
CREATE OR REPLACE VIEW leaderboard_public AS
SELECT
  id,
  username,
  avatar_id,
  account_type,
  level,
  xp,
  wins,
  losses,
  total_games,
  captures,
  CASE
    WHEN total_games > 0 THEN ROUND((wins::numeric / total_games::numeric) * 100)::int
    ELSE 0
  END AS win_rate,
  last_active_at
FROM player_profiles
ORDER BY xp DESC, wins DESC, total_games DESC, last_active_at DESC;

-- 8. Strict Supabase Row Level Security (RLS)
-- All writes and room lookups are performed exclusively by the Node.js backend
-- using server-only database / service-role credentials.
ALTER TABLE player_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON player_profiles;
CREATE POLICY "profiles_select_own"
  ON player_profiles FOR SELECT
  TO authenticated
  USING (auth.uid()::text = id OR auth.uid()::text = auth_user_id);

DROP POLICY IF EXISTS "achievements_select_own" ON player_achievements;
CREATE POLICY "achievements_select_own"
  ON player_achievements FOR SELECT
  TO authenticated
  USING (auth.uid()::text = player_id);

DROP POLICY IF EXISTS "participants_select_own" ON match_participants;
CREATE POLICY "participants_select_own"
  ON match_participants FOR SELECT
  TO authenticated
  USING (auth.uid()::text = player_id);

DROP POLICY IF EXISTS "match_results_select_participant" ON match_results;
CREATE POLICY "match_results_select_participant"
  ON match_results FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM match_participants mp
      WHERE mp.match_id = match_results.match_id
        AND mp.player_id = auth.uid()::text
    )
  );

DROP POLICY IF EXISTS "sessions_no_direct_access" ON player_sessions;
CREATE POLICY "sessions_no_direct_access"
  ON player_sessions FOR ALL
  USING (false);

DROP POLICY IF EXISTS "stats_no_direct_access" ON player_stats;
CREATE POLICY "stats_no_direct_access"
  ON player_stats FOR ALL
  USING (false);

DROP POLICY IF EXISTS "rooms_no_direct_access" ON game_rooms;
CREATE POLICY "rooms_no_direct_access"
  ON game_rooms FOR ALL
  USING (false);

GRANT SELECT ON leaderboard_public TO anon, authenticated;
