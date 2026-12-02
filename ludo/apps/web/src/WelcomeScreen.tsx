import React, { useState } from 'react';
import { Modal } from './Modal';
import './welcome-palace.css';

interface WelcomeScreenProps {
  loading: boolean;
  error: string | null;
  cancelled: boolean;
  isConfigured: boolean;
  onGoogleLogin: () => void;
  onContinueGuest: () => void;
  onDismissNotice: () => void;
}

const CornerLotusFiligree: React.FC<{ position: 'tl' | 'tr' | 'bl' | 'br' }> = ({ position }) => (
  <svg
    className={`welcome-corner-ornament welcome-corner-${position}`}
    viewBox="0 0 180 180"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M4 4 H168 C144 36 118 52 84 56 C78 88 54 114 26 122 C18 148 12 162 4 172 Z"
      fill="#091a36"
    />
    <path
      d="M164 4 C140 34 114 50 82 54 C75 84 52 108 24 116 C18 142 10 156 4 166"
      stroke="#f2c45a"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M12 14 C60 8 106 14 134 28 C100 36 56 32 12 14 Z"
      fill="#d34433"
      stroke="#f2c45a"
      strokeWidth="2"
    />
    <path
      d="M14 20 C54 32 88 52 104 76 C72 72 40 50 14 20 Z"
      fill="#faf1db"
      stroke="#f2c45a"
      strokeWidth="2"
    />
    <path d="M22 24 C50 34 76 50 90 66 C66 64 40 46 22 24 Z" fill="#17855e" />
    <path
      d="M12 20 C32 54 48 88 54 116 C30 100 14 64 12 20 Z"
      fill="#f4be44"
      stroke="#091a36"
      strokeWidth="2"
    />
    <path
      d="M138 18 L142 10 L146 18 L154 22 L146 26 L142 34 L138 26 L130 22 Z"
      fill="#f8cb5c"
    />
  </svg>
);

const SubtleMandalaWatermark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    className={`welcome-mandala-watermark ${className}`}
    viewBox="0 0 260 260"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="130" cy="130" r="118" stroke="#f2c45a" strokeOpacity="0.16" strokeWidth="1.5" />
    <circle cx="130" cy="130" r="90" stroke="#f2c45a" strokeOpacity="0.14" strokeWidth="1.4" />
    <circle cx="130" cy="130" r="58" stroke="#f2c45a" strokeOpacity="0.14" strokeWidth="1.2" />
    {Array.from({ length: 12 }, (_, idx) => {
      const deg = idx * 30;
      return (
        <path
          key={deg}
          d="M130 22 C140 54 140 84 130 108 C120 84 120 54 130 22 Z"
          stroke="#f2c45a"
          strokeOpacity="0.13"
          strokeWidth="1.3"
          transform={`rotate(${deg} 130 130)`}
        />
      );
    })}
  </svg>
);

