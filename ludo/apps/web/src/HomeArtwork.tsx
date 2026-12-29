import React, { useEffect, useRef, useState } from 'react';
import { AudioEngine } from './AudioEngine';
import type { BoardThemeId, PawnSkinId } from './board/palette';
import { useSeasonalTheme } from './seasonalTheme';
import { WinterCrestSnowOverlay, WinterRibbonBanner, WinterSnowfallOverlay } from './WinterPrimitives';
import { useD3Impulse, useD3InteractiveTilt } from './motion/useD3Motion';

/**
 * Shallow corner mandala tailored for top corners so it frames the circular avatar
 * without extending under the player's name or XP bar.
 */
const TopCornerMandalaSvg: React.FC<{ className?: string; isWinter?: boolean }> = ({
  className = '',
  isWinter = false,
}) => (
  <svg
    className={className}
    viewBox="0 0 220 150"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M0 0 H212 C192 28 164 42 132 45 C124 68 104 86 78 93 C64 118 36 138 0 146 Z"
      fill="#0E2744"
    />
    <path
      d="M206 0 C186 25 160 39 128 42 C121 64 101 81 75 88 C62 112 34 131 0 139 L0 128 C30 121 55 103 67 81 C92 74 111 58 117 36 C149 34 173 21 190 0 Z"
      fill="#F5B429"
    />
    <path
      d="M214 0 C193 28 166 44 133 47 C125 71 105 90 78 97 C64 123 36 142 0 149"
      stroke="#E2513A"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <path
      d="M8 10 C64 4 118 10 152 24 C114 34 62 30 8 10 Z"
      fill="#E54F38"
      stroke="#0E2744"
      strokeWidth="2.5"
    />
    <path
      d="M10 16 C56 26 96 46 116 70 C80 68 42 46 10 16 Z"
      fill="#FAF0DA"
      stroke="#0E2744"
      strokeWidth="2.5"
    />
    <path
      d="M18 20 C52 28 82 44 98 62 C70 59 40 42 18 20 Z"
      fill="#1E8562"
    />
    <path
      d="M6 16 C28 52 46 88 54 118 C28 102 10 62 6 16 Z"
      fill="#F5B429"
      stroke="#0E2744"
      strokeWidth="2.5"
    />
    <path
      className="home-corner-star"
      d="M156 16 L159 10 L162 16 L168 19 L162 22 L159 28 L156 22 L150 19 Z"
      fill="#F8C23B"
    />
    <path
      className="home-corner-star star-alt"
      d="M92 66 L94 61 L96 66 L101 68 L96 70 L94 75 L92 70 L87 68 Z"
      fill="#FAF0DA"
    />
    {isWinter && (
      <g className="winter-corner-frost">
        <path
          d="M210 0 C192 24 166 39 132 43 C124 67 104 85 78 92 C64 117 36 136 0 144"
          stroke="#DFF0FF"
          strokeOpacity="0.88"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M158 18 L161 11 L164 18 L171 21 L164 24 L161 31 L158 24 L151 21 Z"
          fill="#FFFFFF"
          opacity="0.85"
        />
      </g>
    )}
  </svg>
);

/**
 * Rich bottom-corner floral mandala medallion in deep navy, warm gold, coral red, and jade teal.
 */
const BottomCornerMandalaSvg: React.FC<{ className?: string; isWinter?: boolean }> = ({
  className = '',
  isWinter = false,
}) => (
  <svg
    className={className}
    viewBox="0 0 260 260"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    {/* Outer navy corner mass */}
    <path
      d="M0 0 H238 C224 34 202 58 172 72 C176 98 164 126 142 143 C142 170 124 194 97 205 C83 233 56 250 22 257 L0 260 Z"
      fill="#0E2744"
    />
    {/* Warm gold scalloped ribbon border */}
    <path
      d="M233 0 C220 31 198 54 170 67 C173 94 162 122 140 139 C140 165 122 189 95 200 C81 227 54 244 20 251 L0 256 L0 241 C48 232 74 214 86 189 C112 179 127 159 127 133 C148 119 158 94 155 68 C182 54 202 33 214 0 Z"
      fill="#F5B429"
    />
    {/* Fine terracotta outer scalloped contour */}
    <path
      d="M241 0 C227 35 204 60 174 74 C177 102 165 131 142 148 C140 175 123 199 94 210 C80 238 52 255 15 260"
      stroke="#E2513A"
      strokeWidth="3.8"
      strokeLinecap="round"
    />

    {/* Radiating outer coral & gold pointed lotus petals */}
    <g>
      <path
        d="M8 15 C68 9 130 22 165 46 C123 62 64 53 8 15 Z"
        fill="#E54F38"
        stroke="#0E2744"
        strokeWidth="3.2"
      />
      <path d="M18 19 C64 15 110 24 139 41 C104 49 58 42 18 19 Z" fill="#F6B92B" />

      <path
        d="M11 20 C68 36 121 68 147 104 C103 102 52 70 11 20 Z"
        fill="#FAF0DA"
        stroke="#0E2744"
        strokeWidth="3.2"
      />
      <path d="M18 26 C62 40 101 66 123 92 C88 89 48 64 18 26 Z" fill="#1E8562" />

      <path
        d="M13 20 C51 73 86 124 101 168 C61 148 28 93 13 20 Z"
        fill="#E54F38"
        stroke="#0E2744"
        strokeWidth="3.2"
      />
      <path d="M20 31 C49 71 74 111 87 143 C57 126 31 82 20 31 Z" fill="#F8C23B" />

      <path
        d="M8 18 C24 80 37 144 44 194 C13 154 2 88 8 18 Z"
        fill="#F5B429"
        stroke="#0E2744"
        strokeWidth="3.2"
      />
      <path d="M13 35 C24 82 31 128 35 166 C15 135 9 84 13 35 Z" fill="#E4503A" />
    </g>

    {/* Inner layered mandala hub */}
    <path d="M0 0 H116 C110 35 90 68 62 88 C42 106 20 116 0 118 Z" fill="#0E2744" />
    <path
      d="M0 0 H96 C90 29 73 55 49 71 C33 86 16 95 0 97 Z"
      fill="#1A7D5C"
      stroke="#F5B429"
      strokeWidth="3.2"
    />
    <path
      d="M0 0 H68 C62 20 50 38 33 50 C22 59 11 66 0 68 Z"
      fill="#E54F38"
      stroke="#FAF0DA"
      strokeWidth="2.8"
    />
    <circle cx="15" cy="15" r="20" fill="#F6B92B" stroke="#0E2744" strokeWidth="3.2" />

    {/* Gold 4-point decorative stars nested in navy */}
    <path className="home-corner-star" d="M184 33 L188 24 L192 33 L201 37 L192 41 L188 50 L184 41 L175 37 Z" fill="#F8C23B" />
    <path className="home-corner-star star-alt" d="M114 141 L117 133 L120 141 L128 144 L120 147 L117 155 L114 147 L106 144 Z" fill="#FAF0DA" />
    <path className="home-corner-star" d="M35 204 L38 196 L41 204 L49 207 L41 210 L38 218 L35 210 L27 207 Z" fill="#F8C23B" />
    {isWinter && (
      <g className="winter-corner-snow-drift">
        {/* Soft cast ice shadow under snow drift along top/outer contour (flipped Y maps +Y up on screen) */}
        <path
          d="M242 2 C233 24 218 50 184 68 C186 92 174 122 149 141 C150 169 130 194 102 206 C88 232 58 249 20 258 L2 260 L2 246 C44 242 74 226 88 201 C116 190 134 166 134 139 C158 122 169 94 166 68 C196 54 218 30 232 2 Z"
          fill="rgba(14, 39, 68, 0.2)"
        />
        {/* Sculpted layered snow cushion perched along the arch outer ridge */}
        <path
          d="M245 0 C244 22 232 45 206 60 C197 65 186 67 180 76 C185 98 176 124 156 140 C158 152 152 168 140 180 C128 192 115 204 104 216 C92 239 64 256 26 260 L0 260 L0 245 C36 244 64 231 82 208 C92 195 108 188 121 174 C132 162 136 144 137 132 C158 118 168 94 163 69 C189 56 212 36 226 4 C230 -2 245 -2 245 0 Z"
          fill="#F4FAFF"
          stroke="#9DC2E4"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Glacial cool-blue inner contour shading giving volume to the corner snow drift */}
        <path
          d="M232 4 C218 34 195 54 168 67 C173 93 162 118 141 133 C140 150 133 167 120 179 C108 190 95 198 85 210 C68 232 40 246 4 249 L4 256 C40 253 68 240 87 219 C98 206 111 197 125 185 C139 172 147 154 148 136 C168 121 178 96 174 71 C200 58 223 36 237 4 Z"
          fill="#C0DBF2"
        />
        {/* Fluffy sunlit snow ridges */}
        <path
          d="M241 6 C235 28 219 49 194 61 C186 65 180 71 178 82 C180 102 172 122 154 137 C154 152 146 169 131 182 C116 196 105 206 94 221 C78 242 50 254 12 257"
          stroke="#FFFFFF"
          strokeWidth="4.2"
          strokeLinecap="round"
          opacity="0.92"
        />
        <circle cx="195" cy="54" r="3" fill="#FFFFFF" />
        <circle cx="151" cy="148" r="2.6" fill="#FFFFFF" />
        <circle cx="79" cy="226" r="2.8" fill="#FFFFFF" />
      </g>
    )}
  </svg>
);

/**
 * Top-center hanging scalloped mandala notch shown on compact/mobile viewports,
 * matching the centered top crown border in the mobile reference.
 */
