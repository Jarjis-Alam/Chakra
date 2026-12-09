import React, { useEffect, useId, useRef, useState } from 'react';
import { useSeasonalTheme } from './seasonalTheme';

export type WinterSnowCapVariant =
  | 'cta-create'
  | 'cta-join'
  | 'tile-1'
  | 'tile-2'
  | 'tile-3'
  | 'tile-4'
  | 'icon'
  | 'pill'
  | 'bar';

type CapGeometry = {
  viewBox: string;
  /** Soft translucent shadow directly under overhanging snow lip */
  castPath: string;
  /** Main outer snow silhouette draping organically along top rim & corners */
  basePath: string;
  /** Glacial cool-blue lower curvature contour inside the snow body */
  underbellyPath: string;
  /** Bright powdery sunlit upper rim ridge */
  crestPath: string;
  /** Delicate ice droplets / powdery flecks */
  sparkles?: Array<[number, number, number]>;
};

const CAP_GEOMETRIES: Record<WinterSnowCapVariant, CapGeometry> = {
  'cta-create': {
    viewBox: '0 0 240 48',
    castPath:
      'M6 25 C18 32 34 34 50 28 C66 22 86 31 110 27 C132 23 148 16 170 22 C190 27 206 31 222 25 C229 22 234 27 236 31 L234 25 C226 15 212 10 190 12 C164 8 140 5 114 10 C88 6 58 5 34 10 C18 14 10 18 6 25 Z',
    basePath:
      'M2 27 C0 18 11 7 28 4 C49 1 76 0 102 6 C117 9 131 7 148 2 C172 -2 206 1 224 10 C237 16 240 25 236 33 C232 38 225 30 220 23 C212 28 196 29 182 24 C164 18 146 15 128 21 C110 27 92 30 72 24 C54 19 38 29 20 33 C10 35 4 32 2 27 Z',
    underbellyPath:
      'M7 24 C16 30 28 31 41 25 C56 18 74 19 92 24 C110 29 128 22 144 16 C162 12 182 17 198 22 C210 27 221 25 231 20 C234 23 235 29 233 32 C228 35 223 27 219 22 C210 27 196 28 184 23 C166 17 146 14 128 20 C110 26 92 29 72 23 C54 18 38 28 20 32 C11 34 7 29 7 24 Z',
    crestPath:
      'M15 11 C38 4 69 3 98 9 C116 12 132 9 152 4 C174 1 202 4 218 11 C200 7 174 5 152 9 C134 12 117 15 98 12 C69 7 40 7 15 11 Z',
    sparkles: [
      [56, 8, 1.8],
      [112, 13, 1.3],
      [166, 6, 2.0],
      [196, 11, 1.4],
    ],
  },
  'cta-join': {
    viewBox: '0 0 240 48',
    castPath:
      'M5 26 C16 34 30 28 44 23 C62 19 84 29 108 28 C132 27 152 20 174 23 C192 27 206 34 222 27 C230 23 234 28 236 31 L232 22 C214 12 192 9 166 10 C138 11 112 6 82 8 C52 9 26 12 5 26 Z',
    basePath:
      'M2 30 C0 19 13 8 34 5 C58 2 82 1 108 7 C126 11 144 6 168 2 C192 -1 220 4 233 15 C240 21 239 30 233 34 C228 36 224 27 217 23 C205 28 190 29 174 22 C154 15 136 18 118 26 C96 34 74 24 52 21 C36 19 24 31 12 34 C6 36 3 34 2 30 Z',
    underbellyPath:
      'M8 26 C19 31 32 20 48 19 C69 18 91 29 114 23 C134 17 154 12 174 19 C192 26 208 26 221 21 C227 24 230 31 233 31 C228 34 224 26 217 22 C205 27 190 28 174 21 C154 14 136 17 118 25 C96 33 74 23 52 20 C36 18 24 30 12 32 C8 33 7 30 8 26 Z',
    crestPath:
      'M19 11 C46 5 76 4 106 10 C126 13 145 9 168 5 C190 3 213 6 226 13 C208 8 186 7 168 10 C145 13 126 16 106 13 C76 8 46 8 19 11 Z',
    sparkles: [
      [42, 9, 1.6],
      [94, 14, 1.3],
      [148, 7, 1.9],
      [208, 12, 1.5],
    ],
  },
  'tile-1': {
    viewBox: '0 0 140 40',
    castPath:
      'M4 19 C14 28 32 27 50 21 C68 15 84 26 104 23 C120 21 130 26 136 24 L134 15 C112 7 78 6 42 7 C20 8 8 13 4 19 Z',
    basePath:
      'M1 22 C1 12 14 4 36 2 C58 1 76 0 98 3 C118 6 134 10 138 17 C140 22 138 27 132 27 C126 27 122 19 112 19 C100 19 90 25 76 23 C60 22 48 15 32 19 C20 23 13 30 5 29 C2 28 1 26 1 22 Z',
    underbellyPath:
      'M5 23 C15 28 23 18 36 16 C52 14 63 21 78 21 C92 22 102 17 114 17 C123 17 128 24 133 24 C132 26 126 25 122 19 C112 18 100 24 76 22 C60 21 48 14 32 18 C20 22 13 29 5 28 Z',
    crestPath:
      'M11 9 C36 3 70 3 98 6 C114 8 126 10 132 14 C118 10 100 8 76 8 C46 7 24 8 11 9 Z',
    sparkles: [
      [34, 6, 1.5],
      [78, 9, 1.2],
      [104, 7, 1.7],
    ],
  },
  'tile-2': {
    viewBox: '0 0 140 40',
    castPath:
      'M5 21 C16 27 30 19 48 22 C66 26 86 28 106 21 C120 17 129 22 136 25 L134 14 C110 6 70 5 34 7 C16 9 8 14 5 21 Z',
    basePath:
      'M1 22 C2 11 18 4 42 2 C68 1 92 1 114 5 C129 7 139 13 139 21 C139 26 133 30 128 27 C122 23 116 16 104 19 C88 22 72 28 54 23 C38 19 26 17 15 24 C9 28 2 28 1 22 Z',
    underbellyPath:
      'M7 22 C18 23 28 15 44 17 C64 21 82 26 102 18 C115 14 123 21 132 25 C128 27 122 21 114 18 C102 18 88 21 72 25 C54 27 38 18 24 20 C16 23 10 25 7 22 Z',
    crestPath:
      'M13 9 C42 3 82 3 114 8 C124 9 132 11 135 15 C118 10 92 8 60 8 C34 8 20 9 13 9 Z',
    sparkles: [
      [58, 6, 1.6],
      [96, 10, 1.2],
      [120, 10, 1.4],
    ],
  },
  'tile-3': {
    viewBox: '0 0 140 40',
    castPath:
      'M5 20 C18 26 34 29 52 22 C70 15 88 24 108 25 C122 26 130 20 136 22 L134 13 C112 7 72 6 38 7 C18 8 8 13 5 20 Z',
    basePath:
      'M1 21 C2 12 15 4 38 2 C60 1 84 4 104 2 C122 0 136 6 139 16 C140 22 136 27 130 24 C124 20 116 22 104 23 C88 23 72 15 54 21 C36 27 22 27 14 21 C9 17 4 26 2 24 C1 23 1 22 1 21 Z',
    underbellyPath:
      'M6 21 C16 19 26 25 44 21 C62 17 76 15 94 20 C109 24 120 20 132 21 C126 22 118 21 104 21 C88 21 72 14 54 20 C36 26 22 26 14 20 Z',
    crestPath:
      'M13 8 C40 3 74 5 104 5 C118 5 130 8 135 13 C120 8 98 8 72 7 C46 7 24 8 13 8 Z',
    sparkles: [
      [44, 7, 1.5],
      [112, 6, 1.7],
    ],
  },
  'tile-4': {
    viewBox: '0 0 140 40',
    castPath:
      'M4 22 C16 29 28 24 46 21 C66 17 84 26 104 26 C120 26 130 20 136 23 L133 13 C108 6 70 6 36 8 C16 9 8 14 4 22 Z',
    basePath:
      'M1 23 C1 13 13 5 35 3 C56 2 76 0 98 3 C118 5 135 10 139 19 C140 24 135 29 130 25 C124 21 114 25 100 24 C82 22 66 16 48 19 C32 21 21 29 11 26 C5 25 1 26 1 23 Z',
    underbellyPath:
      'M7 23 C18 26 29 17 48 16 C68 15 84 23 102 21 C115 21 124 20 131 24 C125 21 114 24 100 22 C82 21 66 15 48 17 C32 20 21 27 11 25 Z',
    crestPath:
      'M15 9 C42 4 76 4 104 6 C119 7 130 10 135 15 C118 9 94 8 62 8 C36 8 22 9 15 9 Z',
    sparkles: [
      [68, 6, 1.5],
      [96, 8, 1.4],
    ],
  },
  icon: {
    viewBox: '0 0 56 24',
    castPath: 'M2 13 C12 18 24 13 34 16 C44 19 50 14 54 13 L52 7 C38 3 18 3 4 7 Z',
    basePath:
      'M1 13 C2 5 12 2 24 1 C34 1 44 0 52 6 C56 9 56 15 51 16 C47 17 43 12 36 13 C28 14 22 18 14 14 C8 12 4 18 1 14 Z',
    underbellyPath:
      'M4 13 C11 10 18 15 28 13 C37 10 44 14 51 14 C46 14 43 11 36 12 C28 13 22 16 14 13 C9 11 6 15 4 13 Z',
    crestPath: 'M9 5 C20 2 34 2 47 5 C38 5 22 5 9 5 Z',
    sparkles: [[22, 6, 1.1], [39, 5, 1.2]],
  },
  pill: {
    viewBox: '0 0 180 30',
    castPath: 'M6 17 C32 23 60 16 92 20 C124 24 150 16 174 18 L171 10 C140 5 44 5 9 10 Z',
    basePath:
      'M3 17 C3 8 22 2 52 2 C82 2 106 0 136 2 C160 4 176 9 177 16 C178 20 173 24 168 21 C158 16 140 20 122 18 C100 16 80 22 58 17 C38 13 22 22 10 21 C5 20 3 19 3 17 Z',
    underbellyPath:
      'M9 18 C24 20 40 12 60 16 C82 20 100 14 122 17 C140 18 156 15 169 20 C160 16 140 18 122 17 C100 14 80 21 58 16 C38 12 22 21 9 18 Z',
    crestPath: 'M18 7 C52 3 118 3 164 8 C134 6 66 6 18 7 Z',
    sparkles: [
      [48, 6, 1.3],
      [96, 8, 1.1],
      [136, 7, 1.4],
    ],
  },
  bar: {
    viewBox: '0 0 320 28',
    castPath: 'M4 16 C56 23 110 15 168 20 C226 25 278 16 316 18 L312 8 C240 4 82 4 8 8 Z',
    basePath:
      'M2 16 C4 7 36 2 84 3 C130 4 168 0 218 2 C266 5 306 6 318 13 C320 16 317 22 310 20 C294 16 266 20 236 17 C202 14 174 21 142 17 C108 13 72 20 44 17 C25 14 11 21 4 19 Z',
    underbellyPath:
      'M9 16 C28 13 54 17 88 15 C126 14 162 18 202 15 C242 14 278 18 312 17 C296 15 266 18 236 16 C202 13 174 19 142 16 C108 12 72 18 44 16 C26 13 13 18 9 16 Z',
    crestPath: 'M24 6 C96 3 218 3 298 7 C236 5 108 5 24 6 Z',
    sparkles: [
      [58, 8, 1.2],
      [152, 6, 1.4],
      [252, 7, 1.3],
    ],
  },
};

