import React from 'react';

/** Corner crimson-gold lotus corner petal ornament inside the Create/Join dialog frame. */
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

/** Decorative midnight background inside the Create/Join Palace card: jali mandala + twilight palace domes. */
export const EntryPalaceBackdropSvg: React.FC = () => (
  <div className="entry-palace-bg" aria-hidden="true">
    {/* Large tonal radial mandala halo centered behind the cartouche */}
    <svg className="entry-palace-mandala-bg" viewBox="0 0 320 320" fill="none">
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

    {/* Warm amber sunset dunes + left & right mosque/palace dome silhouettes */}
    <svg className="entry-palace-skyline" viewBox="0 0 540 120" preserveAspectRatio="xMidYMax slice" fill="none">
      <defs>
        <linearGradient id="entryHorizonGlow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9A4834" stopOpacity="0" />
          <stop offset="62%" stopColor="#8F4332" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#09172C" stopOpacity="0.92" />
        </linearGradient>
      </defs>
      <rect width="540" height="120" fill="url(#entryHorizonGlow)" />
      {/* Left domes & minarets */}
      <g fill="#0A1930" opacity="0.92">
        <path d="M12 118 V62 L18 48 L24 62 V118 Z" />
        <path d="M28 118 V76 C28 56 44 46 58 38 C72 46 88 56 88 76 V118 Z" />
        <rect x="55" y="26" width="6" height="14" rx="3" />
        <path d="M96 118 V68 L102 54 L108 68 V118 Z" />
        <path d="M48 116 V92 C48 84 68 84 68 92 V116 Z" fill="#F29E38" fillOpacity="0.24" />
      </g>
      {/* Right domes & minarets */}
      <g fill="#0A1930" opacity="0.92">
        <path d="M432 118 V68 L438 54 L444 68 V118 Z" />
        <path d="M452 118 V76 C452 56 468 46 482 38 C496 46 512 56 512 76 V118 Z" />
        <rect x="479" y="26" width="6" height="14" rx="3" />
        <path d="M516 118 V62 L522 48 L528 62 V118 Z" />
        <path d="M472 116 V92 C472 84 492 84 492 92 V116 Z" fill="#F29E38" fillOpacity="0.26" />
      </g>
      <path d="M0 98 Q140 80 270 98 T540 94 V120 H0 Z" fill="#071326" />
    </svg>

    {/* Three corner gold-crimson floral flourishes (top-right stays clear for close button) */}
    <EntryCornerFloralSvg className="entry-corner-floral ecf-tl" />
    <EntryCornerFloralSvg className="entry-corner-floral ecf-bl" />
    <EntryCornerFloralSvg className="entry-corner-floral ecf-br" />
  </div>
);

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
export const EntryTitleCartouche: React.FC<{ title: string }> = ({ title }) => (
  <div className="entry-title-cartouche-wrap">
    <EntrySideLotusSvg side="left" />
    <div className="entry-title-cartouche">
      <svg className="entry-title-cartouche-svg" viewBox="0 0 280 58" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="entryPlaqueGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#9D1622" />
            <stop offset="55%" stopColor="#770B14" />
            <stop offset="100%" stopColor="#56060D" />
          </linearGradient>
          <linearGradient id="entryPlaqueGold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E4A939" />
            <stop offset="50%" stopColor="#FFE99E" />
            <stop offset="100%" stopColor="#E4A939" />
          </linearGradient>
        </defs>
        <path
          d="M22 6 H258 C262 16 270 20 276 22 V36 C270 38 262 42 258 52 H22 C18 42 10 38 4 36 V22 C10 20 18 16 22 6 Z"
          fill="url(#entryPlaqueGrad)"
          stroke="url(#entryPlaqueGold)"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M25 11 H255 C258 19 264 23 270 25 V33 C264 35 258 39 255 47 H25 C22 39 16 35 10 33 V25 C16 23 22 19 25 11 Z"
          stroke="#FFD977"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
      </svg>
      <h2 className="entry-palace-title">{title}</h2>
    </div>
    <EntrySideLotusSvg side="right" />
  </div>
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

/** Center lotus + hairline divider sitting above the Create/Join mode switch. */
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
