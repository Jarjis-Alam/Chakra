import React from 'react';
import type { BoardThemeId } from './board/palette';
import { useSeasonalTheme } from './seasonalTheme';
import { WinterAuroraCurtain, WinterBoardFrameSnow, WinterRibbonBanner, WinterSnowfallOverlay } from './WinterPrimitives';

/** Compact ornate floral rosette medallion placed on the 4 corners of the board bezel. */
const BoardCornerRosetteSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <circle cx="24" cy="24" r="22" fill="#FFF7E2" stroke="#0E2744" strokeWidth="2.4" />
    <circle cx="24" cy="24" r="18" fill="#18609A" opacity="0.12" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
      <path
        key={deg}
        d="M24 6 C28 13 28 20 24 23 C20 20 20 13 24 6 Z"
        fill={idx % 2 === 0 ? '#E54E37' : '#F6B92B'}
        stroke="#0E2744"
        strokeWidth="1.2"
        transform={`rotate(${deg} 24 24)`}
      />
    ))}
    <circle cx="24" cy="24" r="7" fill="#1C825F" stroke="#FFF7E2" strokeWidth="1.8" />
    <circle cx="24" cy="24" r="3" fill="#FFD34F" />
  </svg>
);

/** Blooming 5-petal coral & gold lotus bud placed on the 4 mid-edges of the board bezel. */
const BoardEdgeLotusSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} viewBox="0 0 76 42" fill="none" aria-hidden="true" focusable="false">
    <path d="M18 36 C8 25 2 22 4 17 C12 16 20 22 24 34 Z" fill="#1C825F" stroke="#FFF7E2" strokeWidth="1.6" />
    <path d="M58 36 C68 25 74 22 72 17 C64 16 56 22 52 34 Z" fill="#1C825F" stroke="#FFF7E2" strokeWidth="1.6" />
    <path d="M27 36 C16 24 14 13 20 8 C29 12 34 22 33 35 Z" fill="#EC5338" stroke="#FFF7E2" strokeWidth="1.6" />
    <path d="M49 36 C60 24 62 13 56 8 C47 12 42 22 43 35 Z" fill="#EC5338" stroke="#FFF7E2" strokeWidth="1.6" />
    <path d="M38 3 C29 15 29 29 38 38 C47 29 47 15 38 3 Z" fill="#E33E2B" stroke="#FFF7E2" strokeWidth="1.8" />
    <path d="M38 11 C34 19 34 27 38 33 C42 27 42 19 38 11 Z" fill="#F8C23B" opacity="0.72" />
    <path d="M38 31 L43 36 L38 41 L33 36 Z" fill="#F7B827" stroke="#0E2744" strokeWidth="1.4" />
  </svg>
);

/** Overlaid directly on `.ludo-arena-frame` perimeter; pointer-events disabled so tiles/pawns stay unaffected. */
export const BoardBezelOrnaments: React.FC = React.memo(() => {
  const { isWinter } = useSeasonalTheme();
  return (
  <div className="board-bezel-ornaments" aria-hidden="true">
    <BoardCornerRosetteSvg className="board-corner-rosette ro-tl" />
    <BoardCornerRosetteSvg className="board-corner-rosette ro-tr" />
    <BoardCornerRosetteSvg className="board-corner-rosette ro-bl" />
    <BoardCornerRosetteSvg className="board-corner-rosette ro-br" />
    <BoardEdgeLotusSvg className="board-edge-lotus lotus-top" />
    <BoardEdgeLotusSvg className="board-edge-lotus lotus-right" />
    <BoardEdgeLotusSvg className="board-edge-lotus lotus-bottom" />
    <BoardEdgeLotusSvg className="board-edge-lotus lotus-left" />
    {isWinter && (
      <>
        <WinterBoardFrameSnow />
        <div className="board-winter-bezel-frost">
          <span className="board-frost-corner bfc-tl" />
          <span className="board-frost-corner bfc-tr" />
          <span className="board-frost-corner bfc-bl" />
          <span className="board-frost-corner bfc-br" />
        </div>
      </>
    )}
  </div>
  );
});