/**
 * Multi-layered organic sculpted snow cap SVG anchored along upper edge of CTAs,
 * tiles, buttons, and cards — cool glacial blue underbelly + powdery upper crest
 * so it never reads as a flat white rectangle.
 */
export const WinterSnowCap: React.FC<{
  variant?: WinterSnowCapVariant;
  className?: string;
}> = React.memo(({ variant = 'tile-1', className = '' }) => {
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  if (!isWinter) return null;

  const geom = CAP_GEOMETRIES[variant] ?? CAP_GEOMETRIES['tile-1'];
  const fillGradId = `wSnowFill-${uid}`;
  const shadowGradId = `wSnowShade-${uid}`;

  return (
    <svg
      className={`winter-snow-cap winter-snow-cap--${variant} ${className}`}
      viewBox={geom.viewBox}
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={fillGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="52%" stopColor="#F2F8FF" />
          <stop offset="86%" stopColor="#D7E9FA" />
          <stop offset="100%" stopColor="#B8D5F0" />
        </linearGradient>
        <linearGradient id={shadowGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#A9CBE8" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#7EAED8" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* Contact ambient occlusion shadow onto host button/card */}
      <path d={geom.castPath} fill="rgba(14, 39, 68, 0.24)" transform="translate(0, 2.2)" />

      {/* Main sculptural snow bank */}
      <path
        d={geom.basePath}
        fill={`url(#${fillGradId})`}
        stroke="rgba(116, 162, 206, 0.72)"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />

      {/* Cool glacial blue lower curvature shadow lip */}
      <path d={geom.underbellyPath} fill={`url(#${shadowGradId})`} />

      {/* Crisp upper crest specular rim */}
      <path d={geom.crestPath} fill="#FFFFFF" opacity="0.92" />

      {/* Frost crystal glints */}
      {geom.sparkles?.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="#FFFFFF" opacity="0.94" />
      ))}
    </svg>
  );
});

