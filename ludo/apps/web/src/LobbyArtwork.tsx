import React, { useLayoutEffect, useRef, useState } from 'react';
import type { BoardThemeId } from './board/palette';
import { useSeasonalTheme } from './seasonalTheme';
import { WinterAuroraCurtain, WinterSnowfallOverlay } from './WinterPrimitives';

/** Crown lotus bud perched at the apex of the Jharokha arch frame. */
const LobbyCrownLotusSvg: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x - 42}, ${y - 24})`}>
    <path d="M18 39 C8 28 2 24 4 19 C13 18 22 24 26 37 Z" fill="#F2B83B" stroke="#081629" strokeWidth="1.5" />
    <path d="M66 39 C76 28 82 24 80 19 C71 18 62 24 58 37 Z" fill="#F2B83B" stroke="#081629" strokeWidth="1.5" />
    <path d="M29 38 C16 25 14 13 21 8 C31 12 37 23 36 37 Z" fill="#EE5A38" stroke="#FFE599" strokeWidth="1.4" />
    <path d="M55 38 C68 25 70 13 63 8 C53 12 47 23 48 37 Z" fill="#EE5A38" stroke="#FFE599" strokeWidth="1.4" />
    <path d="M42 2 C31 15 31 30 42 40 C53 30 53 15 42 2 Z" fill="#E33E2B" stroke="#FFE8A6" strokeWidth="1.7" />
    <path d="M42 10 C37 19 37 28 42 35 C47 28 47 19 42 10 Z" fill="#FAD058" opacity="0.88" />
    <path d="M42 32 L48 38 L42 44 L36 38 Z" fill="#FAD058" stroke="#081629" strokeWidth="1.4" />
  </g>
);

/** Decorative hanging Mughal pierced-brass lantern suspended from Jharokha arch cusp. */
const LobbyHangingLanternSvg: React.FC<{ x: number; y: number; side: 'left' | 'right' }> = ({
  x,
  y,
  side,
}) => (
  <g transform={`translate(${x}, ${y})`}>
    <g className={`lobby-arch-lantern lobby-lantern-${side}`}>
      <line x1="0" y1="0" x2="0" y2="18" stroke="#E8B63E" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="0" cy="18" r="2.2" fill="#FFE694" />
      <path d="M-6 24 L0 19 L6 24 Z" fill="#D89820" stroke="#081629" strokeWidth="1" />
      <path
        d="M-7 24 C-10 31 -9 40 0 46 C9 40 10 31 7 24 Z"
        fill="#1D3E6A"
        stroke="#F4C24D"
        strokeWidth="1.4"
      />
      <ellipse cx="0" cy="34" rx="4.2" ry="6.5" fill="#FDE078" opacity="0.88" />
      <ellipse cx="0" cy="34" rx="8.5" ry="10.5" fill="#FBBF24" opacity="0.2" />
      <path d="M-4 45 H4 L0 52 Z" fill="#D89820" />
    </g>
  </g>
);

/** Decorative 4-petal crimson & gold diamond jewel used on the Victory arch peak. */
const VictoryApexDiamondSvg: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x}, ${y - 4})`}>
    <path d="M0 -18 C5.5 -9 5.5 -3 0 0 C-5.5 -3 -5.5 -9 0 -18 Z" fill="#E33E2B" stroke="#FFE8A6" strokeWidth="1.3" />
    <path d="M0 15 C5.5 7 5.5 2 0 0 C-5.5 2 -5.5 7 0 15 Z" fill="#E33E2B" stroke="#FFE8A6" strokeWidth="1.3" />
    <path d="M-20 0 C-10 -5.5 -3.5 -5.5 0 0 C-3.5 5.5 -10 5.5 -20 0 Z" fill="#F2B83B" stroke="#FFE8A6" strokeWidth="1.2" />
    <path d="M20 0 C10 -5.5 3.5 -5.5 0 0 C3.5 5.5 10 5.5 20 0 Z" fill="#F2B83B" stroke="#FFE8A6" strokeWidth="1.2" />
    <path d="M0 -4.8 L4.8 0 L0 4.8 L-4.8 0 Z" fill="#FFE89E" stroke="#081629" strokeWidth="1.1" />
  </g>
);

