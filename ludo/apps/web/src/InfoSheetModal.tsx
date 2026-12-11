import React from 'react';
import { Button } from '@astryxdesign/core/Button';
import { EntryInputMandalaSvg, EntryUserIconSvg } from './EntryModalArtwork';
import { Modal } from './Modal';
import { AVATAR_OPTIONS, PlayerAvatar } from './PlayerAvatar';
import {
  ACHIEVEMENT_MILESTONES,
  formatShortDate,
  triggerHaptic,
  type DailyQuestItem,
  type PlayerStatsRecord,
} from './matchTypes';
import type {
  AccountType,
  AchievementItem,
  MatchHistoryItem,
  PlayerProfileAccount,
} from './supabaseClient';

export type InfoSheetKind = 'rules' | 'leaderboard' | 'stats' | 'profile';

export interface InfoSheetModalProps {
  infoSheet: InfoSheetKind | null;
  infoTitle: string;
  onClose: () => void;
  sessionId: string;
  name: string;
  setName: (next: string) => void;
  avatarId: string;
  setAvatarId: (next: string) => void;
  profileDisplayName: string;
  profileLevel: number;
  profileXp: number;
  profileXpPct: number;
  leaderboard: PlayerStatsRecord[];
  myStats: PlayerStatsRecord | null;
  accountType: AccountType;
  accountProfile: PlayerProfileAccount | null;
  authLoading: boolean;
  onGoogleSignIn: () => void;
  onLogout: () => void;
  saveProfile: (nextName?: string, nextAvatar?: string) => void;
  achievements: AchievementItem[];
  dailyQuests: DailyQuestItem[];
  claimingQuestKey: string | null;
  claimDailyQuest: (questKey: DailyQuestItem['key']) => void;
  matchHistory: MatchHistoryItem[];
}