/** Embossed 12-petal Indian lotus mandala aura framed cleanly behind the die stage. */
export const DiceLotusMandalaAura: React.FC = () => {
  const { isWinter } = useSeasonalTheme();
  return (
  <svg className="dice-lotus-mandala-aura" viewBox="0 0 220 220" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="diceMandalaGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor={isWinter ? '#5EB0FF' : '#265A99'} stopOpacity={isWinter ? '0.8' : '0.68'} />
        <stop offset="68%" stopColor={isWinter ? '#2364AE' : '#173C6A'} stopOpacity="0.38" />
        <stop offset="100%" stopColor="#0D2542" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="110" cy="110" r="104" fill="url(#diceMandalaGlow)" />
    <circle cx="110" cy="110" r="88" stroke={isWinter ? '#BCE3FF' : '#366BA8'} strokeWidth="1.6" strokeDasharray="4 6" opacity="0.68" />
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
      <path
        key={deg}
        d="M110 20 C123 48 123 76 110 92 C97 76 97 48 110 20 Z"
        fill={isWinter ? '#3984CE' : '#1E4B80'}
        fillOpacity={isWinter ? '0.56' : '0.48'}
        stroke={isWinter ? '#D6EEFF' : '#467EC0'}
        strokeOpacity={isWinter ? '0.66' : '0.48'}
        strokeWidth="1.4"
        transform={`rotate(${deg} 110 110)`}
      />
    ))}
    <circle cx="110" cy="110" r="64" fill="#133660" fillOpacity="0.4" stroke={isWinter ? '#DCF1FF' : '#F6B92B'} strokeOpacity={isWinter ? '0.55' : '0.32'} strokeWidth="1.5" />
    {isWinter && (
      <g stroke="#E6F5FF" strokeWidth="1.5" strokeLinecap="round" opacity="0.92">
        <g transform="translate(20, 108)">
          <path d="M0 -12 V12 M-10.4 -6 L10.4 6 M-10.4 6 L10.4 -6" />
          <path d="M-3 -8 L0 -5 L3 -8 M-3 8 L0 5 L3 8" />
        </g>
        <g transform="translate(200, 108)">
          <path d="M0 -12 V12 M-10.4 -6 L10.4 6 M-10.4 6 L10.4 -6" />
          <path d="M-3 -8 L0 -5 L3 -8 M-3 8 L0 5 L3 8" />
        </g>
      </g>
    )}
  </svg>
  );
};