/**
 * Architectural midnight Jharokha scalloped-arch frame that smoothly wraps
 * its host shell at measured pixel dimensions without stretching strokes.
 */
export const LobbyJharokhaFrame: React.FC<{ apexVariant?: 'lotus' | 'diamond'; idPrefix?: string }> = React.memo(({
  apexVariant = 'lotus',
  idPrefix = 'lobby',
}) => {
  const { isWinter } = useSeasonalTheme();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<{ w: number; h: number }>({ w: 740, h: 590 });

  useLayoutEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        setBox((prev) =>
          Math.abs(prev.w - rect.width) > 0.5 || Math.abs(prev.h - rect.height) > 0.5
            ? { w: Math.round(rect.width), h: Math.round(rect.height) }
            : prev
        );
      }
    };

    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const w = Math.max(260, box.w);
  const h = Math.max(420, box.h);
  const isCompact = w < 520;
  const cx = w / 2;
  const padX = isCompact ? 8 : 12;
  const peakY = isCompact ? 26 : 30;
  const shoulderY = isCompact ? 168 : 202;
  const botY = h - 10;
  const br = isCompact ? 22 : 28;
  const span = w - padX * 2;
  const lanternLeftX = padX + span * (isCompact ? 0.068 : 0.088);
  const lanternRightX = w - padX - span * (isCompact ? 0.068 : 0.088);
  const lanternY = shoulderY - (shoulderY - peakY) * 0.42;

  const buildArchPath = (inset: number): string => {
    const lx = padX + inset;
    const rx = w - padX - inset;
    const s = rx - lx;
    const py = peakY + inset * 1.1;
    const sy = shoulderY + inset * 0.45;
    const dy = sy - py;
    const by = botY - inset;
    const r = Math.max(12, br - inset);

    // Wide Mughal 7-cusp scalloped arch so ROOM #XXXXXX and subtitles sit with generous clearance inside the dome
    const x1 = lx + s * (isCompact ? 0.032 : 0.065);
    const y1 = sy - dy * 0.44;
    const x2 = lx + s * (isCompact ? 0.13 : 0.19);
    const y2 = sy - dy * 0.77;
    const x3 = lx + s * (isCompact ? 0.28 : 0.345);
    const y3 = sy - dy * 0.93;

    const rx3 = rx - s * (isCompact ? 0.28 : 0.345);
    const rx2 = rx - s * (isCompact ? 0.13 : 0.19);
    const rx1 = rx - s * (isCompact ? 0.032 : 0.065);

    return [
      `M ${cx.toFixed(1)} ${py.toFixed(1)}`,
      `C ${(cx + s * 0.085).toFixed(1)} ${(py + 1).toFixed(1)}, ${(rx3 - s * 0.05).toFixed(1)} ${(y3 + 2).toFixed(1)}, ${rx3.toFixed(1)} ${y3.toFixed(1)}`,
      `C ${(rx3 + s * 0.055).toFixed(1)} ${(y3 - 3).toFixed(1)}, ${(rx2 - s * 0.045).toFixed(1)} ${(y2 - 12).toFixed(1)}, ${rx2.toFixed(1)} ${y2.toFixed(1)}`,
      `C ${(rx2 + s * 0.045).toFixed(1)} ${(y2 + 5).toFixed(1)}, ${(rx1 - s * 0.03).toFixed(1)} ${(y1 - 16).toFixed(1)}, ${rx1.toFixed(1)} ${y1.toFixed(1)}`,
      `C ${(rx1 + s * 0.025).toFixed(1)} ${(y1 + 5).toFixed(1)}, ${rx.toFixed(1)} ${(sy - 26).toFixed(1)}, ${rx.toFixed(1)} ${sy.toFixed(1)}`,
      `L ${rx.toFixed(1)} ${(by - r).toFixed(1)}`,
      `Q ${rx.toFixed(1)} ${by.toFixed(1)}, ${(rx - r).toFixed(1)} ${by.toFixed(1)}`,
      `L ${(lx + r).toFixed(1)} ${by.toFixed(1)}`,
      `Q ${lx.toFixed(1)} ${by.toFixed(1)}, ${lx.toFixed(1)} ${(by - r).toFixed(1)}`,
      `L ${lx.toFixed(1)} ${sy.toFixed(1)}`,
      `C ${lx.toFixed(1)} ${(sy - 26).toFixed(1)}, ${(x1 - s * 0.025).toFixed(1)} ${(y1 + 5).toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`,
      `C ${(x1 + s * 0.03).toFixed(1)} ${(y1 - 16).toFixed(1)}, ${(x2 - s * 0.045).toFixed(1)} ${(y2 + 5).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`,
      `C ${(x2 + s * 0.045).toFixed(1)} ${(y2 - 12).toFixed(1)}, ${(x3 - s * 0.055).toFixed(1)} ${(y3 - 3).toFixed(1)}, ${x3.toFixed(1)} ${y3.toFixed(1)}`,
      `C ${(x3 + s * 0.05).toFixed(1)} ${(y3 + 2).toFixed(1)}, ${(cx - s * 0.085).toFixed(1)} ${(py + 1).toFixed(1)}, ${cx.toFixed(1)} ${py.toFixed(1)}`,
      'Z',
    ].join(' ');
  };

  const outerArch = buildArchPath(0);
  const innerArch = buildArchPath(span > 480 ? 8 : 6);

  const goldId = `${idPrefix}GoldBorderGrad`;
  const chamberId = `${idPrefix}ChamberFillGrad`;
  const domeId = `${idPrefix}DomeAuraGrad`;

  return (
    <div ref={hostRef} className="lobby-jharokha-frame-layer" aria-hidden="true">
      <svg className="lobby-jharokha-svg" viewBox={`0 0 ${w} ${h}`} fill="none">
        <defs>
          <linearGradient id={goldId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isWinter ? '#F0F8FF' : '#FFE89E'} />
            <stop offset="30%" stopColor="#F4C14F" />
            <stop offset="70%" stopColor={isWinter ? '#8DC2EC' : '#D69428'} />
            <stop offset="100%" stopColor="#F2C15A" />
          </linearGradient>
          <linearGradient id={chamberId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isWinter ? '#112E54' : '#0D2240'} stopOpacity="0.93" />
            <stop offset="55%" stopColor={isWinter ? '#0B203E' : '#091830'} stopOpacity="0.94" />
            <stop offset="100%" stopColor={isWinter ? '#07162C' : '#061225'} stopOpacity="0.96" />
          </linearGradient>
          <radialGradient id={domeId} cx="50%" cy="18%" r="45%">
            <stop offset="0%" stopColor={isWinter ? '#3978BA' : '#26548D'} stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0D2240" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Glassy midnight arch chamber */}
        <path d={outerArch} fill={`url(#${chamberId})`} />
        <path d={outerArch} fill={`url(#${domeId})`} />

        {/* Subtle mandala halo behind upper dome */}
        <g opacity="0.16" transform={`translate(${cx}, ${peakY + 95})`}>
          <circle cx="0" cy="0" r="88" stroke="#6FA2DC" strokeWidth="1.2" strokeDasharray="4 6" />
          <circle cx="0" cy="0" r="62" stroke="#F4C14F" strokeWidth="1" />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <path
              key={deg}
              d="M0 -84 C10 -58 10 -34 0 -18 C-10 -34 -10 -58 0 -84 Z"
              fill="#3567A0"
              fillOpacity="0.32"
              stroke="#6FA2DC"
              strokeWidth="0.9"
              transform={`rotate(${deg})`}
            />
          ))}
        </g>

        {/* Outer bright gold border + inner recessed hairline */}
        <path d={outerArch} stroke={`url(#${goldId})`} strokeWidth={isCompact ? 3 : 3.4} strokeLinejoin="round" />
        <path d={innerArch} stroke={isWinter ? '#A7D7FA' : '#E4AF48'} strokeOpacity="0.52" strokeWidth="1.2" strokeLinejoin="round" />

        {isWinter && (
          <g className="jharokha-winter-snow" opacity="0.96">
            {/* Lush sculpted snow drifts crowning left & right arch shoulders */}
            <path
              d={`M ${(padX + span * 0.06).toFixed(1)} ${(shoulderY - 68).toFixed(1)} C ${(padX + span * 0.12).toFixed(1)} ${(shoulderY - 122).toFixed(1)}, ${(padX + span * 0.22).toFixed(1)} ${(shoulderY - 154).toFixed(1)}, ${(padX + span * 0.37).toFixed(1)} ${(shoulderY - 155).toFixed(1)} C ${(padX + span * 0.31).toFixed(1)} ${(shoulderY - 144).toFixed(1)}, ${(padX + span * 0.21).toFixed(1)} ${(shoulderY - 130).toFixed(1)}, ${(padX + span * 0.06).toFixed(1)} ${(shoulderY - 68).toFixed(1)} Z`}
              fill="#F6FBFF"
              stroke="#89C0EB"
              strokeWidth="1.6"
            />
            <path
              d={`M ${(w - padX - span * 0.06).toFixed(1)} ${(shoulderY - 68).toFixed(1)} C ${(w - padX - span * 0.12).toFixed(1)} ${(shoulderY - 122).toFixed(1)}, ${(w - padX - span * 0.22).toFixed(1)} ${(shoulderY - 154).toFixed(1)}, ${(w - padX - span * 0.37).toFixed(1)} ${(shoulderY - 155).toFixed(1)} C ${(w - padX - span * 0.31).toFixed(1)} ${(shoulderY - 144).toFixed(1)}, ${(w - padX - span * 0.21).toFixed(1)} ${(shoulderY - 130).toFixed(1)}, ${(w - padX - span * 0.06).toFixed(1)} ${(shoulderY - 68).toFixed(1)} Z`}
              fill="#F6FBFF"
              stroke="#89C0EB"
              strokeWidth="1.6"
            />
            {/* Hanging translucent crystal icicles flanking upper arch eaves */}
            <path
              d={`M ${(padX + span * 0.17).toFixed(1)} ${(shoulderY - 131).toFixed(1)} L ${(padX + span * 0.18).toFixed(1)} ${(shoulderY - 110).toFixed(1)} L ${(padX + span * 0.19).toFixed(1)} ${(shoulderY - 133).toFixed(1)} M ${(padX + span * 0.26).toFixed(1)} ${(shoulderY - 144).toFixed(1)} L ${(padX + span * 0.268).toFixed(1)} ${(shoulderY - 126).toFixed(1)} L ${(padX + span * 0.276).toFixed(1)} ${(shoulderY - 146).toFixed(1)}`}
              fill="#D4ECFF"
              stroke="#9FD2FA"
              strokeWidth="1"
            />
            <path
              d={`M ${(w - padX - span * 0.17).toFixed(1)} ${(shoulderY - 131).toFixed(1)} L ${(w - padX - span * 0.18).toFixed(1)} ${(shoulderY - 110).toFixed(1)} L ${(w - padX - span * 0.19).toFixed(1)} ${(shoulderY - 133).toFixed(1)} M ${(w - padX - span * 0.26).toFixed(1)} ${(shoulderY - 144).toFixed(1)} L ${(w - padX - span * 0.268).toFixed(1)} ${(shoulderY - 126).toFixed(1)} L ${(w - padX - span * 0.276).toFixed(1)} ${(shoulderY - 146).toFixed(1)}`}
              fill="#D4ECFF"
              stroke="#9FD2FA"
              strokeWidth="1"
            />
            {/* Subtle frost crystals beside dome header */}
            <g stroke="#DCF1FF" strokeWidth="1.3" strokeLinecap="round" opacity="0.82">
              <g transform={`translate(${(cx - 128).toFixed(1)}, ${(peakY + 62).toFixed(1)})`}><path d="M0 -7 V7 M-6 -3.5 L6 3.5 M-6 3.5 L6 -3.5" /></g>
              <g transform={`translate(${(cx + 128).toFixed(1)}, ${(peakY + 62).toFixed(1)})`}><path d="M0 -7 V7 M-6 -3.5 L6 3.5 M-6 3.5 L6 -3.5" /></g>
            </g>
          </g>
        )}

        {!isCompact && (
          <>
            <LobbyHangingLanternSvg x={lanternLeftX} y={lanternY} side="left" />
            <LobbyHangingLanternSvg x={lanternRightX} y={lanternY} side="right" />
          </>
        )}

        {/* Apex crest */}
        {apexVariant === 'diamond' ? (
          <VictoryApexDiamondSvg x={cx} y={peakY - 2} />
        ) : (
          <LobbyCrownLotusSvg x={cx} y={peakY} />
        )}
      </svg>
    </div>
  );
});

