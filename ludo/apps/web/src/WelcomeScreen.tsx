import React, { useState } from 'react';
import { Modal } from './Modal';
import './welcome-palace.css';

interface WelcomeScreenProps {
  loading: boolean;
  error: string | null;
  cancelled: boolean;
  isConfigured: boolean;
  /** Why Google sign-in is unavailable, when the Supabase values are unusable. */
  configIssue?: string | null;
  onGoogleLogin: () => void;
  onContinueGuest: () => void;
  onDismissNotice: () => void;
}

const INK = '#101d31';
const CREAM = '#f5ebd8';

/**
 * The CHAKRA mark: one geometric eight-spoke wheel, drawn with a single weight.
 * It is the only ornament in the masthead — no stars, no crest artwork.
 */
const ChakraMark: React.FC = () => (
  <svg
    className="welcome-mark"
    viewBox="0 0 32 32"
    width="24"
    height="24"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="16" cy="16" r="12.4" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="16" cy="16" r="2.2" fill="currentColor" />
    {[0, 45, 90, 135].map((angle) => (
      <line
        key={angle}
        x1="16"
        y1="5.4"
        x2="16"
        y2="26.6"
        stroke="currentColor"
        strokeWidth="1"
        transform={`rotate(${angle} 16 16)`}
      />
    ))}
  </svg>
);

type Finial = 'sphere' | 'cone' | 'step' | 'ring';

/**
 * One CHAKRA piece. Every piece shares the same silhouette, outline weight and
 * flat ground shadow; only the finial shape and the lacquer colour change, so
 * players never depend on colour alone.
 */
const StudyPawn: React.FC<{
  x: number;
  y: number;
  scale?: number;
  color: string;
  finial: Finial;
}> = ({ x, y, scale = 1, color, finial }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cx="-6" cy="4" rx="48" ry="7.5" fill="#050b14" opacity="0.55" />
    <rect x="-43" y="-24" width="86" height="24" rx="10" fill={color} stroke={INK} strokeWidth="3.2" />
    <rect x="-32" y="-39" width="64" height="17" rx="7" fill={color} stroke={INK} strokeWidth="3" />
    <path
      d="M-24 -39 C-22 -63 -18 -87 -13 -108 L13 -108 C18 -87 22 -63 24 -39 Z"
      fill={color}
      stroke={INK}
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    <rect x="-17" y="-121" width="34" height="15" rx="6" fill={color} stroke={INK} strokeWidth="3" />
    <rect x="-8" y="-133" width="16" height="13" fill={color} stroke={INK} strokeWidth="2.6" />
    {finial === 'sphere' && (
      <circle cx="0" cy="-152" r="20" fill={color} stroke={INK} strokeWidth="3.2" />
    )}
    {finial === 'cone' && (
      <path
        d="M0 -187 L22 -135 L-22 -135 Z"
        fill={color}
        stroke={INK}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
    )}
    {finial === 'step' && (
      <>
        <rect x="-23" y="-177" width="46" height="21" rx="5" fill={color} stroke={INK} strokeWidth="3" />
        <rect x="-14" y="-156" width="28" height="17" rx="4" fill={color} stroke={INK} strokeWidth="2.6" />
      </>
    )}
    {finial === 'ring' && (
      <>
        <circle cx="0" cy="-152" r="20" fill={color} stroke={INK} strokeWidth="3.2" />
        <circle cx="0" cy="-152" r="7.5" fill={CREAM} stroke={INK} strokeWidth="2.4" />
      </>
    )}
  </g>
);

/**
 * A flat board study, cropped by the right and bottom edges.
 *
 * One readable section of the CHAKRA board: a home yard with its four resting
 * circles, a path running off the frame, four pieces stepping out of the yard
 * and one die on the opposite corner. No gradients, no gloss, no 3D faces.
 */