const TopCenterArchSvg: React.FC = () => (
  <svg
    className="home-top-arch"
    viewBox="0 0 180 76"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <path
      d="M4 0 C22 18 42 36 66 44 C73 60 81 68 90 73 C99 68 107 60 114 44 C138 36 158 18 176 0 Z"
      fill="#0E2744"
    />
    <path
      d="M14 0 C30 16 48 31 70 38 C76 52 82 59 90 64 C98 59 104 52 110 38 C132 31 150 16 166 0"
      stroke="#F5B429"
      strokeWidth="4"
      fill="none"
    />
    <path
      d="M90 6 C80 26 80 45 90 60 C100 45 100 26 90 6 Z"
      fill="#E54F38"
      stroke="#FAF0DA"
      strokeWidth="2"
    />
    <path
      d="M84 4 C64 14 54 28 54 41 C68 38 78 25 84 4 Z"
      fill="#F6B92B"
      stroke="#0E2744"
      strokeWidth="2"
    />
    <path
      d="M96 4 C116 14 126 28 126 41 C112 38 102 25 96 4 Z"
      fill="#F6B92B"
      stroke="#0E2744"
      strokeWidth="2"
    />
    <path d="M68 2 C46 8 34 18 32 28 C46 27 59 18 68 2 Z" fill="#1E8562" />
    <path d="M112 2 C134 8 146 18 148 28 C134 27 121 18 112 2 Z" fill="#1E8562" />
    <circle cx="90" cy="8" r="8" fill="#1E8562" stroke="#F6B92B" strokeWidth="2.5" />
  </svg>
);

const SCENIC_PALETTES: Record<
  BoardThemeId,
  {
    skyTop: string;
    skyMid: string;
    skyBot: string;
    floorTop: string;
    floorMid: string;
    floorBot: string;
    palaceTop: string;
    palaceBot: string;
    archGlow: string;
    gridStroke: string;
    cloudFill: string;
    beamFill: string;
  }
> = {
  ivory: {
    skyTop: '#FFF9EB',
    skyMid: '#FBF0D9',
    skyBot: '#F6E3BE',
    floorTop: '#F8E7C8',
    floorMid: '#FBF0DB',
    floorBot: '#F5E1BB',
    palaceTop: '#F1D1AA',
    palaceBot: '#F7E3C6',
    archGlow: '#FDE8B0',
    gridStroke: '#E5C69A',
    cloudFill: '#F5DFBE',
    beamFill: '#FFE8A8',
  },
  midnight: {
    skyTop: '#0A152B',
    skyMid: '#102140',
    skyBot: '#162C54',
    floorTop: '#13274A',
    floorMid: '#0F203E',
    floorBot: '#09142A',
    palaceTop: '#1A345E',
    palaceBot: '#112546',
    archGlow: '#F7C948',
    gridStroke: '#4D7DB8',
    cloudFill: '#1D3763',
    beamFill: '#6BA4E8',
  },
  sandstone: {
    skyTop: '#FFF0E6',
    skyMid: '#F8DACE',
    skyBot: '#EFC2B0',
    floorTop: '#F1C6B3',
    floorMid: '#F7D7C7',
    floorBot: '#E9B39D',
    palaceTop: '#DEA18B',
    palaceBot: '#EABCAE',
    archGlow: '#FFD99B',
    gridStroke: '#CE8C76',
    cloudFill: '#F6D1C2',
    beamFill: '#FFD59E',
  },
  jade: {
    skyTop: '#EEFBF4',
    skyMid: '#DCF3E7',
    skyBot: '#C5E8D6',
    floorTop: '#C9EBD8',
    floorMid: '#E2F6EB',
    floorBot: '#B7E0CA',
    palaceTop: '#9ECDB6',
    palaceBot: '#C2E3D2',
    archGlow: '#FDEAA8',
    gridStroke: '#6CA98C',
    cloudFill: '#CEEBD9',
    beamFill: '#D4FCE2',
  },
};

const WINTER_SCENIC_PALETTES: Record<
  BoardThemeId,
  {
    skyTop: string;
    skyMid: string;
    skyBot: string;
    floorTop: string;
    floorMid: string;
    floorBot: string;
    palaceTop: string;
    palaceBot: string;
    archGlow: string;
    gridStroke: string;
    cloudFill: string;
    beamFill: string;
    pineDark: string;
    pineMid: string;
    snowMain: string;
    snowShade: string;
  }
> = {
  ivory: {
    skyTop: '#FFF5E6',
    skyMid: '#CBE0F5',
    skyBot: '#A8CBEB',
    floorTop: '#DCEAF8',
    floorMid: '#F2F6FC',
    floorBot: '#D1E3F5',
    palaceTop: '#9FBEDB',
    palaceBot: '#CCE0F3',
    archGlow: '#FFE6A3',
    gridStroke: '#B2CBE2',
    cloudFill: '#EEF6FE',
    beamFill: '#FFEBC2',
    pineDark: '#1A4249',
    pineMid: '#2D6266',
    snowMain: '#FFFFFF',
    snowShade: '#AED0EE',
  },
  midnight: {
    skyTop: '#0C1E3A',
    skyMid: '#132D54',
    skyBot: '#1B3F72',
    floorTop: '#16325C',
    floorMid: '#102649',
    floorBot: '#091832',
    palaceTop: '#244A7E',
    palaceBot: '#16325A',
    archGlow: '#FFD97A',
    gridStroke: '#5B92D0',
    cloudFill: '#294E82',
    beamFill: '#8AC2F8',
    pineDark: '#0E2F3A',
    pineMid: '#1D5260',
    snowMain: '#EBF5FF',
    snowShade: '#7FAFD9',
  },
  sandstone: {
    skyTop: '#FDF4F1',
    skyMid: '#DFEAF6',
    skyBot: '#C6D9EE',
    floorTop: '#E5DFEB',
    floorMid: '#F5ECF0',
    floorBot: '#D6DFEE',
    palaceTop: '#BAACC6',
    palaceBot: '#DFD2DE',
    archGlow: '#FFE3A8',
    gridStroke: '#B9B8CE',
    cloudFill: '#F2EEF7',
    beamFill: '#FFE6BA',
    pineDark: '#264552',
    pineMid: '#3C6974',
    snowMain: '#FFFFFF',
    snowShade: '#C1D8EF',
  },
  jade: {
    skyTop: '#EFFBF7',
    skyMid: '#CFE8EC',
    skyBot: '#B4D6E4',
    floorTop: '#CBE6E5',
    floorMid: '#E9F6F5',
    floorBot: '#BCDCE0',
    palaceTop: '#8FBAC0',
    palaceBot: '#BBDADF',
    archGlow: '#FFECAD',
    gridStroke: '#83B6BE',
    cloudFill: '#E6F7F7',
    beamFill: '#DFFCEE',
    pineDark: '#13403A',
    pineMid: '#24665B',
    snowMain: '#FFFFFF',
    snowShade: '#AED6DC',
  },
};

const WinterPineTree: React.FC<{
  x: number;
  y: number;
  scale?: number;
  pineDark: string;
  pineMid: string;
  snowMain: string;
  snowShade: string;
}> = ({ x, y, scale = 1, pineDark, pineMid, snowMain, snowShade }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Layered snow-weighted evergreen pine */}
    <path d="M0 -84 L-20 -48 L20 -48 Z" fill={pineMid} />
    <path d="M0 -60 L-29 -18 L29 -18 Z" fill={pineDark} />
    <path d="M0 -34 L-38 14 L38 14 Z" fill={pineDark} />
    {/* Organic snow boughs resting on each pine tier */}
    <path
      d="M0 -85 L-13 -62 Q-6 -56 0 -61 Q7 -56 14 -62 Z"
      fill={snowMain}
    />
    <path
      d="M-19 -44 Q-10 -34 0 -40 Q10 -34 19 -44 Q8 -49 0 -46 Q-9 -49 -19 -44 Z"
      fill={snowMain}
    />
    <path
      d="M-28 -15 Q-14 -3 0 -10 Q14 -3 28 -15 Q16 -22 0 -18 Q-16 -22 -28 -15 Z"
      fill={snowMain}
    />
    <path
      d="M-36 12 Q-18 22 0 15 Q18 22 36 12 Q18 7 0 10 Q-18 7 -36 12 Z"
      fill={snowShade}
      opacity="0.88"
    />
  </g>
);

/**
 * Full-bleed palace backdrop responsive to active boardTheme and Seasonal Edition
 * across Desktop & Mobile horizons.
 */
