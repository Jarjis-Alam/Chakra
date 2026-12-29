import React from 'react';
import { useSeasonalTheme } from './seasonalTheme';
import { WinterPawnSnowAccentSvg } from './WinterPrimitives';

type PawnColorKey = 'red' | 'green' | 'yellow' | 'blue' | 'purple' | 'orange' | 'teal' | 'pink';

const PAWN_STOP_MAP: Record<
  PawnColorKey,
  { hi: string; mid: string; deep: string; groove: string; goldHi: string; goldMid: string; goldDeep: string }
> = {
  red: {
    hi: '#F64F3C',
    mid: '#C71C15',
    deep: '#6C0907',
    groove: '#5E0A08',
    goldHi: '#FFF0A0',
    goldMid: '#F4BF37',
    goldDeep: '#A96907',
  },
  green: {
    hi: '#27A56E',
    mid: '#0D6E44',
    deep: '#053620',
    groove: '#043820',
    goldHi: '#FFF0A0',
    goldMid: '#F4BF37',
    goldDeep: '#A96907',
  },
  yellow: {
    hi: '#FFC73B',
    mid: '#DF870F',
    deep: '#8E4604',
    groove: '#6D3202',
    goldHi: '#FFFBD6',
    goldMid: '#FFE26E',
    goldDeep: '#CE9214',
  },
  blue: {
    hi: '#2F82E6',
    mid: '#0E52A4',
    deep: '#05265B',
    groove: '#062960',
    goldHi: '#FFF0A0',
    goldMid: '#F4BF37',
    goldDeep: '#A96907',
  },
  purple: {
    hi: '#B388FF',
    mid: '#7C3AED',
    deep: '#3B0764',
    groove: '#2E1065',
    goldHi: '#FFF0A0',
    goldMid: '#F4BF37',
    goldDeep: '#A96907',
  },
  orange: {
    hi: '#FF9E4A',
    mid: '#E85D04',
    deep: '#7C2D12',
    groove: '#5A1E08',
    goldHi: '#FFF4BA',
    goldMid: '#F5C43D',
    goldDeep: '#B07208',
  },
  teal: {
    hi: '#4CE0F5',
    mid: '#0891B2',
    deep: '#0E4152',
    groove: '#083344',
    goldHi: '#FFF0A0',
    goldMid: '#F4BF37',
    goldDeep: '#A96907',
  },
  pink: {
    hi: '#FF78BD',
    mid: '#DB2777',
    deep: '#6B0F37',
    groove: '#500724',
    goldHi: '#FFF0A0',
    goldMid: '#F4BF37',
    goldDeep: '#A96907',
  },
};

/** Regal 3D gold crown hovering above the VICTORY cartouche and 1st-place hero pawn. */
export const VictoryCrownSvg: React.FC<{ className?: string }> = ({ className = 'victory-crown' }) => (
  <svg viewBox="0 0 96 66" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="vicCrownGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF0A2" />
        <stop offset="45%" stopColor="#F6BE35" />
        <stop offset="100%" stopColor="#B87309" />
      </linearGradient>
    </defs>
    <path
      d="M14 52 L8 22 L30 34 L48 11 L66 34 L88 22 L82 52 Z"
      fill="url(#vicCrownGold)"
      stroke="#5C3204"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <rect x="13" y="49" width="70" height="8" rx="4" fill="#E39D1E" stroke="#5C3204" strokeWidth="2.2" />
    <circle cx="8" cy="20" r="3.6" fill="#FFE68C" stroke="#5C3204" strokeWidth="1.6" />
    <circle cx="48" cy="9" r="4.2" fill="#FFE68C" stroke="#5C3204" strokeWidth="1.6" />
    <circle cx="88" cy="20" r="3.6" fill="#FFE68C" stroke="#5C3204" strokeWidth="1.6" />
    <path d="M48 25 L53 33 L48 41 L43 33 Z" fill="#E33E2B" stroke="#6C120C" strokeWidth="1.3" />
    <circle cx="31" cy="39" r="2.6" fill="#208A61" stroke="#083B26" strokeWidth="1.1" />
    <circle cx="65" cy="39" r="2.6" fill="#208A61" stroke="#083B26" strokeWidth="1.1" />
  </svg>
);