/** Corner floral petal mandala for all four corners of the midnight lobby sky. */
const LobbyCornerMandalaSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} viewBox="0 0 220 220" fill="none" aria-hidden="true" focusable="false">
    <path
      d="M0 0 H205 C191 30 172 52 146 64 C150 86 138 111 119 125 C119 150 104 170 81 180 C68 205 45 218 0 220 Z"
      fill="#07172C"
    />
    <path
      d="M198 0 C185 27 167 48 142 60 C146 82 135 106 116 121 C116 144 101 165 78 174 C66 198 44 211 0 214 L0 202 C38 197 58 184 68 162 C89 154 103 136 104 113 C122 101 131 80 128 57 C151 45 169 27 180 0 Z"
      fill="#F5BC38"
    />
    <path d="M8 14 C58 8 113 18 145 40 C108 55 54 47 8 14 Z" fill="#E64F38" stroke="#07172C" strokeWidth="2.4" />
    <path d="M18 17 C57 13 96 21 121 35 C90 42 51 36 18 17 Z" fill="#F8C23B" />
    <path d="M10 17 C59 31 104 59 127 89 C89 87 45 60 10 17 Z" fill="#FAF0DA" stroke="#07172C" strokeWidth="2.4" />
    <path d="M16 24 C54 35 87 57 106 79 C76 76 42 55 16 24 Z" fill="#1D8864" />
    <path d="M12 17 C44 62 74 106 87 145 C52 128 24 81 12 17 Z" fill="#E64F38" stroke="#07172C" strokeWidth="2.4" />
    <path d="M18 27 C43 62 65 96 76 124 C50 109 28 71 18 27 Z" fill="#F8C23B" />
    <path d="M8 15 C21 69 32 124 38 166 C11 133 3 76 8 15 Z" fill="#F5BC38" stroke="#07172C" strokeWidth="2.4" />
    <circle cx="14" cy="14" r="18" fill="#F8C23B" stroke="#07172C" strokeWidth="2.4" />
  </svg>
);