export const HomeScenicBackdrop: React.FC<{ boardTheme?: BoardThemeId }> = React.memo(({
  boardTheme = 'ivory',
}) => {
  const { isWinter } = useSeasonalTheme();
  const classicPal = SCENIC_PALETTES[boardTheme] ?? SCENIC_PALETTES.ivory;
  const winterPal = WINTER_SCENIC_PALETTES[boardTheme] ?? WINTER_SCENIC_PALETTES.ivory;
  const pal = isWinter ? winterPal : classicPal;

  return (
  <div className="home-scenic-layer" data-board-theme={boardTheme} aria-hidden="true">
    {/* Desktop Scenic Horizon (16:10 / 16:9 framing) */}
    <svg
      className="home-palace-horizon home-palace-desktop"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <defs>
        <radialGradient id="homeParchmentGlowD" cx="50%" cy="38%" r="65%">
          <stop offset="0%" stopColor={pal.skyTop} />
          <stop offset="58%" stopColor={pal.skyMid} />
          <stop offset="100%" stopColor={pal.skyBot} />
        </radialGradient>
        <linearGradient id="homeFloorGradD" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.floorTop} />
          <stop offset="45%" stopColor={pal.floorMid} />
          <stop offset="100%" stopColor={pal.floorBot} />
        </linearGradient>
        <linearGradient id="palaceSilhouetteD" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.palaceTop} />
          <stop offset="100%" stopColor={pal.palaceBot} />
        </linearGradient>
      </defs>

      <rect width="1440" height="900" fill="url(#homeParchmentGlowD)" />

      {/* Warm Celestial Palace Sunbeams fanning across the courtyard sky */}
      <g className="home-sunbeams" opacity="0.22">
        <polygon points="720,60 440,560 560,560" fill={pal.beamFill} />
        <polygon points="720,60 660,560 780,560" fill={pal.skyTop} />
        <polygon points="720,60 880,560 1000,560" fill={pal.beamFill} />
      </g>

      {(boardTheme === 'midnight' || isWinter) && (
        <g className="home-midnight-stars" fill={isWinter ? '#FFFFFF' : '#FFE79A'}>
          <circle className="home-twinkle t-1" cx="260" cy="112" r="2" opacity={isWinter ? 0.78 : 0.7} />
          <circle className="home-twinkle t-2" cx="468" cy="84" r="1.6" opacity={isWinter ? 0.65 : 0.6} />
          <circle className="home-twinkle t-3" cx="615" cy="148" r="1.8" opacity={isWinter ? 0.68 : 0.55} />
          <circle className="home-twinkle t-4" cx="842" cy="130" r="1.9" opacity={isWinter ? 0.72 : 0.62} />
          <circle className="home-twinkle t-1" cx="1010" cy="88" r="1.7" opacity={isWinter ? 0.75 : 0.68} />
          <circle className="home-twinkle t-3" cx="1220" cy="122" r="2.1" opacity={isWinter ? 0.8 : 0.75} />
          {isWinter && (
            <>
              <path className="home-twinkle t-2" d="M372 132 L374.5 125 L377 132 L384 134.5 L377 137 L374.5 144 L372 137 L365 134.5 Z" opacity="0.95" />
              <path className="home-twinkle t-4" d="M1078 142 L1080.5 135 L1083 142 L1090 144.5 L1083 147 L1080.5 154 L1078 147 L1071 144.5 Z" opacity="0.95" />
              <path className="home-twinkle t-1" d="M148 168 L150 162 L152 168 L158 170 L152 172 L150 178 L148 172 L142 170 Z" opacity="0.88" />
              <path className="home-twinkle t-3" d="M1292 174 L1294 168 L1296 174 L1302 176 L1296 178 L1294 184 L1292 178 L1286 176 Z" opacity="0.88" />
              <circle className="home-twinkle t-2" cx="94" cy="96" r="3" opacity="0.72" />
              <circle className="home-twinkle t-4" cx="542" cy="108" r="2.6" opacity="0.65" />
              <circle className="home-twinkle t-1" cx="912" cy="92" r="2.8" opacity="0.68" />
              <circle className="home-twinkle t-3" cx="1356" cy="98" r="3" opacity="0.75" />
            </>
          )}
        </g>
      )}

      {/* Distant gliding royal swiftlet silhouettes across upper twilight sky */}
      <g className="home-sky-birds" stroke={pal.palaceTop} strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.65">
        <path d="M480 156 Q489 148 498 156 Q507 148 516 156" />
        <path d="M930 144 Q938 137 946 144 Q954 137 962 144" />
      </g>

      {/* Soft horizon clouds */}
      <g fill={pal.cloudFill} opacity="0.72">
        <path className="home-cloud-left" d="M128 242 H286 C294 242 298 232 291 226 C284 220 272 221 264 223 C257 206 238 197 220 202 C208 205 198 214 192 222 C182 217 167 219 158 228 C149 225 135 228 128 242 Z" />
        <path className="home-cloud-right" d="M1125 224 H1310 C1319 224 1323 212 1315 206 C1306 199 1292 201 1283 204 C1274 185 1252 176 1231 182 C1217 186 1207 195 1200 205 C1189 199 1173 202 1164 211 C1153 208 1134 212 1125 224 Z" />
      </g>

      {/* Left Palace Cluster */}
      <g fill="url(#palaceSilhouetteD)" opacity="0.9">
        <path d="M300 226 L300 245 M294 234 H306" stroke={pal.palaceTop} strokeWidth="3" strokeLinecap="round" />
        <path d="M238 352 C238 294 268 258 300 244 C332 258 362 294 362 352 Z" />
        <rect x="228" y="348" width="144" height="150" rx="2" />
        <path d="M174 300 C174 275 188 258 202 250 C216 258 230 275 230 300 Z" />
        <rect x="168" y="298" width="68" height="200" />
        <path d="M140 318 C140 306 146 298 152 294 C158 298 164 306 164 318 Z" />
        <rect x="142" y="317" width="20" height="181" />
        <path d="M376 348 C376 322 392 308 408 300 C424 308 440 322 440 348 Z" />
        <rect x="370" y="346" width="76" height="152" />
        <path d="M84 374 C84 352 98 340 112 332 C126 340 140 352 140 374 Z" />
        <rect x="70" y="372" width="84" height="126" />
        <g fill={pal.archGlow} fillOpacity={boardTheme === 'midnight' ? 0.55 : 0.92}>
          <path d="M276 462 V412 C276 394 300 382 300 382 C300 382 324 394 324 412 V462 Z" />
          <path d="M188 462 V420 C188 406 202 397 202 397 C202 397 216 406 216 420 V462 Z" />
          <path d="M394 462 V426 C394 415 408 408 408 408 C408 408 422 415 422 426 V462 Z" />
        </g>
        {isWinter && (
          <g className="palace-dome-snow">
            <path d="M238 352 C238 294 268 258 300 244 C332 258 362 294 362 352 C345 341 322 339 300 347 C276 339 254 342 238 352 Z" fill={winterPal.snowMain} opacity="0.96" />
            <path d="M174 300 C174 275 188 258 202 250 C216 258 230 275 230 300 C218 293 204 294 192 299 C183 295 178 297 174 300 Z" fill={winterPal.snowMain} opacity="0.94" />
            <path d="M376 348 C376 322 392 308 408 300 C424 308 440 322 440 348 C426 341 408 342 394 347 C386 343 380 345 376 348 Z" fill={winterPal.snowMain} opacity="0.92" />
            <path d="M84 374 C84 352 98 340 112 332 C126 340 140 352 140 374 C128 367 110 368 96 373 Z" fill={winterPal.snowMain} opacity="0.9" />
          </g>
        )}
      </g>

      {/* Right Palace Cluster */}
      <g fill="url(#palaceSilhouetteD)" opacity="0.9">
        <path d="M1140 226 L1140 245 M1134 234 H1146" stroke={pal.palaceTop} strokeWidth="3" strokeLinecap="round" />
        <path d="M1078 352 C1078 294 1108 258 1140 244 C1172 258 1202 294 1202 352 Z" />
        <rect x="1068" y="348" width="144" height="150" rx="2" />
        <path d="M1210 300 C1210 275 1224 258 1238 250 C1252 258 1266 275 1266 300 Z" />
        <rect x="1204" y="298" width="68" height="200" />
        <path d="M1276 318 C1276 306 1282 298 1288 294 C1294 298 1300 306 1300 318 Z" />
        <rect x="1278" y="317" width="20" height="181" />
        <path d="M1000 348 C1000 322 1016 308 1032 300 C1048 308 1064 322 1064 348 Z" />
        <rect x="994" y="346" width="76" height="152" />
        <path d="M1300 374 C1300 352 1314 340 1328 332 C1342 340 1356 352 1356 374 Z" />
        <rect x="1286" y="372" width="84" height="126" />
        <g fill={pal.archGlow} fillOpacity={boardTheme === 'midnight' ? 0.55 : 0.92}>
          <path d="M1116 462 V412 C1116 394 1140 382 1140 382 C1140 382 1164 394 1164 412 V462 Z" />
          <path d="M1224 462 V420 C1224 406 1238 397 1238 397 C1238 397 1252 406 1252 420 V462 Z" />
          <path d="M1018 462 V426 C1018 415 1032 408 1032 408 C1032 408 1046 415 1046 426 V462 Z" />
        </g>
        {isWinter && (
          <g className="palace-dome-snow">
            <path d="M1078 352 C1078 294 1108 258 1140 244 C1172 258 1202 294 1202 352 C1185 341 1162 339 1140 347 C1116 339 1094 342 1078 352 Z" fill={winterPal.snowMain} opacity="0.96" />
            <path d="M1210 300 C1210 275 1224 258 1238 250 C1252 258 1266 275 1266 300 C1254 293 1240 294 1228 299 C1219 295 1214 297 1210 300 Z" fill={winterPal.snowMain} opacity="0.94" />
            <path d="M1000 348 C1000 322 1016 308 1032 300 C1048 308 1064 322 1064 348 C1050 341 1032 342 1018 347 C1010 343 1004 345 1000 348 Z" fill={winterPal.snowMain} opacity="0.92" />
            <path d="M1300 374 C1300 352 1314 340 1328 332 C1342 340 1356 352 1356 374 C1344 367 1326 368 1312 373 Z" fill={winterPal.snowMain} opacity="0.9" />
          </g>
        )}
      </g>

      {/* Lush horizon foliage OR Snow-covered pine evergreens & soft drifts */}
      {isWinter ? (
        <g>
          <WinterPineTree x={38} y={472} scale={1.18} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <WinterPineTree x={108} y={456} scale={1.48} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <WinterPineTree x={184} y={482} scale={0.96} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <WinterPineTree x={256} y={492} scale={0.78} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />

          <WinterPineTree x={1402} y={472} scale={1.18} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <WinterPineTree x={1332} y={456} scale={1.48} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <WinterPineTree x={1256} y={482} scale={0.96} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <WinterPineTree x={1184} y={492} scale={0.78} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />

          {/* Soft low-lying winter horizon frost mist + sweeping snowbanks along horizon edge */}
          <rect x="0" y="452" width="1440" height="72" fill="#E8F6FF" opacity="0.22" />
          <path d="M0 478 Q320 456 720 476 T1440 468 V518 H0 Z" fill="#F2F9FF" opacity="0.26" />
          <path d="M-20 492 Q130 462 320 492 L360 518 L-20 526 Z" fill={winterPal.snowMain} opacity="0.92" />
          <path d="M-20 508 Q120 484 290 508 L-20 532 Z" fill={winterPal.snowShade} opacity="0.55" />
          <path d="M1460 492 Q1310 462 1120 492 L1080 518 L1460 526 Z" fill={winterPal.snowMain} opacity="0.92" />
          <path d="M1460 508 Q1320 484 1150 508 L1460 532 Z" fill={winterPal.snowShade} opacity="0.55" />
        </g>
      ) : (
        <g>
          <path d="M-20 510 C20 456 96 452 138 486 C172 470 218 478 242 504 L-20 520 Z" fill="#2B8666" opacity="0.72" />
          <path d="M-20 520 C34 480 104 476 154 502 L-20 524 Z" fill="#1A654C" opacity="0.82" />
          <path d="M1460 510 C1420 456 1344 452 1302 486 C1268 470 1222 478 1198 504 L1460 520 Z" fill="#2B8666" opacity="0.72" />
          <path d="M1460 520 C1406 480 1336 476 1286 502 L1460 524 Z" fill="#1A654C" opacity="0.82" />
        </g>
      )}

      {/* Courtyard floor ellipse with perspective checkerboard grid */}
      <path d="M0 512 Q720 448 1440 512 L1440 900 L0 900 Z" fill="url(#homeFloorGradD)" />
      <path d="M0 512 Q720 448 1440 512" stroke={pal.gridStroke} strokeWidth="2.5" fill="none" />
      <g stroke={pal.gridStroke} strokeWidth="1.4" opacity="0.45">
        <line x1="720" y1="450" x2="-120" y2="680" />
        <line x1="720" y1="450" x2="120" y2="760" />
        <line x1="720" y1="450" x2="360" y2="840" />
        <line x1="720" y1="450" x2="1080" y2="840" />
        <line x1="720" y1="450" x2="1320" y2="760" />
        <line x1="720" y1="450" x2="1560" y2="680" />
        <ellipse cx="720" cy="540" rx="580" ry="72" fill="none" />
        <ellipse cx="720" cy="554" rx="760" ry="118" fill="none" />
      </g>
    </svg>

    {/* Mobile Portrait Scenic Horizon */}
    <svg
      className="home-palace-horizon home-palace-mobile"
      viewBox="0 0 430 932"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <defs>
        <radialGradient id="homeParchmentGlowM" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor={pal.skyTop} />
          <stop offset="60%" stopColor={pal.skyMid} />
          <stop offset="100%" stopColor={pal.skyBot} />
        </radialGradient>
        <linearGradient id="homeFloorGradM" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.floorTop} />
          <stop offset="50%" stopColor={pal.floorMid} />
          <stop offset="100%" stopColor={pal.floorBot} />
        </linearGradient>
        <linearGradient id="palaceSilhouetteM" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={pal.palaceTop} />
          <stop offset="100%" stopColor={pal.palaceBot} />
        </linearGradient>
      </defs>

      <rect width="430" height="932" fill="url(#homeParchmentGlowM)" />

      {isWinter && (
        <g fill="#FFFFFF">
          <path d="M72 134 L74 128 L76 134 L82 136 L76 138 L74 144 L72 138 L66 136 Z" opacity="0.9" />
          <path d="M358 148 L360 142 L362 148 L368 150 L362 152 L360 158 L358 152 L352 150 Z" opacity="0.9" />
          <circle cx="134" cy="112" r="2.4" opacity="0.72" />
          <circle cx="298" cy="106" r="2.6" opacity="0.75" />
          <circle cx="44" cy="242" r="2.2" opacity="0.7" />
          <circle cx="392" cy="236" r="2.4" opacity="0.72" />
        </g>
      )}

      {/* Soft portrait clouds */}
      <g fill={pal.cloudFill} opacity="0.72">
        <path className="home-cloud-left" d="M18 202 H98 C102 202 104 196 100 193 C96 190 90 191 86 192 C82 183 72 179 62 182 C55 184 50 189 47 193 C41 190 33 192 29 196 C24 195 20 197 18 202 Z" />
        <path className="home-cloud-right" d="M330 210 H416 C420 210 422 204 418 201 C414 198 407 199 402 200 C398 190 387 185 376 188 C369 190 364 195 360 200 C354 197 346 199 342 203 C337 202 332 205 330 210 Z" />
      </g>

      {/* Symmetrical Left Palace peeking behind Red/Blue pawns */}
      <g fill="url(#palaceSilhouetteM)" opacity="0.9">
        <path d="M88 264 L88 276 M84 270 H92" stroke={pal.palaceTop} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M56 332 C56 300 72 280 88 274 C104 280 120 300 120 332 Z" />
        <rect x="52" y="330" width="72" height="106" />
        <path d="M22 310 C22 296 30 286 38 282 C46 286 54 296 54 310 Z" />
        <rect x="20" y="309" width="36" height="127" />
        <g fill={pal.archGlow} fillOpacity={boardTheme === 'midnight' ? 0.55 : 0.92}>
          <path d="M74 416 V382 C74 372 88 365 88 365 C88 365 102 372 102 382 V416 Z" />
          <path d="M31 416 V390 C31 382 38 377 38 377 C38 377 45 382 45 390 V416 Z" />
        </g>
        {isWinter && (
          <g fill={winterPal.snowMain}>
            <path d="M56 332 C56 300 72 280 88 274 C104 280 120 300 120 332 C108 326 96 327 88 331 C78 327 66 327 56 332 Z" opacity="0.95" />
            <path d="M22 310 C22 296 30 286 38 282 C46 286 54 296 54 310 C45 306 34 307 22 310 Z" opacity="0.92" />
          </g>
        )}
      </g>

      {/* Symmetrical Right Palace peeking behind Yellow/Green pawns */}
      <g fill="url(#palaceSilhouetteM)" opacity="0.9">
        <path d="M342 264 L342 276 M338 270 H346" stroke={pal.palaceTop} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M310 332 C310 300 326 280 342 274 C358 280 374 300 374 332 Z" />
        <rect x="306" y="330" width="72" height="106" />
        <path d="M376 310 C376 296 384 286 392 282 C400 286 408 296 408 310 Z" />
        <rect x="374" y="309" width="36" height="127" />
        <g fill={pal.archGlow} fillOpacity={boardTheme === 'midnight' ? 0.55 : 0.92}>
          <path d="M328 416 V382 C328 372 342 365 342 365 C342 365 356 372 356 382 V416 Z" />
          <path d="M385 416 V390 C385 382 392 377 392 377 C392 377 399 382 399 390 V416 Z" />
        </g>
        {isWinter && (
          <g fill={winterPal.snowMain}>
            <path d="M310 332 C310 300 326 280 342 274 C358 280 374 300 374 332 C362 326 350 327 342 331 C332 327 320 327 310 332 Z" opacity="0.95" />
            <path d="M376 310 C376 296 384 286 392 282 C400 286 408 296 408 310 C399 306 388 307 376 310 Z" opacity="0.92" />
          </g>
        )}
      </g>

      {/* Rounded emerald bushes OR snowy pines flanking portrait horizon */}
      {isWinter ? (
        <g>
          <WinterPineTree x={28} y={422} scale={0.78} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <WinterPineTree x={74} y={432} scale={0.62} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <WinterPineTree x={402} y={422} scale={0.78} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <WinterPineTree x={356} y={432} scale={0.62} pineDark={winterPal.pineDark} pineMid={winterPal.pineMid} snowMain={winterPal.snowMain} snowShade={winterPal.snowShade} />
          <path d="M-10 442 Q64 424 128 446 L-10 456 Z" fill={winterPal.snowMain} opacity="0.92" />
          <path d="M440 442 Q366 424 302 446 L440 456 Z" fill={winterPal.snowMain} opacity="0.92" />
        </g>
      ) : (
        <g>
          <path d="M-8 446 C8 408 42 406 66 426 C84 416 106 422 116 440 L-8 450 Z" fill="#2B8666" opacity="0.78" />
          <path d="M-8 452 C16 424 54 424 78 442 L-8 455 Z" fill="#1A654C" opacity="0.88" />
          <path d="M438 446 C422 408 388 406 364 426 C346 416 324 422 314 440 L438 450 Z" fill="#2B8666" opacity="0.78" />
          <path d="M438 452 C414 424 376 424 352 442 L438 455 Z" fill="#1A654C" opacity="0.88" />
        </g>
      )}

      {/* Curved Courtyard Floor */}
      <path d="M0 444 Q215 412 430 444 L430 932 L0 932 Z" fill="url(#homeFloorGradM)" />
      <path d="M0 444 Q215 412 430 444" stroke={pal.gridStroke} strokeWidth="2.2" fill="none" />
      <g stroke={pal.gridStroke} strokeWidth="1.2" opacity="0.45">
        <line x1="215" y1="414" x2="-40" y2="560" />
        <line x1="215" y1="414" x2="70" y2="620" />
        <line x1="215" y1="414" x2="360" y2="620" />
        <line x1="215" y1="414" x2="470" y2="560" />
        <ellipse cx="215" cy="468" rx="220" ry="38" fill="none" />
      </g>
    </svg>

      {/* Continuous Winter snowfall behind UI foreground elements */}
      <WinterSnowfallOverlay variant="bg" tone={boardTheme === 'midnight' ? 'dark' : 'light'} />

      {/* Left botanical / winter holly branch spray */}
      <svg className="home-leaf-spray home-leaf-left" viewBox="0 0 180 260" fill="none">
        <path d="M-8 215 Q42 130 92 24" stroke={isWinter ? '#59423B' : '#18684D'} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M88 28 C108 10 138 10 144 36 C122 50 98 46 88 28 Z" fill={isWinter ? '#397367' : '#2A8A65'} stroke="#12503B" strokeWidth="2" />
        <path d="M72 64 C104 50 138 56 146 80 C118 92 86 84 72 64 Z" fill={isWinter ? '#2E6258' : '#1E7555'} stroke="#12503B" strokeWidth="2" />
        <path d="M58 64 C46 32 58 8 82 4 C86 30 76 52 58 64 Z" fill={isWinter ? '#4A8B7A' : '#329970'} stroke="#12503B" strokeWidth="2" />
        <path d="M46 112 C82 98 118 108 128 134 C96 146 62 136 46 112 Z" fill={isWinter ? '#397367' : '#2A8A65'} stroke="#12503B" strokeWidth="2" />
        <path d="M36 114 C12 86 12 52 34 38 C52 62 50 92 36 114 Z" fill={isWinter ? '#2E6258' : '#1E7555'} stroke="#12503B" strokeWidth="2" />
        <path d="M18 164 C52 156 84 168 92 192 C60 198 32 186 18 164 Z" fill={isWinter ? '#2E6258' : '#1E7555'} stroke="#12503B" strokeWidth="2" />
        {isWinter && (
          <g>
            {/* Powdery snow rests & bright crimson winter holly berries */}
            <path d="M89 24 C104 12 132 12 140 27 C124 23 106 23 89 24 Z" fill="#F4FAFF" />
            <path d="M74 60 C100 51 128 55 142 71 C124 66 96 63 74 60 Z" fill="#F4FAFF" />
            <path d="M48 109 C80 99 112 106 124 124 C104 117 72 114 48 109 Z" fill="#F4FAFF" />
            <circle cx="76" cy="48" r="6.5" fill="#D93528" stroke="#68100A" strokeWidth="1.5" />
            <circle cx="88" cy="56" r="5.5" fill="#C9281D" stroke="#68100A" strokeWidth="1.4" />
            <circle cx="44" cy="108" r="6" fill="#D93528" stroke="#68100A" strokeWidth="1.5" />
            <circle cx="74" cy="46" r="1.8" fill="#FFFFFF" opacity="0.85" />
            <circle cx="42" cy="106" r="1.6" fill="#FFFFFF" opacity="0.85" />
          </g>
        )}
      </svg>

      {/* Right botanical / winter holly branch spray */}
      <svg className="home-leaf-spray home-leaf-right" viewBox="0 0 180 260" fill="none">
        <path d="M188 220 Q136 135 88 28" stroke={isWinter ? '#59423B' : '#18684D'} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M92 32 C72 14 42 14 36 40 C58 54 82 50 92 32 Z" fill={isWinter ? '#397367' : '#2A8A65'} stroke="#12503B" strokeWidth="2" />
        <path d="M108 68 C76 54 42 60 34 84 C62 96 94 88 108 68 Z" fill={isWinter ? '#2E6258' : '#1E7555'} stroke="#12503B" strokeWidth="2" />
        <path d="M122 68 C134 36 122 12 98 8 C94 34 104 56 122 68 Z" fill={isWinter ? '#4A8B7A' : '#329970'} stroke="#12503B" strokeWidth="2" />
        <path d="M134 116 C98 102 62 112 52 138 C84 150 118 140 134 116 Z" fill={isWinter ? '#397367' : '#2A8A65'} stroke="#12503B" strokeWidth="2" />
        <path d="M144 118 C168 90 168 56 146 42 C128 66 130 96 144 118 Z" fill={isWinter ? '#2E6258' : '#1E7555'} stroke="#12503B" strokeWidth="2" />
        <path d="M162 168 C128 160 96 172 88 196 C120 202 148 190 162 168 Z" fill={isWinter ? '#2E6258' : '#1E7555'} stroke="#12503B" strokeWidth="2" />
        {isWinter && (
          <g>
            <path d="M91 28 C76 16 48 16 40 31 C56 27 74 27 91 28 Z" fill="#F4FAFF" />
            <path d="M106 64 C80 55 52 59 38 75 C56 70 84 67 106 64 Z" fill="#F4FAFF" />
            <path d="M132 113 C100 103 68 110 56 128 C76 121 108 118 132 113 Z" fill="#F4FAFF" />
            <circle cx="104" cy="52" r="6.5" fill="#D93528" stroke="#68100A" strokeWidth="1.5" />
            <circle cx="92" cy="60" r="5.5" fill="#C9281D" stroke="#68100A" strokeWidth="1.4" />
            <circle cx="136" cy="112" r="6" fill="#D93528" stroke="#68100A" strokeWidth="1.5" />
            <circle cx="102" cy="50" r="1.8" fill="#FFFFFF" opacity="0.85" />
            <circle cx="134" cy="110" r="1.6" fill="#FFFFFF" opacity="0.85" />
          </g>
        )}
      </svg>

      {/* 4 corner ornate floral mandala frames (sleek top, lush taller bottom) */}
      <TopCornerMandalaSvg className="home-corner home-corner-tl" isWinter={isWinter} />
      <TopCornerMandalaSvg className="home-corner home-corner-tr" isWinter={isWinter} />
      <BottomCornerMandalaSvg className="home-corner home-corner-bl" isWinter={isWinter} />
      <BottomCornerMandalaSvg className="home-corner home-corner-br" isWinter={isWinter} />

    {/* Mobile-only centered top scalloped notch */}
    <TopCenterArchSvg />
  </div>
  );
});