const ChakraBoardStudy: React.FC = () => (
  <svg
    className="welcome-study"
    viewBox="0 0 620 340"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    {/* Board panel, deliberately running off the frame at right and bottom. */}
    <rect x="0" y="16" width="660" height="340" fill="#f1e4cb" stroke={INK} strokeWidth="2.8" />

    {/* Home yard: four resting circles, cropped by the lower edge. */}
    <rect
      x="0"
      y="176"
      width="160"
      height="180"
      fill="#e0b24a"
      fillOpacity="0.16"
      stroke={INK}
      strokeWidth="2.6"
    />
    {[
      [40, 216],
      [120, 216],
      [40, 286],
      [120, 286],
    ].map(([cx, cy]) => (
      <circle
        key={`${cx}-${cy}`}
        cx={cx}
        cy={cy}
        r="26"
        fill={CREAM}
        stroke={INK}
        strokeWidth="2.2"
      />
    ))}

    {/* Path: one corridor and one row running off the right edge. */}
    <g fill="#f7edd8" stroke={INK} strokeWidth="2.4">
      <rect x="160" y="96" width="80" height="80" />
      <rect x="160" y="176" width="80" height="80" />
      <rect x="160" y="256" width="80" height="80" />
      <rect x="240" y="176" width="80" height="80" fill="#fbf2df" />
      <rect x="320" y="176" width="80" height="80" />
      <rect x="400" y="176" width="80" height="80" fill="#fbf2df" />
      <rect x="480" y="176" width="80" height="80" />
      <rect x="560" y="176" width="80" height="80" fill="#fbf2df" />
    </g>

    <StudyPawn x={126} y={244} scale={0.84} color="#e65b48" finial="sphere" />
    <StudyPawn x={200} y={172} scale={0.78} color="#275da8" finial="cone" />
    <StudyPawn x={360} y={250} scale={0.74} color="#e8b63e" finial="step" />
    <StudyPawn x={520} y={244} scale={0.7} color="#33866a" finial="ring" />

    {/* The die: one flat face with a hard offset shadow, never a 3D cube. */}
    <g transform="translate(420 74) rotate(-9)">
      <rect x="-30" y="-24" width="68" height="68" rx="13" fill="#050b14" opacity="0.5" />
      <rect x="-34" y="-33" width="68" height="68" rx="13" fill={CREAM} stroke={INK} strokeWidth="3.2" />
      <circle cx="-20" cy="-18" r="4.2" fill={INK} />
      <circle cx="4" cy="-18" r="4.2" fill={INK} />
      <circle cx="-8" cy="-3" r="4.2" fill={INK} />
      <circle cx="-20" cy="12" r="4.2" fill={INK} />
      <circle cx="4" cy="12" r="4.2" fill={INK} />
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
  configIssue,
  onGoogleLogin,
  onContinueGuest,
  onDismissNotice,
}) => {
  const [legalSheet, setLegalSheet] = useState<'privacy' | 'terms' | null>(null);

  return (
    <main className="welcome-palace-root">
      <section className="welcome-editorial" aria-label="CHAKRA account entrance">
        {/* Masthead + statement sit high and left; the sign-in panel drops low. */}
        <div className="welcome-intro">
          <header className="welcome-masthead">
            <div className="welcome-brand">
              <span className="welcome-mark-wrap">
                <ChakraMark />
              </span>
              <h1 className="welcome-brand-wordmark">CHAKRA</h1>
            </div>
            <p className="welcome-edition">Multiplayer Ludo · 2–4 players</p>
          </header>

          <h2 className="welcome-statement">
            <span className="welcome-statement-line">Four players.</span>
            <span className="welcome-statement-line welcome-statement-line--accent">
              One board.
            </span>
          </h2>

          <p className="welcome-statement-copy">
            <span>A private table for friends.</span>
            <span>Decided by the dice and the move.</span>
          </p>
        </div>

        {/* Sign-in gets the visual weight: one solid parchment panel. */}
        <aside className="welcome-auth-pane">
          <div className="welcome-panel">
            <p className="welcome-panel-kicker">Your table</p>
            <h2 className="welcome-panel-title">Sign in to play</h2>
            <p className="welcome-panel-copy">
              Keep your XP, achievements and match history across devices. Guests can open a
              private room right away.
            </p>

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

            <dl className="welcome-benefits">
              <div>
                <dt>Saved games</dt>
                <dd>Resume a table on any device</dd>
              </div>
              <div>
                <dt>Stats</dt>
                <dd>XP, wins and captures kept</dd>
              </div>
              <div>
                <dt>Leaderboard</dt>
                <dd>See where you stand</dd>
              </div>
              <div>
                <dt>Recovery</dt>
                <dd>Rejoin a match after a drop</dd>
              </div>
            </dl>

            {!isConfigured && (
              <p className="welcome-config-hint">
                {configIssue ??
                  'Google sign-in awaits Supabase environment keys on this host — Guest play is ready now.'}
              </p>
            )}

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
        </aside>

        {/* Board study and the three facts sit below the fold line. */}
        <div className="welcome-detail">
          <ol className="welcome-facts">
            <li>
              <span className="welcome-fact-no">01</span>
              Private rooms with a six-character code
            </li>
            <li>
              <span className="welcome-fact-no">02</span>
              Server-timed turns, no waiting on idle players
            </li>
            <li>
              <span className="welcome-fact-no">03</span>
              Guest play first; Google sign-in keeps your progress
            </li>
          </ol>

          <ChakraBoardStudy />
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
              CHAKRA is a casual skill-and-dice multiplayer Ludo game with server-authoritative
              turns, fair-play timers, and optional Google account progression sync. Do not exploit,
              automate, or disrupt matches for other players.
            </p>
          ) : (
            <p className="home-modal-hint">
              Guest profiles use a local anonymous token to keep your seat, XP, and active match
              recoverable. Signing in with Google links only your chosen CHAKRA profile name,
              portrait avatar, XP, achievements, and match history through authenticated server
              verification.
            </p>
          )}
        </div>
      </Modal>
    </main>
  );
};