/** Crimson scalloped Mughal cartouche plaque framing the VICTORY! display typography. */
export const VictoryCartoucheBgSvg: React.FC = () => {
  const { isWinter } = useSeasonalTheme();
  return (
  <svg className="victory-plate-bg-svg" viewBox="0 0 360 88" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="vicPlaqueFill" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={isWinter ? '#8E2133' : '#991520'} />
        <stop offset="55%" stopColor={isWinter ? '#6E1324' : '#770C15'} />
        <stop offset="100%" stopColor={isWinter ? '#4B0B19' : '#56060D'} />
      </linearGradient>
      <linearGradient id="vicPlaqueGold" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor={isWinter ? '#C5E4FF' : '#E4A939'} />
        <stop offset="50%" stopColor="#FFE898" />
        <stop offset="100%" stopColor={isWinter ? '#C5E4FF' : '#E4A939'} />
      </linearGradient>
    </defs>
    {/* Scalloped Mughal bracketed cartouche silhouette */}
    <path
      d="M28 10 H332 C336 22 344 26 352 28 V60 C344 62 336 66 332 78 H28 C24 66 16 62 8 60 V28 C16 26 24 22 28 10 Z"
      fill="url(#vicPlaqueFill)"
      stroke="url(#vicPlaqueGold)"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    <path
      d="M32 16 H328 C331 25 338 29 346 31 V57 C338 59 331 63 328 72 H32 C29 63 22 59 14 57 V31 C22 29 29 25 32 16 Z"
      stroke={isWinter ? '#BCE1FF' : '#FFD977'}
      strokeOpacity="0.48"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {isWinter && (
      <g>
        <path d="M24 13 C46 5 76 5 98 11 C78 14 50 14 24 13 Z" fill="#F5FAFF" stroke="#85B6E2" strokeWidth="1.2" />
        <path d="M262 11 C284 5 314 5 336 13 C310 14 282 14 262 11 Z" fill="#F5FAFF" stroke="#85B6E2" strokeWidth="1.2" />
        <g stroke="#E4F4FF" strokeWidth="1.3" strokeLinecap="round" opacity="0.9">
          <g transform="translate(18, 44)"><path d="M0 -7 V7 M-6 -3.5 L6 3.5 M-6 3.5 L6 -3.5" /></g>
          <g transform="translate(342, 44)"><path d="M0 -7 V7 M-6 -3.5 L6 3.5 M-6 3.5 L6 -3.5" /></g>
        </g>
      </g>
    )}
  </svg>
  );
};

/** Carved golden mandala disc resting directly under the hero podium pawns. */
export const VictoryStageFloorSvg: React.FC = () => {
  const { isWinter } = useSeasonalTheme();
  return (
  <svg className="victory-stage-mandala-svg" viewBox="0 0 420 90" fill="none" aria-hidden="true">
    <ellipse cx="210" cy="48" rx="196" ry="34" fill={isWinter ? '#143766' : '#0B1F3A'} fillOpacity={isWinter ? '0.68' : '0.58'} stroke={isWinter ? '#BCE3FF' : '#F4C14F'} strokeOpacity={isWinter ? '0.68' : '0.4'} strokeWidth="1.6" />
    <ellipse cx="210" cy="48" rx="154" ry="25" stroke={isWinter ? '#E8F6FF' : '#F4C14F'} strokeOpacity={isWinter ? '0.48' : '0.34'} strokeWidth="1.2" strokeDasharray="5 5" />
    <ellipse cx="210" cy="48" rx="106" ry="16" stroke={isWinter ? '#89C8FB' : '#6FA2DC'} strokeOpacity={isWinter ? '0.48' : '0.32'} strokeWidth="1.2" />
    {isWinter && (
      <g stroke="#E8F6FF" strokeWidth="1.25" strokeLinecap="round" opacity="0.72">
        <g transform="translate(40, 48)"><path d="M0 -7 V7 M-6 -3.5 L6 3.5 M-6 3.5 L6 -3.5" /></g>
        <g transform="translate(380, 48)"><path d="M0 -7 V7 M-6 -3.5 L6 3.5 M-6 3.5 L6 -3.5" /></g>
      </g>
    )}
  </svg>
  );
};

