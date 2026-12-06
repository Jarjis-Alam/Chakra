import React, { useId } from 'react';
import { useSeasonalTheme } from './seasonalTheme';

/** Corner crimson-gold lotus corner petal ornament inside Midnight Palace dialog frames. */
const EntryCornerFloralSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} viewBox="0 0 84 84" fill="none" aria-hidden="true">
    <path d="M4 4 C32 4 58 14 74 30 C52 38 26 32 4 4 Z" fill="#F6BA2E" stroke="#101E36" strokeWidth="2" />
    <path d="M8 8 C30 8 50 16 62 27 C46 31 24 25 8 8 Z" fill="#E33E2B" />
    <path d="M4 4 C4 32 14 58 30 74 C38 52 32 26 4 4 Z" fill="#F6BA2E" stroke="#101E36" strokeWidth="2" />
    <path d="M8 8 C8 30 16 50 27 62 C31 46 25 24 8 8 Z" fill="#E33E2B" />
    <path d="M6 6 C30 18 52 38 60 60 C38 52 18 30 6 6 Z" fill="#FFF3D2" stroke="#101E36" strokeWidth="2" />
    <path d="M12 12 C30 22 44 36 50 50 C36 44 22 30 12 12 Z" fill="#E64F38" />
    <circle cx="14" cy="14" r="9" fill="#FAD058" stroke="#101E36" strokeWidth="2" />
  </svg>
);

const MandalaPatternSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} viewBox="0 0 320 320" fill="none" aria-hidden="true">
    <circle cx="160" cy="160" r="144" stroke="#4D80BD" strokeOpacity="0.18" strokeWidth="1.2" strokeDasharray="4 6" />
    <circle cx="160" cy="160" r="106" stroke="#F4C14F" strokeOpacity="0.12" strokeWidth="1" />
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
      <path
        key={deg}
        d="M160 20 C172 56 172 92 160 116 C148 92 148 56 160 20 Z"
        fill="#1D4778"
        fillOpacity="0.28"
        stroke="#5990D2"
        strokeOpacity="0.18"
        strokeWidth="1"
        transform={`rotate(${deg} 160 160)`}
      />
    ))}
  </svg>
);

