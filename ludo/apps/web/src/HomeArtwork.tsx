import React from 'react';

/**
 * Shallow corner mandala tailored for top corners so it frames the circular avatar
 * without extending under the player's name or XP bar.
 */
const TopCornerMandalaSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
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
      d="M156 16 L159 10 L162 16 L168 19 L162 22 L159 28 L156 22 L150 19 Z"
      fill="#F8C23B"
    />
    <path
      d="M92 66 L94 61 L96 66 L101 68 L96 70 L94 75 L92 70 L87 68 Z"
      fill="#FAF0DA"
    />
  </svg>
);

/**
 * Rich bottom-corner floral mandala medallion in deep navy, warm gold, coral red, and jade teal.
 */
const BottomCornerMandalaSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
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
    <path d="M184 33 L188 24 L192 33 L201 37 L192 41 L188 50 L184 41 L175 37 Z" fill="#F8C23B" />
    <path d="M114 141 L117 133 L120 141 L128 144 L120 147 L117 155 L114 147 L106 144 Z" fill="#FAF0DA" />
    <path d="M35 204 L38 196 L41 204 L49 207 L41 210 L38 218 L35 210 L27 207 Z" fill="#F8C23B" />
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

/**
 * Full-bleed parchment palace backdrop with responsive Desktop & Mobile horizons:
 * both viewports show faint apricot Mughal domes, clouds, bushes, leafy side stems,
 * courtyard floor with perspective grid, corner mandalas, and mobile top notch.
 */