/** Rich multi-petal Indian floral corner mandala for the midnight match backdrop. */
const MatchCornerMandalaSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} viewBox="0 0 260 260" fill="none" aria-hidden="true" focusable="false">
    {/* Deep navy scalloped backdrop shell */}
    <path
      d="M0 0 H242 C226 35 204 60 174 74 C178 100 165 129 142 146 C142 174 124 199 97 210 C82 239 54 256 0 260 Z"
      fill="#081B32"
    />
    {/* Gold scalloped outer rim */}
    <path
      d="M235 0 C220 32 199 56 170 70 C174 96 161 124 139 141 C138 169 121 193 94 204 C79 232 52 248 0 253 L0 238 C46 232 69 217 82 191 C107 181 123 160 124 133 C145 119 155 94 152 67 C180 53 200 32 214 0 Z"
      fill="#F6BA2B"
    />
    {/* Terracotta highlight arc */}
    <path
      d="M244 0 C228 36 206 62 175 76 C178 104 166 134 143 151 C141 179 123 204 95 215 C80 243 52 258 14 260"
      stroke="#E5513A"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    {/* Layered radiating coral, cream, gold & jade lotus petals */}
    <path d="M10 16 C70 9 135 22 172 48 C128 65 65 56 10 16 Z" fill="#E64F38" stroke="#081B32" strokeWidth="3" />
    <path d="M22 20 C68 15 114 25 144 42 C108 50 61 43 22 20 Z" fill="#F8C23B" />

    <path d="M12 20 C70 37 124 70 151 106 C106 103 54 71 12 20 Z" fill="#FAF0DA" stroke="#081B32" strokeWidth="3" />
    <path d="M19 28 C64 42 104 68 126 94 C90 90 50 65 19 28 Z" fill="#1D8864" />

    <path d="M14 20 C52 74 88 126 104 172 C62 152 28 96 14 20 Z" fill="#E64F38" stroke="#081B32" strokeWidth="3" />
    <path d="M21 32 C51 73 77 114 90 147 C59 129 33 84 21 32 Z" fill="#F8C23B" />

    <path d="M10 18 C25 82 38 147 45 198 C13 158 3 90 10 18 Z" fill="#F6BA2B" stroke="#081B32" strokeWidth="3" />
    <path d="M14 36 C25 84 32 131 36 169 C16 138 10 86 14 36 Z" fill="#E54F38" />

    {/* Inner dense mandala core */}
    <path d="M0 0 H116 C110 36 90 69 62 89 C42 107 20 118 0 120 Z" fill="#081B32" />
    <path d="M0 0 H96 C90 29 73 55 49 71 C33 86 16 95 0 98 Z" fill="#187E5D" stroke="#F6BA2B" strokeWidth="3" />
    <path d="M0 0 H66 C60 20 48 38 31 50 C20 59 10 66 0 68 Z" fill="#E64F38" stroke="#FAF0DA" strokeWidth="2.5" />
    <circle cx="15" cy="15" r="20" fill="#F8C23B" stroke="#081B32" strokeWidth="3" />

    {/* Gold & ivory star accents */}
    <path d="M186 34 L190 25 L194 34 L203 38 L194 42 L190 51 L186 42 L177 38 Z" fill="#FFD34E" />
    <path d="M116 144 L119 136 L122 144 L130 147 L122 150 L119 158 L116 150 L108 147 Z" fill="#FAF0DA" />
    <path d="M36 206 L39 198 L42 206 L50 209 L42 212 L39 220 L36 212 L28 209 Z" fill="#FFD34E" />
  </svg>
);