/** High-detail Mughal gold-inlaid lacquer pawn SVG for the Victory podium hero & runners-up. */
export const VictoryMughalPawnSvg: React.FC<{
  color: string;
  crowned?: boolean;
  uid: string;
}> = ({ color, crowned = false, uid }) => {
  const key: PawnColorKey =
    color in PAWN_STOP_MAP ? (color as PawnColorKey) : 'red';
  const pal = PAWN_STOP_MAP[key];

  return (
    <svg viewBox="0 0 120 176" className="victory-pawn-svg" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={`vpl-${uid}`} cx="38%" cy="28%" r="70%">
          <stop offset="0%" stopColor={pal.hi} />
          <stop offset="52%" stopColor={pal.mid} />
          <stop offset="100%" stopColor={pal.deep} />
        </radialGradient>
        <linearGradient id={`vpg-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={pal.goldDeep} />
          <stop offset="30%" stopColor={pal.goldMid} />
          <stop offset="50%" stopColor={pal.goldHi} />
          <stop offset="72%" stopColor={pal.goldMid} />
          <stop offset="100%" stopColor={pal.goldDeep} />
        </linearGradient>
      </defs>

      {/* Crown atop 1st place hero pawn */}
      {crowned && (
        <g transform="translate(28, 2)">
          <path
            d="M8 29 L4 11 L18 19 L32 4 L46 19 L60 11 L56 29 Z"
            fill={`url(#vpg-${uid})`}
            stroke="#4A2703"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="4" cy="10" r="2.6" fill="#FFE996" stroke="#4A2703" strokeWidth="1.2" />
          <circle cx="32" cy="3" r="3.2" fill="#FFE996" stroke="#4A2703" strokeWidth="1.2" />
          <circle cx="60" cy="10" r="2.6" fill="#FFE996" stroke="#4A2703" strokeWidth="1.2" />
          <circle cx="32" cy="21" r="2.4" fill="#E33E2B" />
        </g>
      )}

      {/* Ground contact shadow */}
      <ellipse cx="60" cy="164" rx="46" ry="8" fill="#040B18" fillOpacity="0.52" />

      {/* Bell skirt body */}
      <g>
        <path
          d="M42 76 C36 92 24 115 15 138 C12 146 12 153 16 157 C30 166 90 166 104 157 C108 153 108 146 105 138 C96 115 84 92 78 76 Z"
          fill={`url(#vpl-${uid})`}
          stroke="#1B0A08"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Chestnut & Gold Chest Lotus Motif */}
        <g transform="translate(60, 120)">
          <path d="M0 -18 C5.5 -11 5 -4 0 0 C-5 -4 -5.5 -11 0 -18 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
          <path d="M2 -0.5 C9 -4.5 13 -11 12 -16 C7 -13 4 -7 2 -0.5 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
          <path d="M-2 -0.5 C-9 -4.5 -13 -11 -12 -16 C-7 -13 -4 -7 -2 -0.5 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
          <path d="M3.5 0.5 C13 -1 19 -4.5 20.5 -9.5 C15 -8.5 9 -4.5 3.5 0.5 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
          <path d="M-3.5 0.5 C-13 -1 -19 -4.5 -20.5 -9.5 C-15 -8.5 -9 -4.5 -3.5 0.5 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
          <path d="M0 2 L3.4 5.4 L0 8.8 L-3.4 5.4 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.8" />
        </g>

        {/* Bottom double-bordered Mughal frieze strip */}
        <path
          d="M15 139 Q60 153 105 139 L106 144 Q60 158 14 144 Z"
          fill={`url(#vpg-${uid})`}
        />
        <path
          d="M13 144 Q60 158 107 144 L106 154 Q60 166 14 154 Z"
          fill={pal.groove}
          fillOpacity="0.72"
        />
        {[-32, -16, 0, 16, 32].map((dx) => {
          const yOff = 152 - (dx * dx) / 210;
          return (
            <g key={dx}>
              <path
                d={`M${60 + dx - 6.5} ${yOff + 3} C${60 + dx - 5.5} ${yOff - 4.5}, ${60 + dx + 5.5} ${yOff - 4.5}, ${60 + dx + 6.5} ${yOff + 3}`}
                stroke={`url(#vpg-${uid})`}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle cx={60 + dx} cy={yOff + 0.8} r="2" fill={`url(#vpg-${uid})`} />
            </g>
          );
        })}
        <path
          d="M14 152 Q60 165 106 152 L104 157 Q60 168 16 157 Z"
          fill={`url(#vpg-${uid})`}
        />

        {/* Vertical left lacquer gloss */}
        <path
          d="M44 82 C37 100 28 122 22 142 L31 144 C36 125 43 103 49 84 Z"
          fill="#FFFFFF"
          fillOpacity="0.22"
        />
      </g>

      {/* Gold Neck Collar */}
      <path
        d="M41 72 Q60 79 79 72 L80 78 Q60 85 40 78 Z"
        fill={`url(#vpg-${uid})`}
        stroke="#1B0A08"
        strokeWidth="2.4"
      />

      {/* Spherical Head */}
      <circle cx="60" cy="48" r="29" fill={`url(#vpl-${uid})`} stroke="#1B0A08" strokeWidth="3.2" />

      {/* Lower Head Beaded Gold Band */}
      <path
        d="M34 62 Q60 72 86 62 L83 68 Q60 78 37 68 Z"
        fill={`url(#vpg-${uid})`}
      />
      {[-18, -9, 0, 9, 18].map((dx) => (
        <circle
          key={dx}
          cx={60 + dx}
          cy={68 - (dx * dx) / 140}
          r="2.4"
          fill={pal.groove}
        />
      ))}

      {/* Head Crown Lotus Motif */}
      <g transform="translate(60, 52) scale(0.84)">
        <path d="M0 -18 C5.5 -11 5 -4 0 0 C-5 -4 -5.5 -11 0 -18 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
        <path d="M2 -0.5 C9 -4.5 13 -11 12 -16 C7 -13 4 -7 2 -0.5 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
        <path d="M-2 -0.5 C-9 -4.5 -13 -11 -12 -16 C-7 -13 -4 -7 -2 -0.5 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
        <path d="M3.5 0.5 C13 -1 19 -4.5 20.5 -9.5 C15 -8.5 9 -4.5 3.5 0.5 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
        <path d="M-3.5 0.5 C-13 -1 -19 -4.5 -20.5 -9.5 C-15 -8.5 -9 -4.5 -3.5 0.5 Z" fill={`url(#vpg-${uid})`} stroke={pal.groove} strokeWidth="0.9" />
      </g>

      {/* Glossy Head Catchlights */}
      <ellipse cx="46" cy="30" rx="8.5" ry="3.8" transform="rotate(-26 46 30)" fill="#FFFFFF" fillOpacity="0.78" />
      <circle cx="38" cy="38" r="2.6" fill="#FFFFFF" fillOpacity="0.48" />
      {/* Outer sphere contour + winter snow cap when seasonal theme is winter */}
      <WinterPawnSnowAccentSvg crowned={crowned} />
    </svg>
  );
};

