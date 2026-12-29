import React, { useEffect, useId, useRef, useState } from 'react';
import { AudioEngine } from './AudioEngine';
import { DiceLotusMandalaAura, MatchMiniDieSvg } from './BoardOrnamentFrame';
import { useSeasonalTheme } from './seasonalTheme';
import { WinterDieSnowCrown, WinterDieSnowPuff, WinterSnowCap } from './WinterPrimitives';
import { createSpring, prefersReducedMotion, SPRING_PRESETS } from './motion/d3motionCore';
import { D3CrossfadeText } from './motion/D3Crossfade';
import { useD3Impulse } from './motion/useD3Motion';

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
  const { isWinter } = useSeasonalTheme();
  const uid = useId().replace(/:/g, '');
  const val = Math.max(1, Math.min(6, value || 6));
  const coords = PIP_COORDINATES[val] || PIP_COORDINATES[6];

  const isAce = val === 1;
  const isSix = val === 6;
  const pipFill = isAce ? '#c8241b' : isWinter ? '#0d254a' : '#181428';
  const pipRadius = isAce ? 7.6 : isSix ? 5.1 : 5.6;
  const bodyGradId = `diceBody-${uid}`;
  const goldGradId = `diceGoldRim-${uid}`;
  const iceSixGradId = `diceIceSix-${uid}`;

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
        {/* Warm carved ivory OR porcelain glacier ice multi-stop slab body */}
        <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={isWinter ? '#FFFFFF' : '#FFFDF8'} />
          <stop offset="50%" stopColor={isWinter ? '#E9F5FF' : '#FFF2DC'} />
          <stop offset="100%" stopColor={isWinter ? '#C0DFF9' : '#EFD4AA'} />
        </linearGradient>

        <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F9DF8B" />
          <stop offset="50%" stopColor="#DDA020" />
          <stop offset="100%" stopColor="#B87A0B" />
        </linearGradient>

        <linearGradient id={iceSixGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E6F7FF" />
          <stop offset="52%" stopColor="#8FD5FF" />
          <stop offset="100%" stopColor="#429CE6" />
        </linearGradient>
      </defs>

      {/* Main Beveled Body with Soft Rounded Corners */}
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="14"
        ry="14"
        fill={`url(#${bodyGradId})`}
        stroke={
          isSix
            ? isWinter
              ? `url(#${iceSixGradId})`
              : `url(#${goldGradId})`
            : isWinter
              ? '#8CC0EC'
              : '#D9BA8E'
        }
        strokeWidth={isSix ? '2.2' : '1.7'}
      />

      {/* Specular Inner Glint Highlight Ring */}
      <rect
        x="5"
        y="5"
        width="54"
        height="54"
        rx="11.5"
        ry="11.5"
        fill="none"
        stroke={isWinter ? 'rgba(220, 241, 255, 0.96)' : 'rgba(255, 255, 255, 0.92)'}
        strokeWidth="1.2"
      />

      {/* Light seasonal frost crust along top bezel edge — well clear of all pips (y >= 18) */}
      {isWinter && (
        <g aria-hidden="true">
          <path
            d="M11 8 C17 3 25 3.5 32 4.5 C40 5.5 47 3 53 8 C55 9.8 53 11.5 49 10.2 C43 8.2 37 10.5 32 9 C26 7.5 19 10.5 14 9.8 C11 9.4 10 8.8 11 8 Z"
            fill="#F4FAFF"
            stroke="#8EBCE6"
            strokeWidth="0.9"
          />
          <circle cx="22" cy="6.2" r="1" fill="#FFFFFF" />
          <circle cx="44" cy="6.4" r="1" fill="#FFFFFF" />
        </g>
      )}

      {/* Subtle brass OR frosted silver palace corner filigree studs */}
      <g fill={isWinter ? '#78B6E8' : '#D59B2D'} opacity={isWinter ? '0.68' : '0.58'}>
        <circle cx="10.2" cy="10.2" r="1.2" />
        <circle cx="53.8" cy="10.2" r="1.2" />
        <circle cx="10.2" cy="53.8" r="1.2" />
        <circle cx="53.8" cy="53.8" r="1.2" />
      </g>

      {/* Iconic gold lotus medallion ring framing the Imperial Ace (1) */}
      {isAce && (
        <circle
          cx="32"
          cy="32"
          r="12.2"
          fill="none"
          stroke={isWinter ? `url(#${iceSixGradId})` : `url(#${goldGradId})`}
          strokeWidth="1.6"
          strokeDasharray="2.5 2"
          opacity="0.88"
        />
      )}

      {/* Recessed carved dimples & glossy pips */}
      {coords.map(([cx, cy], i) => (
        <g key={i}>
          <circle
            cx={cx}
            cy={cy}
            r={pipRadius + 1.4}
            fill={isWinter ? 'rgba(94, 158, 222, 0.36)' : 'rgba(166, 122, 68, 0.34)'}
          />
          <circle cx={cx} cy={cy + 0.9} r={pipRadius} fill="rgba(0, 0, 0, 0.28)" />
          <circle
            cx={cx}
            cy={cy}
            r={pipRadius}
            fill={pipFill}
            stroke={isSix ? (isWinter ? '#8CD6FF' : '#E8B63E') : isAce ? '#FFE29A' : 'none'}
            strokeWidth={isSix ? '0.95' : isAce ? '0.85' : '0'}
          />
          <circle
            cx={cx - pipRadius * 0.3}
            cy={cy - pipRadius * 0.3}
            r={pipRadius * 0.28}
            fill="#ffffff"
            opacity="0.82"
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
  const cubeRef = useRef<HTMLSpanElement | null>(null);
  const spinTurnsRef = useRef(0);
  const wasRollingRef = useRef(false);
  const springsRef = useRef<{
    rx: ReturnType<typeof createSpring>;
    ry: ReturnType<typeof createSpring>;
    rz: ReturnType<typeof createSpring>;
    lift: ReturnType<typeof createSpring>;
    scale: ReturnType<typeof createSpring>;
    rafId: number;
  } | null>(null);

  const depth = Math.round(size / 2) - 1;
  const target = CUBE_REST_ANGLES[val] ?? CUBE_REST_ANGLES[6];

  if (!springsRef.current) {
    springsRef.current = {
      rx: createSpring(target.rx, 'settle'),
      ry: createSpring(target.ry, 'settle'),
      rz: createSpring(0, 'settle'),
      lift: createSpring(0, 'settle'),
      scale: createSpring(1, 'pop'),
      rafId: 0,
    };
  }

  useEffect(() => {
    const s = springsRef.current!;
    const cube = cubeRef.current;
    if (!cube) return;

    const noMotion = reducedMotion || prefersReducedMotion();
    if (rolling && !wasRollingRef.current) {
      spinTurnsRef.current += 1;
    }
    const hadRolling = wasRollingRef.current;
    wasRollingRef.current = rolling;

    const fullSpin = noMotion ? 0 : spinTurnsRef.current * 360;
    const goalRx = rolling && !noMotion ? fullSpin + target.rx + 185 : fullSpin + target.rx;
    const goalRy = rolling && !noMotion ? fullSpin + target.ry + 255 : fullSpin + target.ry;
    const goalRz = rolling && !noMotion ? 14 : 0;

    const applyTransform = () => {
      const lx = s.lift.value;
      const sc = s.scale.value;
      cube.style.transform = `translate3d(0, ${lx.toFixed(2)}px, 0) scale(${sc.toFixed(4)}) rotateX(${s.rx.value.toFixed(2)}deg) rotateY(${s.ry.value.toFixed(2)}deg) rotateZ(${s.rz.value.toFixed(2)}deg)`;
    };

    if (noMotion) {
      s.rx.snap(target.rx);
      s.ry.snap(target.ry);
      s.rz.snap(0);
      s.lift.snap(0);
      s.scale.snap(1);
      applyTransform();
      return;
    }

    if (rolling) {
      const tossPreset = { stiffness: 210, damping: 16 };
      s.rx.setTarget(goalRx, tossPreset);
      s.ry.setTarget(goalRy, tossPreset);
      s.rz.setTarget(goalRz, tossPreset);
      s.lift.setTarget(-11, { stiffness: 320, damping: 20 });
      s.scale.setTarget(1.09, SPRING_PRESETS.soft);
    } else {
      s.rx.setTarget(goalRx, SPRING_PRESETS.settle);
      s.ry.setTarget(goalRy, SPRING_PRESETS.settle);
      s.rz.setTarget(0, SPRING_PRESETS.settle);
      s.lift.setTarget(0, SPRING_PRESETS.settle);
      if (hadRolling) {
        s.scale.snap(1.06);
      }
      s.scale.setTarget(1, SPRING_PRESETS.settle);
    }

    if (s.rafId) return;
    let lastTime = performance.now();

    const tick = (now: number) => {
      s.rafId = 0;
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      s.rx.step(dt);
      s.ry.step(dt);
      s.rz.step(dt);
      s.lift.step(dt);
      s.scale.step(dt);
      applyTransform();

      const done =
        s.rx.isSettled(0.05) &&
        s.ry.isSettled(0.05) &&
        s.rz.isSettled(0.05) &&
        s.lift.isSettled(0.05) &&
        s.scale.isSettled(0.001);

      if (!done) {
        s.rafId = requestAnimationFrame(tick);
      } else {
        s.rx.snap(s.rx.target);
        s.ry.snap(s.ry.target);
        s.rz.snap(s.rz.target);
        s.lift.snap(s.lift.target);
        s.scale.snap(s.scale.target);
        applyTransform();
      }
    };

    s.rafId = requestAnimationFrame(tick);
  }, [rolling, val, target.rx, target.ry, reducedMotion]);

  useEffect(() => {
    return () => {
      const s = springsRef.current;
      if (s?.rafId) {
        cancelAnimationFrame(s.rafId);
        s.rafId = 0;
      }
    };
  }, []);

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
        ref={cubeRef}
        className="dice-cube-3d"
        style={{
          width: size,
          height: size,
          transform: `rotateX(${target.rx}deg) rotateY(${target.ry}deg) rotateZ(0deg)`,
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

/** Tracks completed rolls so dice stages can trigger a transient settle wave. */
export function useDiceSettleWaveKey(rolling: boolean, reducedMotion: boolean): number {
  const [settleWaveKey, setSettleWaveKey] = useState(0);
  const wasRollingRef = useRef(false);

  useEffect(() => {
    if (rolling) {
      wasRollingRef.current = true;
      return;
    }
    if (wasRollingRef.current) {
      wasRollingRef.current = false;
      if (!reducedMotion) {
        setSettleWaveKey((k) => k + 1);
      }
    }
  }, [rolling, reducedMotion]);

  return settleWaveKey;
}

/**
 * Desktop & Tablet Royal Dice Tray component featuring elevated violet stage,
 * tactile 3D ivory dice cube, and golden-yellow primary action button.
 */
export const DiceRoller: React.FC<DiceRollerProps> = React.memo(({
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
  const displayVal = typeof value === 'number' && value >= 1 && value <= 6 ? value : 6;
  const settleWaveKey = useDiceSettleWaveKey(rolling, reducedMotion);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (rolling) {
      AudioEngine.playDiceRoll();
    }
  }, [rolling]);

  const isUrgent = timeLeft <= 5 && timeLeft > 0;
  const isSixRolled = !rolling && activeDice === 6;
  useD3Impulse(stageRef, isSixRolled, { peakScale: 1.07, preset: 'pop', reducedMotion });

  return (
    <div className="dice-roller-container select-none" data-seat-color={playerColor}>
      {/* Elevated Navy-Gold Radiant Die Stage */}
      <div
        ref={stageRef}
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
        {settleWaveKey > 0 && !reducedMotion && (
          <span
            key={settleWaveKey}
            className={`dice-settle-ring ${isSixRolled ? 'is-six-wave' : ''}`}
            aria-hidden="true"
          />
        )}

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
          <WinterDieSnowCrown rolling={rolling} />
          <WinterDieSnowPuff trigger={rolling} reducedMotion={reducedMotion} />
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
          className={`primary-game-btn roll-primary-btn palace-roll-pill winter-cap-host ${canRoll ? 'btn-active' : 'btn-disabled'} ${isUrgent && canRoll ? 'btn-urgent-pulse' : ''
            }`}
          onClick={() => {
            if (canRoll && !rolling) onRoll();
          }}
          disabled={!canRoll || rolling}
          title={canRoll && !rolling ? 'Roll dice (Space or R)' : undefined}
        >
          <WinterSnowCap variant="pill" />
          <MatchMiniDieSvg />
          {rolling ? (
            <span>ROLLING…</span>
          ) : canRoll ? (
            <>
              <D3CrossfadeText text="TAP TO ROLL" durationMs={180} reducedMotion={reducedMotion} />
              <kbd className="dice-kbd-hint" aria-hidden="true">Space</kbd>
            </>
          ) : (
            <D3CrossfadeText
              text={
                isMyTurn && activeDice !== null
                  ? `CHOOSE A PAWN (${activeDice})`
                  : `WAITING FOR ${playerName?.toUpperCase() || 'PLAYER'}`
              }
              durationMs={180}
              reducedMotion={reducedMotion}
            />
          )}
        </button>
      </div>
    </div>
  );
});