/** Midnight or theme-matched twilight palace backdrop: jali lattice, side mandalas, domes & date palms, glowing sunset orb, and floral corners. */
export const LobbyPalaceBackdrop: React.FC<{ boardTheme?: BoardThemeId }> = React.memo(({ boardTheme = 'ivory' }) => {
  const { isWinter } = useSeasonalTheme();
  return (
  <div className="lobby-palace-bg-layer" data-board-theme={boardTheme} aria-hidden="true">
    {/* Subtle sapphire horizon sunset wash on lower left & right */}
    <div className="lobby-twilight-wash" />
    <WinterAuroraCurtain />

    {/* Seamless jali geometric lattice */}
    <svg className="lobby-jali-lattice" width="100%" height="100%">
      <defs>
        <pattern id="lobbyJaliPattern" width="88" height="88" patternUnits="userSpaceOnUse">
          <path
            d="M44 6 L54 34 L82 44 L54 54 L44 82 L34 54 L6 44 L34 34 Z"
            fill="none"
            stroke="#5991D4"
            strokeOpacity="0.09"
            strokeWidth="1.15"
          />
          <circle cx="44" cy="44" r="14" fill="none" stroke="#F4C14F" strokeOpacity="0.07" strokeWidth="0.9" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#lobbyJaliPattern)" />
    </svg>

    {/* Large carved tonal mandala halo behind upper/mid flanks */}
    <svg className="lobby-flank-mandala lfm-top" viewBox="0 0 400 400" fill="none">
      <circle cx="200" cy="200" r="180" stroke="#4D80BD" strokeOpacity="0.22" strokeWidth="1.6" strokeDasharray="6 8" />
      <circle cx="200" cy="200" r="134" stroke="#F4C14F" strokeOpacity="0.14" strokeWidth="1.2" />
      {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5].map((deg) => (
        <path
          key={deg}
          d="M200 22 C214 68 214 114 200 144 C186 114 186 68 200 22 Z"
          fill="#1B4270"
          fillOpacity="0.28"
          stroke="#4F84C4"
          strokeOpacity="0.22"
          strokeWidth="1.2"
          transform={`rotate(${deg} 200 200)`}
        />
      ))}
    </svg>

    {/* Desktop & Mobile twilight desert dunes + palace silhouettes + golden sun */}
    <svg className="lobby-skyline-svg" viewBox="0 0 1440 340" preserveAspectRatio="xMidYMax slice" fill="none">
      <defs>
        <radialGradient id="lobbySunOrb" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE185" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#F5A13B" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#D6602A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lobbyDuneNear" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#122B4A" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#071324" />
        </linearGradient>
      </defs>

      {/* Setting golden sun on right palace horizon + twinkling midnight constellation */}
      <g className="lobby-starfield" fill="#FFE79A">
        <circle className="lobby-star s1" cx="212" cy="46" r="1.8" opacity="0.65" />
        <circle className="lobby-star s2" cx="384" cy="78" r="1.4" opacity="0.55" />
        <circle className="lobby-star s3" cx="560" cy="36" r="1.9" opacity="0.72" />
        <circle className="lobby-star s4" cx="890" cy="42" r="1.7" opacity="0.6" />
        <circle className="lobby-star s5" cx="1075" cy="68" r="1.5" opacity="0.68" />
        <circle className="lobby-star s6" cx="1310" cy="44" r="2" opacity="0.78" />
      </g>
      <circle cx="1296" cy="186" r="76" fill="url(#lobbySunOrb)" opacity="0.4" />
      <circle cx="1296" cy="186" r="34" fill="#F9AE4A" opacity="0.92" />

      {/* Left date palm & palace silhouette */}
      <g fill="#0A1A30" opacity="0.94">
        <path d="M44 260 Q52 212 58 175" stroke="#0A1A30" strokeWidth="6" strokeLinecap="round" />
        <path d="M58 175 C38 164 20 172 10 185 C26 182 40 182 54 182 Z" />
        <path d="M58 175 C44 152 28 148 16 154 C30 159 42 167 55 178 Z" />
        <path d="M58 175 C72 152 88 150 98 158 C84 162 72 169 60 178 Z" />
        <path d="M58 175 C78 168 94 176 102 188 C86 184 72 183 58 182 Z" />
      {/* Left mosque / palace domes & arches */}
        <path d="M74 264 V212 Q84 202 94 212 V264 Z" />
        <path d="M110 264 V188 C110 158 138 140 164 128 C190 140 218 158 218 188 V264 Z" />
        <rect x="159" y="106" width="10" height="24" rx="5" />
        <path d="M236 264 V166 L246 142 L256 166 V264 Z" />
        <path d="M148 258 V226 C148 213 180 213 180 226 V258 Z" fill="#F4A53C" fillOpacity="0.28" />
        <path d="M122 258 V234 C122 225 138 225 138 234 V258 Z" fill="#F4A53C" fillOpacity="0.22" />
        {isWinter && (
          <g fill="#EAF4FF" opacity="0.9">
            <path d="M110 188 C110 158 138 140 164 128 C190 140 218 158 218 188 C196 179 180 182 164 187 C146 181 128 181 110 188 Z" />
            <path d="M74 212 Q84 202 94 212 Q84 208 74 212 Z" />
          </g>
        )}
      </g>

      {/* Right palace skyline & palm silhouette */}
      <g fill="#0A1A30" opacity="0.94">
        <path d="M1210 264 V178 L1220 154 L1230 178 V264 Z" />
        <path d="M1240 264 V196 C1240 172 1264 156 1286 146 C1308 156 1332 172 1332 196 V264 Z" />
        <rect x="1282" y="128" width="8" height="20" rx="4" />
        <path d="M1344 264 V206 Q1354 196 1364 206 V264 Z" />
        <path d="M1392 260 Q1386 212 1380 175" stroke="#0A1A30" strokeWidth="6" strokeLinecap="round" />
        <path d="M1380 175 C1360 166 1344 174 1336 186 C1350 183 1364 182 1378 182 Z" />
        <path d="M1380 175 C1368 152 1352 148 1342 156 C1356 161 1368 169 1379 178 Z" />
        <path d="M1380 175 C1396 152 1412 150 1424 158 C1408 162 1396 169 1382 178 Z" />
        <path d="M1380 175 C1400 168 1416 176 1426 188 C1410 184 1396 183 1382 182 Z" />
        <path d="M1274 258 V230 C1274 218 1298 218 1298 230 V258 Z" fill="#FFB957" fillOpacity="0.32" />
        {isWinter && (
          <g fill="#EAF4FF" opacity="0.9">
            <path d="M1240 196 C1240 172 1264 156 1286 146 C1308 156 1332 172 1332 196 C1312 188 1298 190 1286 194 C1272 189 1256 189 1240 196 Z" />
            <path d="M1344 206 Q1354 196 1364 206 Q1354 202 1344 206 Z" />
          </g>
        )}
      </g>

      {/* Rolling midnight dunes OR frosty snowbanks, snowy evergreens & lanterns across the floor */}
      <path d="M0 262 Q220 224 460 268 T960 262 T1440 258 V340 H0 Z" fill={isWinter ? '#193C68' : 'url(#lobbyDuneNear)'} />
      {isWinter && (
        <g>
          <path
            d="M0 264 Q220 226 460 270 T960 264 T1440 260 L1440 278 T960 282 T460 288 Q220 244 0 280 Z"
            fill="#DCF0FF"
            opacity="0.54"
          />
          <g fill="#123A4A">
            <path d="M46 182 L24 238 H68 Z" />
            <path d="M46 218 L16 286 H76 Z" />
            <path d="M278 212 L254 272 H302 Z" />
            <path d="M1394 182 L1372 238 H1416 Z" />
            <path d="M1394 218 L1364 286 H1424 Z" />
            <path d="M1162 212 L1138 272 H1186 Z" />
          </g>
          <g fill="#F0F8FF" opacity="0.94">
            <path d="M46 182 L31 217 Q46 222 61 217 Z" />
            <path d="M278 212 L262 248 Q278 253 294 248 Z" />
            <path d="M1394 182 L1379 217 Q1394 222 1409 217 Z" />
            <path d="M1162 212 L1146 248 Q1162 253 1178 248 Z" />
          </g>
          <circle cx="96" cy="248" r="34" fill="#FFD264" opacity="0.28" />
          <rect x="88" y="236" width="16" height="22" rx="4" fill="#FFD269" stroke="#0B2242" strokeWidth="2" />
          <path d="M85 237 Q96 228 107 237 Z" fill="#F5FBFF" />
          <circle cx="1344" cy="248" r="34" fill="#FFD264" opacity="0.28" />
          <rect x="1336" y="236" width="16" height="22" rx="4" fill="#FFD269" stroke="#0B2242" strokeWidth="2" />
          <path d="M1333 237 Q1344 228 1355 237 Z" fill="#F5FBFF" />
        </g>
      )}
      <path d="M0 294 Q340 264 720 296 T1440 290 V340 H0 Z" fill={isWinter ? '#0B203B' : '#061224'} />
    </svg>

    {/* Continuous Winter snowfall across Lobby & Victory backgrounds */}
    <WinterSnowfallOverlay variant="bg" tone="dark" />

    {/* Four ornate Indian corner floral mandalas */}
    <LobbyCornerMandalaSvg className="lobby-corner-mandala lcm-tl" />
    <LobbyCornerMandalaSvg className="lobby-corner-mandala lcm-tr" />
    <LobbyCornerMandalaSvg className="lobby-corner-mandala lcm-bl" />
    <LobbyCornerMandalaSvg className="lobby-corner-mandala lcm-br" />
  </div>
  );
});