/** Decorative midnight background inside the Create/Join Palace card: jali mandala + twilight palace domes. */
export const EntryPalaceBackdropSvg: React.FC = () => {
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  return (
    <div className="entry-palace-bg" aria-hidden="true">
      <MandalaPatternSvg className="entry-palace-mandala-bg" />

      <svg className="entry-palace-skyline" viewBox="0 0 540 120" preserveAspectRatio="xMidYMax slice" fill="none">
        <defs>
          <linearGradient id={`entryHorizon-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isWinter ? '#366FA8' : '#9A4834'} stopOpacity="0" />
            <stop offset="62%" stopColor={isWinter ? '#235184' : '#8F4332'} stopOpacity="0.28" />
            <stop offset="100%" stopColor="#09172C" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        <rect width="540" height="120" fill={`url(#entryHorizon-${uid})`} />
        <g fill="#0A1930" opacity="0.92">
          <path d="M12 118 V62 L18 48 L24 62 V118 Z" />
          <path d="M28 118 V76 C28 56 44 46 58 38 C72 46 88 56 88 76 V118 Z" />
          <rect x="55" y="26" width="6" height="14" rx="3" />
          <path d="M96 118 V68 L102 54 L108 68 V118 Z" />
          <path d="M48 116 V92 C48 84 68 84 68 92 V116 Z" fill="#F29E38" fillOpacity="0.24" />
          {isWinter && <path d="M28 76 C28 56 44 46 58 38 C72 46 88 56 88 76 C75 70 65 71 58 75 C49 70 38 71 28 76 Z" fill="#EAF5FF" opacity="0.88" />}
        </g>
        <g fill="#0A1930" opacity="0.92">
          <path d="M432 118 V68 L438 54 L444 68 V118 Z" />
          <path d="M452 118 V76 C452 56 468 46 482 38 C496 46 512 56 512 76 V118 Z" />
          <rect x="479" y="26" width="6" height="14" rx="3" />
          <path d="M516 118 V62 L522 48 L528 62 V118 Z" />
          <path d="M472 116 V92 C472 84 492 84 492 92 V116 Z" fill="#F29E38" fillOpacity="0.26" />
          {isWinter && <path d="M452 76 C452 56 468 46 482 38 C496 46 512 56 512 76 C499 70 489 71 482 75 C473 70 462 71 452 76 Z" fill="#EAF5FF" opacity="0.88" />}
        </g>
        {isWinter && (
          <g fill="#FFFFFF" stroke="#E4F4FF">
            <path d="M18 82 L6 112 H30 Z" fill="#123A4A" stroke="none" />
            <path d="M18 82 L10 100 Q18 103 26 100 Z" fill="#F2F9FF" stroke="none" />
            <path d="M522 82 L510 112 H534 Z" fill="#123A4A" stroke="none" />
            <path d="M522 82 L514 100 Q522 103 530 100 Z" fill="#F2F9FF" stroke="none" />
            <circle cx="144" cy="26" r="1.8" opacity="0.82" stroke="none" />
            <circle cx="386" cy="22" r="2" opacity="0.85" stroke="none" />
            <circle cx="242" cy="18" r="1.5" opacity="0.72" stroke="none" />
            <g transform="translate(178, 42)" strokeWidth="1.2" opacity="0.78"><path d="M0 -5 V5 M-4.3 -2.5 L4.3 2.5 M-4.3 2.5 L4.3 -2.5" /></g>
            <g transform="translate(362, 46)" strokeWidth="1.2" opacity="0.78"><path d="M0 -5 V5 M-4.3 -2.5 L4.3 2.5 M-4.3 2.5 L4.3 -2.5" /></g>
          </g>
        )}
        <path d="M0 98 Q140 80 270 98 T540 94 V120 H0 Z" fill="#071326" />
        {isWinter && <path d="M0 98 Q140 80 270 98 T540 94 L540 100 T270 104 Q140 86 0 104 Z" fill="#CFE7FB" opacity="0.52" />}
      </svg>

      <EntryCornerFloralSvg className="entry-corner-floral ecf-tl" />
      <EntryCornerFloralSvg className="entry-corner-floral ecf-bl" />
      <EntryCornerFloralSvg className="entry-corner-floral ecf-br" />
    </div>
  );
};

/**
 * Midnight Palace menu background: twin upper lotus mandalas, golden center
 * Taj/palace skyline silhouette with glowing waves, bottom lotus gem, and 3 corner florals.
 */
export const PalaceMenuBackdropSvg: React.FC = () => {
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  return (
    <div className="entry-palace-bg palace-menu-bg" aria-hidden="true">
      <MandalaPatternSvg className="palace-menu-mandala pmm-left" />
      <MandalaPatternSvg className="palace-menu-mandala pmm-right" />
      <MandalaPatternSvg className="palace-menu-mandala pmm-bottom" />

      <svg className="palace-menu-skyline" viewBox="0 0 540 124" preserveAspectRatio="xMidYMax slice" fill="none">
        <defs>
          <linearGradient id={`menuPalaceGlow-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#071426" stopOpacity="0" />
            <stop offset="55%" stopColor={isWinter ? '#194578' : '#0C2140'} stopOpacity="0.55" />
            <stop offset="100%" stopColor="#051020" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient id={`menuGoldPalace-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isWinter ? '#E8F5FF' : '#FFE17D'} />
            <stop offset="55%" stopColor={isWinter ? '#A4D4FA' : '#F2B43B'} />
            <stop offset="100%" stopColor={isWinter ? '#4C8AC9' : '#BD7816'} />
          </linearGradient>
        </defs>
        <rect width="540" height="124" fill={`url(#menuPalaceGlow-${uid})`} />

        {/* Center glowing golden palace dome skyline */}
        <g fill={`url(#menuGoldPalace-${uid})`} opacity="0.92">
          {/* Far outer minarets */}
          <path d="M188 98 V58 L192 48 L196 58 V98 Z" />
          <path d="M344 98 V58 L348 48 L352 58 V98 Z" />
          {/* Mid chhatri domes */}
          <path d="M204 98 V74 C204 64 214 58 220 53 C226 58 236 64 236 74 V98 Z" />
          <rect x="219" y="47" width="2" height="7" />
          <path d="M304 98 V74 C304 64 314 58 320 53 C326 58 336 64 336 74 V98 Z" />
          <rect x="319" y="47" width="2" height="7" />
          {/* Grand central Taj-style onion dome & plinth */}
          <path d="M238 98 V66 C238 48 256 36 270 25 C284 36 302 48 302 66 V98 Z" />
          <path d="M269 12 L271 25 H269 Z" />
          <circle cx="270" cy="18" r="2.2" />
          {/* Inner arched gateway shadow */}
          <path d="M261 98 V78 C261 71 279 71 279 78 V98 Z" fill="#09182E" opacity="0.82" />
          <path d="M214 98 V83 C214 78 226 78 226 83 V98 Z" fill="#09182E" opacity="0.7" />
          <path d="M314 98 V83 C314 78 326 78 326 83 V98 Z" fill="#09182E" opacity="0.7" />
        </g>

        {/* Fine golden wave horizons */}
        <path d="M10 92 Q135 112 270 96 T530 94" stroke={isWinter ? '#B8E0FF' : '#EAB84E'} strokeOpacity="0.54" strokeWidth="1.3" fill="none" />
        <path d="M18 106 Q165 86 270 104 T522 100" stroke={isWinter ? '#89C8FB' : '#F4C764'} strokeOpacity="0.38" strokeWidth="1" fill="none" />
        {isWinter && (
          <g fill="#FFFFFF" stroke="#E4F4FF">
            <path d="M238 66 C238 48 256 36 270 25 C284 36 302 48 302 66 C290 60 280 61 270 65 C258 60 248 61 238 66 Z" fill="#F2F9FF" opacity="0.88" stroke="none" />
            <path d="M30 88 L16 116 H44 Z" fill="#123A4A" stroke="none" />
            <path d="M30 88 L21 104 Q30 107 39 104 Z" fill="#F2F9FF" stroke="none" />
            <path d="M510 88 L496 116 H524 Z" fill="#123A4A" stroke="none" />
            <path d="M510 88 L501 104 Q510 107 519 104 Z" fill="#F2F9FF" stroke="none" />
            <g transform="translate(132, 46)" strokeWidth="1.3" opacity="0.82"><path d="M0 -6 V6 M-5.2 -3 L5.2 3 M-5.2 3 L5.2 -3" /></g>
            <g transform="translate(408, 46)" strokeWidth="1.3" opacity="0.82"><path d="M0 -6 V6 M-5.2 -3 L5.2 3 M-5.2 3 L5.2 -3" /></g>
          </g>
        )}
        <path d="M0 100 Q135 84 270 100 T540 97 V124 H0 Z" fill="#061224" opacity="0.78" />
        {isWinter && <path d="M0 100 Q135 84 270 100 T540 97 L540 104 T270 107 Q135 90 0 106 Z" fill="#CBE7FE" opacity="0.45" />}
      </svg>

      {/* Bottom center lotus crest jewel */}
      <svg className="palace-menu-bottom-lotus" viewBox="0 0 40 24" fill="none">
        <path d="M11 20 C6 15 3 12 5 9 C9 8 13 12 16 19 Z" fill="#F2B83B" stroke="#081629" strokeWidth="1" />
        <path d="M29 20 C34 15 37 12 35 9 C31 8 27 12 24 19 Z" fill="#F2B83B" stroke="#081629" strokeWidth="1" />
        <path d="M20 2 C14 9 14 16 20 22 C26 16 26 9 20 2 Z" fill="#E33E2B" stroke="#FFE8A6" strokeWidth="1.2" />
        <path d="M20 7 C18 11 18 15 20 19 C22 15 22 11 20 7 Z" fill="#FAD058" />
      </svg>

      <EntryCornerFloralSvg className="entry-corner-floral ecf-tl" />
      <EntryCornerFloralSvg className="entry-corner-floral ecf-bl" />
      <EntryCornerFloralSvg className="entry-corner-floral ecf-br" />
    </div>
  );
};

/** Blooming 5-petal crimson-gold side lotus flanking the title cartouche. */
const EntrySideLotusSvg: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <svg
    className={`entry-title-lotus entry-title-lotus-${side}`}
    viewBox="0 0 42 42"
    fill="none"
    aria-hidden="true"
  >
    <path d="M6 21 C15 11 26 11 33 21 C26 31 15 31 6 21 Z" fill="#E33E2B" stroke="#FFE599" strokeWidth="1.4" />
    <path d="M12 21 C18 16 24 16 29 21 C24 26 18 26 12 21 Z" fill="#FAD058" />
    <path d="M16 14 C18 6 26 4 32 7 C29 12 24 16 16 14 Z" fill="#F05B38" stroke="#FFE599" strokeWidth="1.2" />
    <path d="M16 28 C18 36 26 38 32 35 C29 30 24 26 16 28 Z" fill="#F05B38" stroke="#FFE599" strokeWidth="1.2" />
    <circle cx="34" cy="21" r="3" fill="#FAD058" stroke="#081629" strokeWidth="1.1" />
  </svg>
);

/** Scalloped Crimson Mughal Title Cartouche framed with flanking lotus blossoms. */
export const EntryTitleCartouche: React.FC<{ title: string }> = ({ title }) => {
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  return (
    <div className="entry-title-cartouche-wrap">
      <EntrySideLotusSvg side="left" />
      <div className="entry-title-cartouche">
        <svg className="entry-title-cartouche-svg" viewBox="0 0 280 58" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`plaqueGrad-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isWinter ? '#8E2032' : '#9D1622'} />
              <stop offset="55%" stopColor={isWinter ? '#6E1324' : '#770B14'} />
              <stop offset="100%" stopColor={isWinter ? '#4C0A18' : '#56060D'} />
            </linearGradient>
            <linearGradient id={`plaqueGold-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={isWinter ? '#C5E4FF' : '#E4A939'} />
              <stop offset="50%" stopColor="#FFE99E" />
              <stop offset="100%" stopColor={isWinter ? '#C5E4FF' : '#E4A939'} />
            </linearGradient>
          </defs>
          <path
            d="M22 6 H258 C262 16 270 20 276 22 V36 C270 38 262 42 258 52 H22 C18 42 10 38 4 36 V22 C10 20 18 16 22 6 Z"
            fill={`url(#plaqueGrad-${uid})`}
            stroke={`url(#plaqueGold-${uid})`}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path
            d="M25 11 H255 C258 19 264 23 270 25 V33 C264 35 258 39 255 47 H25 C22 39 16 35 10 33 V25 C16 23 22 19 25 11 Z"
            stroke={isWinter ? '#C2E3FF' : '#FFD977'}
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          {isWinter && (
            <g>
              <path d="M24 7 C42 2 62 3 80 7 C62 8 42 8 24 7 Z" fill="#F2F9FF" stroke="#8ABBE6" strokeWidth="0.9" />
              <path d="M200 7 C218 3 238 2 256 7 C238 8 218 8 200 7 Z" fill="#F2F9FF" stroke="#8ABBE6" strokeWidth="0.9" />
            </g>
          )}
        </svg>
        <h2 className="entry-palace-title">{title}</h2>
      </div>
      <EntrySideLotusSvg side="right" />
    </div>
  );
};

/** Scalloped crimson & gold Mughal octagon medallion holding a menu row icon. */
export const PalaceMedallionBadge: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <span className="palace-medallion" aria-hidden="true">
      <svg className="palace-medallion-bg" viewBox="0 0 56 56" fill="none">
        <defs>
          <linearGradient id={`medBg-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8E1621" />
            <stop offset="100%" stopColor="#56060D" />
          </linearGradient>
        </defs>
        <path
          d="M28 3 L34.5 9.5 L43.5 9.5 L46.5 18.5 L53 28 L46.5 37.5 L43.5 46.5 L34.5 46.5 L28 53 L21.5 46.5 L12.5 46.5 L9.5 37.5 L3 28 L9.5 18.5 L12.5 9.5 L21.5 9.5 Z"
          fill={`url(#medBg-${uid})`}
          stroke="#F4C14F"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="28" cy="28" r="17.5" stroke="#FFE196" strokeOpacity="0.34" strokeWidth="1" />
      </svg>
      <span className="palace-medallion-icon">{children}</span>
    </span>
  );
};

export const PalaceSpeakerIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M11 5 6 9H3v6h3l5 4V5Z" />
    <path d="M15.2 8.8a4.8 4.8 0 0 1 0 6.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M18 6a8.6 8.6 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const PalaceMusicIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M9 17.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm9-2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
    <path d="M10.5 14V6l8-1.8V12.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PalaceVolumeIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M11 5 6 9H3v6h3l5 4V5Z" />
    <path d="M15 9v6M18.5 7v10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const PalacePawnIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="6.8" r="3.4" />
    <path d="M9 10.6h6l-1.2 4.6 2.8 3.6c.4.5.1 1.2-.6 1.2H8c-.7 0-1-.7-.6-1.2l2.8-3.6L9 10.6Z" />
  </svg>
);