/**
 * Illustrated smiling bearded player avatar inside a thick navy ring.
 */
export const HomeAvatarPortrait: React.FC = () => (
  <svg viewBox="0 0 100 100" className="home-avatar-svg" aria-hidden="true" focusable="false">
    <circle cx="50" cy="50" r="46" fill="#FCF3DF" />
    <path
      d="M16 92 C20 74 34 68 50 68 C66 68 80 74 84 92 Z"
      fill="#EB5928"
      stroke="#0E2744"
      strokeWidth="3"
    />
    <path d="M36 69 L50 83 L64 69" fill="#FFF4DD" stroke="#0E2744" strokeWidth="2.5" strokeLinejoin="round" />
    <rect x="42" y="55" width="16" height="16" rx="5" fill="#E3976B" stroke="#0E2744" strokeWidth="2.5" />
    <circle cx="30" cy="49" r="5.5" fill="#EDA67A" stroke="#0E2744" strokeWidth="2.5" />
    <circle cx="70" cy="49" r="5.5" fill="#EDA67A" stroke="#0E2744" strokeWidth="2.5" />
    <path
      d="M32 41 C32 25 68 25 68 41 V52 C68 63 59 69 50 69 C41 69 32 63 32 52 Z"
      fill="#F3B186"
      stroke="#0E2744"
      strokeWidth="2.6"
    />
    <path
      d="M29 45 C25 32 32 16 49 16 C64 16 74 25 71 45 C68 38 64 34 57 34 C46 34 39 30 34 38 C32 41 31 43 29 45 Z"
      fill="#0F243F"
    />
    <path
      d="M32 50 C33 58 38 68 50 69 C62 68 67 58 68 50 C65 55 60 57 50 57 C40 57 35 55 32 50 Z"
      fill="#0F243F"
    />
    <path d="M38 41 Q42 39 45 41" stroke="#0F243F" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <path d="M55 41 Q58 39 62 41" stroke="#0F243F" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    <circle cx="42" cy="46" r="2.2" fill="#0F243F" />
    <circle cx="58" cy="46" r="2.2" fill="#0F243F" />
    <path d="M44 60 Q50 64 56 60" stroke="#F8D8BF" strokeWidth="2" strokeLinecap="round" fill="none" />
    <circle cx="50" cy="50" r="46" fill="none" stroke="#0E2744" strokeWidth="5" />
  </svg>
);