/** Subtle carved midnight sapphire or theme-matched chamber backdrop: jali filigree, skyline, table runner & turn spotlight. */
export const MatchPalaceBackdrop: React.FC<{ boardTheme?: BoardThemeId }> = React.memo(({ boardTheme = 'ivory' }) => {
  const { isWinter } = useSeasonalTheme();
  return (
  <div className="match-palace-bg-layer" data-board-theme={boardTheme} aria-hidden="true">
    {/* Seamless subtle Indian jali / 8-point star filigree lattice across the entire viewport */}
    <svg className="match-jali-lattice" width="100%" height="100%">
      <defs>
        <pattern id="indianJaliLattice" width="84" height="84" patternUnits="userSpaceOnUse">
          <path
            d="M42 4 L52 32 L80 42 L52 52 L42 80 L32 52 L4 42 L32 32 Z"
            fill="none"
            stroke="#5991D4"
            strokeOpacity="0.1"
            strokeWidth="1.2"
          />
          <circle cx="42" cy="42" r="14" fill="none" stroke="#F6B92B" strokeOpacity="0.09" strokeWidth="1" />
          <path d="M0 0 Q21 21 42 0 M84 0 Q63 21 42 0 M0 84 Q21 63 42 84 M84 84 Q63 63 42 84" fill="none" stroke="#5991D4" strokeOpacity="0.08" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#indianJaliLattice)" />
    </svg>

    {/* Subtle boreal aurora drifting behind match skyline in Winter Edition */}
    <WinterAuroraCurtain />

    {/* Desktop velvet carved table runner + directional active-seat spotlight beam */}
    <div className="match-table-runner" />
    <div className="match-turn-spotlight" />

    {boardTheme === 'midnight' && (
      <div className="match-shooting-stars">
        <span className="shooting-star star-1" />
        <span className="shooting-star star-2" />
      </div>
    )}

    {/* Embossed tonal Indian lotus medallions flanking lower-left & lower-right (clearly visible in mobile & desktop sapphire field) */}
    <svg className="match-flank-mandala mfm-left" viewBox="0 0 200 200" fill="none">
      <circle cx="100" cy="100" r="88" stroke="#366BA8" strokeOpacity="0.34" strokeWidth="2" strokeDasharray="6 6" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <path
          key={deg}
          d="M100 18 C113 44 113 72 100 86 C87 72 87 44 100 18 Z"
          fill="#1D4A7E"
          fillOpacity="0.45"
          stroke="#467CC0"
          strokeOpacity="0.32"
          strokeWidth="1.4"
          transform={`rotate(${deg} 100 100)`}
        />
      ))}
      <circle cx="100" cy="100" r="24" fill="#173D6A" fillOpacity="0.65" stroke="#F6B92B" strokeOpacity="0.25" strokeWidth="1.5" />
    </svg>

    <svg className="match-flank-mandala mfm-right" viewBox="0 0 200 200" fill="none">
      <circle cx="100" cy="100" r="88" stroke="#366BA8" strokeOpacity="0.34" strokeWidth="2" strokeDasharray="6 6" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <path
          key={deg}
          d="M100 18 C113 44 113 72 100 86 C87 72 87 44 100 18 Z"
          fill="#1D4A7E"
          fillOpacity="0.45"
          stroke="#467CC0"
          strokeOpacity="0.32"
          strokeWidth="1.4"
          transform={`rotate(${deg} 100 100)`}
        />
      ))}
      <circle cx="100" cy="100" r="24" fill="#173D6A" fillOpacity="0.65" stroke="#F6B92B" strokeOpacity="0.25" strokeWidth="1.5" />
    </svg>

    {/* Full-width Mughal Palace Skyline along the bottom edge (with lit arched windows & domes) */}
    <svg
      className="match-palace-silhouette match-palace-desktop-skyline"
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
    >
      <defs>
        <linearGradient id="palaceSkylineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1A4270" />
          <stop offset="100%" stopColor="#091B32" />
        </linearGradient>
      </defs>

      {/* Subtle twinkling midnight stars above the palace spires */}
      <g fill="#FFD97D" opacity="0.55">
        <circle cx="96" cy="48" r="1.8" />
        <circle cx="184" cy="74" r="1.4" />
        <circle cx="388" cy="52" r="1.8" />
        <circle cx="1052" cy="46" r="1.8" />
        <circle cx="1244" cy="70" r="1.5" />
        <circle cx="1352" cy="42" r="2" />
      </g>

      {/* Left Palace Complex */}
      <g fill="url(#palaceSkylineGrad)" stroke="#3166A3" strokeWidth="1.6" strokeOpacity="0.72">
        {/* Finials */}
        <path d="M242 64 V88 M236 74 H248" stroke="#E8B63E" strokeOpacity="0.65" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M126 118 V136 M358 124 V142" stroke="#E8B63E" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
        {/* Main bulbous dome */}
        <path d="M180 182 C180 128 210 100 242 86 C274 100 304 128 304 182 Z" />
        <rect x="166" y="180" width="152" height="180" />
        {/* Side domes + slender minarets */}
        <path d="M98 196 C98 164 112 146 126 136 C140 146 154 164 154 196 Z" />
        <rect x="92" y="194" width="68" height="166" />
        <path d="M332 200 C332 170 345 152 358 142 C371 152 384 170 384 200 Z" />
        <rect x="326" y="198" width="64" height="162" />
        <path d="M44 218 C44 198 54 184 64 178 C74 184 84 198 84 218 Z" />
        <rect x="46" y="216" width="36" height="144" />
        <path d="M396 240 C396 220 412 208 426 202 C440 208 456 220 456 240 Z" />
        <rect x="392" y="238" width="68" height="122" />
      </g>
      {/* Glowing warm arched Mughal windows on Left Palace */}
      <g fill="#F6B92B" fillOpacity="0.22" stroke="#F6B92B" strokeOpacity="0.38" strokeWidth="1.2">
        <path d="M222 292 V234 C222 214 242 200 242 200 C242 200 262 214 262 234 V292 Z" />
        <path d="M114 292 V246 C114 232 126 222 126 222 C126 222 138 232 138 246 V292 Z" />
        <path d="M346 292 V250 C346 237 358 228 358 228 C358 228 370 237 370 250 V292 Z" />
      </g>
      {isWinter && (
        <>
          <g fill="#E7F3FF" opacity="0.9">
            <path d="M180 182 C180 128 210 100 242 86 C274 100 304 128 304 182 C280 171 262 174 242 180 C222 173 202 173 180 182 Z" />
            <path d="M98 196 C98 164 112 146 126 136 C140 146 154 164 154 196 C140 189 124 190 98 196 Z" />
            <path d="M332 200 C332 170 345 152 358 142 C371 152 384 170 384 200 C368 193 350 194 332 200 Z" />
            <path d="M44 218 C44 198 54 184 64 178 C74 184 84 198 84 218 C74 213 64 214 44 218 Z" />
            <path d="M396 240 C396 220 412 208 426 202 C440 208 456 220 456 240 C440 233 416 234 396 240 Z" />
          </g>
        </>
      )}

      {/* Right Palace Complex */}
      <g fill="url(#palaceSkylineGrad)" stroke="#3166A3" strokeWidth="1.6" strokeOpacity="0.72">
        <path d="M1198 64 V88 M1192 74 H1204" stroke="#E8B63E" strokeOpacity="0.65" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M1082 124 V142 M1314 118 V136" stroke="#E8B63E" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
        <path d="M1136 182 C1136 128 1166 100 1198 86 C1230 100 1260 128 1260 182 Z" />
        <rect x="1122" y="180" width="152" height="180" />
        <path d="M1286 196 C1286 164 1300 146 1314 136 C1328 146 1342 164 1342 196 Z" />
        <rect x="1280" y="194" width="68" height="166" />
        <path d="M1056 200 C1056 170 1069 152 1082 142 C1095 152 1108 170 1108 200 Z" />
        <rect x="1050" y="198" width="64" height="162" />
        <path d="M1356 218 C1356 198 1366 184 1376 178 C1386 184 1396 198 1396 218 Z" />
        <rect x="1358" y="216" width="36" height="144" />
        <path d="M984 240 C984 220 1000 208 1014 202 C1028 208 1044 220 1044 240 Z" />
        <rect x="980" y="238" width="68" height="122" />
      </g>
      {/* Glowing warm arched Mughal windows on Right Palace */}
      <g fill="#F6B92B" fillOpacity="0.22" stroke="#F6B92B" strokeOpacity="0.38" strokeWidth="1.2">
        <path d="M1178 292 V234 C1178 214 1198 200 1198 200 C1198 200 1218 214 1218 234 V292 Z" />
        <path d="M1302 292 V246 C1302 232 1314 222 1314 222 C1314 222 1326 232 1326 246 V292 Z" />
        <path d="M1070 292 V250 C1070 237 1082 228 1082 228 C1082 228 1094 237 1094 250 V292 Z" />
      </g>
      {isWinter && (
        <>
          <g fill="#E7F3FF" opacity="0.9">
            <path d="M1136 182 C1136 128 1166 100 1198 86 C1230 100 1260 128 1260 182 C1236 171 1218 174 1198 180 C1178 173 1158 173 1136 182 Z" />
            <path d="M1286 196 C1286 164 1300 146 1314 136 C1328 146 1342 164 1342 196 C1328 189 1312 190 1286 196 Z" />
            <path d="M1056 200 C1056 170 1069 152 1082 142 C1095 152 1108 170 1108 200 C1092 193 1074 194 1056 200 Z" />
            <path d="M1356 218 C1356 198 1366 184 1376 178 C1386 184 1396 198 1396 218 C1386 213 1376 214 1356 218 Z" />
            <path d="M984 240 C984 220 1000 208 1014 202 C1028 208 1044 220 1044 240 C1028 233 1004 234 984 240 Z" />
          </g>
          {/* Desktop winter evergreens, glowing golden lanterns & deep rolling snowdrifts */}
          <g className="match-winter-pines-and-lanterns">
            <path d="M0 306 Q180 264 390 308 T780 318 T1160 304 T1440 296 V360 H0 Z" fill="#C4E1FA" opacity="0.28" />
            {/* Left pines */}
            <g fill="#123A4A">
              <path d="M58 176 L32 238 H84 Z" />
              <path d="M58 214 L22 292 H94 Z" />
              <path d="M114 202 L86 266 H142 Z" />
              <path d="M114 240 L76 312 H152 Z" />
              <path d="M312 222 L286 286 H338 Z" />
              <path d="M312 256 L278 320 H346 Z" />
            </g>
            <g fill="#F0F8FF" opacity="0.94">
              <path d="M58 176 L41 215 Q58 221 75 215 Z" />
              <path d="M26 276 Q58 288 90 276 Q58 266 26 276 Z" />
              <path d="M114 202 L97 240 Q114 246 131 240 Z" />
              <path d="M80 298 Q114 310 148 298 Q114 288 80 298 Z" />
              <path d="M312 222 L296 260 Q312 266 328 260 Z" />
            </g>
            {/* Right pines */}
            <g fill="#123A4A">
              <path d="M1382 176 L1356 238 H1408 Z" />
              <path d="M1382 214 L1346 292 H1418 Z" />
              <path d="M1326 202 L1298 266 H1354 Z" />
              <path d="M1326 240 L1288 312 H1364 Z" />
              <path d="M1128 222 L1102 286 H1154 Z" />
              <path d="M1128 256 L1094 320 H1162 Z" />
            </g>
            <g fill="#F0F8FF" opacity="0.94">
              <path d="M1382 176 L1365 215 Q1382 221 1399 215 Z" />
              <path d="M1350 276 Q1382 288 1414 276 Q1382 266 1350 276 Z" />
              <path d="M1326 202 L1309 240 Q1326 246 1343 240 Z" />
              <path d="M1292 298 Q1326 310 1360 298 Q1326 288 1292 298 Z" />
              <path d="M1128 222 L1112 260 Q1128 266 1144 260 Z" />
            </g>
            <path d="M0 330 Q240 302 520 334 T1060 326 T1440 322 V360 H0 Z" fill="#F2F9FF" opacity="0.44" />
            {/* Left lantern glow */}
            <circle cx="176" cy="284" r="42" fill="#FFD264" opacity="0.3" />
            <rect x="166" y="271" width="20" height="26" rx="4.5" fill="#FFD269" stroke="#0B2242" strokeWidth="2.2" />
            <path d="M163 272 Q176 262 189 272 Z" fill="#F5FBFF" stroke="#85B6E2" strokeWidth="1" />
            {/* Right lantern glow */}
            <circle cx="1264" cy="284" r="42" fill="#FFD264" opacity="0.3" />
            <rect x="1254" y="271" width="20" height="26" rx="4.5" fill="#FFD269" stroke="#0B2242" strokeWidth="2.2" />
            <path d="M1251 272 Q1264 262 1277 272 Z" fill="#F5FBFF" stroke="#85B6E2" strokeWidth="1" />
          </g>
        </>
      )}
    </svg>

    {/* Mobile Portrait Mughal Palace Skyline flanking bottom corners behind buttons & die */}
    <svg
      className="match-palace-silhouette match-palace-mobile-skyline"
      viewBox="0 0 430 280"
      preserveAspectRatio="xMidYMax slice"
      fill="none"
    >
      <defs>
        <linearGradient id="palaceSkylineGradM" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1B4474" />
          <stop offset="100%" stopColor="#091B32" />
        </linearGradient>
      </defs>
      <g fill="url(#palaceSkylineGradM)" stroke="#3166A3" strokeWidth="1.4" strokeOpacity="0.7">
        <path d="M58 92 V108" stroke="#E8B63E" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
        <path d="M24 160 C24 130 41 114 58 106 C75 114 92 130 92 160 Z" />
        <rect x="18" y="158" width="80" height="122" />
        <path d="M98 184 C98 164 110 152 122 146 C134 152 146 164 146 184 Z" />
        <rect x="96" y="182" width="52" height="98" />

        <path d="M372 92 V108" stroke="#E8B63E" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
        <path d="M338 160 C338 130 355 114 372 106 C389 114 406 130 406 160 Z" />
        <rect x="332" y="158" width="80" height="122" />
        <path d="M284 184 C284 164 296 152 308 146 C320 152 332 164 332 184 Z" />
        <rect x="282" y="182" width="52" height="98" />
      </g>
      <g fill="#F6B92B" fillOpacity="0.2" stroke="#F6B92B" strokeOpacity="0.35" strokeWidth="1">
        <path d="M46 236 V196 C46 184 58 176 58 176 C58 176 70 184 70 196 V236 Z" />
        <path d="M360 236 V196 C360 184 372 176 372 176 C372 176 384 184 384 196 V236 Z" />
      </g>
      {isWinter && (
        <g className="mobile-winter-horizon-scene">
          {/* Dome snow caps */}
          <path d="M24 160 C24 130 41 114 58 106 C75 114 92 130 92 160 C78 153 66 155 58 158 C46 153 34 154 24 160 Z" fill="#EBF5FF" opacity="0.88" />
          <path d="M338 160 C338 130 355 114 372 106 C389 114 406 130 406 160 C392 153 380 155 372 158 C360 153 348 154 338 160 Z" fill="#EBF5FF" opacity="0.88" />
          {/* Left & Right snow-laden pines flanking die dock cleanly above corner mandalas */}
          <g fill="#194452">
            <path d="M28 66 L10 108 H46 Z" />
            <path d="M28 96 L4 146 H52 Z" />
            <path d="M68 110 L48 152 H88 Z" />
            <path d="M402 66 L384 108 H420 Z" />
            <path d="M402 96 L378 146 H426 Z" />
            <path d="M362 110 L342 152 H382 Z" />
          </g>
          <g fill="#EEF7FF" opacity="0.92">
            <path d="M28 66 L17 90 Q28 94 39 90 Z" />
            <path d="M10 106 Q28 114 46 106 Q28 100 10 106 Z" />
            <path d="M51 148 Q68 156 85 148 Q68 143 51 148 Z" />
            <path d="M402 66 L391 90 Q402 94 413 90 Z" />
            <path d="M384 106 Q402 114 420 106 Q402 100 384 106 Z" />
            <path d="M345 148 Q362 156 379 148 Q362 143 345 148 Z" />
          </g>
          {/* Warm glowing snow-topped pine lanterns on left & right beside die stage */}
          <circle cx="48" cy="144" r="28" fill="#FFCC55" opacity="0.32" />
          <rect x="40" y="133" width="16" height="22" rx="3.5" fill="#FFD269" stroke="#102C50" strokeWidth="1.8" />
          <path d="M38 134 Q48 126 58 134 Z" fill="#F2FAFF" />
          <circle cx="382" cy="144" r="28" fill="#FFCC55" opacity="0.32" />
          <rect x="374" y="133" width="16" height="22" rx="3.5" fill="#FFD269" stroke="#102C50" strokeWidth="1.8" />
          <path d="M372 134 Q382 126 392 134 Z" fill="#F2FAFF" />
          {/* Sweeping snowy horizon banks behind TAP TO ROLL */}
          <path d="M0 162 Q92 140 172 166 Q215 178 258 166 Q338 140 430 162 V280 H0 Z" fill="#EBF5FF" opacity="0.22" />
          <path d="M0 184 Q116 164 215 188 Q314 164 430 184 V280 H0 Z" fill="#FFFFFF" opacity="0.28" />
        </g>
      )}
    </svg>

    {/* Continuous Winter snowfall across Match background sky */}
    <WinterSnowfallOverlay variant="bg" tone="dark" />

    {/* Warm desktop palace lantern bokeh motes (pointer-events none, disabled in reduced-motion) */}
    <div className="match-bokeh-layer" aria-hidden="true">
        <span className="match-bokeh-mote mote-1" />
        <span className="match-bokeh-mote mote-2" />
      <span className="match-bokeh-mote mote-3" />
      <span className="match-bokeh-mote mote-4" />
      <span className="match-bokeh-mote mote-5" />
      <span className="match-bokeh-mote mote-6" />
    </div>

    {/* Four-corner lush floral mandala borders */}
    <MatchCornerMandalaSvg className="match-corner-mandala mcm-tl" />
    <MatchCornerMandalaSvg className="match-corner-mandala mcm-tr" />
    <MatchCornerMandalaSvg className="match-corner-mandala mcm-bl" />
    <MatchCornerMandalaSvg className="match-corner-mandala mcm-br" />
  </div>
  );
});

