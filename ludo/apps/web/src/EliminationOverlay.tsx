import React from 'react';
import type { CaptureTag } from '@ludo/game-engine';
import { VictoryMughalPawnSvg } from './VictoryArtwork';
import { useSeasonalTheme } from './seasonalTheme';

export interface EliminationEvent {
  id: number;
  attackerColor: string;
  victimColor: string;
  victimName?: string;
  captureTag?: CaptureTag;
}

interface EliminationOverlayProps {
  event: EliminationEvent;
  reducedMotion?: boolean;
}

type SeatKey = 'red' | 'green' | 'yellow' | 'blue';

const SEAT_LABELS: Record<SeatKey, string> = {
  red: 'Red',
  green: 'Green',
  yellow: 'Yellow',
  blue: 'Blue',
};

const normalizeSeatColor = (color: string): SeatKey =>
  color === 'green' || color === 'yellow' || color === 'blue' ? color : 'red';

/** Top 5-petal Mughal lotus OR Revenge crossed-blades OR Leader Bounty crown atop the cartouche. */
const ElimBannerLotusSvg: React.FC<{ captureTag?: CaptureTag }> = ({ captureTag }) => {
  if (captureTag === 'revenge') {
    return (
      <svg className="elim-banner-lotus elim-crest-revenge" viewBox="0 0 88 48" fill="none" aria-hidden="true">
        <path d="M20 40 L58 8 L64 13 L26 44 Z" fill="#FFE8EE" stroke="#881337" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M68 40 L30 8 L24 13 L62 44 Z" fill="#FFE8EE" stroke="#881337" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M18 35 L28 43 M70 35 L60 43" stroke="#FB7185" strokeWidth="3" strokeLinecap="round" />
        <path d="M44 16 L51 24 L44 32 L37 24 Z" fill="#F43F5E" stroke="#FFE4E6" strokeWidth="1.5" />
      </svg>
    );
  }
  if (captureTag === 'bounty') {
    return (
      <svg className="elim-banner-lotus elim-crest-bounty" viewBox="0 0 88 48" fill="none" aria-hidden="true">
        <path
          d="M16 38 L12 16 L30 26 L44 8 L58 26 L76 16 L72 38 Z"
          fill="#FFD859"
          stroke="#451A03"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <rect x="18" y="38" width="52" height="6" rx="2.5" fill="#F59E0B" stroke="#451A03" strokeWidth="1.4" />
        <circle cx="44" cy="24" r="4.2" fill="#38BDF8" stroke="#FFFBEB" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg className="elim-banner-lotus" viewBox="0 0 88 46" fill="none" aria-hidden="true">
      <path d="M22 40 C10 29 4 24 7 18 C16 17 25 24 29 38 Z" fill="#F2B83B" stroke="#081629" strokeWidth="1.5" />
      <path d="M66 40 C78 29 84 24 81 18 C72 17 63 24 59 38 Z" fill="#F2B83B" stroke="#081629" strokeWidth="1.5" />
      <path d="M32 39 C20 25 18 13 25 8 C34 12 40 24 39 38 Z" fill="#EE5A38" stroke="#FFE599" strokeWidth="1.4" />
      <path d="M56 39 C68 25 70 13 63 8 C54 12 48 24 49 38 Z" fill="#EE5A38" stroke="#FFE599" strokeWidth="1.4" />
      <path d="M44 2 C34 15 34 30 44 40 C54 30 54 15 44 2 Z" fill="#E33E2B" stroke="#FFE8A6" strokeWidth="1.7" />
      <path d="M44 10 C39 19 39 28 44 35 C49 28 49 19 44 10 Z" fill="#FAD058" opacity="0.88" />
      <path d="M44 33 L50 39 L44 45 L38 39 Z" fill="#3CC5CC" stroke="#FFE599" strokeWidth="1.3" />
    </svg>
  );
};

/** Mughal plaque backdrop with custom gradient & side gems for standard, Revenge, and Bounty captures. */
const ElimBannerCartoucheSvg: React.FC<{ isWinter?: boolean; captureTag?: CaptureTag }> = ({
  isWinter = false,
  captureTag,
}) => {
  const isRevenge = captureTag === 'revenge';
  const isBounty = captureTag === 'bounty';
  const gTop = isRevenge ? '#9F1239' : isBounty ? '#1E3A5F' : isWinter ? '#8E2032' : '#9D1622';
  const gMid = isRevenge ? '#7E0E2E' : isBounty ? '#112540' : isWinter ? '#6E1324' : '#7A0C16';
  const gBot = isRevenge ? '#4C0519' : isBounty ? '#071426' : isWinter ? '#4C0A18' : '#56060D';
  const rimEdge = isRevenge ? '#FDA4AF' : isBounty ? '#F59E0B' : isWinter ? '#BFE2FF' : '#E4A939';
  const gemColor = isRevenge ? '#F43F5E' : isBounty ? '#FFD34E' : isWinter ? '#66C7E8' : '#32B2C2';
  const uid = isRevenge ? 'rev' : isBounty ? 'bty' : isWinter ? 'win' : 'cls';

  return (
    <svg
      className="elim-banner-svg"
      viewBox="0 0 420 76"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`elimPlaqueGrad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={gTop} />
          <stop offset="52%" stopColor={gMid} />
          <stop offset="100%" stopColor={gBot} />
        </linearGradient>
        <linearGradient id={`elimPlaqueGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={rimEdge} />
          <stop offset="50%" stopColor="#FFF0B8" />
          <stop offset="100%" stopColor={rimEdge} />
        </linearGradient>
      </defs>
      {/* Scalloped bracketed cartouche wings */}
      <path
        d="M40 8 H380 C385 19 396 24 408 26 V50 C396 52 385 57 380 68 H40 C35 57 24 52 12 50 V26 C24 24 35 19 40 8 Z"
        fill={`url(#elimPlaqueGrad-${uid})`}
        stroke={`url(#elimPlaqueGold-${uid})`}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M44 14 H376 C380 22 389 27 400 29 V47 C389 49 380 54 376 62 H44 C40 54 31 49 20 47 V29 C31 27 40 22 44 14 Z"
        stroke={isRevenge ? '#FECDD3' : isBounty ? '#FDE047' : isWinter ? '#BCE1FF' : '#FFD977'}
        strokeOpacity="0.54"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {isWinter && (
        <g>
          <path d="M46 9 C78 3 114 4 148 9 C114 10 78 10 46 9 Z" fill="#F4FAFF" stroke="#8BBAEA" strokeWidth="1" />
          <path d="M272 9 C306 4 342 3 374 9 C342 10 306 10 272 9 Z" fill="#F4FAFF" stroke="#8BBAEA" strokeWidth="1" />
        </g>
      )}
      {/* Left & right wingtip diamonds */}
      <path d="M22 28 L34 38 L22 48 L10 38 Z" fill={gemColor} stroke="#FFE28F" strokeWidth="2.2" />
      <path d="M398 28 L410 38 L398 48 L386 38 Z" fill={gemColor} stroke="#FFE28F" strokeWidth="2.2" />
      <circle cx="44" cy="38" r="2.6" fill="#FFE084" />
      <circle cx="376" cy="38" r="2.6" fill="#FFE084" />
    </svg>
  );
};

/** Curved motion swooshes, golden impact burst, dashed arc trail & home projection beam. */
const ElimTrajectoryArtworkSvg: React.FC<{ victimColor: SeatKey; id: number; isWinter?: boolean }> = ({
  victimColor,
  id,
  isWinter = false,
}) => {
  const beamRgb =
    victimColor === 'green'
      ? '34, 184, 118'
      : victimColor === 'yellow'
        ? '247, 188, 42'
        : victimColor === 'blue'
          ? '54, 134, 232'
          : '234, 72, 58';

  return (
    <svg className="elim-fx-svg" viewBox="0 0 460 320" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`elimBeam-${id}`} x1="34%" y1="64%" x2="80%" y2="20%">
          <stop offset="0%" stopColor={`rgba(${beamRgb}, 0)`} />
          <stop offset="28%" stopColor={`rgba(${beamRgb}, 0.34)`} />
          <stop offset="82%" stopColor={`rgba(${beamRgb}, 0.22)`} />
          <stop offset="100%" stopColor={`rgba(${beamRgb}, 0)`} />
        </linearGradient>
        <linearGradient id={`elimSwoosh-${id}`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="55%" stopColor={isWinter ? '#E8F7FF' : '#FFF7DE'} stopOpacity="0.86" />
          <stop offset="100%" stopColor={isWinter ? '#89D6FF' : '#FFD25A'} stopOpacity="0.96" />
        </linearGradient>
      </defs>

      {/* Diagonal translucent projection cone leading captured pawn back toward Home icon */}
      <polygon
        className="elim-home-beam"
        points="160,186 382,26 420,66 198,208"
        fill={`url(#elimBeam-${id})`}
      />

      {/* Attacker slam motion swoosh curves sweeping up from bottom-left */}
      <path
        className="elim-swoosh-arc"
        d="M44 228 C88 216 128 198 164 176 C134 196 98 212 58 226 Z"
        fill={`url(#elimSwoosh-${id})`}
      />
      <path
        className="elim-swoosh-arc"
        d="M72 220 C116 200 152 174 186 144"
        stroke={isWinter ? '#BFE6FF' : '#FFE8A8'}
        strokeOpacity="0.78"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* Curved dashed knockback arc from attacker impact toward flying victim */}
      <path
        className="elim-dashed-arc"
        d="M168 134 Q226 84 276 100"
        stroke={isWinter ? '#EBF7FF' : '#FFF8E2'}
        strokeOpacity="0.92"
        strokeWidth="3"
        strokeDasharray="8 7"
        strokeLinecap="round"
      />

      {/* Radial comic impact spark ticks OR icy shatter ticks around attacker & victim */}
      <g className="elim-spark-ticks" stroke={isWinter ? '#96DCFF' : '#F8B92D'} strokeWidth="4" strokeLinecap="round">
        <line x1="88" y1="158" x2="104" y2="152" />
        <line x1="84" y1="140" x2="102" y2="142" />
        <line x1="98" y1="126" x2="110" y2="135" />
        <line x1="250" y1="68" x2="262" y2="52" />
        <line x1="234" y1="80" x2="248" y2="75" />
      </g>
    </svg>
  );
};

