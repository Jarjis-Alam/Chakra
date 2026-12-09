import React from 'react';
import { CloseIcon, FeedIcon, GearIcon, LinkIcon, SpeakerIcon } from './AppIcons';

type AppHeaderProps = {
  actions?: React.ReactNode;
  isMuted: boolean;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  showMatchControls: boolean;
  onOpenShare: () => void;
  onToggleFeed: () => void;
  unreadFeedCount: number;
  showExitButton: boolean;
  onExit: () => void;
};

/** Arch medallion crest enclosing a tilted mini board and three painted pawns. */
const HeaderBrandCrestSvg: React.FC = () => (
  <svg
    className="master-brand-crest"
    viewBox="0 0 46 40"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <linearGradient id="headerCrestRim" x1="23" y1="2" x2="23" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F3DA99" />
        <stop offset="55%" stopColor="#CFA654" />
        <stop offset="100%" stopColor="#A67E33" />
      </linearGradient>
    </defs>

    {/* Pointed Mughal arch frame */}
    <path
      d="M23 2.5C27.5 6.8 35.5 10.6 38.6 18.8C40.7 24.3 39.2 31.2 35.8 36.2H10.2C6.8 31.2 5.3 24.3 7.4 18.8C10.5 10.6 18.5 6.8 23 2.5Z"
      fill="#08182E"
      stroke="url(#headerCrestRim)"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M23 5.6C26.7 9.1 33.1 12.4 35.6 19.1C37.2 23.4 36.1 29.1 33.4 33.5H12.6C9.9 29.1 8.8 23.4 10.4 19.1C12.9 12.4 19.3 9.1 23 5.6Z"
      stroke="url(#headerCrestRim)"
      strokeOpacity="0.4"
      strokeWidth="0.9"
    />

    {/* Mini angled Ludo platform at arch base */}
    <path
      d="M12.2 29.2L23 25.4L33.8 29.2L23 33.6Z"
      fill="#F2E4C4"
      stroke="#091526"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    <path d="M16.2 29.2L23 26.8L29.8 29.2L23 31.8Z" fill="#D5AE5D" fillOpacity="0.45" />

    {/* Left coral pawn */}
    <g>
      <path
        d="M14.8 27.6C14.8 24.3 15.8 22.1 17.3 20.6C15.9 19.8 15.6 17.8 16.9 16.7C18.1 15.6 19.8 16.2 20.2 17.7C20.5 18.8 19.9 20 19 20.6C20.4 22.1 21.1 24.3 21.1 27.6Z"
        fill="#E05245"
        stroke="#081526"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <ellipse cx="18" cy="27.7" rx="3.4" ry="1.15" fill="#C73B2F" stroke="#081526" strokeWidth="0.85" />
    </g>

    {/* Right emerald pawn */}
    <g>
      <path
        d="M24.9 27.6C24.9 24.3 25.6 22.1 27 20.6C26 20 25.5 18.8 25.8 17.7C26.2 16.2 27.9 15.6 29.1 16.7C30.4 17.8 30.1 19.8 28.7 20.6C30.2 22.1 31.2 24.3 31.2 27.6Z"
        fill="#39A773"
        stroke="#081526"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <ellipse cx="28" cy="27.7" rx="3.4" ry="1.15" fill="#248458" stroke="#081526" strokeWidth="0.85" />
    </g>

    {/* Center royal amber king pawn */}
    <g>
      <path
        d="M19.3 28.7C19.3 24.1 20.4 20.8 22 18.7C20.3 17.8 19.9 15.2 21.4 13.7C22.4 12.7 23.6 12.7 24.6 13.7C26.1 15.2 25.7 17.8 24 18.7C25.6 20.8 26.7 24.1 26.7 28.7Z"
        fill="#ECC05B"
        stroke="#081526"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <circle cx="23" cy="11.6" r="1.2" fill="#F8DE9A" stroke="#081526" strokeWidth="0.7" />
      <ellipse cx="23" cy="28.8" rx="4.1" ry="1.35" fill="#C99636" stroke="#081526" strokeWidth="0.9" />
    </g>
  </svg>
);

/** Two-player emblem for the header mode badge. */
const HeaderUsersIcon: React.FC = () => (
  <svg
    className="master-badge-icon"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.85"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="9.2" cy="8.4" r="3.1" />
    <path d="M3.2 19.2c0-3.1 2.7-5.2 6-5.2s6 2.1 6 5.2" />
    <circle cx="16.5" cy="9.4" r="2.3" />
    <path d="M16.2 14.3c2.6.2 4.6 1.8 4.6 4.7" />
  </svg>
);