export const CrownEmojiBadge: React.FC = () => (
  <svg width="20" height="18" viewBox="0 0 24 20" fill="none" aria-hidden="true">
    <path
      d="M2.5 15 L1 5.5 L7.5 10 L12 3 L16.5 10 L23 5.5 L21.5 15 Z"
      fill="#FFBF24"
      stroke="#D9820B"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <rect x="2.5" y="15" width="19" height="3.2" rx="1.2" fill="#F4A114" />
    <circle cx="12" cy="11.5" r="1.4" fill="#E64B35" />
  </svg>
);

/**
 * Hero Chakra Crest Emblem + Winter Edition Ribbon + Diamond-ruled Subtitle
 */
export const HomeHeroHeader: React.FC = React.memo(() => (
  <div className="home-hero-brand">
    <h1 className="home-wordmark-heading">
      <span className="sr-only">Chakra — Multiplayer Board Game</span>
      <span className="home-crest-lockup">
        <img
          className="home-wordmark-svg home-chakra-logo"
          src="/chakra-logo.png"
          alt="Chakra"
          width={661}
          height={568}
          decoding="async"
        />
        <WinterCrestSnowOverlay />
      </span>
    </h1>

    <WinterRibbonBanner />

    <p className="home-subtitle">
      <svg className="home-sparkle-star" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path d="M9 1 L11 7 L17 9 L11 11 L9 17 L7 11 L1 9 L7 7 Z" fill="#F5A623" />
      </svg>
      <span>Multiplayer Board Game</span>
      <svg className="home-sparkle-star star-alt" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path d="M9 1 L11 7 L17 9 L11 11 L9 17 L7 11 L1 9 L7 7 Z" fill="#F5A623" />
      </svg>
    </p>

    <div className="home-divider" aria-hidden="true">
      <span className="home-divider-line" />
      <svg width="40" height="16" viewBox="0 0 40 16" fill="none">
        <path d="M6 8 L9 5 L12 8 L9 11 Z" fill="#E89A3C" />
        <path d="M20 2 L26 8 L20 14 L14 8 Z" fill="#E55B3C" />
        <path d="M20 5 L23 8 L20 11 L17 8 Z" fill="#F7B827" />
        <path d="M28 8 L31 5 L34 8 L31 11 Z" fill="#E89A3C" />
      </svg>
      <span className="home-divider-line" />
    </div>
  </div>
));

/**
 * Centerpiece 2.5D Illustrated Scene:
 * Wide foreshortened octagonal Ludo star mosaic court anchored under 4 sculpted
 * 3D pawns and the central cream die, reflecting Palace Vault cosmetics & playful tap hops.
 */
const CENTERPIECE_COURT_PALETTES: Record<
  BoardThemeId,
  { outer: string; mid: string; hub: string; rim: string; hubStroke: string }
> = {
  ivory: { outer: '#FBF0D7', mid: '#FAF0DA', hub: '#F4DFB8', rim: '#E5BA7A', hubStroke: '#E6523A' },
  midnight: { outer: '#132641', mid: '#193154', hub: '#0E1F38', rim: '#F4BF37', hubStroke: '#F4BF37' },
  sandstone: { outer: '#F4DFD2', mid: '#FAF0E8', hub: '#E6C6B3', rim: '#6C352C', hubStroke: '#D85A3A' },
  jade: { outer: '#DCF0E5', mid: '#EDF8F2', hub: '#C2E2D2', rim: '#1A5643', hubStroke: '#F4B82E' },
};

const CENTERPIECE_PAWN_COLORS: Record<
  PawnSkinId,
  {
    red: readonly [string, string, string];
    blue: readonly [string, string, string];
    yellow: readonly [string, string, string];
    green: readonly [string, string, string];
  }
> = {
  lacquer: {
    red: ['#FF7A63', '#CE2317', '#6C0907'],
    blue: ['#5AA6FC', '#145CB4', '#05265B'],
    yellow: ['#FFE680', '#E49210', '#8E4604'],
    green: ['#4BD098', '#0F7B4D', '#053620'],
  },
  gemstone: {
    red: ['#FFA399', '#E12D39', '#6E0B1A'],
    blue: ['#9EE2FF', '#1D6CE0', '#092D6E'],
    yellow: ['#FFF0A6', '#F59E0B', '#8C4403'],
    green: ['#8FF0C4', '#109964', '#06472E'],
  },
  brass: {
    red: ['#FFF2B8', '#D99B26', '#784806'],
    blue: ['#FFF2B8', '#D99B26', '#784806'],
    yellow: ['#FFF8CC', '#E3A62B', '#875106'],
    green: ['#FFF2B8', '#D99B26', '#784806'],
  },
  pearl: {
    red: ['#FFFFFF', '#F4E6DC', '#CFB4AA'],
    blue: ['#FFFFFF', '#E2EDF9', '#A4BDDB'],
    yellow: ['#FFFFFF', '#FAF0D6', '#D4BD8A'],
    green: ['#FFFFFF', '#E2F2EB', '#A7CABD'],
  },
};