/**
 * Folded sapphire royal ribbon with flanking geometric snowflakes anchored under
 * the Chakra crest on the Homepage when Winter Edition is active.
 */
export const WinterRibbonBanner: React.FC = React.memo(() => {
  const { isWinter } = useSeasonalTheme();
  if (!isWinter) return null;

  return (
    <div className="winter-ribbon-wrap" aria-hidden="true">
      <svg className="winter-ribbon-svg" viewBox="0 0 264 38" fill="none">
        <defs>
          <linearGradient id="wRibbonBody" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1A4D8F" />
            <stop offset="22%" stopColor="#2A6BC0" />
            <stop offset="50%" stopColor="#357CE0" />
            <stop offset="78%" stopColor="#2A6BC0" />
            <stop offset="100%" stopColor="#1A4D8F" />
          </linearGradient>
          <linearGradient id="wRibbonGold" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D79A28" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#FFE599" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#D79A28" stopOpacity="0.45" />
          </linearGradient>
        </defs>

        {/* Folded back tail triangles */}
        <path d="M6 10 L36 10 L30 30 L4 30 L13 20 Z" fill="#10315E" stroke="#091E3C" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M258 10 L228 10 L234 30 L260 30 L251 20 Z" fill="#10315E" stroke="#091E3C" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M36 25 L26 30 L36 12 Z" fill="#08172E" />
        <path d="M228 25 L238 30 L228 12 Z" fill="#08172E" />

        {/* Main arched ribbon banner */}
        <path
          d="M28 5 Q132 10 236 5 L236 27 Q132 32 28 27 Z"
          fill="url(#wRibbonBody)"
          stroke="#0D2548"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M32 8 Q132 13 232 8 M32 24 Q132 29 232 24"
          stroke="url(#wRibbonGold)"
          strokeWidth="1"
          fill="none"
        />

        {/* Delicate left & right 6-spoke snowflakes */}
        <g stroke="#E6F4FF" strokeWidth="1.35" strokeLinecap="round">
          <g transform="translate(52, 16.5)">
            <line x1="-5" y1="0" x2="5" y2="0" />
            <line x1="-2.5" y1="-4.3" x2="2.5" y2="4.3" />
            <line x1="-2.5" y1="4.3" x2="2.5" y2="-4.3" />
          </g>
          <g transform="translate(212, 16.5)">
            <line x1="-5" y1="0" x2="5" y2="0" />
            <line x1="-2.5" y1="-4.3" x2="2.5" y2="4.3" />
            <line x1="-2.5" y1="4.3" x2="2.5" y2="-4.3" />
          </g>
        </g>

        <text
          x="132"
          y="21"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="'DM Serif Display', Georgia, serif"
          fontSize="13.2"
          fontWeight="400"
          letterSpacing="0.9"
        >
          Winter Edition
        </text>
      </svg>
    </div>
  );
});

/**
 * Draped sculptural snow resting on top of the Hero Chakra crest crown & scrolls.
 */