/** Subtle centered lotus-arch watermark and bottom corner gold finials. */
const MasterHeaderOrnaments: React.FC = () => (
  <div className="master-header-ornaments" aria-hidden="true">
    {/* Stepped bottom-left corner finial */}
    <svg className="master-header-corner is-left" viewBox="0 0 28 12" fill="none">
      <path
        d="M0 0V12H28C21.5 12 16.5 9.8 13.4 6.1C10.8 3 6.2 0.8 0 0Z"
        fill="currentColor"
      />
    </svg>

    {/* Centered translucent lotus mandala rising from the bottom rule */}
    <svg className="master-header-lotus" viewBox="0 0 260 54" fill="none">
      <path
        d="M130 7C134 15 139 22 145 27C139 29 134 33 130 39C126 33 121 29 115 27C121 22 126 15 130 7Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M130 13C144 17 156 26 163 40C153 40 144 45 137 53M130 13C116 17 104 26 97 40C107 40 116 45 123 53"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <path
        d="M100 53C105 34 116 21 130 17C144 21 155 34 160 53"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M80 53C87 38 97 29 109 27C102 36 96 44 93 53M180 53C173 38 163 29 151 27C158 36 164 44 167 53"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M58 53C69 40 82 34 95 34M202 53C191 40 178 34 165 34"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeDasharray="3 4"
      />
      <circle cx="130" cy="49" r="32" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 4" />
    </svg>

    {/* Stepped bottom-right corner finial */}
    <svg className="master-header-corner is-right" viewBox="0 0 28 12" fill="none">
      <path
        d="M0 0V12H28C21.5 12 16.5 9.8 13.4 6.1C10.8 3 6.2 0.8 0 0Z"
        fill="currentColor"
      />
    </svg>
  </div>
);

export const AppHeader: React.FC<AppHeaderProps> = ({
  actions,
  isMuted,
  onToggleSound,
  onOpenSettings,
  showMatchControls,
  onOpenShare,
  onToggleFeed,
  unreadFeedCount,
  showExitButton,
  onExit,
}) => (
  <header className="master-app-header app-header">
    <MasterHeaderOrnaments />

    <div className="master-brand-area brand-wrapper">
      <HeaderBrandCrestSvg />
      <span className="master-brand-divider" aria-hidden="true" />
      <span className="master-brand-title brand-logo">CHAKRA</span>
      <span className="master-badge-multiplayer">
        <HeaderUsersIcon />
        <span>MULTIPLAYER</span>
      </span>
    </div>

    <div className="header-controls">
      {actions}

      <button
        type="button"
        className="master-circle-btn master-ghost-btn sound-toggle-btn"
        onClick={onToggleSound}
        title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
        aria-label={isMuted ? 'Unmute' : 'Mute'}
      >
        <SpeakerIcon muted={isMuted} size={18} strokeWidth={1.7} />
      </button>

      <span className="master-controls-divider" aria-hidden="true" />

      <button
        type="button"
        className="master-circle-btn master-gold-btn btn-settings"
        onClick={onOpenSettings}
        title="Game Settings"
        aria-label="Settings"
      >
        <GearIcon size={18} strokeWidth={1.85} />
      </button>

      {showMatchControls && (
        <button
          type="button"
          className="master-circle-btn master-ghost-btn btn-share"
          onClick={onOpenShare}
          title="Share Room / QR"
          aria-label="Share Room"
        >
          <LinkIcon size={17} strokeWidth={1.75} />
        </button>
      )}

      {showMatchControls && (
        <button
          type="button"
          className="master-circle-btn master-ghost-btn btn-feed"
          onClick={onToggleFeed}
          title="Match Activity Feed"
          aria-label="Activity Feed"
        >
          <FeedIcon size={17} strokeWidth={1.75} />
          {unreadFeedCount > 0 && (
            <span className="activity-unread-badge">{unreadFeedCount}</span>
          )}
        </button>
      )}

      {showExitButton && (
        <button
          type="button"
          className="master-exit-btn btn-header-exit"
          onClick={onExit}
          title="Exit Match"
          aria-label="Exit Table"
        >
          <CloseIcon className="exit-icon" size={16} />
          <span className="exit-label">Exit Table</span>
        </button>
      )}
    </div>
  </header>
);