export const PalaceHapticIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="7.5" y="4" width="9" height="16" rx="1.8" />
    <path d="M4.2 8.2v7.6M19.8 8.2v7.6M2 10.5v3M22 10.5v3" />
  </svg>
);

export const PalaceSparklesIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M10.5 3.5 12.2 8.8 17.5 10.5 12.2 12.2 10.5 17.5 8.8 12.2 3.5 10.5 8.8 8.8 10.5 3.5Z" />
    <path d="M18.5 14 19.4 16.6 22 17.5 19.4 18.4 18.5 21 17.6 18.4 15 17.5 17.6 16.6 18.5 14Z" />
  </svg>
);

export const PalaceQrIcon: React.FC = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1" />
    <rect x="14" y="3.5" width="6.5" height="6.5" rx="1" />
    <rect x="3.5" y="14" width="6.5" height="6.5" rx="1" />
    <path d="M14 14h2.5v2.5H14zM18.5 14h2v4.5h-2M14 20.5h4.5" />
  </svg>
);

export const PalaceTrophyIcon: React.FC = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="currentColor" fillOpacity="0.2" />
    <path d="M7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3M12 14v5M8.5 20h7" />
  </svg>
);

/** Ornate half-mandala watermark nestled inside the right edge of the text input box. */
export const EntryInputMandalaSvg: React.FC = () => (
  <svg className="entry-input-mandala" viewBox="0 0 72 72" fill="none" aria-hidden="true">
    <circle cx="36" cy="36" r="32" stroke="#F4C14F" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 3" />
    <circle cx="36" cy="36" r="22" stroke="#F4C14F" strokeOpacity="0.34" strokeWidth="1" />
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
      <path
        key={deg}
        d="M36 6 C40 15 40 22 36 27 C32 22 32 15 36 6 Z"
        fill="#F4C14F"
        fillOpacity="0.14"
        stroke="#F4C14F"
        strokeOpacity="0.36"
        strokeWidth="0.9"
        transform={`rotate(${deg} 36 36)`}
      />
    ))}
  </svg>
);

