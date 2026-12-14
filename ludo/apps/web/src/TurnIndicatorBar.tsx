import React from 'react';
import { SeatGlyph } from './SeatGlyph';
import { MatchCrownGoldSvg } from './BoardOrnamentFrame';
import { WinterFrostWatermark, WinterIcicleEdge, WinterSnowCap } from './WinterPrimitives';

export type TurnPhase = 'roll' | 'select' | 'waiting' | 'extra' | 'notice' | 'passed';

export interface TurnIndicatorBarProps {
  playerName: string;
  seat?: number;
  isMyTurn: boolean;
  timeLeft: number;
  maxTime?: number;
  diceValue?: number | null;
  hasLegalMoves?: boolean;
  phase?: TurnPhase;
  noticeMessage?: string | null;
  className?: string;
}

const SEAT_COLOR_NAMES = ['red', 'green', 'yellow', 'blue'] as const;

export const TurnIndicatorBar: React.FC<TurnIndicatorBarProps> = React.memo(({
  playerName,
  seat,
  isMyTurn,
  timeLeft,
  maxTime = 30,
  diceValue = null,
  hasLegalMoves = true,
  phase,
  noticeMessage = null,
  className = '',
}) => {
  const percent = Math.max(0, Math.min(100, (timeLeft / maxTime) * 100));
  const isUrgent = timeLeft <= 5 && timeLeft > 0;
  const isExtra = phase === 'extra';

  // The bar always answers "whose turn is it?" first; the last event or the next
  // action sits underneath, so a timeout notice can never read as if it were
  // describing the player who is up now.
  let headline = isMyTurn ? 'Your Turn — Roll the dice' : `${playerName}’s Turn`;
  let subline: string | null = null;

  if (phase === 'notice' && noticeMessage) {
    headline = isMyTurn ? 'Your Turn' : `${playerName}’s Turn`;
    subline = noticeMessage;
  } else if (phase === 'passed') {
    headline = isMyTurn ? 'Your Turn' : `${playerName}’s Turn`;
    subline = 'Turn passed to the next player';
  } else if (isExtra) {
    headline = isMyTurn ? 'Bonus Roll!' : `${playerName}’s Bonus Roll`;
    subline = isMyTurn
      ? 'Six, capture or home entry — roll again'
      : `${playerName} earned a bonus roll`;
  } else if (isMyTurn && diceValue !== null) {
    headline = `Your Turn — Rolled ${diceValue}`;
    subline = hasLegalMoves ? 'Tap a glowing pawn to move' : `No moves for ${diceValue} — turn passed`;
  } else if (isMyTurn) {
    const isTouchPrimary =
      typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
    headline = 'Your Turn — Roll the dice';
    subline = isTouchPrimary ? 'Tap the glowing dice to roll' : 'Tap the dice or press Space';
  } else if (diceValue !== null) {
    headline = `${playerName} rolled ${diceValue}`;
    subline = 'Selecting a pawn…';
  } else {
    subline = `Waiting for ${playerName} to roll`;
  }

  return (
    <div
      data-turn-seat-color={typeof seat === 'number' ? SEAT_COLOR_NAMES[((seat % 4) + 4) % 4] : undefined}
      className={`turn-indicator-bar-container winter-cap-host ${isMyTurn ? 'my-turn-glow' : ''} ${
        isExtra ? 'turn-extra-calm' : ''
      } ${phase === 'notice' ? 'turn-notice' : ''} ${isUrgent && isMyTurn ? 'turn-urgent' : ''} ${className}`}
    >
      <WinterSnowCap variant="bar" />
      <WinterIcicleEdge variant="compact" className="turn-bar-icicles" />
      <WinterFrostWatermark className="turn-bar-frost-watermark" />
      <div className="turn-indicator-left">
        <span className="turn-crown-icon" aria-hidden="true">
          <MatchCrownGoldSvg />
        </span>
        <div className="turn-headline-wrapper">
          <span className="turn-headline-text">
            {typeof seat === 'number' && !isMyTurn && (
              <SeatGlyph
                seat={seat}
                size={12}
                tone="cream"
                className="turn-seat-glyph"
              />
            )}
            {headline}
          </span>
          <span className="turn-subline-text" aria-hidden={!subline}>
            {subline || '\u00A0'}
          </span>
          <div className="turn-progress-track">
            <div
              className={`turn-progress-fill ${isUrgent ? 'progress-urgent' : ''}`}
              style={{ transform: `scaleX(${percent / 100})` }}
            />
          </div>
        </div>
      </div>

      <div className="turn-indicator-right">
        <div className={`turn-timer-badge ${isUrgent ? 'timer-urgent-pulse' : ''}`}>
          <svg className="timer-clock-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2.5" />
            <path d="M9 2h6" />
          </svg>
          <span className="timer-seconds-number d3-tnum">{Math.max(0, timeLeft)}s</span>
        </div>
      </div>
    </div>
  );
});
