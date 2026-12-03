import React, { useEffect, useState } from 'react';
import { AudioEngine } from './AudioEngine';
import { DiceLotusMandalaAura, MatchMiniDieSvg } from './BoardOrnamentFrame';

interface DiceRollerProps {
  value: number | null;
  activeDice?: number | null;
  rolling: boolean;
  canRoll: boolean;
  isMyTurn?: boolean;
  onRoll: () => void;
  playerColor?: string;
  playerName?: string;
  timeLeft?: number; // 0 to 15 seconds
  maxTime?: number;
  reducedMotion?: boolean;
  streakCue?: { mode: 'sixes' | 'pity'; count: number; max: number } | null;
}

const CUBE_REST_ANGLES: Record<number, { rx: number; ry: number }> = {
  1: { rx: 0, ry: 0 },
  2: { rx: 0, ry: -90 },
  3: { rx: -90, ry: 0 },
  4: { rx: 90, ry: 0 },
  5: { rx: 0, ry: 90 },
  6: { rx: 0, ry: 180 },
};

export const PIP_COORDINATES: Record<number, Array<[number, number]>> = {
  1: [[32, 32]],
  2: [
    [20, 20],
    [44, 44],
  ],
  3: [
    [20, 20],
    [32, 32],
    [44, 44],
  ],
  4: [
    [20, 20],
    [44, 20],
    [20, 44],
    [44, 44],
  ],
  5: [
    [20, 20],
    [44, 20],
    [32, 32],
    [20, 44],
    [44, 44],
  ],
  6: [
    [20, 18],
    [44, 18],
    [20, 32],
    [44, 32],
    [20, 46],
    [44, 46],
  ],
};

/**
 * 3D Tactile Ivory Vector Dice Face with soft cream body, rounded bevels, and crisp black pips.
 * Exactly matches the elevated central dice in the master reference screenshot.
 */
export const DiceFaceSVG: React.FC<{
  value: number;
  size?: number;
}> = ({ value = 6, size = 64 }) => {
  const val = Math.max(1, Math.min(6, value || 6));
  const coords = PIP_COORDINATES[val] || PIP_COORDINATES[6];

  const pipFill = '#1a1528';
  const pipRadius = val === 1 ? 7.2 : val === 6 ? 5.2 : 5.6;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="dice-svg-face"
      aria-label={`Dice ${val}`}
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        {/* Soft warm ivory/cream gradient body */}
        <linearGradient id="masterDiceBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="45%" stopColor="#FFF4E0" />
          <stop offset="100%" stopColor="#F7E2C3" />
        </linearGradient>

        {/* Ambient base drop shadow for dice depth */}
        <filter id="diceDropShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#0d091e" floodOpacity="0.5" />
        </filter>
      </defs>

      {/* Main Beveled Body with Soft Rounded Corners */}
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="14"
        ry="14"
        fill="url(#masterDiceBody)"
        stroke="#E2C7A3"
        strokeWidth="1.6"
      />

      {/* Specular Inner Glint Highlight Ring */}
      <rect
        x="4.5"
        y="4.5"
        width="55"
        height="55"
        rx="12"
        ry="12"
        fill="none"
        stroke="rgba(255, 255, 255, 0.95)"
        strokeWidth="1.2"
      />

      {/* Crisp Solid Black Pips with Specular Glints */}
      {coords.map(([cx, cy], i) => (
        <g key={i}>
          {/* Contact Depth Shadow */}
          <circle cx={cx} cy={cy + 1} r={pipRadius} fill="rgba(0, 0, 0, 0.25)" />
          {/* Main Pip */}
          <circle cx={cx} cy={cy} r={pipRadius} fill={pipFill} />
          {/* Specular Glint */}
          <circle
            cx={cx - pipRadius * 0.3}
            cy={cy - pipRadius * 0.3}
            r={pipRadius * 0.3}
            fill="#ffffff"
            opacity="0.8"
          />
        </g>
      ))}
    </svg>
  );
};