export const WinterCrestSnowOverlay: React.FC = React.memo(() => {
  const { isWinter } = useSeasonalTheme();
  if (!isWinter) return null;

  return (
    <svg
      className="home-crest-snow-overlay"
      viewBox="0 0 661 568"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="crestSnowMain" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#ECF5FE" />
          <stop offset="100%" stopColor="#B8D5F0" />
        </linearGradient>
      </defs>

      {/* Top scalloped arch snow cap hugging upper gold filigree & die corner */}
      <path
        d="M214 76 C228 46 276 26 330 25 C386 26 432 45 446 76 C452 88 438 98 424 88 C406 74 374 62 330 61 C286 62 254 74 236 88 C222 98 208 88 214 76 Z"
        fill="rgba(14, 39, 68, 0.22)"
        transform="translate(0, 4)"
      />
      <path
        d="M212 72 C228 40 278 22 330 21 C384 22 432 40 448 72 C454 83 440 93 426 83 C408 69 374 56 330 55 C286 56 252 69 234 83 C220 93 206 83 212 72 Z"
        fill="url(#crestSnowMain)"
        stroke="#8BB6DF"
        strokeWidth="2.5"
      />
      <path
        d="M222 72 C240 46 286 30 330 29 C374 30 420 46 438 72 C416 56 376 46 330 45 C284 46 244 56 222 72 Z"
        fill="#FFFFFF"
        opacity="0.92"
      />

      {/* Left & Right upper scroll drifts resting beside pawn crown */}
      <path
        d="M150 176 C152 154 176 136 202 140 C216 142 222 156 208 164 C194 171 178 176 164 185 C154 191 149 186 150 176 Z"
        fill="url(#crestSnowMain)"
        stroke="#8BB6DF"
        strokeWidth="2.2"
      />
      <path
        d="M510 176 C508 154 484 136 458 140 C444 142 438 156 452 164 C466 171 482 176 496 185 C506 191 511 186 510 176 Z"
        fill="url(#crestSnowMain)"
        stroke="#8BB6DF"
        strokeWidth="2.2"
      />

      {/* Small snow puff resting atop the small golden crest die */}
      <path
        d="M304 94 C312 82 328 80 342 84 C354 87 360 95 352 100 C342 104 328 100 316 102 C307 104 300 100 304 94 Z"
        fill="url(#crestSnowMain)"
        stroke="#8BB6DF"
        strokeWidth="2"
      />
    </svg>
  );
});

/**
 * Tiny sculpted 3D snow cap overlay specifically sized for square/circular pawn previews
 * (Victory podium, Lobby pawn skin badge, Settings live vault preview).
 */
export const WinterPawnSnowAccentSvg: React.FC<{ crowned?: boolean }> = React.memo(({ crowned = false }) => {
  const { isWinter } = useSeasonalTheme();
  if (!isWinter) return null;

  return (
    <g className="winter-pawn-snow-accent" aria-hidden="true">
      <path
        d={
          crowned
            ? 'M33 34 C38 22 48 18 60 18 C72 18 82 22 87 34 C83 37 76 32 69 34 C62 36 56 32 49 34 C42 36 36 37 33 34 Z'
            : 'M32 38 C36 22 48 17 60 17 C72 17 84 22 88 38 C83 41 76 35 68 38 C61 41 55 36 47 38 C40 40 35 41 32 38 Z'
        }
        fill="#FFFFFF"
        stroke="#7BA8D4"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d={
          crowned
            ? 'M36 33 C44 37 52 31 60 34 C68 37 77 31 84 34 C81 36 75 33 68 35 C61 37 54 33 47 35 C41 37 37 36 36 33 Z'
            : 'M35 37 C43 41 52 34 60 37 C69 40 77 34 85 37 C81 40 74 36 67 39 C60 41 54 37 46 39 C40 41 36 40 35 37 Z'
        }
        fill="#B5D3EE"
      />
      <ellipse cx="50" cy={crowned ? 24 : 23} rx="6" ry="2.2" transform="rotate(-14 50 23)" fill="#FFFFFF" opacity="0.95" />
    </g>
  );
});

type SnowFlakeSpec = {
  left: string;
  size: number;
  duration: number;
  delay: number;
  driftX: string;
  opacity: number;
  kind: 'orb' | 'crystal' | 'bokeh';
  desktopOnly: boolean;
};