/** Desktop Left-Rail Cream/Gold Brand Lockup matching the dark sapphire mockup. */
export const MatchBrandHeaderSvg: React.FC = React.memo(() => (
  <div className="match-brand-lockup">
    <img
      className="match-brand-wordmark match-chakra-logo"
      src="/chakra-logo.png"
      alt="Chakra"
      width={661}
      height={568}
      decoding="async"
    />
    <WinterRibbonBanner />
    <p className="match-brand-subtitle">
      <span className="match-brand-star" aria-hidden="true">✦</span>
      <span>Multiplayer Board Game</span>
      <span className="match-brand-star" aria-hidden="true">✦</span>
    </p>
  </div>
));

export const MatchChatSvg: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9A2.5 2.5 0 0 1 17.5 17H9l-4.5 3.6c-.4.3-.9 0-.9-.5V5.5z" />
    <circle cx="8.5" cy="10" r="1.3" fill="#0D2038" />
    <circle cx="12" cy="10" r="1.3" fill="#0D2038" />
    <circle cx="15.5" cy="10" r="1.3" fill="#0D2038" />
  </svg>
);

export const MatchInviteUsersSvg: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="9" cy="8.5" r="3.2" />
    <path d="M2.5 19c0-3 2.8-5.2 6.5-5.2s6.5 2.2 6.5 5.2H2.5z" />
    <circle cx="16.5" cy="9.5" r="2.5" />
    <path d="M16 14.2c3 .2 5.4 2 5.5 4.8H17c0-1.8-.5-3.4-1-4.8z" />
  </svg>
);