export const DiceCube3D: React.FC<{
  value: number;
  size?: number;
  rolling?: boolean;
  reducedMotion?: boolean;
}> = ({ value, size = 68, rolling = false, reducedMotion = false }) => {
  const val = Math.max(1, Math.min(6, value || 6));
  const [spinTurns, setSpinTurns] = useState(0);

  useEffect(() => {
    if (rolling && !reducedMotion) {
      setSpinTurns((prev) => prev + 1);
    }
  }, [rolling, reducedMotion]);

  const depth = Math.round(size / 2) - 1;
  const target = CUBE_REST_ANGLES[val] ?? CUBE_REST_ANGLES[6];
  const fullSpin = reducedMotion ? 0 : spinTurns * 360;
  const rx = rolling && !reducedMotion ? fullSpin + target.rx + 215 : fullSpin + target.rx;
  const ry = rolling && !reducedMotion ? fullSpin + target.ry + 305 : fullSpin + target.ry;
  const rz = rolling && !reducedMotion ? 18 : 0;

  const faces: Array<{ num: number; transform: string }> = [
    { num: 1, transform: `rotateY(0deg) translateZ(${depth}px)` },
    { num: 6, transform: `rotateY(180deg) translateZ(${depth}px)` },
    { num: 2, transform: `rotateY(90deg) translateZ(${depth}px)` },
    { num: 5, transform: `rotateY(-90deg) translateZ(${depth}px)` },
    { num: 3, transform: `rotateX(90deg) translateZ(${depth}px)` },
    { num: 4, transform: `rotateX(-90deg) translateZ(${depth}px)` },
  ];

  return (
    <span
      className={`dice-cube-3d-wrap ${rolling && !reducedMotion ? 'is-tumbling' : ''} ${
        !rolling && val === 6 ? 'is-six-settled' : ''
      }`}
      style={{ width: size, height: size }}
      data-dice-value={val}
    >
      <span
        className="dice-cube-3d"
        style={{
          width: size,
          height: size,
          transform: `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`,
          transition: reducedMotion
            ? 'none'
            : rolling
              ? 'transform 0.36s cubic-bezier(0.32, 0.94, 0.6, 1)'
              : 'transform 0.42s cubic-bezier(0.22, 1.12, 0.36, 1)',
        }}
      >
        {faces.map((face) => (
          <span
            key={face.num}
            className="dice-cube-face"
            style={{ transform: face.transform }}
            aria-hidden={face.num !== val ? true : undefined}
          >
            <DiceFaceSVG value={face.num} size={size} />
          </span>
        ))}
      </span>
    </span>
  );
};

export const MiniDiceCube: React.FC<{ value: number }> = ({ value }) => {
  const displayVal = Math.max(1, Math.min(6, value || 6));
  return (
    <div className="mini-dice-cube relative">
      <DiceFaceSVG value={displayVal} size={38} />
      <div className="dice-corner-badge mini">
        {displayVal}
      </div>
    </div>
  );
};

/**
 * Desktop & Tablet Royal Dice Tray component featuring elevated violet stage,
 * tactile 3D ivory dice cube, and golden-yellow primary action button.
 */