const SNOWFLAKES: ReadonlyArray<SnowFlakeSpec> = [
  { left: '2%', size: 6, duration: 12.2, delay: -1.8, driftX: '18px', opacity: 0.94, kind: 'orb', desktopOnly: false },
  { left: '5%', size: 15, duration: 16.4, delay: -8.2, driftX: '-24px', opacity: 0.84, kind: 'crystal', desktopOnly: false },
  { left: '7.5%', size: 5, duration: 10.9, delay: -4.1, driftX: '14px', opacity: 0.9, kind: 'orb', desktopOnly: true },
  { left: '10%', size: 11, duration: 15.8, delay: -10.5, driftX: '-16px', opacity: 0.62, kind: 'bokeh', desktopOnly: false },
  { left: '13%', size: 6, duration: 12.8, delay: -6.3, driftX: '19px', opacity: 0.94, kind: 'orb', desktopOnly: false },
  { left: '15.5%', size: 4.5, duration: 9.8, delay: -3.1, driftX: '12px', opacity: 0.9, kind: 'orb', desktopOnly: true },
  { left: '18%', size: 17, duration: 18.0, delay: -12.4, driftX: '22px', opacity: 0.82, kind: 'crystal', desktopOnly: true },
  { left: '21%', size: 5.5, duration: 10.8, delay: -2.9, driftX: '-14px', opacity: 0.92, kind: 'orb', desktopOnly: false },
  { left: '23.5%', size: 7, duration: 14.0, delay: -9.1, driftX: '16px', opacity: 0.95, kind: 'orb', desktopOnly: false },
  { left: '26%', size: 4.5, duration: 10.2, delay: -1.1, driftX: '-12px', opacity: 0.88, kind: 'orb', desktopOnly: true },
  { left: '28.5%', size: 14, duration: 16.7, delay: -5.5, driftX: '-20px', opacity: 0.85, kind: 'crystal', desktopOnly: false },
  { left: '32%', size: 12, duration: 17.5, delay: -13.0, driftX: '18px', opacity: 0.56, kind: 'bokeh', desktopOnly: true },
  { left: '35%', size: 6, duration: 11.9, delay: -1.4, driftX: '-15px', opacity: 0.92, kind: 'orb', desktopOnly: false },
  { left: '38.5%', size: 5, duration: 11.5, delay: -7.8, driftX: '14px', opacity: 0.88, kind: 'orb', desktopOnly: true },
  { left: '41%', size: 16, duration: 17.4, delay: -4.6, driftX: '-22px', opacity: 0.82, kind: 'crystal', desktopOnly: true },
  { left: '44%', size: 4.5, duration: 10.1, delay: -6.7, driftX: '-12px', opacity: 0.9, kind: 'orb', desktopOnly: false },
  { left: '46.5%', size: 6.5, duration: 13.4, delay: -10.2, driftX: '16px', opacity: 0.94, kind: 'orb', desktopOnly: false },
  { left: '49.5%', size: 10, duration: 15.2, delay: -3.2, driftX: '-12px', opacity: 0.62, kind: 'bokeh', desktopOnly: false },
  { left: '53%', size: 5, duration: 11.4, delay: -8.6, driftX: '17px', opacity: 0.9, kind: 'orb', desktopOnly: true },
  { left: '56%', size: 15, duration: 16.6, delay: -2.3, driftX: '-21px', opacity: 0.85, kind: 'crystal', desktopOnly: false },
  { left: '59.5%', size: 7, duration: 13.5, delay: -11.4, driftX: '15px', opacity: 0.95, kind: 'orb', desktopOnly: false },
  { left: '62%', size: 5, duration: 10.9, delay: -5.9, driftX: '-13px', opacity: 0.88, kind: 'orb', desktopOnly: true },
  { left: '64.5%', size: 4.5, duration: 9.9, delay: -1.7, driftX: '13px', opacity: 0.9, kind: 'orb', desktopOnly: false },
  { left: '67%', size: 12, duration: 18.0, delay: -9.7, driftX: '20px', opacity: 0.56, kind: 'bokeh', desktopOnly: false },
  { left: '70%', size: 6, duration: 12.6, delay: -0.9, driftX: '-16px', opacity: 0.94, kind: 'orb', desktopOnly: false },
  { left: '73%', size: 18, duration: 18.6, delay: -7.1, driftX: '24px', opacity: 0.82, kind: 'crystal', desktopOnly: true },
  { left: '75.5%', size: 5.5, duration: 11.2, delay: -3.8, driftX: '-14px', opacity: 0.9, kind: 'orb', desktopOnly: false },
  { left: '78.5%', size: 7, duration: 14.3, delay: -12.2, driftX: '18px', opacity: 0.95, kind: 'orb', desktopOnly: true },
  { left: '81.5%', size: 4.5, duration: 10.4, delay: -5.3, driftX: '-11px', opacity: 0.88, kind: 'orb', desktopOnly: true },
  { left: '84%', size: 14, duration: 16.2, delay: -6.0, driftX: '-18px', opacity: 0.84, kind: 'crystal', desktopOnly: false },
  { left: '86.5%', size: 6, duration: 12.4, delay: -9.4, driftX: '14px', opacity: 0.92, kind: 'orb', desktopOnly: false },
  { left: '89.5%', size: 10, duration: 15.9, delay: -4.4, driftX: '-17px', opacity: 0.58, kind: 'bokeh', desktopOnly: true },
  { left: '92%', size: 6, duration: 13.0, delay: -8.0, driftX: '16px', opacity: 0.94, kind: 'orb', desktopOnly: false },
  { left: '94.5%', size: 15, duration: 17.1, delay: -2.1, driftX: '-19px', opacity: 0.82, kind: 'crystal', desktopOnly: false },
  { left: '96.5%', size: 5, duration: 11.6, delay: -10.8, driftX: '-12px', opacity: 0.9, kind: 'orb', desktopOnly: true },
  { left: '98.5%', size: 4.5, duration: 10.7, delay: -3.6, driftX: '10px', opacity: 0.88, kind: 'orb', desktopOnly: false },
  { left: '11.5%', size: 5, duration: 12.0, delay: -0.5, driftX: '14px', opacity: 0.9, kind: 'orb', desktopOnly: true },
  { left: '33.5%', size: 5.5, duration: 11.8, delay: -7.2, driftX: '-15px', opacity: 0.9, kind: 'orb', desktopOnly: false },
  { left: '51%', size: 4.5, duration: 10.3, delay: -2.6, driftX: '12px', opacity: 0.88, kind: 'orb', desktopOnly: false },
  { left: '68.5%', size: 5, duration: 11.7, delay: -8.9, driftX: '-14px', opacity: 0.9, kind: 'orb', desktopOnly: true },
  { left: '88%', size: 5.5, duration: 12.5, delay: -1.9, driftX: '13px', opacity: 0.92, kind: 'orb', desktopOnly: false },
  { left: '97%', size: 13, duration: 15.6, delay: -6.5, driftX: '-16px', opacity: 0.8, kind: 'crystal', desktopOnly: true },
];