export const MatchBulbSvg: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.8.6 1.3 1.5 1.4 2.5h4.8c.1-1 .6-1.9 1.4-2.5A6.5 6.5 0 0 0 12 2.5z" />
    <rect x="9.5" y="18.2" width="5" height="2" rx="1" />
    <rect x="10.2" y="21" width="3.6" height="1.8" rx="0.9" />
  </svg>
);

export const MatchExitDoorSvg: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4" />
    <path d="M16 17l5-5-5-5" />
    <path d="M21 12H9" />
  </svg>
);

export const MatchCrownGoldSvg: React.FC = () => (
  <svg width="20" height="18" viewBox="0 0 24 20" fill="none" aria-hidden="true">
    <path d="M2.5 15 L1 5.5 L7.5 10 L12 3 L16.5 10 L23 5.5 L21.5 15 Z" fill="#FFBF24" stroke="#B67604" strokeWidth="1.4" strokeLinejoin="round" />
    <rect x="2.5" y="15" width="19" height="3.2" rx="1.2" fill="#F29E0F" />
  </svg>
);

export const MatchMiniDieSvg: React.FC = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4.5" fill="#FFF7E4" stroke="#0E2744" strokeWidth="2" />
    <circle cx="8" cy="8" r="1.5" fill="#0E2744" />
    <circle cx="16" cy="8" r="1.5" fill="#0E2744" />
    <circle cx="12" cy="12" r="1.5" fill="#0E2744" />
    <circle cx="8" cy="16" r="1.5" fill="#0E2744" />
    <circle cx="16" cy="16" r="1.5" fill="#0E2744" />
  </svg>
);