const PalaceSceneIllustration: React.FC = () => (
  <svg
    className="welcome-palace-scene"
    viewBox="0 0 560 440"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <defs>
      <radialGradient id="palaceSunGlow" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stopColor="#ffe59a" stopOpacity="0.96" />
        <stop offset="42%" stopColor="#e59238" stopOpacity="0.62" />
        <stop offset="78%" stopColor="#432f42" stopOpacity="0.48" />
        <stop offset="100%" stopColor="#07162e" stopOpacity="0.96" />
      </radialGradient>
      <linearGradient id="archGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffe39c" />
        <stop offset="50%" stopColor="#e6a937" />
        <stop offset="100%" stopColor="#b27319" />
      </linearGradient>
      <radialGradient id="floorStarGlow" cx="50%" cy="35%" r="55%">
        <stop offset="0%" stopColor="#ffd779" stopOpacity="0.6" />
        <stop offset="60%" stopColor="#8a5a19" stopOpacity="0.25" />
        <stop offset="100%" stopColor="#081730" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="redPawn" x1="30%" y1="10%" x2="70%" y2="95%">
        <stop offset="0%" stopColor="#ff7262" />
        <stop offset="48%" stopColor="#d12929" />
        <stop offset="100%" stopColor="#770f15" />
      </linearGradient>
      <linearGradient id="yellowPawn" x1="30%" y1="10%" x2="70%" y2="95%">
        <stop offset="0%" stopColor="#ffe68a" />
        <stop offset="48%" stopColor="#e5a01e" />
        <stop offset="100%" stopColor="#8b5206" />
      </linearGradient>
      <linearGradient id="greenPawn" x1="30%" y1="10%" x2="70%" y2="95%">
        <stop offset="0%" stopColor="#6ce39f" />
        <stop offset="48%" stopColor="#12884f" />
        <stop offset="100%" stopColor="#074427" />
      </linearGradient>
      <linearGradient id="bluePawn" x1="30%" y1="10%" x2="70%" y2="95%">
        <stop offset="0%" stopColor="#80bbff" />
        <stop offset="48%" stopColor="#1e64d2" />
        <stop offset="100%" stopColor="#0b2d6f" />
      </linearGradient>
      <linearGradient id="ivoryDie" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fff9ec" />
        <stop offset="65%" stopColor="#efe0be" />
        <stop offset="100%" stopColor="#c9b082" />
      </linearGradient>
      <clipPath id="jharokhaWindowClip">
        <path d="M90 340 V190 C90 156 122 146 146 126 C172 104 186 72 224 62 C252 54 268 42 280 28 C292 42 308 54 336 62 C374 72 388 104 414 126 C438 146 470 156 470 190 V340 Z" />
      </clipPath>
    </defs>

    {/* Arch Backdrop Sky & Glowing Mughal Palace */}
    <g clipPath="url(#jharokhaWindowClip)">
      <rect x="80" y="20" width="400" height="325" fill="url(#palaceSunGlow)" />
      {/* Distant haze silhouettes */}
      <path
        d="M95 270 V188 H115 L122 162 L129 188 H148 V270 Z M412 270 V188 H431 L438 162 L445 188 H465 V270 Z"
        fill="#1e243e"
        fillOpacity="0.65"
      />
      {/* Central Palace Dome & Chambers */}
      <path
        d="M150 278 V206 H178 V184 C178 164 198 158 206 142 C214 158 232 164 232 184 V196 H244 C244 154 260 132 280 112 C300 132 316 154 316 196 H328 V184 C328 164 346 158 354 142 C362 158 382 164 382 184 V206 H410 V278 Z"
        fill="#24273e"
      />
      <rect x="278" y="96" width="4" height="18" fill="#f5c65c" />
      <circle cx="280" cy="95" r="3" fill="#ffdf8e" />
      {/* Glowing Palace Gate Portal */}
      <path d="M258 278 V232 C258 214 269 204 280 196 C291 204 302 214 302 232 V278 Z" fill="#ffcf74" />
      <path d="M266 278 V238 C266 226 273 218 280 212 C287 218 294 226 294 238 V278 Z" fill="#fff3ca" />
      {/* Warm palace terrace reflection */}
      <path d="M90 276 L280 258 L470 276 V340 H90 Z" fill="#16223c" />
      <ellipse cx="280" cy="306" rx="185" ry="52" fill="url(#floorStarGlow)" />
    </g>

    {/* Scalloped Palace Arch Frame */}
    <path
      d="M74 344 V188 C74 146 112 136 138 114 C166 90 182 54 224 44 C252 37 268 24 280 10 C292 24 308 37 336 44 C378 54 394 90 422 114 C448 136 486 146 486 188 V344"
      stroke="url(#archGoldRim)"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M90 340 V190 C90 156 122 146 146 126 C172 104 186 72 224 62 C252 54 268 42 280 28 C292 42 308 54 336 62 C374 72 388 104 414 126 C438 146 470 156 470 190 V340"
      stroke="#f9d884"
      strokeOpacity="0.65"
      strokeWidth="2.2"
    />

    {/* Illuminated Floor Star & Lotus Pedestal */}
    <ellipse cx="280" cy="370" rx="220" ry="48" fill="url(#floorStarGlow)" />
    <ellipse cx="280" cy="370" rx="196" ry="40" stroke="#f2c45a" strokeOpacity="0.6" strokeWidth="2" />
    <ellipse cx="280" cy="370" rx="140" ry="28" stroke="#f7dc92" strokeOpacity="0.45" strokeWidth="1.5" />
    <path
      d="M280 330 L306 355 L354 352 L320 370 L354 388 L306 385 L280 410 L254 385 L206 388 L240 370 L206 352 L254 355 Z"
      fill="#d79628"
      fillOpacity="0.28"
      stroke="#f7d478"
      strokeWidth="1.4"
    />

    {/* Yellow Pawn (back left) */}
    <g transform="translate(216 232)">
      <ellipse cx="0" cy="108" rx="34" ry="10" fill="#040b18" fillOpacity="0.62" />
      <path d="M-28 104 C-26 68 -14 38 -8 24 H8 C14 38 26 68 28 104 Z" fill="url(#yellowPawn)" stroke="#ffd978" strokeWidth="1.8" />
      <circle cx="0" cy="8" r="20" fill="url(#yellowPawn)" stroke="#ffe398" strokeWidth="1.8" />
      <path d="M-12 22 C-4 26 4 26 12 22" stroke="#ffe59f" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 54 C-6 64 -5 72 0 76 C5 72 6 64 0 54 Z M-11 66 C-5 66 -2 71 0 76 C-6 76 -11 72 -11 66 Z M11 66 C5 66 2 71 0 76 C6 76 11 72 11 66 Z" fill="#fff0bb" />
    </g>

    {/* Green Pawn (back right) */}
    <g transform="translate(342 246)">
      <ellipse cx="0" cy="102" rx="32" ry="9" fill="#040b18" fillOpacity="0.62" />
      <path d="M-26 98 C-24 66 -13 38 -8 24 H8 C13 38 24 66 26 98 Z" fill="url(#greenPawn)" stroke="#7ce9a6" strokeWidth="1.6" />
      <circle cx="0" cy="8" r="19" fill="url(#greenPawn)" stroke="#92f1b7" strokeWidth="1.6" />
      <path d="M-11 22 C-4 25 4 25 11 22" stroke="#f2c45a" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M0 50 C-6 60 -5 68 0 72 C5 68 6 60 0 50 Z M-10 62 C-4 62 -2 67 0 72 C-5 72 -10 68 -10 62 Z M10 62 C4 62 2 67 0 72 C5 72 10 68 10 62 Z" fill="#ffe79f" />
    </g>

    {/* Crimson Red Pawn (front left) */}
    <g transform="translate(164 266)">
      <ellipse cx="0" cy="116" rx="40" ry="11" fill="#040b18" fillOpacity="0.72" />
      <path d="M-34 112 C-31 74 -17 42 -10 26 H10 C17 42 31 74 34 112 Z" fill="url(#redPawn)" stroke="#f6c762" strokeWidth="2.2" />
      <circle cx="0" cy="6" r="24" fill="url(#redPawn)" stroke="#ff9583" strokeWidth="1.8" />
      <ellipse cx="-8" cy="-2" rx="7" ry="4" fill="#ffb8ac" fillOpacity="0.45" transform="rotate(-24 -8 -2)" />
      <path d="M-15 24 C-6 29 6 29 15 24" stroke="#f4c459" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M0 58 C-7 70 -6 79 0 84 C6 79 7 70 0 58 Z M-13 71 C-6 71 -2 77 0 84 C-7 84 -13 79 -13 71 Z M13 71 C6 71 2 77 0 84 C7 84 13 79 13 71 Z" fill="#f7cb63" />
    </g>

    {/* Royal Blue Pawn (front right) */}
    <g transform="translate(402 276)">
      <ellipse cx="0" cy="108" rx="37" ry="10" fill="#040b18" fillOpacity="0.72" />
      <path d="M-31 104 C-28 68 -16 38 -9 24 H9 C16 38 28 68 31 104 Z" fill="url(#bluePawn)" stroke="#f4c459" strokeWidth="2" />
      <circle cx="0" cy="6" r="22" fill="url(#bluePawn)" stroke="#92c8ff" strokeWidth="1.6" />
      <ellipse cx="-7" cy="-1" rx="6" ry="3.5" fill="#c7e4ff" fillOpacity="0.45" transform="rotate(-24 -7 -1)" />
      <path d="M-13 22 C-5 27 5 27 13 22" stroke="#f4c459" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M0 54 C-6 65 -5 74 0 78 C5 74 6 65 0 54 Z M-12 67 C-5 67 -2 72 0 78 C-6 78 -12 73 -12 67 Z M12 67 C5 67 2 72 0 78 C6 78 12 73 12 67 Z" fill="#f7cb63" />
    </g>

    {/* Carved Ivory 3D Die (front center) */}
    <g transform="translate(278 360) rotate(-14)">
      <ellipse cx="4" cy="40" rx="36" ry="11" fill="#030812" fillOpacity="0.72" />
      {/* Left face */}
      <path d="M-34 -12 L0 6 V42 L-34 22 Z" fill="#d9c095" stroke="#b39362" strokeWidth="1.2" />
      {/* Right face */}
      <path d="M34 -12 L0 6 V42 L34 22 Z" fill="#c3a472" stroke="#997948" strokeWidth="1.2" />
      {/* Top face */}
      <path d="M0 -30 L34 -12 L0 6 L-34 -12 Z" fill="url(#ivoryDie)" stroke="#fff7df" strokeWidth="1.4" />
      {/* Top 4 pips */}
      <circle cx="-12" cy="-12" r="3.4" fill="#231a12" />
      <circle cx="12" cy="-12" r="3.4" fill="#231a12" />
      <circle cx="0" cy="-19" r="3.4" fill="#231a12" />
      <circle cx="0" cy="-5" r="3.4" fill="#231a12" />
      {/* Left 3 pips */}
      <circle cx="-23" cy="2" r="3" fill="#231a12" />
      <circle cx="-17" cy="14" r="3" fill="#231a12" />
      <circle cx="-11" cy="26" r="3" fill="#231a12" />
      {/* Right 2 pips */}
      <circle cx="13" cy="12" r="3" fill="#231a12" />
      <circle cx="23" cy="21" r="3" fill="#231a12" />
    </g>
  </svg>
);