const HERO_DIE_LEFT_PIPS: Record<number, Array<[number, number]>> = {
  1: [[283, 222]],
  2: [[268, 201], [298, 245]],
  3: [[268, 201], [283, 222], [298, 245]],
  4: [[268, 201], [298, 213], [268, 233], [298, 245]],
  5: [[268, 201], [298, 213], [283, 222], [268, 233], [298, 245]],
  6: [[268, 201], [298, 213], [268, 217], [298, 229], [268, 233], [298, 245]],
};

export const HomeCenterpieceIllustration: React.FC<{
  boardTheme?: BoardThemeId;
  pawnSkin?: PawnSkinId;
  reducedMotion?: boolean;
}> = React.memo(({ boardTheme = 'ivory', pawnSkin = 'lacquer', reducedMotion = false }) => {
  const { isWinter } = useSeasonalTheme();
  const [hoppedPiece, setHoppedPiece] = useState<string | null>(null);
  const [waveHop, setWaveHop] = useState(false);
  const [heroDieFace, setHeroDieFace] = useState<number>(5);
  const [dieWaveKey, setDieWaveKey] = useState<number>(0);
  const centerpieceRef = useRef<HTMLDivElement | null>(null);
  const court = CENTERPIECE_COURT_PALETTES[boardTheme] ?? CENTERPIECE_COURT_PALETTES.ivory;
  const pawnPal = CENTERPIECE_PAWN_COLORS[pawnSkin] ?? CENTERPIECE_PAWN_COLORS.lacquer;

  useD3InteractiveTilt(centerpieceRef, { maxDeg: 3.4, maxShiftPx: 4, reducedMotion });
  useD3Impulse(centerpieceRef, dieWaveKey, { peakScale: 1.022, preset: 'pop', reducedMotion });

  useEffect(() => {
    if (!hoppedPiece) return;
    const timer = window.setTimeout(() => setHoppedPiece(null), 460);
    return () => window.clearTimeout(timer);
  }, [hoppedPiece]);

  useEffect(() => {
    if (!waveHop) return;
    const timer = window.setTimeout(() => setWaveHop(false), 680);
    return () => window.clearTimeout(timer);
  }, [waveHop]);

  const triggerPieceHop = (key: string) => {
    setHoppedPiece(key);
    if (key === 'die') {
      const seq = [5, 6, 1, 4, 2, 3];
      const next = seq[(seq.indexOf(heroDieFace) + 1) % seq.length] ?? 6;
      setHeroDieFace(next);
      setDieWaveKey((prev) => prev + 1);
      if (next === 6) setWaveHop(true);
      AudioEngine.playDiceRoll();
    } else {
      AudioEngine.playHop();
    }
  };

  return (
  <div
    ref={centerpieceRef}
    className={`home-centerpiece ${reducedMotion ? 'is-reduced-motion' : ''}`}
    data-board-theme={boardTheme}
    data-pawn-skin={pawnSkin}
    aria-hidden="true"
  >
    <div className="home-hero-sunhalo" />
    <div className="home-floating-motes">
      <span className="home-mote mote-1" />
      <span className="home-mote mote-2" />
      <span className="home-mote mote-3" />
      <span className="home-mote mote-4" />
      <span className="home-mote mote-5" />
    </div>
    <svg
      className="home-centerpiece-svg"
      viewBox="0 0 640 314"
      fill="none"
      focusable="false"
    >
      <defs>
        <linearGradient id="hcGold" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#A96907" />
          <stop offset="28%" stopColor="#FFF0A0" />
          <stop offset="56%" stopColor="#F4BF37" />
          <stop offset="100%" stopColor="#A96907" />
        </linearGradient>

        <radialGradient id="hcRedBall" cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor={pawnPal.red[0]} />
          <stop offset="52%" stopColor={pawnPal.red[1]} />
          <stop offset="100%" stopColor={pawnPal.red[2]} />
        </radialGradient>
        <linearGradient id="hcRedBody" x1="15%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor={pawnPal.red[0]} />
          <stop offset="52%" stopColor={pawnPal.red[1]} />
          <stop offset="100%" stopColor={pawnPal.red[2]} />
        </linearGradient>

        <radialGradient id="hcBlueBall" cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor={pawnPal.blue[0]} />
          <stop offset="52%" stopColor={pawnPal.blue[1]} />
          <stop offset="100%" stopColor={pawnPal.blue[2]} />
        </radialGradient>
        <linearGradient id="hcBlueBody" x1="15%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor={pawnPal.blue[0]} />
          <stop offset="52%" stopColor={pawnPal.blue[1]} />
          <stop offset="100%" stopColor={pawnPal.blue[2]} />
        </linearGradient>

        <radialGradient id="hcGoldBall" cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor={pawnPal.yellow[0]} />
          <stop offset="52%" stopColor={pawnPal.yellow[1]} />
          <stop offset="100%" stopColor={pawnPal.yellow[2]} />
        </radialGradient>
        <linearGradient id="hcGoldBody" x1="15%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor={pawnPal.yellow[0]} />
          <stop offset="52%" stopColor={pawnPal.yellow[1]} />
          <stop offset="100%" stopColor={pawnPal.yellow[2]} />
        </linearGradient>

        <radialGradient id="hcGreenBall" cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor={pawnPal.green[0]} />
          <stop offset="52%" stopColor={pawnPal.green[1]} />
          <stop offset="100%" stopColor={pawnPal.green[2]} />
        </radialGradient>
        <linearGradient id="hcGreenBody" x1="15%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor={pawnPal.green[0]} />
          <stop offset="52%" stopColor={pawnPal.green[1]} />
          <stop offset="100%" stopColor={pawnPal.green[2]} />
        </linearGradient>

        <radialGradient id="pieceShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#5C3D1E" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#5C3D1E" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* --- Wide Perspective Geometric Octagonal Star Court Floor --- */}
      <g transform="translate(320, 228) scale(1, 0.31)">
        {isWinter && (
          <>
            {/* Sculpted frosty snow ring banking around the courtyard medallion */}
            <circle r="334" fill="#B5D3EE" fillOpacity="0.45" />
            <circle r="322" fill="#FFFFFF" fillOpacity="0.9" stroke="#8FBBE3" strokeWidth="5" />
            <circle r="348" fill="none" stroke="#DDF2FF" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="6 10" />
          </>
        )}
        <circle
          className="hc-court-orbit"
          r="332"
          fill="none"
          stroke={isWinter ? '#84B4E2' : court.rim}
          strokeOpacity="0.45"
          strokeWidth="2.5"
          strokeDasharray="10 14"
        />
        <circle r="306" fill={isWinter && boardTheme === 'ivory' ? '#EDF4FB' : court.outer} stroke={isWinter ? '#78A8D8' : court.rim} strokeWidth="6" />
        {Array.from({ length: 16 }).map((_, idx) => {
          const colors = ['#E6523A', '#F6B92B', '#185DA9', '#1E8663'];
          return (
            <polygon
              key={idx}
              points="0,-302 28,-178 0,-148 -28,-178"
              fill={colors[idx % 4]}
              stroke={court.outer}
              strokeWidth="4"
              transform={`rotate(${idx * 22.5})`}
            />
          );
        })}
        <circle r="190" fill={court.mid} stroke={court.rim} strokeWidth="6" />
        {Array.from({ length: 8 }).map((_, idx) => {
          const colors = ['#1E8663', '#E6523A', '#185DA9', '#F6B92B'];
          return (
            <polygon
              key={idx}
              points="0,-182 32,-92 0,-64 -32,-92"
              fill={colors[idx % 4]}
              stroke={court.mid}
              strokeWidth="4"
              transform={`rotate(${idx * 45})`}
            />
          );
        })}
        <circle r="80" fill={court.hub} stroke={court.hubStroke} strokeWidth="5" />
        {dieWaveKey > 0 && !reducedMotion && (
          <g key={dieWaveKey}>
            <circle
              className="hc-court-shockwave"
              r="96"
              fill="none"
              stroke={isWinter ? '#9DE2FF' : '#F5B92B'}
              strokeWidth="6"
            />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <polygon
                key={deg}
                className="hc-court-spark-ray"
                points="0,-168 6,-152 0,-136 -6,-152"
                fill={isWinter ? '#DCF4FF' : '#FFE885'}
                transform={`rotate(${deg})`}
              />
            ))}
          </g>
        )}
      </g>

      {/* Contact Ground Shadows */}
      <ellipse className="hc-shadow hc-shadow-blue" cx="258" cy="214" rx="44" ry="12" fill="url(#pieceShadow)" />
      <ellipse className="hc-shadow hc-shadow-yellow" cx="382" cy="214" rx="44" ry="12" fill="url(#pieceShadow)" />
      <ellipse className="hc-shadow hc-shadow-red" cx="172" cy="240" rx="54" ry="15" fill="url(#pieceShadow)" />
      <ellipse className="hc-shadow hc-shadow-green" cx="468" cy="240" rx="54" ry="15" fill="url(#pieceShadow)" />
      <ellipse className="hc-shadow hc-shadow-die" cx="320" cy="272" rx="68" ry="19" fill="url(#pieceShadow)" />

      {/* === 1. Back-Left: BLUE MUGHAL PAWN === */}
      <g
        className={`hc-piece hc-pawn hc-pawn-blue ${hoppedPiece === 'blue' ? 'is-hopping' : ''} ${
          waveHop ? 'is-wave-hopping' : ''
        }`}
        onClick={() => triggerPieceHop('blue')}
      >
      <g transform="translate(198, 22) scale(1.02)">
        <path d="M40 81 C32 104 20 128 16 154 C30 166 90 166 104 154 C100 128 88 104 80 81 Z" fill="url(#hcBlueBody)" stroke="#0D1E38" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M18 143 Q60 156 102 143 L103 148 Q60 161 17 148 Z" fill="url(#hcGold)" />
        <path d="M16 151 Q60 164 104 151 L102 156 Q60 168 18 156 Z" fill="url(#hcGold)" />
        <g transform="translate(60, 121) scale(0.84)" fill="url(#hcGold)">
          <path d="M0 -24 C5.5 -14 5.5 -5 0 0 C-5.5 -5 -5.5 -14 0 -24 Z" />
          <path d="M3 -1 C11 -6 16 -14 14 -20 C8 -16 4.5 -8 3 -1 Z" />
          <path d="M-3 -1 C-11 -6 -16 -14 -14 -20 C-8 -16 -4.5 -8 -3 -1 Z" />
        </g>
        <path d="M41 74 Q60 81 79 74 L80 80 Q60 87 40 80 Z" fill="url(#hcGold)" stroke="#0D1E38" strokeWidth="2.4" />
        <circle cx="60" cy="50" r="28" fill="url(#hcBlueBall)" stroke="#0D1E38" strokeWidth="3.2" />
        <path d="M35 63 Q60 73 85 63 L82 69 Q60 78 38 69 Z" fill="url(#hcGold)" />
        <g transform="translate(60, 53) scale(0.68)" fill="url(#hcGold)">
          <path d="M0 -18 C5.5 -11 5 -4 0 0 C-5 -4 -5.5 -11 0 -18 Z" />
          <path d="M2 -0.5 C9 -4.5 13 -11 12 -16 C7 -13 4 -7 2 -0.5 Z" />
          <path d="M-2 -0.5 C-9 -4.5 -13 -11 -12 -16 C-7 -13 -4 -7 -2 -0.5 Z" />
        </g>
        <ellipse cx="47" cy="33" rx="7.5" ry="3.4" transform="rotate(-26 47 33)" fill="#FFFFFF" fillOpacity="0.72" />
        {isWinter && (
          <g className="hc-pawn-snow">
            <path d="M33 40 C37 22 48 18 60 18 C72 18 83 22 87 40 C82 43 75 37 68 40 C60 43 54 37 46 40 C39 42 35 42 33 40 Z" fill="#FFFFFF" stroke="#7DAAD4" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M36 39 C43 42 52 36 60 39 C68 42 77 36 84 39 C80 41 74 38 68 40 C60 42 54 38 46 40 C40 42 37 41 36 39 Z" fill="#B5D3EE" />
            <ellipse cx="50" cy="25" rx="6" ry="2.2" transform="rotate(-14 50 25)" fill="#FFFFFF" />
          </g>
        )}
      </g>
      </g>

      {/* === 2. Back-Right: YELLOW MUGHAL PAWN === */}
      <g
        className={`hc-piece hc-pawn hc-pawn-yellow ${hoppedPiece === 'yellow' ? 'is-hopping' : ''} ${
          waveHop ? 'is-wave-hopping' : ''
        }`}
        onClick={() => triggerPieceHop('yellow')}
      >
      <g transform="translate(322, 22) scale(1.02)">
        <path d="M40 81 C32 104 20 128 16 154 C30 166 90 166 104 154 C100 128 88 104 80 81 Z" fill="url(#hcGoldBody)" stroke="#0D1E38" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M18 143 Q60 156 102 143 L103 148 Q60 161 17 148 Z" fill="url(#hcGold)" />
        <path d="M16 151 Q60 164 104 151 L102 156 Q60 168 18 156 Z" fill="url(#hcGold)" />
        <g transform="translate(60, 121) scale(0.84)" fill="#FFF4B5" stroke="#7A4404" strokeWidth="0.9">
          <path d="M0 -24 C5.5 -14 5.5 -5 0 0 C-5.5 -5 -5.5 -14 0 -24 Z" />
          <path d="M3 -1 C11 -6 16 -14 14 -20 C8 -16 4.5 -8 3 -1 Z" />
          <path d="M-3 -1 C-11 -6 -16 -14 -14 -20 C-8 -16 -4.5 -8 -3 -1 Z" />
        </g>
        <path d="M41 74 Q60 81 79 74 L80 80 Q60 87 40 80 Z" fill="#FFE685" stroke="#0D1E38" strokeWidth="2.4" />
        <circle cx="60" cy="50" r="28" fill="url(#hcGoldBall)" stroke="#0D1E38" strokeWidth="3.2" />
        <path d="M35 63 Q60 73 85 63 L82 69 Q60 78 38 69 Z" fill="#FFE685" />
        <g transform="translate(60, 53) scale(0.68)" fill="#FFF4B5" stroke="#7A4404" strokeWidth="0.9">
          <path d="M0 -18 C5.5 -11 5 -4 0 0 C-5 -4 -5.5 -11 0 -18 Z" />
          <path d="M2 -0.5 C9 -4.5 13 -11 12 -16 C7 -13 4 -7 2 -0.5 Z" />
          <path d="M-2 -0.5 C-9 -4.5 -13 -11 -12 -16 C-7 -13 -4 -7 -2 -0.5 Z" />
        </g>
        <ellipse cx="47" cy="33" rx="7.5" ry="3.4" transform="rotate(-26 47 33)" fill="#FFFFFF" fillOpacity="0.76" />
        {isWinter && (
          <g className="hc-pawn-snow">
            <path d="M33 40 C37 22 48 18 60 18 C72 18 83 22 87 40 C82 43 75 37 68 40 C60 43 54 37 46 40 C39 42 35 42 33 40 Z" fill="#FFFFFF" stroke="#7DAAD4" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M36 39 C43 42 52 36 60 39 C68 42 77 36 84 39 C80 41 74 38 68 40 C60 42 54 38 46 40 C40 42 37 41 36 39 Z" fill="#B5D3EE" />
            <ellipse cx="50" cy="25" rx="6" ry="2.2" transform="rotate(-14 50 25)" fill="#FFFFFF" />
          </g>
        )}
      </g>
      </g>

      {/* === 3. Front-Left: RED MUGHAL PAWN === */}
      <g
        className={`hc-piece hc-pawn hc-pawn-red ${hoppedPiece === 'red' ? 'is-hopping' : ''} ${
          waveHop ? 'is-wave-hopping' : ''
        }`}
        onClick={() => triggerPieceHop('red')}
      >
      <g transform="translate(100, 32) scale(1.18)">
        <path d="M40 81 C32 104 20 128 16 154 C30 166 90 166 104 154 C100 128 88 104 80 81 Z" fill="url(#hcRedBody)" stroke="#0D1E38" strokeWidth="3" strokeLinejoin="round" />
        <path d="M18 143 Q60 156 102 143 L103 148 Q60 161 17 148 Z" fill="url(#hcGold)" />
        <path d="M16 151 Q60 164 104 151 L102 156 Q60 168 18 156 Z" fill="url(#hcGold)" />
        <g transform="translate(60, 121) scale(0.88)" fill="url(#hcGold)" stroke="#5E0A08" strokeWidth="0.8">
          <path d="M0 -24 C5.5 -14 5.5 -5 0 0 C-5.5 -5 -5.5 -14 0 -24 Z" />
          <path d="M3 -1 C11 -6 16 -14 14 -20 C8 -16 4.5 -8 3 -1 Z" />
          <path d="M-3 -1 C-11 -6 -16 -14 -14 -20 C-8 -16 -4.5 -8 -3 -1 Z" />
          <path d="M5 0.5 C16 -1.5 23 -6 25 -12.5 C18 -11 11 -6 5 0.5 Z" />
          <path d="M-5 0.5 C-16 -1.5 -23 -6 -25 -12.5 C-18 -11 -11 -6 -5 0.5 Z" />
        </g>
        <path d="M41 74 Q60 81 79 74 L80 80 Q60 87 40 80 Z" fill="url(#hcGold)" stroke="#0D1E38" strokeWidth="2.2" />
        <circle cx="60" cy="49" r="28" fill="url(#hcRedBall)" stroke="#0D1E38" strokeWidth="3" />
        <path d="M35 63 Q60 73 85 63 L82 69 Q60 78 38 69 Z" fill="url(#hcGold)" />
        <g transform="translate(60, 53) scale(0.74)" fill="url(#hcGold)">
          <path d="M0 -18 C5.5 -11 5 -4 0 0 C-5 -4 -5.5 -11 0 -18 Z" />
          <path d="M2 -0.5 C9 -4.5 13 -11 12 -16 C7 -13 4 -7 2 -0.5 Z" />
          <path d="M-2 -0.5 C-9 -4.5 -13 -11 -12 -16 C-7 -13 -4 -7 -2 -0.5 Z" />
        </g>
        <ellipse cx="47" cy="32" rx="8" ry="3.6" transform="rotate(-26 47 32)" fill="#FFFFFF" fillOpacity="0.76" />
        {isWinter && (
          <g className="hc-pawn-snow">
            <path d="M33 39 C37 21 48 17 60 17 C72 17 83 21 87 39 C82 42 75 36 68 39 C60 42 54 36 46 39 C39 41 35 41 33 39 Z" fill="#FFFFFF" stroke="#7DAAD4" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M36 38 C43 41 52 35 60 38 C68 41 77 35 84 38 C80 40 74 37 68 39 C60 41 54 37 46 39 C40 41 37 40 36 38 Z" fill="#B5D3EE" />
            <ellipse cx="50" cy="24" rx="6.5" ry="2.2" transform="rotate(-14 50 24)" fill="#FFFFFF" />
          </g>
        )}
      </g>
      </g>

      {/* === 4. Front-Right: GREEN MUGHAL PAWN === */}
      <g
        className={`hc-piece hc-pawn hc-pawn-green ${hoppedPiece === 'green' ? 'is-hopping' : ''} ${
          waveHop ? 'is-wave-hopping' : ''
        }`}
        onClick={() => triggerPieceHop('green')}
      >
      <g transform="translate(398, 32) scale(1.18)">
        <path d="M40 81 C32 104 20 128 16 154 C30 166 90 166 104 154 C100 128 88 104 80 81 Z" fill="url(#hcGreenBody)" stroke="#0D1E38" strokeWidth="3" strokeLinejoin="round" />
        <path d="M18 143 Q60 156 102 143 L103 148 Q60 161 17 148 Z" fill="url(#hcGold)" />
        <path d="M16 151 Q60 164 104 151 L102 156 Q60 168 18 156 Z" fill="url(#hcGold)" />
        <g transform="translate(60, 121) scale(0.88)" fill="url(#hcGold)" stroke="#043820" strokeWidth="0.8">
          <path d="M0 -24 C5.5 -14 5.5 -5 0 0 C-5.5 -5 -5.5 -14 0 -24 Z" />
          <path d="M3 -1 C11 -6 16 -14 14 -20 C8 -16 4.5 -8 3 -1 Z" />
          <path d="M-3 -1 C-11 -6 -16 -14 -14 -20 C-8 -16 -4.5 -8 -3 -1 Z" />
          <path d="M5 0.5 C16 -1.5 23 -6 25 -12.5 C18 -11 11 -6 5 0.5 Z" />
          <path d="M-5 0.5 C-16 -1.5 -23 -6 -25 -12.5 C-18 -11 -11 -6 -5 0.5 Z" />
        </g>
        <path d="M41 74 Q60 81 79 74 L80 80 Q60 87 40 80 Z" fill="url(#hcGold)" stroke="#0D1E38" strokeWidth="2.2" />
        <circle cx="60" cy="49" r="28" fill="url(#hcGreenBall)" stroke="#0D1E38" strokeWidth="3" />
        <path d="M35 63 Q60 73 85 63 L82 69 Q60 78 38 69 Z" fill="url(#hcGold)" />
        <g transform="translate(60, 53) scale(0.74)" fill="url(#hcGold)">
          <path d="M0 -18 C5.5 -11 5 -4 0 0 C-5 -4 -5.5 -11 0 -18 Z" />
          <path d="M2 -0.5 C9 -4.5 13 -11 12 -16 C7 -13 4 -7 2 -0.5 Z" />
          <path d="M-2 -0.5 C-9 -4.5 -13 -11 -12 -16 C-7 -13 -4 -7 -2 -0.5 Z" />
        </g>
        <ellipse cx="47" cy="32" rx="8" ry="3.6" transform="rotate(-26 47 32)" fill="#FFFFFF" fillOpacity="0.76" />
        {isWinter && (
          <g className="hc-pawn-snow">
            <path d="M33 39 C37 21 48 17 60 17 C72 17 83 21 87 39 C82 42 75 36 68 39 C60 42 54 36 46 39 C39 41 35 41 33 39 Z" fill="#FFFFFF" stroke="#7DAAD4" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M36 38 C43 41 52 35 60 38 C68 41 77 35 84 38 C80 40 74 37 68 39 C60 41 54 37 46 39 C40 41 37 40 36 38 Z" fill="#B5D3EE" />
            <ellipse cx="50" cy="24" rx="6.5" ry="2.2" transform="rotate(-14 50 24)" fill="#FFFFFF" />
          </g>
        )}
      </g>
      </g>

      {/* === 5. Front-Center: WARM CREAM 3D ROUNDED DIE === */}
      <g
        className={`hc-piece hc-die ${hoppedPiece === 'die' ? 'is-hopping' : ''}`}
        onClick={() => triggerPieceHop('die')}
      >
        <path
          d="M317 151 L371 165 Q381 168 381 178 V238 Q381 247 371 252 L322 276 Q315 279 307 275 L259 250 Q251 246 251 236 V178 Q251 168 261 165 Z"
          fill="#F9E8C6"
          stroke="#0E2744"
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <path d="M316 153 L377 168 Q379 172 374 175 L322 197 Q315 200 309 197 L256 173 Q253 170 257 167 Z" fill="#FFF8E8" />
        <path d="M254 174 L315 200 V273 L257 246 Q253 243 253 236 V178 Z" fill="#FCECD0" />
        <path d="M315 200 L378 174 Q379 177 379 180 V238 Q379 245 372 248 L315 275 Z" fill="#ECD0A3" />
        <path d="M256 173 L315 199 L376 174" stroke="#D7B27B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <line x1="315" y1="199" x2="315" y2="272" stroke="#C59C62" strokeWidth="2.2" strokeLinecap="round" />
        <path
          d="M317 151 L371 165 Q381 168 381 178 V238 Q381 247 371 252 L322 276 Q315 279 307 275 L259 250 Q251 246 251 236 V178 Q251 168 261 165 Z"
          fill="none"
          stroke="#0E2744"
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Top Face Pips (3) */}
        <ellipse cx="290" cy="172" rx="5.6" ry="3.2" fill="#0E2744" />
        <ellipse cx="316" cy="176" rx="5.6" ry="3.2" fill="#0E2744" />
        <ellipse cx="342" cy="179" rx="5.6" ry="3.2" fill="#0E2744" />

        {/* Front-Left Face Interactive Dynamic Pips (rolled on tap!) */}
        {(HERO_DIE_LEFT_PIPS[heroDieFace] || HERO_DIE_LEFT_PIPS[5]).map(([px, py], idx) => (
          <ellipse
            key={`${heroDieFace}-${idx}`}
            cx={px}
            cy={py}
            rx={heroDieFace === 1 ? 6.6 : 4.7}
            ry={heroDieFace === 1 ? 7.8 : 5.9}
            transform={`rotate(-12 ${px} ${py})`}
            fill={heroDieFace === 1 ? '#C8241B' : '#0E2744'}
          />
        ))}

        {/* Front-Right Face Pips (3) */}
        <ellipse cx="332" cy="244" rx="4.5" ry="5.8" transform="rotate(14 332 244)" fill="#0E2744" />
        <ellipse cx="347" cy="224" rx="4.5" ry="5.8" transform="rotate(14 347 224)" fill="#0E2744" />
        <ellipse cx="362" cy="204" rx="4.5" ry="5.8" transform="rotate(14 362 204)" fill="#0E2744" />

        {isWinter && (
          <g className="hc-die-snow">
            {/* Draped puffy snow frosting hugging upper die crown without obscuring any pips */}
            <path
              d="M250 178 C247 166 258 156 276 154 C290 152 304 146 317 146 C332 146 346 153 360 155 C375 157 385 166 382 178 C380 185 373 184 368 179 C362 173 356 177 350 182 C345 186 339 180 332 176 C324 172 315 170 306 173 C296 177 288 184 281 180 C273 175 266 177 259 183 C255 186 251 184 250 178 Z"
              fill="#F7FBFF"
              stroke="#7DAAD4"
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            <path
              d="M256 178 C264 172 273 173 280 178 C288 182 296 175 305 172 C315 168 325 170 333 175 C340 179 345 184 351 180 C357 175 363 172 370 177 C374 180 378 180 380 176 C377 183 372 183 367 178 C362 173 356 177 350 182 C345 186 339 180 332 176 C324 172 315 170 306 173 C296 177 288 184 281 180 C273 175 266 177 259 183 Z"
              fill="#B3D2EE"
            />
            <path
              d="M270 158 C290 153 310 149 326 150 C342 151 358 156 369 162"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.95"
            />
          </g>
        )}
      </g>
    </svg>
  </div>
  );
});