const SnowCrystalSvg: React.FC<{ className?: string }> = ({ className = 'winter-crystal-svg' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <path d="M12 2 V22 M3.34 7 L20.66 17 M3.34 17 L20.66 7" />
    <path d="M9.6 4.4 L12 6.6 L14.4 4.4 M9.6 19.6 L12 17.4 L14.4 19.6" />
    <path d="M5.2 9.4 L7.6 9.5 L7.1 7.1 M18.8 14.6 L16.4 14.5 L16.9 16.9" />
    <path d="M16.9 7.1 L16.4 9.5 L18.8 9.4 M7.1 16.9 L7.6 14.5 L5.2 14.6" />
  </svg>
);

/**
 * Lightweight, compositor-only falling snowfall overlay.
 * Pauses automatically when the browser tab is hidden and disables motion when
 * `reducedMotion` / `prefers-reduced-motion` is enabled.
 */
export const WinterSnowfallOverlay: React.FC<{
  compact?: boolean;
  variant?: 'bg' | 'modal';
  tone?: 'light' | 'dark';
}> = React.memo(({ compact = false, variant = 'bg', tone = 'dark' }) => {
  const { isWinter, reducedMotion } = useSeasonalTheme();
  const [tabHidden, setTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );

  useEffect(() => {
    if (!isWinter || typeof document === 'undefined') return;
    const onVisibility = () => setTabHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [isWinter]);

  if (!isWinter || reducedMotion) return null;

  const list = compact ? SNOWFLAKES.filter((_, idx) => idx % 2 === 0) : SNOWFLAKES;

  return (
    <div
      className={`winter-snowfall-layer ${variant === 'modal' || compact ? 'is-modal-snow' : 'is-bg-layer'} is-tone-${tone} ${tabHidden ? 'is-tab-hidden' : ''}`}
      aria-hidden="true"
    >
      {list.map((flake, idx) => (
        <span
          key={idx}
          className={`winter-snowflake is-${flake.kind} ${
            flake.desktopOnly ? 'is-desktop-only' : ''
          }`}
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: `${flake.duration}s`,
              animationDelay: `${flake.delay}s`,
              '--snow-drift-x': flake.driftX,
            } as React.CSSProperties
          }
        >
          {flake.kind === 'crystal' && <SnowCrystalSvg />}
        </span>
      ))}
    </div>
  );
});

/** Delicate frosted crystalline snowflake watermark nestled inside Winter cards/pills. */
export const WinterFrostWatermark: React.FC<{ className?: string }> = React.memo(({ className = '' }) => {
  const { isWinter } = useSeasonalTheme();
  if (!isWinter) return null;

  return (
    <span className={`winter-frost-watermark ${className}`} aria-hidden="true">
      <SnowCrystalSvg className="winter-watermark-svg" />
    </span>
  );
});

/** Frosted crystal frame & ambient snowfall accents rendered inside themed modals. */
export const WinterModalFrostFrame: React.FC = React.memo(() => {
  const { isWinter } = useSeasonalTheme();
  if (!isWinter) return null;

  return (
    <div className="winter-modal-frost-frame" aria-hidden="true">
      <WinterSnowfallOverlay compact variant="modal" tone="dark" />
      {/* Sculpted frosty corners + icy rim reflections cleanly clear of top-right Close [X] */}
      <svg className="winter-modal-frost-corners" viewBox="0 0 500 500" preserveAspectRatio="none" fill="none">
        <defs>
          <radialGradient id="modalIceGlowTL" cx="0%" cy="0%" r="54%">
            <stop offset="0%" stopColor="#E6F6FF" stopOpacity="0.46" />
            <stop offset="55%" stopColor="#8CCDFB" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#8CCDFB" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="modalIceGlowBL" cx="0%" cy="100%" r="52%">
            <stop offset="0%" stopColor="#E6F6FF" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#8CCDFB" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="modalIceGlowBR" cx="100%" cy="100%" r="52%">
            <stop offset="0%" stopColor="#E6F6FF" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#8CCDFB" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="500" height="500" fill="url(#modalIceGlowTL)" />
        <rect width="500" height="500" fill="url(#modalIceGlowBL)" />
        <rect width="500" height="500" fill="url(#modalIceGlowBR)" />
        {/* Delicate upper frost fern lace */}
        <path
          d="M4 86 C12 48 30 24 68 12 C102 5 142 3 190 7 C140 10 98 18 66 32 C38 45 20 62 4 86 Z"
          fill="#ECFAFF"
          opacity="0.3"
        />
        <path
          d="M496 86 C488 48 470 24 432 12 C398 5 358 3 310 7 C360 10 402 18 434 32 C462 45 480 62 496 86 Z"
          fill="#ECFAFF"
          opacity="0.24"
        />
        {/* Sculpted top-left modal snow drift cushion clear of title & close [X] */}
        <path
          d="M0 0 H124 C106 8 92 14 74 11 C56 8 40 16 22 14 C10 13 4 19 0 26 Z"
          fill="#F4FAFF"
          opacity="0.88"
        />
        <g stroke="#E6F6FF" strokeWidth="1.3" strokeLinecap="round" opacity="0.58">
          <g transform="translate(26, 464)"><path d="M0 -8 V8 M-6.9 -4 L6.9 4 M-6.9 4 L6.9 -4" /></g>
          <g transform="translate(474, 464)"><path d="M0 -8 V8 M-6.9 -4 L6.9 4 M-6.9 4 L6.9 -4" /></g>
        </g>
      </svg>
      <WinterIcicleEdge variant="compact" className="winter-modal-top-icicles" />
    </div>
  );
});

/**
 * Compact 1-click Seasonal Edition switcher pill for quick switching between
 * Classic Edition and Winter Edition cleanly without leaving the Homepage.
 */