/** Decorative half-mandala watermark tucked on the right side of each seat slot card. */
export const LobbySlotMandalaSvg: React.FC = () => (
  <svg className="lobby-slot-mandala" viewBox="0 0 110 110" fill="none" aria-hidden="true" focusable="false">
    <circle cx="55" cy="55" r="48" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="3 4" />
    <circle cx="55" cy="55" r="34" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.2" />
    <circle cx="55" cy="55" r="14" stroke="currentColor" strokeOpacity="0.52" strokeWidth="1.4" />
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
      <path
        key={deg}
        d="M55 9 C60 22 60 34 55 41 C50 34 50 22 55 9 Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1"
        transform={`rotate(${deg} 55 55)`}
      />
    ))}
  </svg>
);

export const LobbyClipboardSvg: React.FC = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="8" y="4" width="12" height="16" rx="2" />
    <path d="M16 4V2a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v2" />
    <path d="M4 8v12a2 2 0 0 0 2 2h10" />
  </svg>
);

export const LobbyCodeTagSvg: React.FC = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="16 18 22 12 16 6" />
    <polyline points="8 6 2 12 8 18" />
    <line x1="14" y1="4" x2="10" y2="20" />
  </svg>
);

export const LobbyQrSvg: React.FC = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14 14h3v3h-3zM19 14v3M14 21h7v-2" />
  </svg>
);