/** Crisp solid navy/white icons matching the reference controls */
export const HomeTrophySvg: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M6.5 4h11v4.2a5.5 5.5 0 0 1-11 0V4z" />
    <path d="M6.5 5.5H4a1.5 1.5 0 0 0-1.5 1.5v1.4A3.6 3.6 0 0 0 6.5 12V5.5zM17.5 5.5H20a1.5 1.5 0 0 1 1.5 1.5v1.4A3.6 3.6 0 0 1 17.5 12V5.5z" />
    <rect x="10.5" y="13" width="3" height="4.2" />
    <rect x="7" y="17.2" width="10" height="2.8" rx="1.2" />
  </svg>
);

export const HomeBarsSvg: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="4" y="11" width="4.2" height="9" rx="1.5" />
    <rect x="9.9" y="5" width="4.2" height="15" rx="1.5" />
    <rect x="15.8" y="8.5" width="4.2" height="11.5" rx="1.5" />
  </svg>
);

export const HomeGearSvg: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M10.3 2.4h3.4l.6 2.3a7.2 7.2 0 0 1 1.7.7l2-1.2 2.4 2.4-1.2 2c.3.5.5 1.1.7 1.7l2.3.6v3.4l-2.3.6a7.2 7.2 0 0 1-.7 1.7l1.2 2-2.4 2.4-2-1.2c-.5.3-1.1.5-1.7.7l-.6 2.3h-3.4l-.6-2.3a7.2 7.2 0 0 1-1.7-.7l-2 1.2-2.4-2.4 1.2-2a7.2 7.2 0 0 1-.7-1.7l-2.3-.6v-3.4l2.3-.6a7.2 7.2 0 0 1 .7-1.7l-1.2-2 2.4-2.4 2 1.2c.5-.3 1.1-.5 1.7-.7l.6-2.3zM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6z"
    />
  </svg>
);