/** Center lotus + hairline divider sitting above footers/actions. */
export const EntryDividerLotusSvg: React.FC = () => (
  <div className="entry-lotus-divider" aria-hidden="true">
    <span className="entry-divider-line" />
    <span className="entry-divider-diamond">◆</span>
    <svg width="42" height="22" viewBox="0 0 64 34" fill="none">
      <path d="M16 30 C8 22 3 19 5 14 C12 13 18 18 22 28 Z" fill="#F2B83B" stroke="#081629" strokeWidth="1.2" />
      <path d="M48 30 C56 22 61 19 59 14 C52 13 46 18 42 28 Z" fill="#F2B83B" stroke="#081629" strokeWidth="1.2" />
      <path d="M24 29 C14 19 13 10 18 6 C25 9 30 18 29 28 Z" fill="#EE5A38" stroke="#FFE599" strokeWidth="1.2" />
      <path d="M40 29 C50 19 51 10 46 6 C39 9 34 18 35 28 Z" fill="#EE5A38" stroke="#FFE599" strokeWidth="1.2" />
      <path d="M32 2 C24 12 24 23 32 31 C40 23 40 12 32 2 Z" fill="#E33E2B" stroke="#FFE8A6" strokeWidth="1.4" />
      <path d="M32 8 C29 14 29 21 32 27 C35 21 35 14 32 8 Z" fill="#FAD058" opacity="0.88" />
    </svg>
    <span className="entry-divider-diamond">◆</span>
    <span className="entry-divider-line" />
  </div>
);