export const InfoSheetModal: React.FC<InfoSheetModalProps> = ({
  infoSheet,
  infoTitle,
  onClose,
  sessionId,
  name,
  setName,
  avatarId,
  setAvatarId,
  profileDisplayName,
  profileLevel,
  profileXp,
  profileXpPct,
  leaderboard,
  myStats,
  accountType,
  accountProfile,
  authLoading,
  onGoogleSignIn,
  onLogout,
  saveProfile,
  achievements,
  dailyQuests,
  claimingQuestKey,
  claimDailyQuest,
  matchHistory,
}) => (
  <Modal
    isOpen={infoSheet !== null}
    onClose={onClose}
    title={infoTitle}
    eyebrow="CHAKRA CLUB"
    ariaLabel={infoTitle}
    cardClassName="info-modal-card"
  >
    {infoSheet === 'leaderboard' ? (
      <div className="rv-entry">
        {leaderboard.length > 0 ? (
          <ul className="home-leaderboard-list">
            {leaderboard.map((entry, idx) => {
              const isSelf = entry.id === sessionId;
              return (
                <li
                  key={entry.id}
                  className={`home-leaderboard-row ${isSelf ? 'is-you' : ''}`}
                >
                  <span className="home-leaderboard-left">
                    <span className="home-leaderboard-rank">#{idx + 1}</span>
                    <PlayerAvatar
                      seat={idx % 4}
                      avatarId={entry.avatarId}
                      name={entry.name}
                      size={32}
                      showCrown={false}
                      showSeatBadge={false}
                    />
                    <span className="home-leaderboard-meta">
                      <span className="home-leaderboard-player">
                        {entry.name}
                        {isSelf ? ' (You)' : ''}
                      </span>
                      <span className="home-leaderboard-sub">
                        {entry.wins}W · {entry.captures} captures · {entry.matchesPlayed} played
                      </span>
                    </span>
                  </span>
                  <span className="home-leaderboard-score">{entry.xp} XP</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <ul className="home-leaderboard-list">
            <li className="home-leaderboard-row is-you">
              <span className="home-leaderboard-left">
                <span className="home-leaderboard-rank">#1</span>
                <PlayerAvatar
                  seat={0}
                  avatarId={avatarId}
                  name={profileDisplayName}
                  size={32}
                  showCrown={false}
                  showSeatBadge={false}
                />
                <span className="home-leaderboard-meta">
                  <span className="home-leaderboard-player">{profileDisplayName} (You)</span>
                  <span className="home-leaderboard-sub">0W · 0 matches completed yet</span>
                </span>
              </span>
              <span className="home-leaderboard-score">{profileXp} XP</span>
            </li>
          </ul>
        )}
        <p className="home-modal-hint">
          Rankings persist across matches — earn +150 XP per victory, +90 XP for podium finishes, and +20 XP per capture.
        </p>
      </div>
    ) : infoSheet === 'stats' ? (
      <div className="rv-entry">
        <div className="home-stats-grid">
          <div className="home-stat-box">
            <strong>{myStats?.matchesPlayed ?? 0}</strong>
            <span>Matches</span>
          </div>
          <div className="home-stat-box">
            <strong>{myStats?.wins ?? 0}</strong>
            <span>Wins</span>
          </div>
          <div className="home-stat-box">
            <strong>{myStats?.captures ?? 0}</strong>
            <span>Captures</span>
          </div>
          <div className="home-stat-box">
            <strong>{myStats?.podiums ?? 0}</strong>
            <span>Podiums</span>
          </div>
          <div className="home-stat-box">
            <strong>Lvl {profileLevel}</strong>
            <span>Rank ({profileXpPct}%)</span>
          </div>
          <div className="home-stat-box">
            <strong>{profileXp}</strong>
            <span>Total XP</span>
          </div>
        </div>
        <p className="home-modal-hint">
          Your career Chakra statistics update automatically after every completed solo or multiplayer match.
        </p>
      </div>
    ) : infoSheet === 'profile' ? (
      <div className="rv-entry">
        <div className={`profile-account-banner ${accountType === 'google' ? 'is-google' : ''}`}>
          <div className="profile-account-id">
            <PlayerAvatar
              seat={0}
              avatarId={avatarId}
              name={profileDisplayName}
              size={44}
              showCrown={false}
              showSeatBadge={false}
            />
            <div className="profile-account-meta">
              <strong>{profileDisplayName}</strong>
              <span className="profile-account-status-chip">
                {accountType === 'google'
                  ? `Google Linked${accountProfile?.email ? ` · ${accountProfile.email}` : ''}`
                  : 'Guest Profile (saved locally)'}
              </span>
            </div>
          </div>
          {accountType === 'google' ? (
            <button
              type="button"
              className="profile-auth-action-btn"
              onClick={onLogout}
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              className="profile-auth-action-btn is-primary-google"
              disabled={authLoading}
              onClick={onGoogleSignIn}
            >
              {authLoading ? 'Connecting…' : 'Link Google'}
            </button>
          )}
        </div>

        <div className="profile-xp-panel">
          <div className="profile-xp-top">
            <span>Level {accountProfile?.level ?? profileLevel}</span>
            <span>{accountProfile?.xp ?? profileXp} XP · {profileXpPct}% to next</span>
          </div>
          <div className="profile-xp-track" aria-hidden="true">
            <div className="profile-xp-fill" style={{ width: `${profileXpPct}%` }} />
          </div>
          <div className="profile-meta-dates">
            <span>
              {accountProfile?.totalGames ?? myStats?.matchesPlayed ?? 0} Games ·{' '}
              {accountProfile?.wins ?? myStats?.wins ?? 0}W /{' '}
              {accountProfile?.losses ?? Math.max(0, (myStats?.matchesPlayed ?? 0) - (myStats?.wins ?? 0))}L (
              {accountProfile?.winRate ??
                ((myStats?.matchesPlayed ?? 0) > 0
                  ? Math.round(((myStats?.wins ?? 0) / (myStats?.matchesPlayed ?? 1)) * 100)
                  : 0)}
              % WR)
            </span>
            <span>
              Joined {formatShortDate(accountProfile?.createdAt)}
            </span>
          </div>
        </div>

        <label className="rv-field">
          <span className="entry-field-label">
            <EntryUserIconSvg />
            <span>DISPLAY NAME</span>
          </span>
          <div className="entry-palace-input-wrap">
            <input
              className="royal-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={16}
              placeholder="Jarvis"
              autoFocus
              autoComplete="off"
            />
            <EntryInputMandalaSvg />
          </div>
        </label>
        <div className="rv-field">
          <span className="entry-field-label">
            <span>CHOOSE ROYAL PORTRAIT</span>
          </span>
          <div className="profile-avatar-grid" role="radiogroup" aria-label="Choose royal portrait">
            {AVATAR_OPTIONS.map((opt, idx) => {
              const selected = avatarId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`profile-avatar-option ${selected ? 'is-selected' : ''}`}
                  onClick={() => {
                    triggerHaptic('light');
                    setAvatarId(opt.id);
                    saveProfile(name.trim(), opt.id);
                  }}
                >
                  <PlayerAvatar
                    seat={idx % 4}
                    avatarId={opt.id}
                    name={opt.label}
                    size={44}
                    showCrown={false}
                    showSeatBadge={false}
                  />
                  <span className="profile-avatar-name">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="profile-section-heading">Achievements ({achievements.length}/{ACHIEVEMENT_MILESTONES.length})</p>
        <div className="profile-achievements-grid">
          {ACHIEVEMENT_MILESTONES.map((m) => {
            const unlocked = achievements.find((a) => a.key === m.key);
            return (
              <div key={m.key} className={`profile-achievement-card ${unlocked ? 'is-unlocked' : ''}`}>
                <span className="profile-achievement-title">
                  {unlocked ? '★ ' : ''}{m.title}
                </span>
                <span className="profile-achievement-desc">{m.description}</span>
              </div>
            );
          })}
        </div>

        {dailyQuests.length > 0 && (
          <>
            <p className="profile-section-heading">Daily Quests</p>
            <div className="profile-quests-list">
              {dailyQuests.map((q) => {
                const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                return (
                  <div
                    key={q.key}
                    className={`profile-quest-card ${q.completed && !q.claimed ? 'is-ready' : ''}`}
                  >
                    <div className="profile-quest-meta">
                      <strong>
                        {q.title} ({q.progress}/{q.target})
                      </strong>
                      <span>{q.description}</span>
                      <div className="profile-quest-progress-bar" aria-hidden="true">
                        <div className="profile-quest-progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <button
                      type="button"
                      className="profile-quest-claim-btn"
                      disabled={!q.completed || q.claimed || claimingQuestKey === q.key}
                      onClick={() => claimDailyQuest(q.key)}
                    >
                      {q.claimed
                        ? 'Claimed ✓'
                        : q.completed
                          ? claimingQuestKey === q.key
                            ? 'Claiming…'
                            : `Claim +${q.xpBonus} XP`
                          : `+${q.xpBonus} XP`}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {matchHistory.length > 0 && (
          <>
            <p className="profile-section-heading">Recent Matches</p>
            <ul className="profile-history-list">
              {matchHistory.slice(0, 5).map((item) => (
                <li key={item.matchId} className="profile-history-row">
                  <div className="profile-history-left">
                    <strong>
                      Room #{item.roomCode} · {item.isWinner ? 'Victory' : item.rank ? `Rank #${item.rank}` : 'Finished'}
                    </strong>
                    <span>
                      {item.captures} captures · {formatShortDate(item.finishedAt)}
                    </span>
                  </div>
                  <span className="profile-history-xp">+{item.xpAwarded} XP</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <Button
          className="rv-entry-submit"
          variant="primary"
          size="lg"
          width="100%"
          label="Done"
          onClick={() => {
            saveProfile();
            onClose();
          }}
        />
      </div>
    ) : (
      <>
        <ol className="rv-info-list">
          <li>Roll a 6 to bring a pawn out of your yard onto its start cell.</li>
          <li>Land on an opponent and their pawn goes back to the yard — that earns you a bonus roll.</li>
          <li>A 6, a capture or getting a pawn home all grant another roll.</li>
          <li>The first player to bring all four pawns to the centre crown wins.</li>
          <li>Each turn runs on the table clock (30s by default) and passes or picks a legal move on timeout.</li>
        </ol>
        <div className="howto-shortcuts-card" aria-label="Desktop keyboard shortcuts">
          <div className="howto-shortcuts-title">Desktop Keyboard Shortcuts</div>
          <div className="howto-shortcuts-grid">
            <span><kbd>Space</kbd> / <kbd>R</kbd> Roll dice</span>
            <span><kbd>1</kbd>–<kbd>4</kbd> Move legal pawn</span>
            <span><kbd>M</kbd> Mute audio</span>
          </div>
        </div>
      </>
    )}
  </Modal>
);