export const HomeExitSvg: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5" />
    <path d="M4 12h11" />
    <path d="M11 8l4 4-4 4" />
  </svg>
);

export const HomePlusSvg: React.FC = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" aria-hidden="true">
    <path d="M12 4.5v15M4.5 12h15" />
  </svg>
);

export const HomeUsersSolidSvg: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="9.2" cy="8.2" r="3.4" />
    <path d="M2.5 19.2c0-3.3 2.9-5.6 6.7-5.6s6.7 2.3 6.7 5.6H2.5z" />
    <circle cx="16.4" cy="9.4" r="2.6" />
    <path d="M15.8 14.1c3.1.2 5.6 2.1 5.7 5.1h-4.4c0-1.9-.6-3.7-1.3-5.1z" />
  </svg>
);

export const HomeBoltSolidSvg: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M13.8 2.2 4.8 13.3h6.1l-1.3 8.5 9.6-11.5h-6.1z" />
  </svg>
);

export const HomeCrownSolidSvg: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M3.2 16.2 1.8 6.8l5.6 4.4L12 4.5l4.6 6.7 5.6-4.4-1.4 9.4H3.2z" />
    <rect x="3.2" y="17.8" width="17.6" height="2.6" rx="1.2" />
  </svg>
);

export const HomeBookSolidSvg: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M11.3 5.7C9.2 4.4 6.4 4.1 3 4.6v13.8c3.3-.4 6.1-.1 8.3 1.2V5.7z" />
    <path d="M12.7 5.7c2.1-1.3 4.9-1.6 8.3-1.1v13.8c-3.3-.4-6.1-.1-8.3 1.2V5.7z" />
  </svg>
);
