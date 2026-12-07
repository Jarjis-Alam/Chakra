import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CaptureTag, GameRules } from '@ludo/game-engine';
import { BoardScene, type BoardSceneState } from './board/BoardScene';
import type { BoardThemeId, PawnSkinId } from './board/palette';
import type { BoardPlayer, BoardToken } from './board/types';
import { BoardBezelOrnaments } from './BoardOrnamentFrame';
import { useSeasonalTheme, type SeasonalEditionId } from './seasonalTheme';

export type { BoardPlayer, BoardToken };

export interface Board2DProps {
  players: BoardPlayer[];
  tokens: BoardToken[][];
  currentPlayer: number;
  localSeat: number;
  actionSeat?: number;
  dice?: number | null;
  diceDisplay: number | null;
  legal: number[];
  isMoving?: boolean;
  reducedMotion?: boolean;
  showCaptureHints?: boolean;
  /* The landing-page showcase keeps the original, smaller pawn scale. */
  compactPawns?: boolean;
  rules?: GameRules;
  capturedSeats?: boolean[];
  lastCapturedBy?: (number | null)[];
  lastCaptureTag?: CaptureTag | null;
  boardTheme?: BoardThemeId;
  pawnSkin?: PawnSkinId;
  seasonalEdition?: SeasonalEditionId;
  impactShake?: boolean;
  boardTilt3D?: boolean;
  onTokenClick: (tokenIdx: number) => void;
}

const toSceneState = (
  props: Board2DProps,
  seasonalEdition: SeasonalEditionId
): BoardSceneState => ({
  players: props.players,
  tokens: props.tokens,
  currentPlayer: props.currentPlayer,
  localSeat: props.localSeat,
  actionSeat: props.actionSeat,
  dice: props.dice ?? null,
  legal: props.legal,
  isMoving: Boolean(props.isMoving),
  reducedMotion: Boolean(props.reducedMotion),
  showCaptureHints: Boolean(props.showCaptureHints),
  compactPawns: Boolean(props.compactPawns),
  rules: props.rules,
  capturedSeats: props.capturedSeats,
  lastCapturedBy: props.lastCapturedBy,
  lastCaptureTag: props.lastCaptureTag,
  boardTheme: props.boardTheme,
  pawnSkin: props.pawnSkin,
  seasonalEdition,
});

/**
 * Board container. React owns the surrounding game UI; the board itself is a
 * single PixiJS canvas driven imperatively by `BoardScene`, so a turn timer or a
 * chat message can never re-render (and therefore interrupt) a pawn animation.
 */
const Board2DComponent: React.FC<Board2DProps> = (props) => {
  const { edition: contextEdition } = useSeasonalTheme();
  const effectiveEdition = props.seasonalEdition ?? contextEdition;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BoardScene | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const editionRef = useRef(effectiveEdition);
  editionRef.current = effectiveEdition;

  const [status, setStatus] = useState<'booting' | 'ready' | 'error'>('booting');

  useEffect(() => {
    const canvasHost = canvasHostRef.current;
    if (!canvasHost) return;
    let cancelled = false;

    const scene = new BoardScene({
      canvasHost,
      onActivate: (tokenIdx) => propsRef.current.onTokenClick(tokenIdx),
    });
    sceneRef.current = scene;

    scene
      .init()
      .then(() => {
        if (cancelled) return;
        scene.setState(toSceneState(propsRef.current, editionRef.current));
        setStatus('ready');
      })
      .catch((error) => {
        console.warn('[Board2D] PixiJS renderer failed to start', error);
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
      sceneRef.current = null;
      scene.destroy();
      setStatus('booting');
    };
  }, []);

  // Push the authoritative snapshot. The scene diffs token positions itself, so
  // identical snapshots (timer ticks, chat, presence) are a no-op.
  useLayoutEffect(() => {
    if (status !== 'ready') return;
    sceneRef.current?.setState(toSceneState(props, effectiveEdition));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    status,
    props.players,
    props.tokens,
    props.lastCaptureTag,
    props.currentPlayer,
    props.localSeat,
    props.actionSeat,
    props.dice,
    props.legal,
    props.isMoving,
    props.reducedMotion,
    props.showCaptureHints,
    props.compactPawns,
    props.rules,
    props.capturedSeats,
    props.boardTheme,
    props.pawnSkin,
    effectiveEdition,
  ]);

  const handleKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      if (scene.cycleSelection(1)) event.preventDefault();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      if (scene.cycleSelection(-1)) event.preventDefault();
    } else if (event.key === 'Enter') {
      if (scene.commitSelection()) {
        event.preventDefault();
        event.stopPropagation();
      }
    } else if (event.key === 'Escape') {
      scene.clearSelection();
    }
  }, []);

  const playerSummary = props.players.length
    ? `${props.players.length}-player Chakra board`
    : 'Chakra board';

  return (
    <div className={`ludo-arena-container board-v2-container ${props.boardTilt3D ? 'palace-board-3d' : ''}`}>
      <div
        data-board-theme={props.boardTheme || 'ivory'}
        data-seasonal-theme={effectiveEdition}
        className={`ludo-arena-frame board-v2-frame ${!props.compactPawns ? 'palace-board-frame' : ''} ${
          props.impactShake && !props.reducedMotion ? 'arena-impact-shake' : ''
        }`}
      >
        {!props.compactPawns && <BoardBezelOrnaments />}
        {!props.compactPawns && props.boardTilt3D && <div className="board-table-3d-skirt" aria-hidden="true" />}
        <div
          className="ludo-grid board-v2-grid board-pixi-grid"
          id="ludoBoard"
          ref={hostRef}
          tabIndex={0}
          role="group"
          aria-label={playerSummary}
          aria-describedby="ludoBoardHelp"
          onKeyDown={handleKeyDown}
        >
          <div className="board-pixi-canvas" ref={canvasHostRef} />
          <span id="ludoBoardHelp" className="sr-only">
            The board is drawn on a canvas. Use the arrow keys to cycle through your legal pawns and
            press Enter to move the highlighted pawn. On a touch screen or with a mouse, tap or click a
            glowing pawn to move it.
          </span>
          {status === 'error' && (
            <div className="board-pixi-status" role="status">
              The board renderer could not start. Reload the page to try again.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const Board2D = React.memo(Board2DComponent);