export const EntryUserIconSvg: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="8" r="4.2" />
    <path d="M4 20.5c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5v.5H4v-.5Z" />
  </svg>
);

export const EntryKeyIconSvg: React.FC = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="7.5" cy="14.5" r="4.2" />
    <path d="M10.8 11.2 20 2l2 2-2.5 2.5 1.8 1.8-2 2-1.8-1.8" />
  </svg>
);

export const EntryDoubleDiceSvg: React.FC = () => (
  <svg width="24" height="22" viewBox="0 0 28 24" fill="none" aria-hidden="true">
    <g transform="translate(1, 2) rotate(-14 9 9)">
      <rect x="1" y="1" width="14" height="14" rx="3" fill="#182B47" stroke="#081426" strokeWidth="1.5" />
      <circle cx="5" cy="5" r="1.4" fill="#FFF7DF" />
      <circle cx="11" cy="5" r="1.4" fill="#FFF7DF" />
      <circle cx="8" cy="8" r="1.4" fill="#FFF7DF" />
      <circle cx="5" cy="11" r="1.4" fill="#FFF7DF" />
      <circle cx="11" cy="11" r="1.4" fill="#FFF7DF" />
    </g>
    <g transform="translate(11, 7)">
      <rect x="1" y="1" width="14" height="14" rx="3" fill="#233A5E" stroke="#081426" strokeWidth="1.5" />
      <circle cx="5" cy="5" r="1.4" fill="#FFF7DF" />
      <circle cx="11" cy="11" r="1.4" fill="#FFF7DF" />
      <circle cx="8" cy="8" r="1.4" fill="#FFF7DF" />
    </g>
  </svg>
);