export const HomeScenicBackdrop: React.FC = () => (
  <div className="home-scenic-layer" aria-hidden="true">
    {/* Desktop Scenic Horizon (16:10 / 16:9 framing) */}
    <svg
      className="home-palace-horizon home-palace-desktop"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <defs>
        <radialGradient id="homeParchmentGlowD" cx="50%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#FFF9EB" />
          <stop offset="58%" stopColor="#FBF0D9" />
          <stop offset="100%" stopColor="#F6E3BE" />
        </radialGradient>
        <linearGradient id="homeFloorGradD" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F8E7C8" />
          <stop offset="45%" stopColor="#FBF0DB" />
          <stop offset="100%" stopColor="#F5E1BB" />
        </linearGradient>
        <linearGradient id="palaceSilhouetteD" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F1D1AA" />
          <stop offset="100%" stopColor="#F7E3C6" />
        </linearGradient>
      </defs>

      <rect width="1440" height="900" fill="url(#homeParchmentGlowD)" />

      {/* Soft cream clouds */}
      <g fill="#F5DFBE" opacity="0.72">
        <path d="M128 242 H286 C294 242 298 232 291 226 C284 220 272 221 264 223 C257 206 238 197 220 202 C208 205 198 214 192 222 C182 217 167 219 158 228 C149 225 135 228 128 242 Z" />
        <path d="M1125 224 H1310 C1319 224 1323 212 1315 206 C1306 199 1292 201 1283 204 C1274 185 1252 176 1231 182 C1217 186 1207 195 1200 205 C1189 199 1173 202 1164 211 C1153 208 1134 212 1125 224 Z" />
      </g>

      {/* Left Palace Cluster */}
      <g fill="url(#palaceSilhouetteD)" opacity="0.9">
        <path d="M300 226 L300 245 M294 234 H306" stroke="#EDCAA0" strokeWidth="3" strokeLinecap="round" />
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
        <g fill="#F8E7CD">
          <path d="M276 462 V412 C276 394 300 382 300 382 C300 382 324 394 324 412 V462 Z" />
          <path d="M188 462 V420 C188 406 202 397 202 397 C202 397 216 406 216 420 V462 Z" />
          <path d="M394 462 V426 C394 415 408 408 408 408 C408 408 422 415 422 426 V462 Z" />
        </g>
      </g>

      {/* Right Palace Cluster */}
      <g fill="url(#palaceSilhouetteD)" opacity="0.9">
        <path d="M1140 226 L1140 245 M1134 234 H1146" stroke="#EDCAA0" strokeWidth="3" strokeLinecap="round" />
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
        <g fill="#F8E7CD">
          <path d="M1116 462 V412 C1116 394 1140 382 1140 382 C1140 382 1164 394 1164 412 V462 Z" />
          <path d="M1224 462 V420 C1224 406 1238 397 1238 397 C1238 397 1252 406 1252 420 V462 Z" />
          <path d="M1018 462 V426 C1018 415 1032 408 1032 408 C1032 408 1046 415 1046 426 V462 Z" />
        </g>
      </g>

      {/* Lush green bushes along horizon flanks */}
      <g>
        <path d="M-20 510 C20 456 96 452 138 486 C172 470 218 478 242 504 L-20 520 Z" fill="#2B8666" opacity="0.72" />
        <path d="M-20 520 C34 480 104 476 154 502 L-20 524 Z" fill="#1A654C" opacity="0.82" />
        <path d="M1460 510 C1420 456 1344 452 1302 486 C1268 470 1222 478 1198 504 L1460 520 Z" fill="#2B8666" opacity="0.72" />
        <path d="M1460 520 C1406 480 1336 476 1286 502 L1460 524 Z" fill="#1A654C" opacity="0.82" />
      </g>

      {/* Courtyard floor ellipse with perspective checkerboard grid */}
      <path d="M0 512 Q720 448 1440 512 L1440 900 L0 900 Z" fill="url(#homeFloorGradD)" />
      <path d="M0 512 Q720 448 1440 512" stroke="#E5C9A0" strokeWidth="2.5" fill="none" />
      <g stroke="#E5C69A" strokeWidth="1.4" opacity="0.45">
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

    {/* Mobile Portrait Scenic Horizon (matches portrait reference domes, clouds & bushes) */}
    <svg
      className="home-palace-horizon home-palace-mobile"
      viewBox="0 0 430 932"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <defs>
        <radialGradient id="homeParchmentGlowM" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFF9EB" />
          <stop offset="60%" stopColor="#FBF0D9" />
          <stop offset="100%" stopColor="#F6E3BE" />
        </radialGradient>
        <linearGradient id="homeFloorGradM" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F8E7C8" />
          <stop offset="50%" stopColor="#FBF0DB" />
          <stop offset="100%" stopColor="#F5E1BB" />
        </linearGradient>
        <linearGradient id="palaceSilhouetteM" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F1D1AA" />
          <stop offset="100%" stopColor="#F7E3C6" />
        </linearGradient>
      </defs>

      <rect width="430" height="932" fill="url(#homeParchmentGlowM)" />

      {/* Soft portrait clouds */}
      <g fill="#F5DFBE" opacity="0.72">
        <path d="M18 202 H98 C102 202 104 196 100 193 C96 190 90 191 86 192 C82 183 72 179 62 182 C55 184 50 189 47 193 C41 190 33 192 29 196 C24 195 20 197 18 202 Z" />
        <path d="M330 210 H416 C420 210 422 204 418 201 C414 198 407 199 402 200 C398 190 387 185 376 188 C369 190 364 195 360 200 C354 197 346 199 342 203 C337 202 332 205 330 210 Z" />
      </g>

      {/* Symmetrical Left Palace peeking behind Red/Blue pawns */}
      <g fill="url(#palaceSilhouetteM)" opacity="0.9">
        <path d="M88 264 L88 276 M84 270 H92" stroke="#EDCAA0" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M56 332 C56 300 72 280 88 274 C104 280 120 300 120 332 Z" />
        <rect x="52" y="330" width="72" height="106" />
        <path d="M22 310 C22 296 30 286 38 282 C46 286 54 296 54 310 Z" />
        <rect x="20" y="309" width="36" height="127" />
        <g fill="#F8E7CD">
          <path d="M74 416 V382 C74 372 88 365 88 365 C88 365 102 372 102 382 V416 Z" />
          <path d="M31 416 V390 C31 382 38 377 38 377 C38 377 45 382 45 390 V416 Z" />
        </g>
      </g>

      {/* Symmetrical Right Palace peeking behind Yellow/Green pawns */}
      <g fill="url(#palaceSilhouetteM)" opacity="0.9">
        <path d="M342 264 L342 276 M338 270 H346" stroke="#EDCAA0" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M310 332 C310 300 326 280 342 274 C358 280 374 300 374 332 Z" />
        <rect x="306" y="330" width="72" height="106" />
        <path d="M376 310 C376 296 384 286 392 282 C400 286 408 296 408 310 Z" />
        <rect x="374" y="309" width="36" height="127" />
        <g fill="#F8E7CD">
          <path d="M328 416 V382 C328 372 342 365 342 365 C342 365 356 372 356 382 V416 Z" />
          <path d="M385 416 V390 C385 382 392 377 392 377 C392 377 399 382 399 390 V416 Z" />
        </g>
      </g>

      {/* Rounded emerald bushes flanking left & right horizon edges */}
      <g>
        <path d="M-8 446 C8 408 42 406 66 426 C84 416 106 422 116 440 L-8 450 Z" fill="#2B8666" opacity="0.78" />
        <path d="M-8 452 C16 424 54 424 78 442 L-8 455 Z" fill="#1A654C" opacity="0.88" />
        <path d="M438 446 C422 408 388 406 364 426 C346 416 324 422 314 440 L438 450 Z" fill="#2B8666" opacity="0.78" />
        <path d="M438 452 C414 424 376 424 352 442 L438 455 Z" fill="#1A654C" opacity="0.88" />
      </g>

      {/* Curved Courtyard Floor */}
      <path d="M0 444 Q215 412 430 444 L430 932 L0 932 Z" fill="url(#homeFloorGradM)" />
      <path d="M0 444 Q215 412 430 444" stroke="#E5C9A0" strokeWidth="2.2" fill="none" />
      <g stroke="#E5C69A" strokeWidth="1.2" opacity="0.45">
        <line x1="215" y1="414" x2="-40" y2="560" />
        <line x1="215" y1="414" x2="70" y2="620" />
        <line x1="215" y1="414" x2="360" y2="620" />
        <line x1="215" y1="414" x2="470" y2="560" />
        <ellipse cx="215" cy="468" rx="220" ry="38" fill="none" />
      </g>
    </svg>

    {/* Left botanical leaf spray */}
    <svg className="home-leaf-spray home-leaf-left" viewBox="0 0 180 260" fill="none">
      <path d="M-8 215 Q42 130 92 24" stroke="#18684D" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M88 28 C108 10 138 10 144 36 C122 50 98 46 88 28 Z" fill="#2A8A65" stroke="#12503B" strokeWidth="2" />
      <path d="M72 64 C104 50 138 56 146 80 C118 92 86 84 72 64 Z" fill="#1E7555" stroke="#12503B" strokeWidth="2" />
      <path d="M58 64 C46 32 58 8 82 4 C86 30 76 52 58 64 Z" fill="#329970" stroke="#12503B" strokeWidth="2" />
      <path d="M46 112 C82 98 118 108 128 134 C96 146 62 136 46 112 Z" fill="#2A8A65" stroke="#12503B" strokeWidth="2" />
      <path d="M36 114 C12 86 12 52 34 38 C52 62 50 92 36 114 Z" fill="#1E7555" stroke="#12503B" strokeWidth="2" />
      <path d="M18 164 C52 156 84 168 92 192 C60 198 32 186 18 164 Z" fill="#1E7555" stroke="#12503B" strokeWidth="2" />
    </svg>

    {/* Right botanical leaf spray */}
    <svg className="home-leaf-spray home-leaf-right" viewBox="0 0 180 260" fill="none">
      <path d="M188 220 Q136 135 88 28" stroke="#18684D" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M92 32 C72 14 42 14 36 40 C58 54 82 50 92 32 Z" fill="#2A8A65" stroke="#12503B" strokeWidth="2" />
      <path d="M108 68 C76 54 42 60 34 84 C62 96 94 88 108 68 Z" fill="#1E7555" stroke="#12503B" strokeWidth="2" />
      <path d="M122 68 C134 36 122 12 98 8 C94 34 104 56 122 68 Z" fill="#329970" stroke="#12503B" strokeWidth="2" />
      <path d="M134 116 C98 102 62 112 52 138 C84 150 118 140 134 116 Z" fill="#2A8A65" stroke="#12503B" strokeWidth="2" />
      <path d="M144 118 C168 90 168 56 146 42 C128 66 130 96 144 118 Z" fill="#1E7555" stroke="#12503B" strokeWidth="2" />
      <path d="M162 168 C128 160 96 172 88 196 C120 202 148 190 162 168 Z" fill="#1E7555" stroke="#12503B" strokeWidth="2" />
    </svg>

    {/* 4 corner ornate floral mandala frames (sleek top, lush taller bottom) */}
    <TopCornerMandalaSvg className="home-corner home-corner-tl" />
    <TopCornerMandalaSvg className="home-corner home-corner-tr" />
    <BottomCornerMandalaSvg className="home-corner home-corner-bl" />
    <BottomCornerMandalaSvg className="home-corner home-corner-br" />

    {/* Mobile-only centered top scalloped notch */}
    <TopCenterArchSvg />
  </div>
);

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
 * Hero Lotus Crest + Custom Chunky Ludo Wordmark + Diamond-ruled Subtitle
 */