/** Small curved laurel sprig wrapping ranking badges on desktop strip & mobile cards. */
export const VictoryRankWreathSvg: React.FC<{ variant: 'gold' | 'silver' | 'bronze' }> = ({ variant }) => {
  const strokeColor =
    variant === 'gold' ? '#F6CA54' : variant === 'silver' ? '#CBD5E1' : '#D49456';
  return (
    <svg className="victory-rank-wreath-svg" viewBox="0 0 64 26" fill="none" aria-hidden="true">
      <path
        d="M18 22 C10 18 7 11 10 5 M46 22 C54 18 57 11 54 5"
        stroke={strokeColor}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <ellipse cx="9" cy="14" rx="4.2" ry="1.8" transform="rotate(-35 9 14)" fill={strokeColor} />
      <ellipse cx="10" cy="8" rx="4" ry="1.7" transform="rotate(-10 10 8)" fill={strokeColor} />
      <ellipse cx="14" cy="19" rx="3.8" ry="1.6" transform="rotate(-60 14 19)" fill={strokeColor} />
      <ellipse cx="55" cy="14" rx="4.2" ry="1.8" transform="rotate(35 55 14)" fill={strokeColor} />
      <ellipse cx="54" cy="8" rx="4" ry="1.7" transform="rotate(10 54 8)" fill={strokeColor} />
      <ellipse cx="50" cy="19" rx="3.8" ry="1.6" transform="rotate(60 50 19)" fill={strokeColor} />
    </svg>
  );
};