/**
 * Midnight Palace Capture Celebration: the attacking Mughal pawn slams onto a
 * glowing board tile, launches the victim along a beam toward a glowing Home
 * medallion, and lands the crimson "Pawn Eliminated!" cartouche.
 */
export const EliminationOverlay: React.FC<EliminationOverlayProps> = ({
  event,
  reducedMotion = false,
}) => {
  const { isWinter } = useSeasonalTheme();
  const attackerKey = normalizeSeatColor(event.attackerColor);
  const victimKey = normalizeSeatColor(event.victimColor);
  const victimLabel = SEAT_LABELS[victimKey];
  const tagClass =
    event.captureTag === 'revenge'
      ? 'is-revenge'
      : event.captureTag === 'bounty'
        ? 'is-bounty'
        : '';
  const bannerTitle =
    event.captureTag === 'revenge'
      ? 'Revenge!'
      : event.captureTag === 'bounty'
        ? 'Leader Bounty!'
        : 'Pawn Eliminated!';

  return (
    <div
      className={`elim-overlay ${tagClass} ${reducedMotion ? 'elim-reduced' : ''}`}
      role="status"
      aria-live="assertive"
      aria-label={
        event.victimName
          ? `${event.victimName}'s ${victimLabel} pawn eliminated and sent back to Home`
          : `${victimLabel} pawn has been sent back to Home`
      }
    >
      <div className="elim-vignette" aria-hidden="true" />

      <div className="elim-scene">
        {/* Diagonal beam, swooshes, dashed bounce arc & comic ticks */}
        <ElimTrajectoryArtworkSvg victimColor={victimKey} id={Math.floor(event.id * 1000)} isWinter={isWinter} />

        {/* Tilted glowing board square landing pad under attacker */}
        <div className="elim-impact-tile" aria-hidden="true" />
        <div className="elim-shatter-ring" aria-hidden="true" />

        {/* Jagged gold comic impact starburst OR faceted Arctic crystal shatter */}
        {isWinter ? (
          <svg className="elim-burst is-ice-shatter" viewBox="0 0 140 120" fill="none" aria-hidden="true">
            <path
              d="M70 8 L82 44 L126 30 L96 62 L134 86 L90 88 L98 114 L70 92 L44 114 L50 88 L8 84 L46 60 L16 28 L58 44 Z"
              fill="#7CD4FF"
              stroke="#F2FBFF"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M70 24 L78 48 L108 40 L88 62 L114 78 L84 80 L86 98 L70 82 L54 98 L56 80 L28 76 L54 60 L34 40 L62 48 Z"
              fill="#E8F8FF"
            />
            <path d="M18 14 L26 22 L16 26 Z" fill="#BCE9FF" />
            <path d="M124 14 L116 24 L128 28 Z" fill="#FFFFFF" />
            <path d="M118 106 L108 98 L124 96 Z" fill="#8CD9FF" />
          </svg>
        ) : (
          <svg className="elim-burst" viewBox="0 0 140 120" fill="none" aria-hidden="true">
            <path
              d="M42 74 L24 44 L54 58 L70 16 L84 54 L124 38 L98 70 L132 90 L92 92 L96 112 L68 94 L46 108 Z"
              fill="#FFD44D"
              stroke="#FFF7D8"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M54 74 L44 54 L64 64 L74 36 L82 62 L106 52 L90 74 L110 86 L84 86 L70 96 Z"
              fill="#FFF7D4"
            />
          </svg>
        )}

        {/* Glowing victim Home portal badge at upper right */}
        <div className={`elim-home-portal portal-${victimKey}`} aria-hidden="true">
          <svg viewBox="0 0 40 40" fill="none">
            <circle cx="20" cy="20" r="17" stroke="currentColor" strokeWidth="2.2" strokeOpacity="0.88" />
            <path
              d="M11 19.5 L20 11.5 L29 19.5 V28 C29 28.8 28.3 29.5 27.5 29.5 H22.8 V23 H17.2 V29.5 H12.5 C11.7 29.5 11 28.8 11 28 Z"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Attacking Mughal pawn slamming into the tile */}
        <div className="elim-pawn elim-attacker" aria-hidden="true">
          <VictoryMughalPawnSvg color={attackerKey} uid={`elim-atk-${Math.floor(event.id * 1000)}`} />
        </div>

        {/* Victim Mughal pawn knocked diagonally toward Home portal */}
        <div className="elim-pawn elim-victim" aria-hidden="true">
          <div className="elim-victim-stars" aria-hidden="true">
            <span className="elim-daze-star s1" />
            <span className="elim-daze-star s2" />
            <span className="elim-daze-star s3" />
          </div>
          <VictoryMughalPawnSvg color={victimKey} uid={`elim-vic-${Math.floor(event.id * 1000)}`} />
        </div>

        {/* Mughal lotus-crowned crimson cartouche + gold-rimmed Home subtitle pill */}
        <div className="elim-caption">
          <ElimBannerLotusSvg captureTag={event.captureTag} />
          <div className="elim-banner">
            <ElimBannerCartoucheSvg isWinter={isWinter} captureTag={event.captureTag} />
            <span className="elim-banner-text">{bannerTitle}</span>
          </div>
          <p className="elim-sub">
            {event.captureTag === 'revenge' ? (
              <>
                Settled the score against <span className={`elim-victim-color victim-${victimKey}`}>{event.victimName || victimLabel}</span>!
              </>
            ) : event.captureTag === 'bounty' ? (
              <>
                Knocked down leader <span className={`elim-victim-color victim-${victimKey}`}>{event.victimName || victimLabel}</span>&apos;s furthest pawn!
              </>
            ) : (
              <>
                <span className={`elim-victim-color victim-${victimKey}`}>{victimLabel}</span> pawn has been sent back to Home.
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

export default EliminationOverlay;
