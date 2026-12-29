import React, { useEffect, useRef, useState } from 'react';
import { DiceLotusMandalaAura, MatchMiniDieSvg } from './BoardOrnamentFrame';
import { DiceCube3D, useDiceSettleWaveKey } from './DiceRoller';
import { PlayerAvatar } from './PlayerAvatar';
import { D3OdometerNumber } from './motion/D3Odometer';
import { D3CrossfadeText } from './motion/D3Crossfade';
import { useD3Impulse } from './motion/useD3Motion';
import {
  WinterDieSnowCrown,
  WinterDieSnowPuff,
  WinterFrostWatermark,
  WinterSnowCap,
} from './WinterPrimitives';
import {
  SEAT_COLOR_ORDER,
  colorHex,
  type ClientPlayer,
  type LastNotice,
  type TableReaction,
  type Token,
} from './matchTypes';

/**
 * Desktop Side Panel Player Telemetry Card
 */
export const PlayerTelemetryCard = React.memo<{
  player: ClientPlayer;
  isLocal: boolean;
  isHost: boolean;
  isActiveTurn: boolean;
  dice: number | null;
  tokens: Token[];
  turnTimeLeft: number;
  turnMaxSeconds: number;
  reaction?: TableReaction | null;
  captor?: ClientPlayer | null;
  isRevengeTarget?: boolean;
}>(({
  player,
  isLocal,
  isHost,
  isActiveTurn,
  tokens,
  turnTimeLeft,
  turnMaxSeconds,
  reaction,
  captor,
  isRevengeTarget = false,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const finishedCount = tokens.filter((t) => t.kind === 'home' && t.progress >= 6).length;
  const isUrgent = isActiveTurn && turnTimeLeft <= 5 && turnTimeLeft > 0;
  const turnProgress = turnTimeLeft / Math.max(1, turnMaxSeconds);

  useD3Impulse(cardRef, isActiveTurn, { peakScale: 1.03, preset: 'pop' });
  useD3Impulse(cardRef, finishedCount, { peakScale: 1.045, preset: 'pop' });

  return (
    <div
      ref={cardRef}
      data-seat-color={player.color}
      className={`player-hud-card winter-cap-host ${isActiveTurn ? 'active-turn' : ''} ${isUrgent ? 'urgent-border' : ''
        } ${isRevengeTarget ? 'is-revenge-target' : ''} ${!player.connected ? 'player-disconnected' : ''}`}
    >
      <WinterSnowCap variant="bar" />
      <WinterFrostWatermark className="hud-frost-watermark" />
      {reaction && (
        <span className="player-reaction-bubble" key={reaction.id}>
          <span>{reaction.emoji}</span>
          <span>{reaction.label}</span>
        </span>
      )}
      <div className="hud-card-top-row">
        <PlayerAvatar
          seat={player.seat}
          name={player.name}
          avatarId={player.avatarId}
          size={38}
          isHost={isHost}
          isActiveTurn={isActiveTurn && player.connected}
          turnProgress={turnProgress}
          isUrgent={isUrgent}
        />

        <div className="hud-identity">
          <div className="hud-name-row">
            <span className="hud-player-name">
              {player.name}
              {isLocal ? ' (You)' : ''}
            </span>
            {player.isBot && <span className="hud-ai-tag">AI</span>}
            {isHost && <span className="hud-host-crown" aria-hidden="true">👑</span>}
          </div>
          <div className="hud-sub-row">
            <span className="hud-home-pill">
              <span aria-hidden="true">♟</span>
              <span>{finishedCount}/4</span>
            </span>
            <span className="hud-mini-pips" aria-hidden="true">
              {[0, 1, 2, 3].map((idx) => {
                const tok = tokens[idx];
                const isHome = !!tok && tok.kind === 'home' && tok.progress >= 6;
                const isInPlay = !!tok && !isHome && (tok.kind === 'path' || tok.kind === 'home');
                return (
                  <span
                    key={idx}
                    className={`hud-mini-pip ${isHome ? 'is-home' : isInPlay ? 'is-inplay' : ''}`}
                  />
                );
              })}
            </span>
            {captor && (
              <span
                className="hud-revenge-badge"
                data-captor-seat={captor.seat}
                data-captor-color={captor.color}
                title={`${player.name} was last captured by ${captor.name} — capture ${captor.name} back for REVENGE!`}
              >
                <span className="revenge-dot" aria-hidden="true" />
                <span>⚔ {captor.name}</span>
              </span>
            )}
            {!player.connected && (
              <span className="conn-status-reconnecting">OFFLINE</span>
            )}
          </div>
        </div>

        {isActiveTurn && player.connected && (
          <div className="turn-timer-chip-yellow">
            <D3OdometerNumber value={Math.max(0, turnTimeLeft)} suffix="s" durationMs={240} staggerMs={20} />
          </div>
        )}
      </div>

      {/* Kept minimal for token progress consistency */}
      <div className="token-pips-row">
        <div className="hud-tokens-summary">
          <span>{finishedCount}/4 HOME</span>
        </div>
      </div>
    </div>
  );
});

export const VacantSeatCard = React.memo<{ seat: number; onInvite: () => void }>(({ seat, onInvite }) => (
  <button
    type="button"
    className="vacant-seat-card"
    data-seat-color={SEAT_COLOR_ORDER[seat] || 'blue'}
    onClick={onInvite}
    title="Invite friend to join this seat"
  >
    <span className="vacant-avatar-circle" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="12" cy="8.5" r="4" />
        <path d="M5 19.5c0-3.4 3.1-5.5 7-5.5s7 2.1 7 5.5H5z" />
      </svg>
    </span>
    <span className="vacant-seat-label">Vacant</span>
  </button>
));

export const QueueCountdownSeconds = React.memo<{ waitEndsAt?: number; serverNow?: number }>(({ waitEndsAt, serverNow }) => {
  const [secs, setSecs] = useState(0);

  useEffect(() => {
    if (!waitEndsAt) {
      setSecs(0);
      return;
    }
    const skew = typeof serverNow === 'number' ? serverNow - Date.now() : 0;
    const tick = () => {
      const rem = waitEndsAt - (Date.now() + skew);
      setSecs(Math.max(0, Math.ceil(rem / 1000)));
    };
    tick();
    const iv = window.setInterval(tick, 250);
    return () => window.clearInterval(iv);
  }, [waitEndsAt, serverNow]);

  return <strong>{secs}s</strong>;
});

export const BlitzTimerStrip = React.memo<{
  blitzEndsAt?: number | null;
  serverNow?: number;
  players: ClientPlayer[];
  scores?: number[];
}>(({ blitzEndsAt, serverNow, players, scores }) => {
  const [blitzSecs, setBlitzSecs] = useState(0);

  useEffect(() => {
    if (!blitzEndsAt) {
      setBlitzSecs(0);
      return;
    }
    const skew = typeof serverNow === 'number' ? serverNow - Date.now() : 0;
    const tick = () => {
      const rem = blitzEndsAt - (Date.now() + skew);
      setBlitzSecs(Math.max(0, Math.ceil(rem / 1000)));
    };
    tick();
    const iv = window.setInterval(tick, 250);
    return () => window.clearInterval(iv);
  }, [blitzEndsAt, serverNow]);

  return (
    <div
      className={`match-mode-hud-strip ${blitzSecs > 0 && blitzSecs <= 30 ? 'is-blitz-overdrive' : ''}`}
      role="status"
      aria-label="Royal Blitz scoreboard"
    >
      <span className="match-blitz-timer d3-tnum">
        ⚡ BLITZ ⏱{' '}
        <D3OdometerNumber value={Math.floor(blitzSecs / 60)} durationMs={260} />:
        <D3OdometerNumber value={blitzSecs % 60} padZero={2} durationMs={240} staggerMs={18} />
      </span>
      <div className="match-blitz-scores">
        {players.map((p) => (
          <span key={p.id} className="match-blitz-score-chip">
            <span
              className="passplay-seat-dot"
              style={{ background: colorHex[p.color] || '#f4bf37' }}
            />
            <span>{p.name}:</span>
            <strong>
              <D3OdometerNumber value={scores?.[p.seat] ?? 0} durationMs={380} />
            </strong>
          </span>
        ))}
      </div>
    </div>
  );
});

export interface MobilePlayerRibbonProps {
  players: ClientPlayer[];
  currentPlayer: number;
  localSeat: number;
  tokens: Array<Array<{ kind: 'base' | 'path' | 'home'; progress: number }>>;
  turnTimeLeft: number;
  turnMaxSeconds: number;
  expanded: boolean;
  onToggleExpanded: () => void;
  seatReactions?: Record<number, TableReaction | undefined>;
  lastCapturedBy?: (number | null)[];
}

export const MobilePlayerRibbon = React.memo<MobilePlayerRibbonProps>(({
  players,
  currentPlayer,
  localSeat,
  tokens,
  turnTimeLeft,
  turnMaxSeconds,
  expanded,
  onToggleExpanded,
  seatReactions = {},
  lastCapturedBy,
}) => {
  return (
    <div
      className={`mobile-player-ribbon ${expanded ? '' : 'ribbon-compact'}`}
      role="region"
      aria-label="Active players turn status"
    >
      {players.map((p) => {
        const isActive = p.seat === currentPlayer;
        const playerTokens = tokens[p.seat] || [];
        const finished = playerTokens.filter((t) => t.kind === 'home' && t.progress >= 6).length;
        const isLocal = p.seat === localSeat;
        const isUrgent = isActive && turnTimeLeft <= 5 && turnTimeLeft > 0;
        const reaction = seatReactions[p.seat];
        const captorSeat = lastCapturedBy?.[p.seat] ?? null;
        const captor = captorSeat !== null ? players.find((pl) => pl.seat === captorSeat) : undefined;
        const isRevengeTarget = currentPlayer === localSeat && localSeat >= 0 && lastCapturedBy?.[localSeat] === p.seat;
        const turnProgress = turnTimeLeft / Math.max(1, turnMaxSeconds);

        return (
          <div
            key={p.id}
            data-seat-color={p.color}
            className={`master-player-card winter-cap-host ${isActive ? 'card-active-glow' : ''} ${isRevengeTarget ? 'is-revenge-target' : ''
              } ${!p.connected ? 'chip-offline' : ''}`}
          >
            <WinterSnowCap variant="bar" />
            <WinterFrostWatermark className="mobile-card-frost-watermark" />
            {reaction && (
              <span className="player-reaction-bubble" key={reaction.id}>
                <span>{reaction.emoji}</span>
                <span>{reaction.label}</span>
              </span>
            )}
            <PlayerAvatar
              seat={p.seat}
              name={p.name}
              avatarId={p.avatarId}
              size={28}
              isHost={p.seat === 0}
              isActiveTurn={isActive && p.connected}
              turnProgress={turnProgress}
              isUrgent={isUrgent}
            />

            <div className="master-card-info">
              <span className="master-card-name" title={p.name}>
                {p.name}{isLocal ? ' (You)' : p.isBot ? ' · AI' : ''}
              </span>
              <div className="master-card-progress">
                <span className="master-home-text">{finished}/4</span>
                <div className="master-token-dots">
                  {[0, 1, 2, 3].map((idx) => {
                    const t = playerTokens[idx];
                    const isHome = t && t.kind === 'home' && t.progress >= 6;
                    return (
                      <span
                        key={idx}
                        className="master-token-dot"
                        style={{
                          backgroundColor: isHome
                            ? colorHex[p.color] || '#ED3945'
                            : 'rgba(255, 255, 255, 0.25)',
                        }}
                      />
                    );
                  })}
                </div>
                {captor && (
                  <span
                    className="mobile-revenge-pip"
                    data-captor-seat={captor.seat}
                    data-captor-color={captor.color}
                    title={`${p.name} was last captured by ${captor.name}`}
                  >
                    ⚔ {captor.name}
                  </span>
                )}
              </div>
            </div>

            {!p.connected && <span className="chip-offline-badge">OFFLINE</span>}

            {isActive && p.connected && (
              <div className={`master-turn-badge-yellow ${isUrgent ? 'badge-urgent-pulse' : ''}`}>
                <span className="badge-clock-icon">⏱</span>
                <D3OdometerNumber value={Math.max(0, turnTimeLeft)} suffix="s" durationMs={240} staggerMs={20} />
              </div>
            )}
          </div>
        );
      })}
      <button
        type="button"
        className="ribbon-expand-btn"
        onClick={onToggleExpanded}
        aria-expanded={expanded}
        aria-label={expanded ? 'Collapse player details' : 'Expand player details'}
        title={expanded ? 'Compact players' : 'Show player details'}
      >
        {expanded ? '▴' : '▾'}
      </button>
    </div>
  );
});

export interface MobileBottomDockProps {
  isMyTurn: boolean;
  dice: number | null;
  displayDice: number | null;
  rolling: boolean;
  isMoving: boolean;
  turnTimeLeft: number;
  legal: number[];
  tokens: Array<Array<{ kind: 'base' | 'path' | 'home'; progress: number }>>;
  localSeat: number;
  activePlayer?: ClientPlayer;
  activityNotice?: string | null;
  lastNotice?: LastNotice | null;
  reducedMotion?: boolean;
  streakCue?: { mode: 'sixes' | 'pity'; count: number; max: number } | null;
  onRoll: () => void;
  onMoveToken: (tokenIdx: number) => void;
}

export const MobileBottomDock = React.memo<MobileBottomDockProps>(({
  isMyTurn,
  dice,
  displayDice,
  rolling,
  isMoving,
  turnTimeLeft,
  legal = [],
  activePlayer,
  lastNotice,
  reducedMotion = false,
  streakCue = null,
  onRoll,
}) => {
  const isUrgent = turnTimeLeft <= 5 && turnTimeLeft > 0;
  const canRoll = isMyTurn && dice === null && !rolling && !isMoving;
  const currentDiceValue = dice ?? displayDice ?? 6;
  const settleWaveKey = useDiceSettleWaveKey(rolling, reducedMotion);
  const isSixSettled = !rolling && dice === 6;

  let contextMessage = '';
  let contextType = 'normal';
  if (lastNotice && Date.now() - lastNotice.timestamp < 6000) {
    contextMessage = lastNotice.message;
    contextType = lastNotice.type === 'extra_turn' ? 'bonus' : 'notice';
  } else if (isMyTurn) {
    if (dice === null) {
      contextMessage = 'Your turn — Tap to roll!';
      contextType = 'action';
    } else if (dice === 6) {
      contextMessage = 'Bonus turn! Rolled a 6 — Choose a pawn';
      contextType = 'bonus';
    } else if (legal.length > 0) {
      contextMessage = `You rolled ${dice} — Choose a pawn to advance`;
      contextType = 'action';
    } else {
      contextMessage = `No legal moves for roll of ${dice} — turn passed`;
      contextType = 'notice';
    }
  } else {
    contextMessage = `Waiting for ${activePlayer?.name || 'Player'}…`;
    contextType = 'waiting';
  }

  return (
    <div className="master-bottom-dock mobile-bottom-dock" role="region" aria-label="Game controls">
      <div className={`mobile-control-directive ${contextType} sr-only`} aria-live="polite">
        <span className="directive-icon">
          {contextType === 'bonus' ? '✨' : contextType === 'action' ? '👉' : contextType === 'notice' ? 'ℹ️' : '⏳'}
        </span>
        <span className="directive-text">{contextMessage}</span>
        {turnTimeLeft > 0 && (
          <span className={`directive-timer ${isUrgent ? 'timer-urgent' : ''}`}>
            {turnTimeLeft}s
          </span>
        )}
      </div>
      <div className="dock-center-stage mobile-unified-control-card" data-seat-color={activePlayer?.color || 'yellow'}>
        <div
          className={`master-dice-elevated-mound mobile-central-dice-area ${canRoll ? 'mound-glow-active' : ''} ${!rolling && dice === 6 ? 'stage-six-burst' : ''
            }`}
        >
          <DiceLotusMandalaAura />
          {canRoll && (
            <div className="dice-action-sparkles" aria-hidden="true">
              <span className="sparkle-ray ray-l1" />
              <span className="sparkle-ray ray-l2" />
              <span className="sparkle-ray ray-l3" />
              <span className="sparkle-ray ray-r1" />
              <span className="sparkle-ray ray-r2" />
              <span className="sparkle-ray ray-r3" />
            </div>
          )}

          <span className={`dice-pedestal-shadow ${rolling ? 'is-airborne' : ''}`} aria-hidden="true" />
          {settleWaveKey > 0 && !reducedMotion && (
            <span
              key={settleWaveKey}
              className={`dice-settle-ring ${isSixSettled ? 'is-six-wave' : ''}`}
              aria-hidden="true"
            />
          )}

          <button
            type="button"
            className={`master-tactile-dice-btn winter-cap-host ${rolling && !reducedMotion ? 'rolling-tumbling' : ''} ${canRoll ? 'can-roll-pulse' : 'disabled'
              }`}
            onClick={() => {
              if (canRoll) onRoll();
            }}
            disabled={!canRoll}
            aria-label={canRoll ? 'Tap to roll dice' : `Dice value ${currentDiceValue}`}
            title={canRoll ? 'Tap to roll dice' : `Dice: ${currentDiceValue}`}
          >
            <DiceCube3D value={currentDiceValue} size={58} rolling={rolling} reducedMotion={reducedMotion} />
            <WinterDieSnowCrown rolling={rolling} />
            <WinterDieSnowPuff trigger={rolling} reducedMotion={reducedMotion} />
          </button>
        </div>

        {streakCue && streakCue.count > 0 && (
          <div
            className={`dice-streak-pips mobile-streak-pips ${streakCue.mode === 'sixes' ? 'is-hot-six' : 'is-pity-charge'}`}
            role="status"
          >
            <span>{streakCue.mode === 'sixes' ? '🔥 Streak' : '🌟 Pity 6'}</span>
            <span className="streak-pip-dots">
              {Array.from({ length: streakCue.max }).map((_, i) => (
                <i key={i} className={`streak-pip-dot ${i < streakCue.count ? 'is-lit' : ''}`} />
              ))}
            </span>
          </div>
        )}

        <button
          type="button"
          className={`master-tap-roll-btn mobile-prominent-roll-btn palace-roll-pill winter-cap-host ${canRoll ? 'btn-can-roll' : 'btn-disabled'} ${isUrgent && canRoll ? 'btn-urgent-pulse' : ''
            }`}
          onClick={onRoll}
          disabled={!canRoll}
        >
          <WinterSnowCap variant="pill" />
          <MatchMiniDieSvg />
          {rolling ? (
            <span className="animate-pulse">ROLLING…</span>
          ) : (
            <D3CrossfadeText
              text={
                canRoll
                  ? 'TAP TO ROLL'
                  : isMyTurn && dice !== null
                    ? `CHOOSE A PAWN (${dice})`
                    : `WAITING FOR ${activePlayer?.name?.toUpperCase() || 'PLAYER'}`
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