export const HomeHeroHeader: React.FC = () => (
  <div className="home-hero-brand">
    <svg className="home-lotus-crest" viewBox="0 0 180 76" fill="none" aria-hidden="true">
      <path d="M62 56 C42 40 16 40 8 52 C28 62 50 64 62 56 Z" fill="#177D5C" stroke="#FAF0DA" strokeWidth="2" />
      <path d="M118 56 C138 40 164 40 172 52 C152 62 130 64 118 56 Z" fill="#177D5C" stroke="#FAF0DA" strokeWidth="2" />
      <path d="M74 52 C52 38 38 22 44 10 C62 18 76 34 74 52 Z" fill="#EC5338" stroke="#FAF0DA" strokeWidth="2" />
      <path d="M106 52 C128 38 142 22 136 10 C118 18 104 34 106 52 Z" fill="#EC5338" stroke="#FAF0DA" strokeWidth="2" />
      <path d="M72 48 C60 36 52 24 53 16 C65 25 71 36 72 48 Z" fill="#F9C152" opacity="0.7" />
      <path d="M108 48 C120 36 128 24 127 16 C115 25 109 36 108 48 Z" fill="#F9C152" opacity="0.7" />
      <path d="M90 4 C72 22 72 46 90 60 C108 46 108 22 90 4 Z" fill="#E4432E" stroke="#FAF0DA" strokeWidth="2.5" />
      <path d="M90 12 C82 26 82 40 90 50 C98 40 98 26 90 12 Z" fill="#F47458" opacity="0.45" />
      <path d="M90 52 L98 61 L90 70 L82 61 Z" fill="#F7B827" stroke="#FAF0DA" strokeWidth="2.2" />
    </svg>

    <h1 className="home-wordmark-heading">
      <span className="sr-only">Ludo — Multiplayer Board Game</span>
      <svg
        className="home-wordmark-svg"
        viewBox="0 0 430 132"
        fill="none"
        role="img"
        aria-label="Ludo"
      >
        <defs>
          <filter id="ludoWordmarkShadow" x="-8%" y="-8%" width="116%" height="124%">
            <feDropShadow dx="0" dy="5" stdDeviation="2.5" floodColor="#B58E5C" floodOpacity="0.28" />
          </filter>
        </defs>
        <g filter="url(#ludoWordmarkShadow)">
          <path
            d="M31 49 C19 49 11 40 12 29 C14 14 34 8 62 12 C82 15 95 16 104 16 C108 16 109 24 103 26 C95 29 90 33 90 43 V96 C90 101 94 104 101 104 H114 C126 104 134 95 139 83 C141 78 148 80 147 86 L142 117 C141 120 138 121 134 121 H36 C31 121 29 118 29 114 C29 110 32 108 37 107 C45 105 49 102 49 95 V38 C49 30 43 26 35 28 C28 30 27 36 31 40 C35 44 37 49 31 49 Z"
            fill="#0E2744"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          />
          <path
            d="M150 52 C150 47 154 45 160 45 H182 C188 45 190 48 190 54 V92 C190 99 194 103 200 103 C206 103 211 98 213 91 V54 C213 48 216 45 222 45 H242 C248 45 251 48 251 54 V101 C251 106 254 108 258 109 C261 110 262 118 257 119 L226 121 C220 121 217 117 216 111 C208 118 197 122 184 122 C164 122 153 111 153 91 V61 C153 57 150 56 150 52 Z"
            fill="#0E2744"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          />
          <path
            d="M312 16 C318 14 328 11 335 11 C340 11 342 14 342 20 V101 C342 106 345 108 349 109 C352 110 353 118 348 119 L317 121 C312 121 309 117 308 111 C301 118 291 122 279 122 C259 122 246 106 246 84 C246 61 261 44 283 44 C293 44 301 47 306 51 V32 C306 25 304 23 300 22 C296 20 298 15 304 14 Z M295 99 C301 99 306 94 306 87 V73 C306 66 301 61 295 61 C287 61 282 70 282 81 C282 93 287 99 295 99 Z"
            fillRule="evenodd"
            fill="#0E2744"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          />
          <path
            d="M385 44 C412 44 429 60 429 83 C429 107 411 122 385 122 C359 122 341 107 341 83 C341 60 359 44 385 44 Z M385 104 C392 104 395 96 395 83 C395 70 392 62 385 62 C378 62 375 70 375 83 C375 96 378 104 385 104 Z"
            fillRule="evenodd"
            fill="#0E2744"
            stroke="#FFFFFF"
            strokeWidth="12"
            strokeLinejoin="round"
            paintOrder="stroke fill"
          />
        </g>
      </svg>
    </h1>

    <p className="home-subtitle">
      <svg className="home-sparkle-star" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path d="M9 1 L11 7 L17 9 L11 11 L9 17 L7 11 L1 9 L7 7 Z" fill="#F5A623" />
      </svg>
      <span>Multiplayer Board Game</span>
      <svg className="home-sparkle-star" viewBox="0 0 18 18" fill="none" aria-hidden="true">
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
);

