import { Pool } from 'pg';
import type { GameState, Player } from '@ludo/game-engine';

export type PersistedRoom = { code: string; host: string; players: Player[]; state: GameState };
export type PersistedSession = { id: string; name: string; tokenHash: string; avatarId?: string };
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

export interface Persistence {
  init(): Promise<void>;
  saveRoom(room: PersistedRoom): Promise<void>;
  loadRooms(): Promise<PersistedRoom[]>;
  deleteRoom(code: string): Promise<void>;
  saveSession(session: PersistedSession): Promise<void>;
  loadSession(tokenHash: string): Promise<PersistedSession | null>;
  loadSessions?(): Promise<PersistedSession[]>;
  touchSession(id: string, name?: string, avatarId?: string): Promise<void>;
  getPlayerStats?(id: string): Promise<PlayerStatsRecord | null>;
  upsertPlayerStats?(stats: PlayerStatsRecord): Promise<void>;
  getLeaderboard?(limit?: number): Promise<PlayerStatsRecord[]>;
  close?(): Promise<void>;
}

export class MemoryPersistence implements Persistence {
  private rooms = new Map<string, PersistedRoom>();
  private sessionsByHash = new Map<string, PersistedSession>();
  private sessionsById = new Map<string, PersistedSession>();
  private playerStats = new Map<string, PlayerStatsRecord>();

  async init() { }
  async saveRoom(room: PersistedRoom) { this.rooms.set(room.code, structuredClone(room)); }
  async loadRooms() { return [...this.rooms.values()].map((room) => structuredClone(room)); }
  async deleteRoom(code: string) { this.rooms.delete(code); }

  async saveSession(session: PersistedSession) {
    const copy = structuredClone(session);
    this.sessionsByHash.set(session.tokenHash, copy);
    this.sessionsById.set(session.id, copy);
  }
  async loadSession(tokenHash: string) {
    const s = this.sessionsByHash.get(tokenHash);
    return s ? structuredClone(s) : null;
  }
  async loadSessions(): Promise<PersistedSession[]> {
    return [...this.sessionsByHash.values()].map((s) => structuredClone(s));
  }
  async touchSession(id: string, name?: string, avatarId?: string) {
    const s = this.sessionsById.get(id);
    if (s) {
      if (name) s.name = name;
      if (avatarId) s.avatarId = avatarId;
    }
  }
  async getPlayerStats(id: string): Promise<PlayerStatsRecord | null> {
    const row = this.playerStats.get(id);
    return row ? structuredClone(row) : null;
  }
  async upsertPlayerStats(stats: PlayerStatsRecord): Promise<void> {
    this.playerStats.set(stats.id, structuredClone(stats));
  }
  async getLeaderboard(limit = 20): Promise<PlayerStatsRecord[]> {
    return [...this.playerStats.values()]
      .sort((a, b) => b.xp - a.xp || b.wins - a.wins || b.captures - a.captures || b.updatedAt - a.updatedAt)
      .slice(0, limit)
      .map((row) => structuredClone(row));
  }
}

/** Shared by every process that sets up this schema; the value itself is arbitrary. */
const SCHEMA_LOCK_ID = 732_001_411;

export class PostgresPersistence implements Persistence {
  constructor(private readonly pool: Pool) { }