export const DiceRoller: React.FC<DiceRollerProps> = ({
  value,
  activeDice,
  rolling,
  canRoll,
  isMyTurn = false,
  onRoll,
  playerColor = 'gold',
  playerName,
  timeLeft = 15,
  maxTime = 15,
  reducedMotion = false,
  streakCue = null,
}) => {
  const [displayVal, setDisplayVal] = useState<number>(value || 6);

  useEffect(() => {
    if (rolling) {
      AudioEngine.playDiceRoll();
      if (reducedMotion) return;
      const interval = setInterval(() => {
        setDisplayVal(Math.floor(Math.random() * 6) + 1);
      }, 65);
      return () => clearInterval(interval);
    } else if (typeof value === 'number' && value >= 1 && value <= 6) {
      setDisplayVal(value);
    }
  }, [rolling, value, reducedMotion]);

  const isUrgent = timeLeft <= 5 && timeLeft > 0;
  const isSixRolled = !rolling && activeDice === 6;

  return (
    <div className="dice-roller-container select-none" data-seat-color={playerColor}>
      {/* Elevated Navy-Gold Radiant Die Stage */}
      <div
        className={`dice-elevated-stage ${canRoll ? 'stage-active-turn' : ''} ${isSixRolled ? 'stage-six-burst' : ''} ${
          isUrgent && canRoll ? 'stage-urgent-pulse' : ''
        }`}
      >
        <DiceLotusMandalaAura />
        {/* 6 Crisp Golden Sparkle Rays left & right matching both board mockups */}
        <div className={`dice-action-sparkles ${isSixRolled ? 'sparkles-burst' : ''}`} aria-hidden="true">
          <span className="sparkle-ray ray-l1" />
          <span className="sparkle-ray ray-l2" />
          <span className="sparkle-ray ray-l3" />
          <span className="sparkle-ray ray-r1" />
          <span className="sparkle-ray ray-r2" />
          <span className="sparkle-ray ray-r3" />
        </div>

        <span className={`dice-pedestal-shadow ${rolling ? 'is-airborne' : ''}`} aria-hidden="true" />

        {/* Tactile Ivory 3D Perspective 6-Sided Cube Button */}
        <button
          type="button"
          className={`dice-cube-btn relative ${rolling && !reducedMotion ? 'rolling-tumbling' : ''} ${
            canRoll ? 'can-roll-pulse' : 'disabled'
          } ${isSixRolled ? 'dice-six-glow' : ''}`}
          onClick={() => {
            if (canRoll && !rolling) onRoll();
          }}
          disabled={!canRoll || rolling}
          title={canRoll ? 'Tap to roll the dice' : `Dice value: ${displayVal}`}
          aria-label={canRoll ? 'Roll dice' : `Dice value ${displayVal}`}
        >
          <span className="dice-face-settle">
            <DiceCube3D value={displayVal} size={66} rolling={rolling} reducedMotion={reducedMotion} />
          </span>
        </button>
      </div>

      {streakCue && streakCue.count > 0 && (
        <div
          className={`dice-streak-pips ${streakCue.mode === 'sixes' ? 'is-hot-six' : 'is-pity-charge'}`}
          role="status"
          aria-label={
            streakCue.mode === 'sixes'
              ? `Consecutive sixes ${streakCue.count} of ${streakCue.max}`
              : `Pity six charge ${streakCue.count} of ${streakCue.max}`
          }
        >
          <span>{streakCue.mode === 'sixes' ? '🔥 Streak' : '🌟 Pity 6'}</span>
          <span className="streak-pip-dots">
            {Array.from({ length: streakCue.max }).map((_, i) => (
              <i key={i} className={`streak-pip-dot ${i < streakCue.count ? 'is-lit' : ''}`} />
            ))}
          </span>
        </div>
      )}

      {/* Prominent Golden-Yellow Pill Roll Action Button */}
      <div className="dice-action-button-area">
        <button
          type="button"
          className={`primary-game-btn roll-primary-btn palace-roll-pill ${canRoll ? 'btn-active' : 'btn-disabled'} ${isUrgent && canRoll ? 'btn-urgent-pulse' : ''
            }`}
          onClick={() => {
            if (canRoll && !rolling) onRoll();
          }}
          disabled={!canRoll || rolling}
        >
          <MatchMiniDieSvg />
          {rolling ? (
            <span className="animate-pulse">ROLLING…</span>
          ) : canRoll ? (
            <span>TAP TO ROLL</span>
          ) : isMyTurn && activeDice !== null ? (
            <span>CHOOSE A PAWN ({activeDice})</span>
          ) : (
            <span>WAITING FOR {playerName?.toUpperCase() || 'PLAYER'}</span>
          )}
        </button>
      </div>
    </div>
  );
};