/**
 * Centerpiece 2.5D Illustrated Scene:
 * Wide foreshortened octagonal Ludo star mosaic court anchored under 4 sculpted
 * 3D pawns and the central cream die.
 */
export const HomeCenterpieceIllustration: React.FC = () => (
  <div className="home-centerpiece" aria-hidden="true">
    <svg
      className="home-centerpiece-svg"
      viewBox="0 0 640 314"
      fill="none"
      focusable="false"
    >
      <defs>
        <radialGradient id="pawnRedBall" cx="35%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#FF7B63" />
          <stop offset="48%" stopColor="#EB442F" />
          <stop offset="100%" stopColor="#BD2414" />
        </radialGradient>
        <linearGradient id="pawnRedBody" x1="15%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor="#FF674E" />
          <stop offset="45%" stopColor="#E63F2B" />
          <stop offset="100%" stopColor="#B82112" />
        </linearGradient>

        <linearGradient id="pawnBlueBody" x1="15%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor="#3B8AE8" />
          <stop offset="48%" stopColor="#1660B4" />
          <stop offset="100%" stopColor="#0C3B79" />
        </linearGradient>

        <linearGradient id="pawnGoldBody" x1="15%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor="#FFE168" />
          <stop offset="48%" stopColor="#FFC024" />
          <stop offset="100%" stopColor="#DC8E0A" />
        </linearGradient>

        <linearGradient id="pawnGreenBody" x1="15%" y1="0%" x2="88%" y2="0%">
          <stop offset="0%" stopColor="#37BA87" />
          <stop offset="48%" stopColor="#1B8C63" />
          <stop offset="100%" stopColor="#0E5E42" />
        </linearGradient>

        <radialGradient id="pieceShadow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#926A3E" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#926A3E" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* --- Wide Perspective Geometric Octagonal Star Court Floor --- */}
      <g transform="translate(320, 228) scale(1, 0.31)">
        <circle r="306" fill="#FBF0D7" stroke="#E5BA7A" strokeWidth="6" />
        {Array.from({ length: 16 }).map((_, idx) => {
          const colors = ['#E6523A', '#F6B92B', '#185DA9', '#1E8663'];
          return (
            <polygon
              key={idx}
              points="0,-302 28,-178 0,-148 -28,-178"
              fill={colors[idx % 4]}
              stroke="#FBF0D9"
              strokeWidth="4"
              transform={`rotate(${idx * 22.5})`}
            />
          );
        })}
        <circle r="190" fill="#FAF0DA" stroke="#E5BA7A" strokeWidth="6" />
        {Array.from({ length: 8 }).map((_, idx) => {
          const colors = ['#1E8663', '#E6523A', '#185DA9', '#F6B92B'];
          return (
            <polygon
              key={idx}
              points="0,-182 32,-92 0,-64 -32,-92"
              fill={colors[idx % 4]}
              stroke="#FAF0DA"
              strokeWidth="4"
              transform={`rotate(${idx * 45})`}
            />
          );
        })}
        <circle r="80" fill="#F4DFB8" stroke="#E6523A" strokeWidth="5" />
      </g>

      {/* Contact Ground Shadows */}
      <ellipse cx="262" cy="218" rx="44" ry="12" fill="url(#pieceShadow)" />
      <ellipse cx="378" cy="218" rx="44" ry="12" fill="url(#pieceShadow)" />
      <ellipse cx="176" cy="240" rx="54" ry="15" fill="url(#pieceShadow)" />
      <ellipse cx="464" cy="240" rx="54" ry="15" fill="url(#pieceShadow)" />
      <ellipse cx="320" cy="272" rx="68" ry="19" fill="url(#pieceShadow)" />

      {/* === 1. Back-Left: BLUE SPIRE PAWN === */}
      <g>
        <ellipse cx="262" cy="200" rx="41" ry="16" fill="#0E3B77" stroke="#0E2744" strokeWidth="3.2" />
        <ellipse cx="262" cy="191" rx="38" ry="14" fill="url(#pawnBlueBody)" stroke="#0E2744" strokeWidth="3.2" />
        <path
          d="M242 104 L227 184 C237 193 287 193 297 184 L282 104 Z"
          fill="url(#pawnBlueBody)"
          stroke="#0E2744"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M246 118 L236 178 C242 181 248 182 252 182 L256 118 Z" fill="#5BA4FA" opacity="0.4" />
        <ellipse cx="262" cy="104" rx="23" ry="8" fill="#1D6ED0" stroke="#0E2744" strokeWidth="3.2" />
        <path
          d="M262 28 L240 97 C250 103 274 103 284 97 Z"
          fill="url(#pawnBlueBody)"
          stroke="#0E2744"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M262 33 L245 95 L258 99 Z" fill="#5AA6FC" opacity="0.38" />
      </g>

      {/* === 2. Back-Right: YELLOW TURRET / CUBE PAWN === */}
      <g>
        <ellipse cx="378" cy="200" rx="41" ry="16" fill="#C97E07" stroke="#0E2744" strokeWidth="3.2" />
        <ellipse cx="378" cy="191" rx="38" ry="14" fill="url(#pawnGoldBody)" stroke="#0E2744" strokeWidth="3.2" />
        <path
          d="M357 108 L343 184 C353 193 403 193 413 184 L399 108 Z"
          fill="url(#pawnGoldBody)"
          stroke="#0E2744"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M361 118 L352 178 C358 181 364 182 368 182 L372 118 Z" fill="#FFF19E" opacity="0.52" />
        <ellipse cx="378" cy="107" rx="29" ry="10" fill="#DFA014" stroke="#0E2744" strokeWidth="3.2" />
        <ellipse cx="378" cy="99" rx="26" ry="8.5" fill="#FFD34D" stroke="#0E2744" strokeWidth="3.2" />
        <rect x="365" y="80" width="26" height="16" rx="6" fill="url(#pawnGoldBody)" stroke="#0E2744" strokeWidth="3.2" />
        <g>
          <polygon points="355,48 378,59 378,84 355,72" fill="#FFD54F" stroke="#0E2744" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="378,59 401,48 401,72 378,84" fill="#E3970D" stroke="#0E2744" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="378,37 401,48 378,59 355,48" fill="#FFF08A" stroke="#0E2744" strokeWidth="3.2" strokeLinejoin="round" />
        </g>
      </g>

      {/* === 3. Front-Left: RED SPHERE PAWN === */}
      <g>
        <ellipse cx="176" cy="226" rx="50" ry="18" fill="#AE1E10" stroke="#0E2744" strokeWidth="3.4" />
        <ellipse cx="176" cy="214" rx="46" ry="16" fill="url(#pawnRedBody)" stroke="#0E2744" strokeWidth="3.4" />
        <path
          d="M154 118 Q149 168 134 207 C146 219 206 219 218 207 Q203 168 198 118 Z"
          fill="url(#pawnRedBody)"
          stroke="#0E2744"
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <path d="M159 128 Q153 170 144 202 C151 206 158 207 163 207 Q167 170 169 128 Z" fill="#FF8C78" opacity="0.44" />
        <ellipse cx="176" cy="117" rx="28" ry="9" fill="#FF664E" stroke="#0E2744" strokeWidth="3.2" />
        <ellipse cx="176" cy="109" rx="22" ry="7" fill="#D52B19" stroke="#0E2744" strokeWidth="3.2" />
        <circle cx="176" cy="76" r="35" fill="url(#pawnRedBall)" stroke="#0E2744" strokeWidth="3.4" />
        <ellipse cx="163" cy="62" rx="10" ry="14" transform="rotate(-24 163 62)" fill="#FFAC9A" opacity="0.58" />
      </g>

      {/* === 4. Front-Right: GREEN RING / TORUS PAWN === */}
      <g>
        <ellipse cx="464" cy="226" rx="50" ry="18" fill="#0D573D" stroke="#0E2744" strokeWidth="3.4" />
        <ellipse cx="464" cy="214" rx="46" ry="16" fill="url(#pawnGreenBody)" stroke="#0E2744" strokeWidth="3.4" />
        <path
          d="M442 122 Q436 170 422 207 C434 219 494 219 506 207 Q492 170 486 122 Z"
          fill="url(#pawnGreenBody)"
          stroke="#0E2744"
          strokeWidth="3.4"
          strokeLinejoin="round"
        />
        <path d="M447 130 Q440 170 432 202 C439 206 446 207 451 207 Q454 170 457 130 Z" fill="#63D8AA" opacity="0.38" />
        <ellipse cx="464" cy="120" rx="28" ry="9" fill="#2CA779" stroke="#0E2744" strokeWidth="3.2" />
        <ellipse cx="464" cy="112" rx="22" ry="7" fill="#126D4C" stroke="#0E2744" strokeWidth="3.2" />
        <path
          d="M464 43 C484 43 500 59 500 79 C500 99 484 115 464 115 C444 115 428 99 428 79 C428 59 444 43 464 43 Z M464 60 C454 60 445 69 445 79 C445 89 454 98 464 98 C474 98 483 89 483 79 C483 69 474 60 464 60 Z"
          fillRule="evenodd"
          fill="url(#pawnGreenBody)"
          stroke="#0E2744"
          strokeWidth="3.4"
        />
        <path d="M438 70 C441 55 452 48 464 48" stroke="#6FE0B3" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      </g>

      {/* === 5. Front-Center: WARM CREAM 3D ROUNDED DIE === */}
      <g>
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

        {/* Front-Left Face Pips (5) */}
        <ellipse cx="268" cy="201" rx="4.7" ry="5.9" transform="rotate(-12 268 201)" fill="#0E2744" />
        <ellipse cx="298" cy="213" rx="4.7" ry="5.9" transform="rotate(-12 298 213)" fill="#0E2744" />
        <ellipse cx="283" cy="222" rx="4.9" ry="6" transform="rotate(-12 283 222)" fill="#0E2744" />
        <ellipse cx="268" cy="233" rx="4.7" ry="5.9" transform="rotate(-12 268 233)" fill="#0E2744" />
        <ellipse cx="298" cy="245" rx="4.7" ry="5.9" transform="rotate(-12 298 245)" fill="#0E2744" />

        {/* Front-Right Face Pips (3) */}
        <ellipse cx="332" cy="244" rx="4.5" ry="5.8" transform="rotate(14 332 244)" fill="#0E2744" />
        <ellipse cx="347" cy="224" rx="4.5" ry="5.8" transform="rotate(14 347 224)" fill="#0E2744" />
        <ellipse cx="362" cy="204" rx="4.5" ry="5.8" transform="rotate(14 362 204)" fill="#0E2744" />
      </g>
    </svg>
  </div>
);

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