export const SeasonalEditionSwitchPill: React.FC<{ className?: string }> = React.memo(
  ({ className = '' }) => {
    const { edition, isWinter, setEdition } = useSeasonalTheme();

    return (
      <div
        className={`seasonal-edition-pill-group ${className}`}
        role="group"
        aria-label="Seasonal theme edition"
      >
        <button
          type="button"
          className={`seasonal-edition-btn ${edition === 'classic' ? 'is-active' : ''}`}
          aria-pressed={edition === 'classic'}
          onClick={() => setEdition('classic')}
          title="Switch to Classic Edition (original Mughal Palace theme)"
        >
          <span className="seasonal-edition-icon" aria-hidden="true">☀</span>
          <span>Classic</span>
        </button>
        <button
          type="button"
          className={`seasonal-edition-btn ${isWinter ? 'is-active' : ''}`}
          aria-pressed={isWinter}
          onClick={() => setEdition('winter')}
          title="Switch to Winter Edition (frosted snowy palace theme)"
        >
          <span className="seasonal-edition-icon" aria-hidden="true">❄</span>
          <span>Winter</span>
        </button>
      </div>
    );
  }
);

/**
 * Real translucent faceted icicles hanging from frame or turn-bar bottom corners.
 */
export const WinterIcicleEdge: React.FC<{
  variant?: 'board' | 'compact';
  className?: string;
}> = React.memo(({ variant = 'compact', className = '' }) => {
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  if (!isWinter) return null;

  const gradId = `iceGrad-${uid}`;
  return (
    <svg
      className={`winter-icicle-edge winter-icicle-edge--${variant} ${className}`}
      viewBox="0 0 280 34"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="48%" stopColor="#C4E6FF" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#70BAFA" stopOpacity="0.72" />
        </linearGradient>
      </defs>
      {/* Frosted rim bridge + sharper faceted crystal stalactite icicles */}
      <path
        d="M6 0 H274 L272 4 C264 5 260 28 256 28 C252 28 249 5 241 4 C234 4 231 18 228 18 C225 18 222 4 214 4 C206 4 202 25 198 25 C194 25 191 4 181 3 C162 2 128 2 108 4 C99 4 95 21 91 21 C87 21 84 4 73 4 C61 4 56 14 53 14 C50 14 47 4 38 4 C32 4 28 30 24 30 C20 30 17 6 6 4 Z"
        fill={`url(#${gradId})`}
        stroke="rgba(182, 224, 255, 0.85)"
        strokeWidth="0.75"
        strokeLinejoin="round"
      />
      <line x1="23.5" y1="3" x2="24" y2="26" stroke="#FFFFFF" strokeWidth="1" opacity="0.9" />
      <line x1="90.5" y1="3" x2="91" y2="18" stroke="#FFFFFF" strokeWidth="0.85" opacity="0.85" />
      <line x1="197.5" y1="3" x2="198" y2="22" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.88" />
      <line x1="255.5" y1="3" x2="256" y2="25" stroke="#FFFFFF" strokeWidth="1" opacity="0.9" />
    </svg>
  );
});

/**
 * Framed Winter bezel ornaments flanking the board mosaic frame:
 * thick sculptural snow drifts along top & upper-side bevels + multi-cluster crystal icicles.
 */