const GoogleLogoSvg: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.27v3.12A11.99 11.99 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.26A7.19 7.19 0 0 1 4.9 12c0-.79.14-1.56.38-2.26V6.62H1.27A11.99 11.99 0 0 0 0 12c0 1.93.46 3.76 1.27 5.38l4.01-3.12Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.27 6.62l4.01 3.12C6.23 6.88 8.88 4.77 12 4.77Z"
    />
  </svg>
);

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  loading,
  error,
  cancelled,
  isConfigured,
  onGoogleLogin,
  onContinueGuest,
  onDismissNotice,
}) => {
  const [legalSheet, setLegalSheet] = useState<'privacy' | 'terms' | null>(null);

  return (
    <main className="welcome-palace-root">
      <div className="welcome-bg-decor" aria-hidden="true">
        <SubtleMandalaWatermark className="wm-top" />
        <SubtleMandalaWatermark className="wm-bottom" />
        <CornerLotusFiligree position="tl" />
        <CornerLotusFiligree position="tr" />
        <CornerLotusFiligree position="bl" />
        <CornerLotusFiligree position="br" />
      </div>

      <section className="welcome-stage" aria-label="CHAKRA account entrance">
        {/* Left Hero Column — CHAKRA Crest + Sunlit Palace Archway & Court */}
        <div className="welcome-hero-pane">
          <div className="welcome-logo-crest-wrap">
            <img
              className="welcome-logo-crest"
              src="/chakra-logo.png"
              alt="CHAKRA"
              width={661}
              height={568}
            />
          </div>
          <PalaceSceneIllustration />
        </div>

        {/* Right Sign-In Column */}
        <div className="welcome-auth-pane">
          <header className="welcome-auth-header">
            <p className="welcome-kicker">Welcome to</p>
            <h1 className="welcome-brand-wordmark">
              <span className="welcome-star" aria-hidden="true">✦</span>
              <span>CHAKRA</span>
              <span className="welcome-star" aria-hidden="true">✦</span>
            </h1>
            <p className="welcome-subtitle">
              Sign in to save your progress and play across devices
            </p>
          </header>

          {/* 4-Benefit Gold-Framed Feature Bar */}
          <div className="welcome-perks-bar" role="list" aria-label="Account benefits">
            <div className="welcome-perk-item" role="listitem">
              <span className="welcome-perk-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6.5 18.5h11a4 4 0 0 0 .9-7.9A5.5 5.5 0 0 0 7.7 9.1 4.2 4.2 0 0 0 6.5 18.5Z"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                  <path d="M12 15v-5m0 0-2.2 2.2M12 10l2.2 2.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="welcome-perk-label">Save Your Games</span>
            </div>

            <div className="welcome-perk-item" role="listitem">
              <span className="welcome-perk-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <rect x="4" y="13" width="3.5" height="7" rx="1" fill="currentColor" />
                  <rect x="10.25" y="9" width="3.5" height="11" rx="1" fill="currentColor" />
                  <rect x="16.5" y="5" width="3.5" height="15" rx="1" fill="currentColor" />
                </svg>
              </span>
              <span className="welcome-perk-label">Track Your Stats</span>
            </div>

            <div className="welcome-perk-item" role="listitem">
              <span className="welcome-perk-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M7 4h10v4a5 5 0 0 1-10 0V4Zm0 1.5H4.5A1.5 1.5 0 0 0 3 7v1.5A3 3 0 0 0 6 11.5h1.2M17 5.5h2.5A1.5 1.5 0 0 1 21 7v1.5a3 3 0 0 1-3 3h-1.2M12 13v4m-3.5 3h7"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="welcome-perk-label">Global Leaderboard</span>
            </div>

            <div className="welcome-perk-item" role="listitem">
              <span className="welcome-perk-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <circle cx="9" cy="8.5" r="3" stroke="currentColor" strokeWidth="1.9" />
                  <path d="M3.5 18.5a5.5 5.5 0 0 1 11 0" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                  <circle cx="16.5" cy="9.5" r="2.3" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M16 14.5a4.5 4.5 0 0 1 4.5 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </span>
              <span className="welcome-perk-label">Sync &amp; Recovery</span>
            </div>
          </div>

          {(error || cancelled || loading) && (
            <div
              className={`welcome-status-banner ${
                loading ? 'is-loading' : cancelled ? 'is-cancelled' : 'is-error'
              }`}
              role={error ? 'alert' : 'status'}
              aria-live="polite"
            >
              {loading && <span className="welcome-spinner" aria-hidden="true" />}
              <span className="welcome-status-text">
                {loading
                  ? 'Connecting with Google authentication…'
                  : error || 'Google sign-in was cancelled. You can retry anytime or continue as Guest.'}
              </span>
              {!loading && (
                <button
                  type="button"
                  className="welcome-status-dismiss"
                  onClick={onDismissNotice}
                  aria-label="Dismiss notice"
                >
                  ×
                </button>
              )}
            </div>
          )}

          {/* Primary Sign-In CTAs */}
          <div className="welcome-cta-stack">
            <button
              type="button"
              className="welcome-google-btn"
              onClick={onGoogleLogin}
              disabled={loading}
              aria-busy={loading}
            >
              <GoogleLogoSvg />
              <span>{loading ? 'Signing in…' : 'Continue with Google'}</span>
            </button>

            <div className="welcome-divider" aria-hidden="true">
              <span>or</span>
            </div>

            <button
              type="button"
              className="welcome-guest-btn"
              onClick={onContinueGuest}
              disabled={loading}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="8.5" r="3.5" fill="currentColor" />
                <path d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" fill="currentColor" />
              </svg>
              <span>Continue as Guest</span>
            </button>
          </div>

          <p className="welcome-progress-note">
            Guests can play private rooms immediately using temporary local storage. Sign in with Google anytime to link your XP, achievements, and recover matches across devices.
            {!isConfigured && (
              <span className="welcome-config-hint">
                {' '}Google OAuth awaits Supabase environment keys on this host — Guest play is ready now.
              </span>
            )}
          </p>

          <p className="welcome-legal-footer">
            By continuing, you agree to our{' '}
            <button type="button" className="welcome-legal-link" onClick={() => setLegalSheet('terms')}>
              Terms of Service
            </button>{' '}
            and{' '}
            <button type="button" className="welcome-legal-link" onClick={() => setLegalSheet('privacy')}>
              Privacy Policy
            </button>
            .
          </p>
        </div>
      </section>

      <Modal
        isOpen={legalSheet !== null}
        onClose={() => setLegalSheet(null)}
        title={legalSheet === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
        eyebrow="CHAKRA"
        ariaLabel={legalSheet === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
        cardClassName="info-modal-card"
      >
        <div className="rv-entry">
          {legalSheet === 'terms' ? (
            <p className="home-modal-hint">
              CHAKRA is a casual skill-and-dice multiplayer Ludo game with server-authoritative turns, fair-play timers, and optional Google account progression sync. Do not exploit, automate, or disrupt matches for other players.
            </p>
          ) : (
            <p className="home-modal-hint">
              Guest profiles use a local anonymous token to keep your seat, XP, and active match recoverable. Signing in with Google links only your chosen CHAKRA profile name, portrait avatar, XP, achievements, and match history through authenticated server verification.
            </p>
          )}
        </div>
      </Modal>
    </main>
  );
};
