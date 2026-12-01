import React from 'react';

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
export const BoardBezelOrnaments: React.FC = () => (
  <div className="board-bezel-ornaments" aria-hidden="true">
    <BoardCornerRosetteSvg className="board-corner-rosette ro-tl" />
    <BoardCornerRosetteSvg className="board-corner-rosette ro-tr" />
    <BoardCornerRosetteSvg className="board-corner-rosette ro-bl" />
    <BoardCornerRosetteSvg className="board-corner-rosette ro-br" />
    <BoardEdgeLotusSvg className="board-edge-lotus lotus-top" />
    <BoardEdgeLotusSvg className="board-edge-lotus lotus-right" />
    <BoardEdgeLotusSvg className="board-edge-lotus lotus-bottom" />
    <BoardEdgeLotusSvg className="board-edge-lotus lotus-left" />
  </div>
);

/** Embossed 12-petal Indian lotus mandala aura framed cleanly behind the die stage. */
export const DiceLotusMandalaAura: React.FC = () => (
  <svg className="dice-lotus-mandala-aura" viewBox="0 0 220 220" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="diceMandalaGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#265A99" stopOpacity="0.68" />
        <stop offset="68%" stopColor="#173C6A" stopOpacity="0.34" />
        <stop offset="100%" stopColor="#0D2542" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="110" cy="110" r="102" fill="url(#diceMandalaGlow)" />
    <circle cx="110" cy="110" r="88" stroke="#366BA8" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.55" />
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
      <path
        key={deg}
        d="M110 20 C123 48 123 76 110 92 C97 76 97 48 110 20 Z"
        fill="#1E4B80"
        fillOpacity="0.48"
        stroke="#467EC0"
        strokeOpacity="0.45"
        strokeWidth="1.4"
        transform={`rotate(${deg} 110 110)`}
      />
    ))}
    <circle cx="110" cy="110" r="64" fill="#133660" fillOpacity="0.4" stroke="#F6B92B" strokeOpacity="0.24" strokeWidth="1.4" />
  </svg>
);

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

/** Subtle carved midnight sapphire backdrop: jali filigree lattice, luminous Mughal palace skyline, embossed flank mandalas & floral corners. */
export const MatchPalaceBackdrop: React.FC = () => (
  <div className="match-palace-bg-layer" aria-hidden="true">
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
    </svg>

    {/* Four-corner lush floral mandala borders */}
    <MatchCornerMandalaSvg className="match-corner-mandala mcm-tl" />
    <MatchCornerMandalaSvg className="match-corner-mandala mcm-tr" />
    <MatchCornerMandalaSvg className="match-corner-mandala mcm-bl" />
    <MatchCornerMandalaSvg className="match-corner-mandala mcm-br" />
  </div>
);

/** Desktop Left-Rail Cream/Gold Brand Lockup matching the dark sapphire mockup. */
export const MatchBrandHeaderSvg: React.FC = () => (
  <div className="match-brand-lockup">
    <svg className="match-brand-lotus" viewBox="0 0 120 50" fill="none" aria-hidden="true">
      <path d="M40 38 C26 26 10 26 4 34 C18 42 32 43 40 38 Z" fill="#1A8460" />
      <path d="M80 38 C94 26 110 26 116 34 C102 42 88 43 80 38 Z" fill="#1A8460" />
      <path d="M49 35 C34 24 25 14 29 6 C41 11 50 22 49 35 Z" fill="#EC5338" />
      <path d="M71 35 C86 24 95 14 91 6 C79 11 70 22 71 35 Z" fill="#EC5338" />
      <path d="M60 2 C48 15 48 31 60 41 C72 31 72 15 60 2 Z" fill="#E4432E" />
      <path d="M60 35 L66 41 L60 47 L54 41 Z" fill="#F7B827" />
    </svg>
    <svg className="match-brand-wordmark" viewBox="0 0 430 124" fill="none" role="img" aria-label="Ludo">
      <path
        d="M31 45 C19 45 11 36 12 25 C14 10 34 4 62 8 C82 11 95 12 104 12 C108 12 109 20 103 22 C95 25 90 29 90 39 V92 C90 97 94 100 101 100 H114 C126 100 134 91 139 79 C141 74 148 76 147 82 L142 113 C141 116 138 117 134 117 H36 C31 117 29 114 29 110 C29 106 32 104 37 103 C45 101 49 98 49 91 V34 C49 26 43 22 35 24 C28 26 27 32 31 36 C35 40 37 45 31 45 Z"
        fill="#FFF8EA"
      />
      <path
        d="M150 48 C150 43 154 41 160 41 H182 C188 41 190 44 190 50 V88 C190 95 194 99 200 99 C206 99 211 94 213 87 V50 C213 44 216 41 222 41 H242 C248 41 251 44 251 50 V97 C251 102 254 104 258 105 C261 106 262 114 257 115 L226 117 C220 117 217 113 216 107 C208 114 197 118 184 118 C164 118 153 107 153 87 V57 C153 53 150 52 150 48 Z"
        fill="#FFF8EA"
      />
      <path
        d="M312 12 C318 10 328 7 335 7 C340 7 342 10 342 16 V97 C342 102 345 104 349 105 C352 106 353 114 348 115 L317 117 C312 117 309 113 308 107 C301 114 291 118 279 118 C259 118 246 102 246 80 C246 57 261 40 283 40 C293 40 301 43 306 47 V28 C306 21 304 19 300 18 C296 16 298 11 304 10 Z M295 95 C301 95 306 90 306 83 V69 C306 62 301 57 295 57 C287 57 282 66 282 77 C282 89 287 95 295 95 Z"
        fillRule="evenodd"
        fill="#FFF8EA"
      />
      <path
        d="M385 40 C412 40 429 56 429 79 C429 103 411 118 385 118 C359 118 341 103 341 79 C341 56 359 40 385 40 Z M385 100 C392 100 395 92 395 79 C395 66 392 58 385 58 C378 58 375 66 375 79 C375 92 378 100 385 100 Z"
        fillRule="evenodd"
        fill="#FFF8EA"
      />
    </svg>
    <p className="match-brand-subtitle">
      <span className="match-brand-star" aria-hidden="true">✦</span>
      <span>Multiplayer Board Game</span>
      <span className="match-brand-star" aria-hidden="true">✦</span>
    </p>
  </div>
);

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
