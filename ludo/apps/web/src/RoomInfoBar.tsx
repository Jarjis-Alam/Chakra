import React from 'react';

export interface RoomInfoBarProps {
  roomCode: string;
  playerCount: number;
  maxPlayers?: number;
  /** Measured round-trip time in ms; null until a sample arrives. */
  latency?: number | null;
  copied?: boolean;
  onCopy: () => void;
  /** Seats still empty in this room; the count doubles as the invite trigger. */
  openSeats?: number;
  onInvite?: () => void;
  className?: string;
}

export const RoomInfoBar: React.FC<RoomInfoBarProps> = React.memo(({
  roomCode,
  playerCount,
  maxPlayers = 4,
  latency = null,
  copied = false,
  onCopy,
  openSeats = 0,
  onInvite,
  className = '',
}) => {
  return (
    <div className={`room-info-bar-container ${className}`}>
      <div
        className="room-info-pill-item room-code-section"
        onClick={onCopy}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          onCopy();
        }}
        title="Tap to copy Room Code"
      >
        <div className="room-code-main">
          <span className="room-label-prefix">Room</span>
          <span className="room-code-digits">#{roomCode}</span>
        </div>
        <button
          type="button"
          className="room-copy-btn"
          aria-label="Copy Room Code"
          onClick={(e) => {
            e.stopPropagation();
            onCopy();
          }}
        >
          {copied ? (
            '✓'
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          )}
        </button>
      </div>

      {/* Divider */}
      <div className="room-info-divider" aria-hidden="true" />

      {/* Player Count — doubles as the invite entry point while seats are free */}
      <div
        className={`room-info-pill-item player-count-section ${openSeats > 0 ? 'has-open-seats' : ''}`}
        onClick={openSeats > 0 ? onInvite : undefined}
        role={openSeats > 0 ? 'button' : undefined}
        tabIndex={openSeats > 0 ? 0 : undefined}
        title={openSeats > 0 ? 'Invite players to the open seats' : undefined}
        onKeyDown={
          openSeats > 0 && onInvite
            ? (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                onInvite();
              }
            : undefined
        }
      >
        <svg className="room-pill-users-svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="9" cy="8.5" r="3.2" />
          <path d="M3 19c0-2.9 2.6-5 6-5s6 2.1 6 5H3z" />
          <circle cx="16.5" cy="9.5" r="2.4" />
          <path d="M16 14.3c2.8.2 5 1.9 5 4.7h-4c0-1.7-.4-3.3-1-4.7z" />
        </svg>
        <span className="player-count-text">
          <span className="player-count-bold">{playerCount}</span> Players
        </span>
        {openSeats > 0 && (
          <span className="open-seats-chip">
            +{openSeats}
            <span className="open-seats-word"> open</span>
          </span>
        )}
      </div>

      {/* Network Latency — compact ping indicator */}
      <div
        className="room-info-pill-item latency-section"
        title={latency === null ? 'Measuring connection…' : `Round trip ${latency} ms`}
      >
        <span className="latency-dot" aria-hidden="true" />
        <span
          className="latency-text"
          aria-label={latency === null ? 'Latency not measured yet' : `Latency ${latency} milliseconds`}
        >
          {latency === null ? '—' : `${latency} ms`}
        </span>
      </div>
    </div>
  );
});