  async init() {
    // Test files and overlapping server instances start at the same moment, and Postgres
    // rejects concurrent CREATE TABLE IF NOT EXISTS for the same name with a catalog
    // unique violation. Serialize the schema setup behind a transaction-scoped lock so
    // one initializer waits for the other instead of crashing at boot.
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1)', [SCHEMA_LOCK_ID]);
      await client.query(`
        CREATE TABLE IF NOT EXISTS player_sessions (
          id TEXT PRIMARY KEY,
          session_token_hash TEXT UNIQUE NOT NULL,
          username VARCHAR(16) NOT NULL,
          avatar_id VARCHAR(32) NOT NULL DEFAULT 'raja',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      await client.query(`ALTER TABLE player_sessions ADD COLUMN IF NOT EXISTS avatar_id VARCHAR(32) NOT NULL DEFAULT 'raja';`);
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
        CREATE TABLE IF NOT EXISTS game_rooms (
          id BIGSERIAL PRIMARY KEY,
          room_code VARCHAR(6) UNIQUE NOT NULL,
          host_player_id TEXT NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('lobby','playing','finished')),
          snapshot JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      await client.query(`CREATE INDEX IF NOT EXISTS game_rooms_updated_at_idx ON game_rooms(updated_at);`);
      await client.query(`CREATE INDEX IF NOT EXISTS player_sessions_token_hash_idx ON player_sessions(session_token_hash);`);
      await client.query(`CREATE INDEX IF NOT EXISTS player_stats_xp_idx ON player_stats(xp DESC, wins DESC);`);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  async saveRoom(room: PersistedRoom) {
    await this.pool.query(
      `INSERT INTO game_rooms (room_code, host_player_id, status, snapshot)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (room_code) DO UPDATE
       SET host_player_id = EXCLUDED.host_player_id,
           status = EXCLUDED.status,
           snapshot = EXCLUDED.snapshot,
           updated_at = now()`,
      [room.code, room.host, room.state.status, JSON.stringify(room)]
    );
  }

  async loadRooms() {
    const result = await this.pool.query(
      `SELECT snapshot FROM game_rooms WHERE updated_at > now() - interval '24 hours'`
    );
    return result.rows.map((row) => row.snapshot as PersistedRoom);
  }

  async deleteRoom(code: string) {
    await this.pool.query(`DELETE FROM game_rooms WHERE room_code = $1`, [code]);
  }

  async saveSession(session: PersistedSession) {
    await this.pool.query(
      `INSERT INTO player_sessions (id, session_token_hash, username, avatar_id, last_seen_at)
       VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (id) DO UPDATE
       SET session_token_hash = EXCLUDED.session_token_hash,
           username = EXCLUDED.username,
           avatar_id = EXCLUDED.avatar_id,
           last_seen_at = now()`,
      [session.id, session.tokenHash, session.name, session.avatarId || 'raja']
    );
  }

  async loadSession(tokenHash: string) {
    const result = await this.pool.query(
      `SELECT id, username, avatar_id, session_token_hash FROM player_sessions WHERE session_token_hash = $1`,
      [tokenHash]
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.id,
      name: row.username,
      avatarId: row.avatar_id || 'raja',
      tokenHash: row.session_token_hash,
    };
  }

  async loadSessions(): Promise<PersistedSession[]> {
    const result = await this.pool.query(
      `SELECT id, username, avatar_id, session_token_hash FROM player_sessions WHERE last_seen_at > now() - interval '30 days'`
    );
    return result.rows.map((row) => ({
      id: row.id,
      name: row.username,
      avatarId: row.avatar_id || 'raja',
      tokenHash: row.session_token_hash,
    }));
  }

  async touchSession(id: string, name?: string, avatarId?: string) {
    if (name && avatarId) {
      await this.pool.query(
        `UPDATE player_sessions SET username = $2, avatar_id = $3, last_seen_at = now() WHERE id = $1`,
        [id, name, avatarId]
      );
    } else if (name) {
      await this.pool.query(
        `UPDATE player_sessions SET username = $2, last_seen_at = now() WHERE id = $1`,
        [id, name]
      );
    } else if (avatarId) {
      await this.pool.query(
        `UPDATE player_sessions SET avatar_id = $2, last_seen_at = now() WHERE id = $1`,
        [id, avatarId]
      );
    } else {
      await this.pool.query(
        `UPDATE player_sessions SET last_seen_at = now() WHERE id = $1`,
        [id]
      );
    }
  }

  async getPlayerStats(id: string): Promise<PlayerStatsRecord | null> {
    const result = await this.pool.query(
      `SELECT player_id, username, avatar_id, matches_played, wins, podiums, captures, xp, EXTRACT(EPOCH FROM updated_at) * 1000 AS updated_at_ms
       FROM player_stats WHERE player_id = $1`,
      [id]
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      id: row.player_id,
      name: row.username,
      avatarId: row.avatar_id || 'raja',
      matchesPlayed: Number(row.matches_played || 0),
      wins: Number(row.wins || 0),
      podiums: Number(row.podiums || 0),
      captures: Number(row.captures || 0),
      xp: Number(row.xp || 0),
      updatedAt: Number(row.updated_at_ms || Date.now()),
    };
  }

  async upsertPlayerStats(stats: PlayerStatsRecord): Promise<void> {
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
      `SELECT player_id, username, avatar_id, matches_played, wins, podiums, captures, xp, EXTRACT(EPOCH FROM updated_at) * 1000 AS updated_at_ms
       FROM player_stats
       ORDER BY xp DESC, wins DESC, captures DESC, updated_at DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows.map((row) => ({
      id: row.player_id,
      name: row.username,
      avatarId: row.avatar_id || 'raja',
      matchesPlayed: Number(row.matches_played || 0),
      wins: Number(row.wins || 0),
      podiums: Number(row.podiums || 0),
      captures: Number(row.captures || 0),
      xp: Number(row.xp || 0),
      updatedAt: Number(row.updated_at_ms || Date.now()),
    }));
  }

  async close() {
    await this.pool.end();
  }
}

export function createPersistence(databaseUrl = process.env.DATABASE_URL): Persistence {
  if (!databaseUrl) return new MemoryPersistence();
  const requiresSsl =
    databaseUrl.includes('supabase.co') ||
    databaseUrl.includes('pooler.supabase.com') ||
    databaseUrl.includes('render.com') ||
    databaseUrl.includes('sslmode=require') ||
    process.env.NODE_ENV === 'production';

  const pool = new Pool({
    connectionString: databaseUrl,
    max: 5,
    ssl: requiresSsl ? { rejectUnauthorized: false } : undefined,
  });

  pool.on('error', (err) => {
    console.error('Unexpected error on idle PostgreSQL client:', err);
  });

  return new PostgresPersistence(pool);
}