export const WinterBoardFrameSnow: React.FC = React.memo(() => {
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  if (!isWinter) return null;

  const snowGradId = `boardFrameSnow-${uid}`;
  return (
    <div className="board-winter-frame-snow" aria-hidden="true">
      {/* Left & Right upper mosaic bevel snow banks */}
      <svg className="board-top-snow-drift drift-left" viewBox="0 0 200 34" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id={snowGradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#EDF6FF" />
            <stop offset="100%" stopColor="#AED0EE" />
          </linearGradient>
        </defs>
        <path
          d="M2 24 C4 12 24 4 54 4 C86 4 114 0 146 5 C170 9 190 14 196 23 C194 28 182 24 168 20 C150 16 128 27 104 22 C82 17 60 26 38 22 C24 19 14 29 6 27 C3 27 2 26 2 24 Z"
          fill={`url(#${snowGradId})`}
          stroke="#7AAAD8"
          strokeWidth="1.4"
        />
        <path d="M16 11 C52 5 112 5 170 12" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.95" />
      </svg>
      <svg className="board-top-snow-drift drift-right" viewBox="0 0 200 34" preserveAspectRatio="none" fill="none">
        <path
          d="M198 24 C196 12 176 4 146 4 C114 4 86 0 54 5 C30 9 10 14 4 23 C6 28 18 24 32 20 C50 16 72 27 96 22 C118 17 140 26 162 22 C176 19 186 29 194 27 C197 27 198 26 198 24 Z"
          fill={`url(#${snowGradId})`}
          stroke="#7AAAD8"
          strokeWidth="1.4"
        />
        <path d="M184 11 C148 5 88 5 30 12" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.95" />
      </svg>

      {/* Subtle icy side drifts framing left & right top mosaic borders */}
      <svg className="board-side-snow-drift drift-left" viewBox="0 0 20 140" preserveAspectRatio="none" fill="none">
        <path
          d="M4 6 C14 14 18 36 14 62 C11 86 17 110 10 132 C6 128 3 114 3 94 C3 68 2 34 4 6 Z"
          fill={`url(#${snowGradId})`}
          stroke="#89B9E4"
          strokeWidth="1.1"
        />
      </svg>
      <svg className="board-side-snow-drift drift-right" viewBox="0 0 20 140" preserveAspectRatio="none" fill="none">
        <path
          d="M16 6 C6 14 2 36 6 62 C9 86 3 110 10 132 C14 128 17 114 17 94 C17 68 18 34 16 6 Z"
          fill={`url(#${snowGradId})`}
          stroke="#89B9E4"
          strokeWidth="1.1"
        />
      </svg>

      {/* Bottom beveled frame multi-tier crystal icicles across left, mid-left, mid-right, right */}
      <WinterIcicleEdge variant="board" className="board-bottom-icicles icicles-left" />
      <WinterIcicleEdge variant="board" className="board-bottom-icicles icicles-right" />
    </div>
  );
});

/**
 * Gravity-accurate sculpted 3D snow crest resting atop the 3D dice cube.
 * Hides smoothly while the cube is tumbling.
 */
export const WinterDieSnowCrown: React.FC<{ rolling?: boolean }> = React.memo(({ rolling = false }) => {
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  if (!isWinter) return null;

  return (
    <svg
      className={`winter-die-snow-crown ${rolling ? 'is-rolling' : ''}`}
      viewBox="0 0 80 34"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`dieCrownSnow-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="56%" stopColor="#ECF6FF" />
          <stop offset="100%" stopColor="#A6CBEB" />
        </linearGradient>
      </defs>
      <path
        d="M8 21 C8 11 18 4 32 4 C42 2 52 1 62 6 C70 9 72 16 70 22 C67 24 61 18 54 16 C46 13 38 19 30 16 C22 14 15 20 10 21 Z"
        fill="rgba(12, 32, 62, 0.24)"
        transform="translate(0, 2)"
      />
      <path
        d="M7 20 C7 10 18 3 32 3 C42 1 52 0 62 5 C70 8 73 15 71 21 C68 24 62 17 54 15 C46 12 38 18 30 15 C22 13 15 19 9 20 Z"
        fill={`url(#dieCrownSnow-${uid})`}
        stroke="#7BAAD6"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M11 18 C17 15 23 17 29 14 C37 11 45 17 53 14 C60 12 65 15 69 19 C65 18 60 15 53 17 C45 19 37 13 29 16 C23 18 16 17 11 18 Z"
        fill="#9DC5EA"
      />
      <ellipse cx="35" cy="8" rx="12" ry="2.5" fill="#FFFFFF" opacity="0.96" />
      <circle cx="54" cy="9" r="1.4" fill="#FFFFFF" opacity="0.95" />
    </svg>
  );
});

const PUFF_SPECKS: ReadonlyArray<{ x: string; y: string; s: number; d: number }> = [
  { x: '-28px', y: '-18px', s: 7, d: 0 },
  { x: '-16px', y: '-26px', s: 5, d: 25 },
  { x: '-4px', y: '-30px', s: 6, d: 45 },
  { x: '8px', y: '-28px', s: 5, d: 15 },
  { x: '22px', y: '-22px', s: 7, d: 35 },
  { x: '30px', y: '-10px', s: 5, d: 55 },
  { x: '-22px', y: '-6px', s: 5, d: 40 },
];

/**
 * Scatter-burst snow puff triggered right when the snow-crowned 3D die starts tumbling.
 */
export const WinterDieSnowPuff: React.FC<{ trigger: boolean; reducedMotion?: boolean }> = React.memo(
  ({ trigger, reducedMotion: propReduced = false }) => {
    const { isWinter, reducedMotion: themeReduced } = useSeasonalTheme();
    const [puffKey, setPuffKey] = useState(0);
    const prevTriggerRef = useRef(false);
    const disabled = !isWinter || propReduced || themeReduced;

    useEffect(() => {
      if (trigger && !prevTriggerRef.current && !disabled) {
        setPuffKey((k) => k + 1);
      }
      prevTriggerRef.current = trigger;
    }, [trigger, disabled]);

    useEffect(() => {
      if (puffKey === 0) return;
      const timer = window.setTimeout(() => setPuffKey(0), 520);
      return () => window.clearTimeout(timer);
    }, [puffKey]);

    if (disabled || puffKey === 0) return null;

    return (
      <div key={puffKey} className="winter-die-snow-puff" aria-hidden="true">
        {PUFF_SPECKS.map((p, idx) => (
          <span
            key={idx}
            className="winter-puff-speck"
            style={
              {
                width: `${p.s}px`,
                height: `${p.s}px`,
                animationDelay: `${p.d}ms`,
                '--puff-x': p.x,
                '--puff-y': p.y,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    );
  }
);

/**
 * Atmospheric boreal aurora curtain drifting slowly in the upper sky on dark-sky screens
 * (Match, Lobby, Victory) when Winter Edition is active.
 */
export const WinterAuroraCurtain: React.FC<{ className?: string }> = React.memo(({ className = '' }) => {
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  if (!isWinter) return null;

  return (
    <svg
      className={`winter-aurora-curtain ${className}`}
      viewBox="0 0 1440 420"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`auroraMain-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3EE8C8" stopOpacity="0" />
          <stop offset="22%" stopColor="#42E8D0" stopOpacity="0.48" />
          <stop offset="52%" stopColor="#65BFFF" stopOpacity="0.44" />
          <stop offset="80%" stopColor="#929EFF" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#929EFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`auroraFade-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="38%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <mask id={`auroraMask-${uid}`}>
          <rect width="1440" height="420" fill={`url(#auroraFade-${uid})`} />
        </mask>
      </defs>
      <g mask={`url(#auroraMask-${uid})`}>
        <path
          d="M-60 220 C210 110 440 280 710 155 C970 35 1210 225 1500 120 L1500 320 C1210 380 970 220 710 310 C440 400 210 270 -60 360 Z"
          fill={`url(#auroraMain-${uid})`}
        />
        <path
          d="M-40 160 C240 245 480 65 760 175 C1040 285 1240 105 1480 185"
          stroke="#9FFCEB"
          strokeOpacity="0.28"
          strokeWidth="36"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
});