export const LobbyHourglassSvg: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 2h12" />
    <path d="M6 22h12" />
    <path d="M7 2v4.5c0 2.5 5 5.5 5 5.5s5-3 5-5.5V2" />
    <path d="M7 22v-4.5c0-2.5 5-5.5 5-5.5s5 3 5 5.5V22" />
  </svg>
);

export const LobbyUsersSvg: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="9" cy="8" r="3.4" />
    <path d="M2.5 19.5c0-3 2.9-5 6.5-5s6.5 2 6.5 5v.5h-13v-.5Z" />
    <circle cx="16.5" cy="9.2" r="2.6" opacity="0.82" />
    <path d="M16 14.8c2.9.2 5.2 1.8 5.2 4.4v.8h-4.6v-.8c0-1.6-.6-3.1-1.6-4.1.3-.2.6-.3 1-.3Z" opacity="0.82" />
  </svg>
);

export const LobbyLeaveSvg: React.FC = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <polyline points="16 17 21 12 16 7" />
    <line x1="21" y1="12" x2="9" y2="12" />
  </svg>
);

export const LobbyPlaySvg: React.FC = () => (
  <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M4 2.6 L13.5 8 L4 13.4 Z" />
  </svg>
);

export const LobbyCrownSvg: React.FC = () => (
  <svg width="17" height="14" viewBox="0 0 20 16" fill="none" aria-hidden="true">
    <path
      d="M2.2 13L1 4.5L6.2 8.2L10 2L13.8 8.2L19 4.5L17.8 13H2.2Z"
      fill="#F7C23C"
      stroke="#0D1C2E"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <rect x="2.2" y="13" width="15.6" height="2" rx="1" fill="#E39D1E" />
  </svg>
);

export const LobbyButtonFlourishSvg: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <svg
    className={`lobby-cta-flourish lobby-cta-flourish-${side}`}
    width="22"
    height="20"
    viewBox="0 0 22 20"
    fill="none"
    aria-hidden="true"
  >
    {/* Ornate Mughal diamond & scrolling lotus tendril flanking CTA pill */}
    <path d="M18 10 L14 6.8 L10 10 L14 13.2 Z" fill="#F4C24D" />
    <path d="M9.5 10 C7.5 6.2 4.5 4.2 1.8 4 C3.8 6.4 5.2 8.2 6.5 10 C5.2 11.8 3.8 13.6 1.8 16 C4.5 15.8 7.5 13.8 9.5 10 Z" fill="#E3AB37" />
    <circle cx="1.8" cy="10" r="1.15" fill="#FFE79A" />
  </svg>
);
