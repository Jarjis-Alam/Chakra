import React from 'react';
import { Modal } from './Modal';
import { PlayerAvatar } from './PlayerAvatar';
import type { LinkConflictData } from './supabaseClient';

interface AccountLinkModalProps {
  conflict: LinkConflictData | null;
  busy: boolean;
  error: string | null;
  onChooseDecision: (decision: 'merge_guest' | 'use_account') => void;
  onCancel: () => void;
}

export const AccountLinkModal: React.FC<AccountLinkModalProps> = ({
  conflict,
  busy,
  error,
  onChooseDecision,
  onCancel,
}) => {
  if (!conflict || !conflict.guestProfile) return null;
  const guest = conflict.guestProfile;
  const existing = conflict.profile;

  return (
    <Modal
      isOpen={true}
      onClose={() => {
        if (!busy) onCancel();
      }}
      title="Resolve Account Progress"
      eyebrow="ACCOUNT LINKING"
      ariaLabel="Resolve Account Progress"
      maxWidth={560}
      cardClassName="info-modal-card account-link-modal-card"
    >
      <div className="rv-entry account-link-body">
        <p className="account-link-intro">
          This Google account already has saved CHAKRA progress, and your current guest session also has match progress. Choose how you want to continue — neither profile will be overwritten silently.
        </p>

        <div className="account-link-compare-grid">
          <div className="account-link-card is-guest">
            <span className="account-link-badge">Current Guest Session</span>
            <div className="account-link-profile-row">
              <PlayerAvatar
                seat={0}
                avatarId={guest.avatarId}
                name={guest.username}
                size={40}
                showCrown={false}
                showSeatBadge={false}
              />
              <div>
                <strong>{guest.username}</strong>
                <span>Level {guest.level} · {guest.xp} XP</span>
              </div>
            </div>
            <div className="account-link-metrics">
              <span>{guest.totalGames} Games</span>
              <span>{guest.wins} Wins</span>
              <span>{guest.captures} Captures</span>
            </div>
          </div>

          <div className="account-link-card is-google">
            <span className="account-link-badge">Existing Google Account</span>
            <div className="account-link-profile-row">
              <PlayerAvatar
                seat={2}
                avatarId={existing.avatarId}
                name={existing.username}
                size={40}
                showCrown={false}
                showSeatBadge={false}
              />
              <div>
                <strong>{existing.username}</strong>
                <span>{existing.email || `Level ${existing.level} · ${existing.xp} XP`}</span>
              </div>
            </div>
            <div className="account-link-metrics">
              <span>{existing.totalGames} Games</span>
              <span>{existing.wins} Wins</span>
              <span>Lvl {existing.level} · {existing.xp} XP</span>
            </div>
          </div>
        </div>

        {error && <div className="table-error-banner">{error}</div>}

        <div className="account-link-actions">
          <button
            type="button"
            className="rv-entry-submit account-link-merge-btn"
            disabled={busy}
            onClick={() => onChooseDecision('merge_guest')}
          >
            {busy ? 'Syncing Progress…' : 'Merge Guest Progress into Google Account'}
          </button>

          <button
            type="button"
            className="account-link-secondary-btn"
            disabled={busy}
            onClick={() => onChooseDecision('use_account')}
          >
            Keep Existing Google Account Only
          </button>

          <button
            type="button"
            className="account-link-cancel-btn"
            disabled={busy}
            onClick={onCancel}
          >
            Cancel &amp; Stay as Guest
          </button>
        </div>
      </div>
    </Modal>
  );
};
