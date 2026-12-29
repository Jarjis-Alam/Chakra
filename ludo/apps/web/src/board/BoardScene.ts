import {
  Application,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
  Texture,
  Ticker,
} from 'pixi.js';
import 'pixi.js/unsafe-eval';
import {
  CELLS_PER_ARM,
  absoluteCell,
  isSameTeam,
  maxPathProgressFor,
  pathLengthFor,
  previewMoveOutcome,
  previewTokenDestination,
  resolveBoardSize,
  resolveGameRules,
  safeCellsFor,
  seatTotalProgress,
  startOffsetFor,
  teamOf,
  type BoardSize,
  type CaptureTag,
  type GameRules,
  type GameState,
  type PlayerIndex,
} from '@ludo/game-engine';
import { AudioEngine } from '../AudioEngine';
import {
  BASE_SOCKETS,
  BOARD_CENTER,
  BOARD_DESIGN,
  CENTRE_RECT,
  HOME_LANE_COORDS,
  SOCKET_UNITS,
  START_DIRECTION,
  START_TRACK_CELL,
  TRACK_COORDS,
  YARD_RECTS,
  armInwardAngleRad,
  baseSocketsForSeat,
  boardCellUnits,
  boardPolygon,
  captureWaypoints,
  centerPolygon,
  goalPoint,
  goalSectorPolygon,
  homeLaneCellQuad,
  homeLanePoint,
  occupancyKey,
  socketUnitsFor,
  stackOffset,
  tokenPoint,
  tokenWaypoints,
  trackCellAngle,
  trackCellQuad,
  trackPoint,
  yardCenter,
  yardPolygon,
  type UnitPoint,
} from './geometry';
import {
  BOARD_COLORS,
  resolveBoardTheme,
  resolvePawnSkin,
  seatStyle,
  type BoardThemeId,
  type BoardThemePalette,
  type PawnSkinId,
} from './palette';
import { PAWN_TEXTURE_ASPECT, createGlowTexture, createPawnTextures, createShadowTexture } from './pawnTexture';
import { resolveSeasonalEdition, type SeasonalEditionId } from '../seasonalTheme';
import { createSpring, mix, soft, spring } from '../motion/d3motionCore';
import type { BoardPlayer, BoardToken, PawnSizes } from './types';

export type BoardSceneState = {
  players: BoardPlayer[];
  tokens: BoardToken[][];
  currentPlayer: number;
  localSeat: number;
  actionSeat?: number;
  dice?: number | null;
  legal: number[];
  isMoving: boolean;
  reducedMotion: boolean;
  showCaptureHints: boolean;
  compactPawns: boolean;
  rules?: GameRules;
  capturedSeats?: boolean[];
  lastCapturedBy?: (number | null)[];
  lastCaptureTag?: CaptureTag | null;
  boardTheme?: BoardThemeId;
  pawnSkin?: PawnSkinId;
  seasonalEdition?: SeasonalEditionId;
};

type PawnKind = 'track' | 'cluster' | 'base' | 'goal';

type PawnView = {
  seat: number;
  token: number;
  sprite: Sprite;
  glow: Sprite;
  shadow: Sprite;
  /** Current resting position in board design units. */
  restX: number;
  restY: number;
  baseScaleX: number;
  baseScaleY: number;
  shadowScaleX: number;
  shadowScaleY: number;
  kind: PawnKind;
  legal: boolean;
  threatened: boolean;
  selected: boolean;
  hover: boolean;
  hoverBlend: number;
  flying: boolean;
  visible: boolean;
};

type Change = { seat: number; token: number; from: BoardToken; to: BoardToken };

type CaptureFlight = {
  seat: number;
  token: number;
  points: UnitPoint[];
  lengths: number[];
  total: number;
  startAt: number;
  duration: number;
  spin: number;
};

type Flight = {
  seat: number;
  token: number;
  mode: 'deploy' | 'move' | 'home' | 'goal';
  points: UnitPoint[];
  lengths: number[];
  total: number;
  moveDuration: number;
  hop: number;
  launchScale: number;
  targetSize: number;
  elapsed: number;
  landed: boolean;
  goalFx: boolean;
  capture: CaptureFlight | null;
  captureTag?: CaptureTag;
  finishAt: number;
  lastSegment: number;
  lastWakeMs?: number;
  lastCaptureWakeMs?: number;
  targetTokens: BoardToken[][];
};

type Effect = {
  graphic: Container;
  elapsed: number;
  duration: number;
  scaleTo: number;
  baseScale?: number;
};

type Particle = {
  graphic: Graphics;
  vx: number;
  vy: number;
  elapsed: number;
  duration: number;
};

type CalloutEffect = {
  container: Container;
  startY: number;
  elapsed: number;
  duration: number;
};

type AfterimageEffect = {
  sprite: Sprite;
  elapsed: number;
  duration: number;
  startAlpha: number;
};

const FALLBACK_PAWN_SIZES: PawnSizes = { track: 38, cluster: 24, base: 52, goal: 22 };
const COMPACT_PAWN_SIZES: PawnSizes = { track: 36, cluster: 24, base: 46, goal: 22 };
const REFERENCE_BOARD_PX = 540;
/** Extra canvas margin around the board so edge pawns never clip. */
const CANVAS_MARGIN = 0.055;
const MAX_RESOLUTION = 2;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

const sameToken = (a: BoardToken | undefined, b: BoardToken | undefined) =>
  !!a && !!b && a.kind === b.kind && a.progress === b.progress;

function diffTokens(prev: BoardToken[][], next: BoardToken[][]): Change[] {
  const changes: Change[] = [];
  const seats = Math.max(prev.length, next.length);
  for (let seat = 0; seat < seats; seat += 1) {
    const prevSeat = prev[seat] || [];
    const nextSeat = next[seat] || [];
    const count = Math.max(prevSeat.length, nextSeat.length);
    for (let token = 0; token < count; token += 1) {
      const from = prevSeat[token];
      const to = nextSeat[token];
      if (!from || !to) continue;
      if (!sameToken(from, to)) changes.push({ seat, token, from, to });
    }
  }
  return changes;
}

/**
 * The board renderer. Everything visual lives here; React only pushes state and
 * receives one callback while a move animates. Positions are written to Pixi
 * display objects from the ticker, never through React state, so a timer or a
 * chat message re-render can never restart or interrupt a pawn's flight.
 */
export class BoardScene {
  private app = new Application();
  private readonly canvasHost: HTMLElement;
  private readonly onActivate: (tokenIdx: number) => void;

  private root = new Container();
  private boardLayer = new Container();
  private overlayLayer = new Container();
  private pawnLayer = new Container();
  private fxLayer = new Container();
  private previewGraphic = new Graphics();
  private previewTargetRing = new Graphics();
  private previewGhostSprite: Sprite | null = null;
  private previewGhostBaseY = 0;
  private previewGhostScaleX = 1;
  private previewGhostScaleY = 1;
  private trailGraphic = new Graphics();
  private centerProgressGraphic = new Graphics();
  private centreOrbitGraphic = new Graphics();
  private tacticalOverlayGraphic = new Graphics();
  private stackBadges: Array<{ container: Container; bg: Graphics; label: Text }> = [];
  private badges: Array<{ container: Container; bg: Graphics; label: Text; seat: number }> = [];
  private inactiveVeils: Graphics[] = [];
  private activeYardRings: Graphics[] = [];
  private deployGlows: Sprite[] = [];
  private deployGlowScale: number[] = [];

  private currentBoardTheme: BoardThemeId = 'ivory';
  private currentPawnSkin: PawnSkinId = 'lacquer';
  private currentSeasonalEdition: SeasonalEditionId = 'classic';
  private currentBoardSize: BoardSize = 4;
  private boardLayerCached = false;
  private pawnTextureCache = new Map<string, Texture[]>();
  private pawnTextures: Texture[] = [];
  private glowTexture: Texture | null = null;
  private shadowTexture: Texture | null = null;
  private pawns: PawnView[] = [];

  private state: BoardSceneState | null = null;
  private pendingState: BoardSceneState | null = null;
  private lastTokens: BoardToken[][] | null = null;
  private lastCenterProgressKey = '';
  private lastTacticalOverlayKey = '';
  private threatened = new Set<string>();

  private flight: Flight | null = null;
  private lastMoveTrail: { points: UnitPoint[]; color: number; ageMs: number; durationMs: number } | null = null;
  private effects: Effect[] = [];
  private particles: Particle[] = [];
  private particlePool: Graphics[] = [];
  private callouts: CalloutEffect[] = [];
  private afterimages: AfterimageEffect[] = [];
  private afterimagePool: Sprite[] = [];
  private pulse = 0;
  private recoilX = createSpring(0, 'pop');
  private recoilY = createSpring(0, 'pop');
  private rootCenterX = 0;
  private rootCenterY = 0;
  private lastBoardPx = 0;
  private keyboardIndex = -1;
  private lockedUntil = 0;
  private lastActivation = 0;
  private pointerPress: { x: number; y: number; seat: number; token: number } | null = null;

  private ready = false;
  private disposed = false;
  private resizeObserver: ResizeObserver | null = null;
  private resizeFrame = 0;
  private onVisibility = () => this.updateTicker();

  constructor(options: {
    canvasHost: HTMLElement;
    onActivate: (tokenIdx: number) => void;
  }) {
    this.canvasHost = options.canvasHost;
    this.onActivate = options.onActivate;
  }

  async init(): Promise<void> {
    const bounds = this.canvasHost.getBoundingClientRect();
    const resolution = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, MAX_RESOLUTION);

    await this.app.init({
      width: Math.max(1, Math.round(bounds.width)),
      height: Math.max(1, Math.round(bounds.height)),
      backgroundAlpha: 0,
      antialias: false,
      autoDensity: true,
      resolution,
      preference: 'webgl',
      powerPreference: 'high-performance',
      autoStart: false,
    });

    if (this.disposed) {
      this.app.destroy({ removeView: true }, { children: true });
      return;
    }

    const canvas = this.app.canvas;
    canvas.className = 'board-pixi-canvas-el';
    canvas.setAttribute('aria-hidden', 'true');
    // Let the page scroll when a gesture starts on the board; a tap still
    // reaches the Pixi hit test, a drag is treated as a scroll by the browser.
    canvas.style.touchAction = 'manipulation';
    this.canvasHost.appendChild(canvas);

    this.app.stage.eventMode = 'static';
    // The board is drawn in 0..BOARD_DESIGN coordinates; pivot on its centre so
    // the whole scene can be positioned and scaled as one unit.
    this.root.pivot.set(BOARD_DESIGN / 2, BOARD_DESIGN / 2);
    this.fxLayer.eventMode = 'none';
    this.fxLayer.interactiveChildren = false;
    this.overlayLayer.interactiveChildren = false;
    this.root.addChild(this.boardLayer, this.overlayLayer, this.pawnLayer, this.fxLayer);
    this.app.stage.addChild(this.root);
    this.pawnLayer.sortableChildren = true;

    this.pawnTextures = this.getPawnTextures(this.currentPawnSkin, this.currentSeasonalEdition);
    this.glowTexture = createGlowTexture();
    this.shadowTexture = createShadowTexture();

    this.buildBoard();
    this.buildOverlays();
    this.buildPawns();
    this.installDebugApi();

    this.resizeObserver = new ResizeObserver(() => this.scheduleResize());
    this.resizeObserver.observe(this.canvasHost);
    document.addEventListener('visibilitychange', this.onVisibility);

    this.app.ticker.add(this.tick);
    this.resize();
    this.ready = true;
    this.app.render();

    if (typeof document !== 'undefined' && document.fonts) {
      void Promise.allSettled([
        document.fonts.load('700 24px "Cabinet Grotesk"'),
        document.fonts.load('500 23px "Erode"'),
        document.fonts.ready,
      ]).then(() => {
        if (this.disposed) return;
        this.badges.forEach((b) => {
          b.label.style.fontFamily = 'Cabinet Grotesk, system-ui, sans-serif';
        });
        this.stackBadges.forEach((b) => {
          b.label.style.fontFamily = 'Cabinet Grotesk, system-ui, sans-serif';
        });
        if (this.state) this.setState(this.state);
        else this.app.render();
      });
    }

    if (this.pendingState) {
      this.setState(this.pendingState);
      this.pendingState = null;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Public API                                                          */
  /* ------------------------------------------------------------------ */

  setState(next: BoardSceneState): void {
    if (!this.ready) {
      this.pendingState = next;
      return;
    }

    const nextTheme = resolveBoardTheme(next.boardTheme).id;
    const nextSkin = resolvePawnSkin(next.pawnSkin);
    const nextSeasonal = resolveSeasonalEdition(next.seasonalEdition);
    const nextBoardSize = resolveBoardSize(next.rules?.boardSize, next.players);
    let visualsChanged = false;
    if (
      nextTheme !== this.currentBoardTheme ||
      nextSeasonal !== this.currentSeasonalEdition ||
      nextBoardSize !== this.currentBoardSize
    ) {
      this.currentBoardTheme = nextTheme;
      this.currentSeasonalEdition = nextSeasonal;
      this.currentBoardSize = nextBoardSize;
      this.rebuildBoardThemeVisuals();
      this.rebuildPawnSkinTextures();
      visualsChanged = true;
    } else if (nextSkin !== this.currentPawnSkin) {
      this.currentPawnSkin = nextSkin;
      this.rebuildPawnSkinTextures();
      visualsChanged = true;
    }
    this.currentPawnSkin = nextSkin;

    const previous = this.state;
    this.state = next;
    this.threatened = this.computeThreatened();
    this.applyPawnState();

    const isHidden = typeof document !== 'undefined' && document.hidden;
    const reduced = next.reducedMotion || prefersReducedMotion() || isHidden;

    if (!previous) {
      this.lastTokens = next.tokens;
      this.layoutResting();
      this.renderNow();
      return;
    }

    if (previous.currentPlayer !== next.currentPlayer && next.currentPlayer >= 0 && !reduced) {
      this.spawnRing(BOARD_DESIGN / 2, BOARD_DESIGN / 2, seatStyle(next.currentPlayer).glow, 560, 1.85);
    }

    if (this.currentSeasonalEdition === 'winter' && !reduced && next.dice === 6 && previous.dice !== 6) {
      this.spawnBoardRimFlash(0x9ce2ff);
    }

    if (!next.isMoving) {
      this.lockedUntil = 0;
    }

    const changes = diffTokens(previous.tokens, next.tokens);
    if (changes.length === 0) {
      // An unrelated React update (timer tick, chat, player panel): update
      // appearance only. No animation is restarted, no pawn is repositioned.
      if (visualsChanged || !this.flight) {
        this.layoutResting();
      }
      this.renderNow();
      return;
    }

    this.lockedUntil = 0;

    if (this.flight) {
      if (isHidden) {
        this.finishFlight();
        return;
      }
      // Keep the current flight; reconcile against the newest snapshot once it
      // lands instead of snapping or restarting.
      this.renderNow();
      return;
    }

    if (reduced) {
      this.lastTokens = next.tokens;
      this.layoutResting();
      this.renderNow();
      return;
    }

    this.startFlight(changes, next.tokens, previous);
    this.renderNow();
  }

  cycleSelection(direction: number): boolean {
    const tokens = this.selectableTokens();
    if (tokens.length === 0) return false;
    const current = this.keyboardIndex < 0 ? -1 : tokens.indexOf(this.keyboardIndex);
    const nextIndex =
      current < 0
        ? direction > 0
          ? 0
          : tokens.length - 1
        : (current + direction + tokens.length) % tokens.length;
    this.keyboardIndex = tokens[nextIndex];
    this.applyPawnState();
    this.ensureTicker();
    this.renderNow();
    return true;
  }

  commitSelection(): boolean {
    const tokens = this.selectableTokens();
    const token = this.keyboardIndex >= 0 && tokens.includes(this.keyboardIndex) ? this.keyboardIndex : tokens[0];
    if (token === undefined) return false;
    this.activateToken(token);
    return true;
  }

  clearSelection(): void {
    this.keyboardIndex = -1;
    this.applyPawnState();
    this.renderNow();
  }

  destroy(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;
    if (this.resizeFrame) cancelAnimationFrame(this.resizeFrame);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    document.removeEventListener('visibilitychange', this.onVisibility);
    const api = (window as unknown as { __LUDO_BOARD__?: unknown }).__LUDO_BOARD__;
    if (api && (api as { scene?: unknown }).scene === this) {
      delete (window as unknown as { __LUDO_BOARD__?: unknown }).__LUDO_BOARD__;
    }
    if (this.boardLayerCached) {
      this.boardLayer.cacheAsTexture?.(false);
      this.boardLayerCached = false;
    }
    try {
      this.app.ticker?.remove(this.tick);
      this.app.destroy({ removeView: true }, { children: true });
    } catch (error) {
      console.warn('[BoardScene] teardown failed', error);
    }
    this.pawnTextureCache.forEach((textures) => textures.forEach((texture) => texture.destroy(true)));
    this.pawnTextureCache.clear();
    this.pawnTextures = [];
    this.glowTexture?.destroy(true);
    this.glowTexture = null;
    this.shadowTexture?.destroy(true);
    this.shadowTexture = null;
    this.pawns = [];
    this.effects = [];
    this.particles = [];
    this.particlePool = [];
    this.callouts = [];
    this.afterimages = [];
    this.afterimagePool = [];
    this.stackBadges = [];
    this.previewGhostSprite = null;
    this.recoilX.snap(0);
    this.recoilY.snap(0);
    this.lastCenterProgressKey = '';
    this.lastTacticalOverlayKey = '';
    this.lastMoveTrail = null;
    this.flight = null;
  }

  /* ------------------------------------------------------------------ */
  /* Board art                                                           */
  /* ------------------------------------------------------------------ */

  private boardTheme(): BoardThemePalette {
    return resolveBoardTheme(this.currentBoardTheme);
  }

  private getPawnTextures(skin: PawnSkinId, edition: SeasonalEditionId = this.currentSeasonalEdition): Texture[] {
    const cacheKey = `${skin}:${edition}`;
    const cached = this.pawnTextureCache.get(cacheKey);
    if (cached) return cached;
    const created = createPawnTextures(this.app.renderer, skin, edition);
    this.pawnTextureCache.set(cacheKey, created);
    return created;
  }

  private rebuildBoardThemeVisuals(): void {
    if (this.boardLayerCached) {
      this.boardLayer.cacheAsTexture?.(false);
      this.boardLayerCached = false;
    }
    const oldChildren = this.boardLayer.removeChildren();
    oldChildren.forEach((child) => child.destroy({ children: true }));
    this.particlePool.forEach((p) => p.destroy());
    this.particlePool = [];
    this.buildBoard();
    this.paintInactiveVeils();
    this.paintActiveYardRings();
    this.syncDeployGlowPositions();
    this.paintCentreOrbit();
    const isWinter = this.currentSeasonalEdition === 'winter';
    this.deployGlows.forEach((glow) => {
      glow.tint = isWinter ? 0x9ce2ff : 0xffc83d;
    });
    this.lastCenterProgressKey = '';
    this.lastTacticalOverlayKey = '';
    this.updateCenterGoalProgress();
    this.updateTacticalOverlays();
  }

  private rebuildPawnSkinTextures(): void {
    this.pawnTextures = this.getPawnTextures(this.currentPawnSkin, this.currentSeasonalEdition);
    this.pawns.forEach((pawn) => {
      pawn.sprite.texture = this.pawnTextures[pawn.seat] ?? this.pawnTextures[0];
    });
    this.updateLandingPreview();
  }

  private buildBoard(): void {
    const g = new Graphics();
    const theme = this.boardTheme();
    if (this.currentBoardSize !== 4) {
      this.buildRadialBoard(g, theme, this.currentBoardSize);
      this.boardLayer.addChild(g);
      this.boardLayer.cacheAsTexture?.({ resolution: 1, antialias: false });
      this.boardLayerCached = true;
      return;
    }

    // Base jewel-parchment or obsidian/jade/sandstone carved slab
    g.roundRect(0, 0, BOARD_DESIGN, BOARD_DESIGN, 36).fill(theme.ivory);

    // Subtle procedural slab patina (marble veins on stone themes, starlight glints on Midnight Onyx)
    if (this.currentBoardTheme === 'midnight') {
      g.circle(BOARD_DESIGN / 2, BOARD_DESIGN / 2, BOARD_DESIGN * 0.44).fill({ color: 0x1e4b84, alpha: 0.12 });
      for (let i = 0; i < 28; i += 1) {
        const sx = 50 + ((i * 211) % (BOARD_DESIGN - 100));
        const sy = 50 + ((i * 389 + 70) % (BOARD_DESIGN - 100));
        g.circle(sx, sy, i % 3 === 0 ? 2.4 : 1.5).fill({
          color: i % 2 === 0 ? 0xffdf85 : 0x93c5fd,
          alpha: 0.24,
        });
      }
    } else {
      const veinColor =
        this.currentBoardTheme === 'jade'
          ? 0x0f5c41
          : this.currentBoardTheme === 'sandstone'
            ? 0xb4532a
            : 0xc29b61;
      for (let v = 0; v < 8; v += 1) {
        const startY = 120 + v * 185;
        g.beginPath()
          .moveTo(0, startY)
          .bezierCurveTo(
            BOARD_DESIGN * 0.34,
            startY - 68,
            BOARD_DESIGN * 0.66,
            startY + 72,
            BOARD_DESIGN,
            startY - 24
          )
          .stroke({ width: v % 2 === 0 ? 2.4 : 1.3, color: veinColor, alpha: 0.08 });
      }
    }

    // 72 playable cells: 52 outer-track cells + 4x5 home lanes.
    for (let abs = 0; abs < 52; abs += 1) {
      const cell = TRACK_COORDS[abs];
      const startSeat = Object.keys(START_TRACK_CELL).find(
        (key) => START_TRACK_CELL[Number(key)] === abs
      );
      if (startSeat !== undefined) {
        this.paintCell(g, cell, seatStyle(Number(startSeat)).start, true, false);
        this.paintChevron(g, cell, START_DIRECTION[Number(startSeat)]);
      } else if (safeCellsFor(4).has(abs) && (abs === 8 || abs === 21 || abs === 34 || abs === 47)) {
        this.paintSafeCell(g, cell);
      } else {
        this.paintCell(g, cell, null, false, abs % 2 === 0);
      }
    }

    for (let seat = 0; seat < 4; seat += 1) {
      HOME_LANE_COORDS[seat].forEach((cell) => {
        this.paintCell(g, cell, seatStyle(seat).lane, false, false);
        this.paintHomeLaneArrow(g, cell, seat);
      });
    }

    for (let seat = 0; seat < 4; seat += 1) this.paintYard(g, seat);

    this.paintCentre(g);
    g.roundRect(4, 4, BOARD_DESIGN - 8, BOARD_DESIGN - 8, 34).stroke({
      width: 4,
      color: this.currentSeasonalEdition === 'winter' ? 0xa9d8fc : 0xf4c24d,
      alpha: this.currentSeasonalEdition === 'winter' ? 0.56 : 0.34,
    });

    // Frosted outer perimeter rim, icy glints & billowing corner snow cushions strictly outside playable cells
    if (this.currentSeasonalEdition === 'winter') {
      g.roundRect(7, 7, BOARD_DESIGN - 14, BOARD_DESIGN - 14, 30).stroke({
        width: 4,
        color: 0xe6f4ff,
        alpha: 0.72,
      });
      g.roundRect(11, 11, BOARD_DESIGN - 22, BOARD_DESIGN - 22, 27).stroke({
        width: 1.5,
        color: 0x9ed0f5,
        alpha: 0.55,
      });
      const drawOuterSnowCorner = (ox: number, oy: number, sx: number, sy: number) => {
        g.beginPath()
          .moveTo(ox, oy + sy * 48)
          .bezierCurveTo(ox + sx * 10, oy + sy * 34, ox + sx * 24, oy + sy * 16, ox + sx * 48, oy)
          .lineTo(ox + sx * 18, oy)
          .quadraticCurveTo(ox + sx * 4, oy + sy * 4, ox, oy + sy * 18)
          .closePath()
          .fill({ color: 0xf7fbff, alpha: 0.95 });
        g.beginPath()
          .moveTo(ox + sx * 5, oy + sy * 36)
          .quadraticCurveTo(ox + sx * 14, oy + sy * 15, ox + sx * 36, oy + sy * 5)
          .stroke({ width: 3.2, color: 0x9acaf0, alpha: 0.9, cap: 'round' });
      };
      drawOuterSnowCorner(4, 4, 1, 1);
      drawOuterSnowCorner(BOARD_DESIGN - 4, 4, -1, 1);
      drawOuterSnowCorner(4, BOARD_DESIGN - 4, 1, -1);
      drawOuterSnowCorner(BOARD_DESIGN - 4, BOARD_DESIGN - 4, -1, -1);
    }

    this.boardLayer.addChild(g);
    this.boardLayer.cacheAsTexture?.({ resolution: 1, antialias: false });
    this.boardLayerCached = true;
  }

  private buildRadialBoard(g: Graphics, theme: BoardThemePalette, boardSize: 6 | 8): void {
    const polyPts = boardPolygon(boardSize).flatMap((p) => [p.x * 100, p.y * 100]);
    const pathLen = pathLengthFor(boardSize);
    const cellU = boardCellUnits(boardSize);
    const safeCells = safeCellsFor(boardSize);

    // Outer polygonal slab + subtle patina
    g.poly(polyPts).fill(theme.ivory);
    if (this.currentBoardTheme === 'midnight') {
      g.circle(BOARD_DESIGN / 2, BOARD_DESIGN / 2, BOARD_DESIGN * 0.42).fill({ color: 0x1e4b84, alpha: 0.14 });
      for (let i = 0; i < 24; i += 1) {
        const a = (i * Math.PI * 2) / 24 + 0.14;
        const r = 180 + ((i * 193) % 440);
        g.circle(BOARD_DESIGN / 2 + Math.cos(a) * r, BOARD_DESIGN / 2 + Math.sin(a) * r, i % 3 === 0 ? 2.4 : 1.6).fill({
          color: i % 2 === 0 ? 0xffdf85 : 0x93c5fd,
          alpha: 0.24,
        });
      }
    }

    // Track cells (78 for hex, 104 for oct)
    for (let abs = 0; abs < pathLen; abs += 1) {
      const quad = trackCellQuad(abs, boardSize);
      const center = trackPoint(abs, boardSize);
      const offset = abs % CELLS_PER_ARM;
      const seat = Math.floor(abs / CELLS_PER_ARM);
      if (offset === 0) {
        this.paintCellQuad(g, quad, seatStyle(seat).start, true, false);
        this.paintRotatedChevron(g, center.x * 100, center.y * 100, armInwardAngleRad(seat, boardSize), cellU);
      } else if (safeCells.has(abs) && offset === 8) {
        this.paintRotatedSafeCell(g, quad, center.x * 100, center.y * 100, trackCellAngle(abs, boardSize), cellU);
      } else {
        this.paintCellQuad(g, quad, null, false, abs % 2 === 0);
      }
    }

    // Home lanes (5 cells per arm)
    for (let seat = 0; seat < boardSize; seat += 1) {
      const style = seatStyle(seat);
      const inward = armInwardAngleRad(seat, boardSize);
      for (let step = 0; step < 5; step += 1) {
        const quad = homeLaneCellQuad(seat, step, boardSize);
        const center = homeLanePoint(seat, step + 1, boardSize);
        this.paintCellQuad(g, quad, style.lane, false, false);
        this.paintRotatedHomeArrow(g, center.x * 100, center.y * 100, inward, cellU);
      }
    }

    // Radial wedge yards + central polygon hub
    for (let seat = 0; seat < boardSize; seat += 1) {
      this.paintRadialYard(g, seat, boardSize);
    }
    this.paintRadialCentre(g, boardSize);

    // Outer slab rim + Winter ice frame
    const isWinter = this.currentSeasonalEdition === 'winter';
    g.poly(polyPts).stroke({
      width: 5,
      color: isWinter ? 0xa9d8fc : 0xf4c24d,
      alpha: isWinter ? 0.65 : 0.42,
      join: 'round',
    });
    if (isWinter) {
      const innerFrost = boardPolygon(boardSize).flatMap((p) => [
        750 + (p.x * 100 - 750) * 0.988,
        750 + (p.y * 100 - 750) * 0.988,
      ]);
      g.poly(innerFrost).stroke({ width: 3.5, color: 0xe6f4ff, alpha: 0.72, join: 'round' });
    }
  }

  private paintCellQuad(
    g: Graphics,
    quad: readonly UnitPoint[],
    ribbon: readonly [string, string, string] | null,
    isStart: boolean,
    isAlternate: boolean
  ): void {
    const theme = this.boardTheme();
    const pts = quad.flatMap((p) => [p.x * 100, p.y * 100]);
    const base = ribbon ? ribbon[1] : theme.ivory;
    g.poly(pts).fill(base);
    if (ribbon) {
      const cx = (pts[0] + pts[2] + pts[4] + pts[6]) / 4;
      const cy = (pts[1] + pts[3] + pts[5] + pts[7]) / 4;
      const inset = pts.map((v, idx) => {
        const c = idx % 2 === 0 ? cx : cy;
        return c + (v - c) * 0.88;
      });
      g.poly(inset).fill({ color: ribbon[0], alpha: isStart ? 0.56 : 0.42 });
    } else if (isAlternate) {
      const cx = (pts[0] + pts[2] + pts[4] + pts[6]) / 4;
      const cy = (pts[1] + pts[3] + pts[5] + pts[7]) / 4;
      const inset = pts.map((v, idx) => {
        const c = idx % 2 === 0 ? cx : cy;
        return c + (v - c) * 0.9;
      });
      g.poly(inset).fill({ color: theme.ivoryTop, alpha: 0.55 });
    }
    g.poly(pts).stroke({ width: 2, color: theme.seam, alpha: ribbon ? 0.68 : theme.seamAlpha, join: 'round' });
  }

  private paintRotatedSafeCell(
    g: Graphics,
    quad: readonly UnitPoint[],
    cx: number,
    cy: number,
    angleRad: number,
    cellU: number
  ): void {
    const theme = this.boardTheme();
    const pts = quad.flatMap((p) => [p.x * 100, p.y * 100]);
    g.poly(pts).fill(theme.safe).stroke({ width: 2, color: theme.seam, alpha: 0.6, join: 'round' });
    const isWinter = this.currentSeasonalEdition === 'winter';
    const compassStroke = isWinter ? 0x9ad0f8 : theme.safeStarStroke;
    const scale = cellU;
    g.circle(cx, cy, 38 * scale)
      .fill({ color: compassStroke, alpha: isWinter ? 0.16 : 0.12 })
      .stroke({ width: 2, color: compassStroke, alpha: isWinter ? 0.62 : 0.45 });
    const points: number[] = [];
    const outer = 28 * scale;
    const inner = 12 * scale;
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = (Math.PI / 5) * i - Math.PI / 2 + angleRad;
      points.push(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    }
    g.poly(points).fill(theme.safeStar).stroke({ width: 3.6 * scale, color: theme.safeStarStroke, join: 'round' });
    g.circle(cx, cy, 4.8 * scale).fill('#e04634').stroke({ width: 1.3, color: '#fff8dc' });
  }

  private paintRotatedChevron(
    g: Graphics,
    cx: number,
    cy: number,
    angleRad: number,
    cellU: number
  ): void {
    const theme = this.boardTheme();
    g.circle(cx, cy, 30 * cellU)
      .fill({ color: theme.chevronBg, alpha: 0.88 })
      .stroke({ width: 3.8 * cellU, color: theme.chevronStroke, alpha: 0.96 });
    const fx = Math.cos(angleRad);
    const fy = Math.sin(angleRad);
    const px = -fy;
    const py = fx;
    const a = 8 * cellU;
    const b = 11.5 * cellU;
    const tip = b + 2 * cellU;
    g.poly([
      cx - fx * a - px * b,
      cy - fy * a - py * b,
      cx + fx * tip,
      cy + fy * tip,
      cx - fx * a + px * b,
      cy - fy * a + py * b,
    ]).fill(theme.chevronFill);
  }

  private paintRotatedHomeArrow(
    g: Graphics,
    cx: number,
    cy: number,
    angleRad: number,
    cellU: number
  ): void {
    const fx = Math.cos(angleRad);
    const fy = Math.sin(angleRad);
    const px = -fy;
    const py = fx;
    const arm = 11 * cellU;
    const tip = 8.5 * cellU;
    const back = 6.5 * cellU;
    g.poly([
      cx - fx * back - px * arm,
      cy - fy * back - py * arm,
      cx + fx * tip,
      cy + fy * tip,
      cx - fx * back + px * arm,
      cy - fy * back + py * arm,
    ]).stroke({
      width: 3.2 * cellU,
      color: 0xfff6d6,
      alpha: 0.36,
      cap: 'round',
      join: 'round',
    });
  }

  private paintRadialYard(g: Graphics, seat: number, boardSize: 6 | 8): void {
    const style = seatStyle(seat);
    const poly = yardPolygon(seat, boardSize).map((p) => ({ x: p.x * 100, y: p.y * 100 }));
    const pts = poly.flatMap((p) => [p.x, p.y]);
    const center = yardCenter(seat, boardSize);
    const cx = center.x * 100;
    const cy = center.y * 100;

    g.poly(pts).fill(style.yard[1]);
    const innerPts = poly.flatMap((p) => [cx + (p.x - cx) * 0.92, cy + (p.y - cy) * 0.92]);
    g.poly(innerPts).fill({ color: style.yard[0], alpha: 0.24 });
    g.poly(pts).stroke({ width: 4, color: 0x0e2744, join: 'round' });
    g.poly(innerPts).stroke({ width: 1.8, color: 0xf7cf6c, alpha: 0.48, join: 'round' });

    // Soft pastel courtyard medallion sitting behind the 4 base sockets
    const platePts = poly.flatMap((p) => [cx + (p.x - cx) * 0.72, cy + (p.y - cy) * 0.72]);
    g.poly(platePts).fill(style.plate).stroke({ width: 3.5, color: '#fff8ea', join: 'round' });

    const radius = socketUnitsFor(boardSize) * 100 * 0.34;
    baseSocketsForSeat(seat, boardSize).forEach((socket) => {
      const sx = socket.x * 100;
      const sy = socket.y * 100;
      g.circle(sx, sy + 2, radius + 2.5).fill({ color: 0x0e2744, alpha: 0.16 });
      g.circle(sx, sy, radius).fill({ color: style.yard[2], alpha: 0.28 });
      g.circle(sx, sy, radius * 0.78).fill({ color: '#ffffff', alpha: 0.24 });
      g.circle(sx, sy, radius).stroke({ width: 3.6, color: style.socketRim, alpha: 0.74 });
    });

    if (this.currentSeasonalEdition === 'winter') {
      g.poly(innerPts).stroke({ width: 2.5, color: 0xdcf1ff, alpha: 0.5, join: 'round' });
    }
  }

  private paintRadialCentre(g: Graphics, boardSize: 6 | 8): void {
    const theme = this.boardTheme();
    const cx = BOARD_CENTER * 100;
    const cy = BOARD_CENTER * 100;
    const hull = centerPolygon(boardSize).flatMap((p) => [p.x * 100, p.y * 100]);
    g.poly(hull).fill(theme.ink);

    for (let seat = 0; seat < boardSize; seat += 1) {
      const style = seatStyle(seat);
      const tri = goalSectorPolygon(seat, boardSize).map((p) => ({ x: p.x * 100, y: p.y * 100 }));
      g.poly(tri.flatMap((p) => [p.x, p.y]))
        .fill(style.lane[1])
        .stroke({ width: 3, color: 0x0e2744, join: 'round' });
      g.poly([
        cx + (tri[0].x - cx) * 0.78,
        cy + (tri[0].y - cy) * 0.78,
        cx,
        cy,
        cx + (tri[1].x - cx) * 0.78,
        cy + (tri[1].y - cy) * 0.78,
      ]).fill({ color: style.lane[0], alpha: 0.34 });
    }

    const isWinter = this.currentSeasonalEdition === 'winter';
    centerPolygon(boardSize).forEach((v) => {
      g.beginPath()
        .moveTo(cx, cy)
        .lineTo(v.x * 100, v.y * 100)
        .stroke({
          width: isWinter ? 2.6 : 2.2,
          color: isWinter ? 0xcbe8ff : 0xf7cf6c,
          alpha: isWinter ? 0.82 : 0.65,
        });
    });
    g.poly(hull).stroke({ width: 4, color: isWinter ? 0x16426e : 0x0e2744, join: 'round' });

    // Central Mughal rosette medallion
    g.circle(cx, cy, 48).fill(isWinter ? '#143a66' : '#0e2744');
    g.circle(cx, cy, 44).fill(isWinter ? '#f2f9ff' : '#fff9ec').stroke({
      width: 2.8,
      color: isWinter ? 0x9cd2f8 : 0xf4c24d,
    });
    for (let i = 0; i < boardSize * 2; i += 1) {
      const angle = (i * Math.PI * 2) / (boardSize * 2);
      const px = cx + Math.cos(angle) * 23;
      const py = cy + Math.sin(angle) * 23;
      const petalColor = i % 2 === 0 ? '#e54834' : '#f7ba29';
      g.ellipse(px, py, 11.5, 7).fill(petalColor).stroke({ width: 1.5, color: 0x0e2744 });
    }
    g.circle(cx, cy, 13).fill('#188660').stroke({ width: 2.2, color: 0x0e2744 });
    g.circle(cx, cy, 6).fill('#ffd24c').stroke({ width: 1.2, color: 0xfff8de });
  }

  private paintCell(
    g: Graphics,
    cell: { col: number; row: number },
    ribbon: readonly [string, string, string] | null,
    isStart: boolean,
    isAlternate = false
  ): void {
    const theme = this.boardTheme();
    const x = cell.col * 100;
    const y = cell.row * 100;
    const base = ribbon ? ribbon[1] : theme.ivory;

    g.rect(x, y, 100, 100).fill(base);

    if (ribbon) {
      g.roundRect(x + 3, y + 3, 94, 54, 6).fill({ color: ribbon[0], alpha: isStart ? 0.62 : 0.48 });
      g.rect(x + 2, y + 76, 96, 22).fill({ color: ribbon[2], alpha: isStart ? 0.38 : 0.3 });
      g.roundRect(x + 3.5, y + 3.5, 93, 93, 5).stroke({ width: 1.5, color: 0xfff8e2, alpha: 0.24 });
    } else {
      g.roundRect(x + 3, y + 3, 94, 54, 6).fill({
        color: theme.ivoryTop,
        alpha: isAlternate ? 0.72 : 0.42,
      });
      g.rect(x + 2, y + 76, 96, 22).fill({
        color: theme.ivoryWarm,
        alpha: isAlternate ? 0.32 : 0.56,
      });
      g.roundRect(x + 4, y + 4, 92, 92, 5).stroke({
        width: 1.4,
        color: 0xffffff,
        alpha: this.currentBoardTheme === 'midnight' ? 0.08 : isAlternate ? 0.45 : 0.22,
      });
    }

    g.rect(x, y, 100, 100).stroke({ width: 2.2, color: theme.seam, alpha: ribbon ? 0.68 : theme.seamAlpha });
  }

  private paintHomeLaneArrow(
    g: Graphics,
    cell: { col: number; row: number },
    seat: number
  ): void {
    const cx = cell.col * 100 + 50;
    const cy = cell.row * 100 + 50;
    const arm = 12;
    const tip = 9;
    const back = 7;
    const dir = seat === 0 ? 'right' : seat === 1 ? 'down' : seat === 2 ? 'left' : 'up';
    const pts: Record<typeof dir, number[]> = {
      right: [cx - back, cy - arm, cx + tip, cy, cx - back, cy + arm],
      down: [cx - arm, cy - back, cx, cy + tip, cx + arm, cy - back],
      left: [cx + back, cy - arm, cx - tip, cy, cx + back, cy + arm],
      up: [cx - arm, cy + back, cx, cy - tip, cx + arm, cy + back],
    };
    g.poly(pts[dir]).stroke({
      width: 3.5,
      color: 0xfff6d6,
      alpha: 0.34,
      cap: 'round',
      join: 'round',
    });
  }

  private paintSafeCell(g: Graphics, cell: { col: number; row: number }): void {
    const theme = this.boardTheme();
    const x = cell.col * 100;
    const y = cell.row * 100;
    g.rect(x, y, 100, 100).fill(theme.safe);
    g.roundRect(x + 3, y + 3, 94, 94, 8).fill({ color: theme.safeCore, alpha: 0.84 });
    g.rect(x, y, 100, 100).stroke({ width: 2.2, color: theme.seam, alpha: 0.6 });

    const cx = x + 50;
    const cy = y + 50;
    const isWinter = this.currentSeasonalEdition === 'winter';
    const compassStroke = isWinter ? 0x9ad0f8 : theme.safeStarStroke;
    const rayStroke = isWinter ? 0xd8f1ff : theme.safeStar;

    // Sacred compass medallion frame (frosted glacier rim in Winter Edition)
    g.circle(cx, cy, 40).fill({ color: compassStroke, alpha: isWinter ? 0.16 : 0.12 }).stroke({
      width: 2.2,
      color: compassStroke,
      alpha: isWinter ? 0.62 : 0.45,
    });
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      g.beginPath()
        .moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28)
        .lineTo(cx + Math.cos(a) * 37, cy + Math.sin(a) * 37)
        .stroke({ width: 2.2, color: rayStroke, alpha: isWinter ? 0.72 : 0.6, cap: 'round' });
    }
    if (isWinter) {
      const tick = 10;
      const corners: Array<[number, number, number, number]> = [
        [x + 6, y + 6, 1, 1],
        [x + 94, y + 6, -1, 1],
        [x + 6, y + 94, 1, -1],
        [x + 94, y + 94, -1, -1],
      ];
      corners.forEach(([ox, oy, dx, dy]) => {
        g.beginPath()
          .moveTo(ox, oy + dy * tick)
          .lineTo(ox, oy)
          .lineTo(ox + dx * tick, oy)
          .stroke({ width: 2, color: 0xeaf7ff, alpha: 0.75, cap: 'round', join: 'round' });
      });
    }

    // Classic golden 5-point safe star with crisp contour & ruby core
    const points: number[] = [];
    const outer = 29;
    const inner = 12.5;
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      points.push(cx + Math.cos(angle) * radius, cy + 1 + Math.sin(angle) * radius);
    }
    g.poly(points).fill(theme.safeStar).stroke({ width: 4.2, color: theme.safeStarStroke, join: 'round' });
    g.circle(cx, cy + 1, 5.2).fill('#e04634').stroke({ width: 1.5, color: '#fff8dc' });
    g.circle(cx - 5, cy - 7, 3.2).fill({ color: '#ffffff', alpha: 0.65 });
  }

  private paintChevron(
    g: Graphics,
    cell: { col: number; row: number },
    direction: 'right' | 'down' | 'left' | 'up'
  ): void {
    const theme = this.boardTheme();
    const cx = cell.col * 100 + 50;
    const cy = cell.row * 100 + 50;
    g.circle(cx, cy, 34).fill({ color: 0x0e2744, alpha: 0.25 });
    g.circle(cx, cy, 31).fill({ color: theme.chevronBg, alpha: 0.88 }).stroke({
      width: 4.5,
      color: theme.chevronStroke,
      alpha: 0.96,
    });

    const a = 8.5;
    const b = 12;
    const shape: Record<typeof direction, number[]> = {
      right: [cx - a, cy - b, cx + b + 2, cy, cx - a, cy + b],
      down: [cx - b, cy - a, cx, cy + b + 2, cx + b, cy - a],
      left: [cx + a, cy - b, cx - b - 2, cy, cx + a, cy + b],
      up: [cx - b, cy + a, cx, cy - b - 2, cx + b, cy + a],
    };
    g.poly(shape[direction]).fill(theme.chevronFill);
  }

  private paintYard(g: Graphics, seat: number): void {
    const style = seatStyle(seat);
    const rect = YARD_RECTS[seat];
    const x = rect.x * 100;
    const y = rect.y * 100;
    const size = rect.w * 100;
    const cx = x + size / 2;
    const cy = y + size / 2;

    // Enamel quadrant base with crisp dark navy border
    g.roundRect(x, y, size, size, 28).fill(style.yard[1]);
    g.roundRect(x + 8, y + 8, size - 16, size - 16, 22).fill({ color: style.yard[0], alpha: 0.24 });
    g.roundRect(x, y, size, size, 28).stroke({ width: 4.5, color: 0x0e2744 });
    g.roundRect(x + 12, y + 12, size - 24, size - 24, 18).stroke({
      width: 2,
      color: 0xf7cf6c,
      alpha: 0.45,
    });

    // Corner gold/cream Mughal leaf flourishes tucked into the 4 corners of the yard
    const drawCornerLeaf = (ox: number, oy: number, dx: number, dy: number) => {
      g.beginPath()
        .moveTo(ox, oy)
        .quadraticCurveTo(ox + dx * 48, oy + dy * 6, ox + dx * 56, oy + dy * 56)
        .quadraticCurveTo(ox + dx * 6, oy + dy * 48, ox, oy)
        .closePath()
        .fill({ color: '#f7b928', alpha: 0.88 })
        .stroke({ width: 1.5, color: 0x0e2744, alpha: 0.55 });
      g.beginPath()
        .moveTo(ox + dx * 8, oy + dy * 18)
        .quadraticCurveTo(ox + dx * 28, oy + dy * 16, ox + dx * 44, oy + dy * 44)
        .stroke({ width: 2, color: '#fff8ea', alpha: 0.7 });
    };
    drawCornerLeaf(x + 22, y + 22, 1, 1);
    drawCornerLeaf(x + size - 22, y + 22, -1, 1);
    drawCornerLeaf(x + 22, y + size - 22, 1, -1);
    drawCornerLeaf(x + size - 22, y + size - 22, -1, -1);

    // Scalloped Mughal arch-flower center plate matching the reference mockups cleanly
    const petalOuter = size * 0.455;
    const petalShoulder = size * 0.435;
    const cuspInner = size * 0.365;
    g.beginPath();
    g.moveTo(cx + cuspInner, cy);
    for (let i = 0; i < 4; i += 1) {
      const a0 = (i * Math.PI) / 2;
      const aNext = ((i + 1) * Math.PI) / 2;
      const aMid = a0 + Math.PI / 4;
      const aLeft = a0 + Math.PI / 8;
      const aRight = aNext - Math.PI / 8;
      g.bezierCurveTo(
        cx + Math.cos(aLeft) * petalShoulder,
        cy + Math.sin(aLeft) * petalShoulder,
        cx + Math.cos(aMid) * petalOuter,
        cy + Math.sin(aMid) * petalOuter,
        cx + Math.cos(aRight) * petalShoulder,
        cy + Math.sin(aRight) * petalShoulder
      );
      g.quadraticCurveTo(
        cx + Math.cos(aRight + 0.08) * (cuspInner * 1.05),
        cy + Math.sin(aRight + 0.08) * (cuspInner * 1.05),
        cx + Math.cos(aNext) * cuspInner,
        cy + Math.sin(aNext) * cuspInner
      );
    }
    g.closePath();
    g.fill(style.plate).stroke({ width: 5, color: '#fff8ea' });
    // Ornamental pearl studs framing the scalloped courtyard plate
    for (let i = 0; i < 16; i += 1) {
      const a = (i * Math.PI) / 8;
      const r = size * (i % 2 === 0 ? 0.39 : 0.435);
      g.circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.4).fill({
        color: i % 2 === 0 ? 0xffd54f : 0xfff8ea,
        alpha: 0.62,
      });
    }

    // 3D-recessed velvet pawn wells beneath waiting yard pawns
    const radius = (SOCKET_UNITS * 100) * 0.28;
    BASE_SOCKETS[seat].forEach((socket) => {
      const sx = socket.x * 100;
      const sy = socket.y * 100;
      g.circle(sx, sy + 2.5, radius + 3).fill({ color: 0x0e2744, alpha: 0.16 });
      g.circle(sx, sy, radius).fill({ color: style.yard[2], alpha: 0.28 });
      g.circle(sx, sy, radius * 0.78).fill({ color: '#ffffff', alpha: 0.24 });
      g.circle(sx, sy, radius).stroke({ width: 4.5, color: style.socketRim, alpha: 0.72 });
      g.beginPath()
        .arc(sx, sy, radius - 3, Math.PI * 1.12, Math.PI * 1.88)
        .stroke({
          width: 2.5,
          color: 0x000000,
          alpha: 0.24,
          cap: 'round',
        });
    });

    // Rich Winter Edition yard frost drifts, icy plate rim & corner crystal snowflakes (keeping sockets/leaves clear)
    if (this.currentSeasonalEdition === 'winter') {
      const isTopYard = rect.y === 0;
      const isLeftYard = rect.x === 0;

      // Subtle cool icy frost bevel highlight along outer yard perimeter
      g.roundRect(x + 6, y + 6, size - 12, size - 12, 28).stroke({
        width: 3,
        color: 0xdcf1ff,
        alpha: 0.46,
      });

      // Frothy billowy snow drifts along ALL 4 corners flanking nameplate & outer borders
      const drawYardSnowBank = (ox: number, oy: number, dx: number, dy: number, wide: boolean) => {
        const reachX = wide ? 172 : 128;
        const reachY = 58;
        g.beginPath()
          .moveTo(ox, oy + dy * reachY)
          .bezierCurveTo(
            ox + dx * 18,
            oy + dy * 42,
            ox + dx * 32,
            oy + dy * 18,
            ox + dx * reachX,
            oy
          )
          .lineTo(ox + dx * 24, oy)
          .quadraticCurveTo(ox + dx * 5, oy + dy * 5, ox, oy + dy * 24)
          .closePath()
          .fill({ color: 0xf5fbff, alpha: 0.93 });

        // Fluffy intermediate snow wave contour with glacial blue shading
        g.beginPath()
          .moveTo(ox + dx * 14, oy + dy * (reachY - 12))
          .quadraticCurveTo(ox + dx * 36, oy + dy * 30, ox + dx * 72, oy + dy * 20)
          .quadraticCurveTo(ox + dx * 106, oy + dy * 12, ox + dx * (reachX - 24), oy + dy * 6)
          .stroke({ width: 3.4, color: 0xa2cef2, alpha: 0.85, cap: 'round' });
      };

      drawYardSnowBank(x + 2, y + 2, 1, 1, isTopYard);
      drawYardSnowBank(x + size - 2, y + 2, -1, 1, isTopYard);
      drawYardSnowBank(x + 2, y + size - 2, 1, -1, !isTopYard);
      drawYardSnowBank(x + size - 2, y + size - 2, -1, -1, !isTopYard);

      // Gentle frost sheen tracing inner scalloped court plate edge + crystal diamond glints
      g.beginPath();
      g.moveTo(cx + cuspInner, cy);
      for (let i = 0; i < 4; i += 1) {
        const a0 = (i * Math.PI) / 2;
        const aNext = ((i + 1) * Math.PI) / 2;
        const aMid = a0 + Math.PI / 4;
        const aLeft = a0 + Math.PI / 8;
        const aRight = aNext - Math.PI / 8;
        g.bezierCurveTo(
          cx + Math.cos(aLeft) * petalShoulder,
          cy + Math.sin(aLeft) * petalShoulder,
          cx + Math.cos(aMid) * petalOuter,
          cy + Math.sin(aMid) * petalOuter,
          cx + Math.cos(aRight) * petalShoulder,
          cy + Math.sin(aRight) * petalShoulder
        );
        g.quadraticCurveTo(
          cx + Math.cos(aRight + 0.08) * (cuspInner * 1.05),
          cy + Math.sin(aRight + 0.08) * (cuspInner * 1.05),
          cx + Math.cos(aNext) * cuspInner,
          cy + Math.sin(aNext) * cuspInner
        );
      }
      g.closePath();
      g.stroke({ width: 4, color: 0xdff3ff, alpha: 0.56 });

      // Crisp 6-spoke crystal snowflake painted cleanly inside corner snow bank edge
      const flakeX = isLeftYard ? x + size - 118 : x + 118;
      const flakeY = isTopYard ? y + size - 24 : y + 24;
      const fr = 15;
      for (let k = 0; k < 3; k += 1) {
        const ang = (k * Math.PI) / 3;
        const fx = Math.cos(ang) * fr;
        const fy = Math.sin(ang) * fr;
        g.beginPath()
          .moveTo(flakeX - fx, flakeY - fy)
          .lineTo(flakeX + fx, flakeY + fy)
          .stroke({ width: 2.2, color: 0xffffff, alpha: 0.9, cap: 'round' });
      }
      g.circle(flakeX, flakeY, 3.2).fill({ color: 0xe6f5ff, alpha: 0.95 });

      // Delicate 4-point frost sparkles in open yard margins
      const drawSparkle = (sx: number, sy: number, r: number) => {
        g.beginPath()
          .moveTo(sx - r, sy)
          .lineTo(sx + r, sy)
          .moveTo(sx, sy - r)
          .lineTo(sx, sy + r)
          .stroke({ width: 2, color: 0xffffff, alpha: 0.84, cap: 'round' });
      };
      drawSparkle(isLeftYard ? x + 106 : x + size - 106, isTopYard ? y + size - 28 : y + 28, 7);
      drawSparkle(cx, isTopYard ? y + size - 22 : y + 22, 5.5);
    }
  }

  private paintCentre(g: Graphics): void {
    const theme = this.boardTheme();
    const x = CENTRE_RECT.x * 100;
    const y = CENTRE_RECT.y * 100;
    const size = CENTRE_RECT.w * 100;

    g.rect(x, y, size, size).fill(theme.ink);

    const cx = x + size / 2;
    const cy = y + size / 2;
    const triangles: Array<{ seat: number; points: number[] }> = [
      { seat: 0, points: [x, y, cx, cy, x, y + size] },
      { seat: 1, points: [x, y, cx, cy, x + size, y] },
      { seat: 2, points: [x + size, y, cx, cy, x + size, y + size] },
      { seat: 3, points: [x, y + size, cx, cy, x + size, y + size] },
    ];
    triangles.forEach(({ seat, points }) => {
      const style = seatStyle(seat);
      g.poly(points).fill(style.lane[1]).stroke({ width: 3.5, color: 0x0e2744 });
      // Stepped inner pyramid sheen inside each pavilion triangle
      const [ax, ay, , , bx, by] = points;
      g.poly([
        cx + (ax - cx) * 0.78,
        cy + (ay - cy) * 0.78,
        cx,
        cy,
        cx + (bx - cx) * 0.78,
        cy + (by - cy) * 0.78,
      ]).fill({ color: style.lane[0], alpha: 0.34 });
    });
    const isWinter = this.currentSeasonalEdition === 'winter';
    // Braided diagonal gold OR frosted silver-ice seams framing all four goal triangles
    g.beginPath()
      .moveTo(x, y)
      .lineTo(x + size, y + size)
      .moveTo(x + size, y)
      .lineTo(x, y + size)
      .stroke({
        width: isWinter ? 2.8 : 2.4,
        color: isWinter ? 0xcbe8ff : 0xf7cf6c,
        alpha: isWinter ? 0.82 : 0.65,
      });
    g.rect(x, y, size, size).stroke({ width: 4, color: isWinter ? 0x16426e : 0x0e2744 });
    if (isWinter) {
      g.rect(x + 4, y + 4, size - 8, size - 8).stroke({ width: 1.8, color: 0xdff3ff, alpha: 0.45 });
    }

    // 16-petal Imperial Floral Rosette Medallion at the center of the board
    g.circle(cx, cy, 52).fill(isWinter ? '#143a66' : '#0e2744');
    g.circle(cx, cy, 48).fill(isWinter ? '#f2f9ff' : '#fff9ec').stroke({
      width: 3,
      color: isWinter ? 0x9cd2f8 : 0xf4c24d,
    });
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4 + Math.PI / 8;
      const px = cx + Math.cos(angle) * 29;
      const py = cy + Math.sin(angle) * 29;
      g.ellipse(px, py, 10, 6).fill('#188660').stroke({ width: 1.5, color: 0x0e2744 });
    }
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4;
      const px = cx + Math.cos(angle) * 22;
      const py = cy + Math.sin(angle) * 22;
      const petalColor = i % 2 === 0 ? '#e54834' : '#f7ba29';
      g.ellipse(px, py, 13.5, 8.5).fill(petalColor).stroke({ width: 1.8, color: 0x0e2744 });
    }
    g.circle(cx, cy, 14.5).fill('#188660').stroke({ width: 2.5, color: 0x0e2744 });
    g.circle(cx, cy, 6.5).fill('#ffd24c').stroke({ width: 1.2, color: 0xfff8de });
  }

  /* ------------------------------------------------------------------ */
  /* Dynamic layers                                                      */
  /* ------------------------------------------------------------------ */

  private buildOverlays(): void {
    this.badges = [];
    for (let seat = 0; seat < 8; seat += 1) {
      const container = new Container();
      const bg = new Graphics();
      const label = new Text({
        text: '',
        style: {
          fontFamily: 'Cabinet Grotesk, system-ui, sans-serif',
          fontSize: 24,
          fontWeight: '700',
          fill: '#ffffff',
          letterSpacing: 1.0,
        },
      });
      label.resolution = 3;
      container.addChild(bg, label);
      container.visible = seat < this.currentBoardSize;
      this.overlayLayer.addChild(container);
      this.badges.push({ container, bg, label, seat });
    }

    this.inactiveVeils = [];
    for (let seat = 0; seat < 8; seat += 1) {
      const veil = new Graphics();
      veil.visible = false;
      veil.eventMode = 'none';
      this.overlayLayer.addChild(veil);
      this.inactiveVeils.push(veil);
    }
    this.paintInactiveVeils();

    this.centerProgressGraphic = new Graphics();
    this.centerProgressGraphic.eventMode = 'none';
    this.overlayLayer.addChild(this.centerProgressGraphic);

    this.tacticalOverlayGraphic = new Graphics();
    this.tacticalOverlayGraphic.eventMode = 'none';
    this.overlayLayer.addChild(this.tacticalOverlayGraphic);

    this.trailGraphic = new Graphics();
    this.trailGraphic.visible = false;
    this.trailGraphic.eventMode = 'none';
    this.overlayLayer.addChild(this.trailGraphic);

    this.activeYardRings = [];
    for (let seat = 0; seat < 8; seat += 1) {
      const ring = new Graphics();
      ring.visible = false;
      ring.eventMode = 'none';
      this.overlayLayer.addChild(ring);
      this.activeYardRings.push(ring);
    }
    this.paintActiveYardRings();

    this.deployGlows = [];
    this.deployGlowScale = [];
    for (let seat = 0; seat < 8; seat += 1) {
      for (let tok = 0; tok < 4; tok += 1) {
        const glow = new Sprite(this.glowTexture!);
        glow.anchor.set(0.5);
        glow.width = SOCKET_UNITS * 100 * 1.45;
        glow.height = SOCKET_UNITS * 100 * 1.45;
        this.deployGlowScale.push(glow.scale.x);
        glow.tint = 0xffc83d;
        glow.visible = false;
        glow.eventMode = 'none';
        this.overlayLayer.addChild(glow);
        this.deployGlows.push(glow);
      }
    }
    this.syncDeployGlowPositions();

    this.previewGraphic = new Graphics();
    this.previewGraphic.visible = false;
    this.previewGraphic.eventMode = 'none';
    this.overlayLayer.addChild(this.previewGraphic);

    this.previewTargetRing = new Graphics();
    this.previewTargetRing.visible = false;
    this.previewTargetRing.eventMode = 'none';
    this.overlayLayer.addChild(this.previewTargetRing);

    this.previewGhostSprite = new Sprite(this.pawnTextures[0]);
    this.previewGhostSprite.anchor.set(0.5);
    this.previewGhostSprite.visible = false;
    this.previewGhostSprite.eventMode = 'none';
    this.overlayLayer.addChild(this.previewGhostSprite);

    this.centreOrbitGraphic = new Graphics();
    this.centreOrbitGraphic.position.set(BOARD_DESIGN / 2, BOARD_DESIGN / 2);
    this.centreOrbitGraphic.eventMode = 'none';
    this.centreOrbitGraphic.alpha = 0.62;
    this.paintCentreOrbit();
    this.overlayLayer.addChild(this.centreOrbitGraphic);

    this.stackBadges = [];
    for (let i = 0; i < 24; i += 1) {
      const container = new Container();
      const bg = new Graphics();
      const label = new Text({
        text: '',
        style: {
          fontFamily: 'Cabinet Grotesk, system-ui, sans-serif',
          fontSize: 18,
          fontWeight: '700',
          fill: '#ffe596',
        },
      });
      label.resolution = 3;
      container.addChild(bg, label);
      container.zIndex = 9500;
      container.visible = false;
      container.eventMode = 'none';
      this.pawnLayer.addChild(container);
      this.stackBadges.push({ container, bg, label });
    }
  }

  private paintInactiveVeils(): void {
    const theme = this.boardTheme();
    const boardSize = this.currentBoardSize;
    this.inactiveVeils.forEach((veil, seat) => {
      veil.clear();
      if (seat >= boardSize) return;
      if (boardSize === 4) {
        const rect = YARD_RECTS[seat];
        const vx = rect.x * 100;
        const vy = rect.y * 100;
        const vs = rect.w * 100;
        veil.roundRect(vx, vy, vs, vs, 28).fill(theme.vacantOuter).stroke({ width: 4.5, color: 0x0e2744 });
        const pad = vs * 0.085;
        veil.roundRect(vx + pad, vy + pad, vs - pad * 2, vs - pad * 2, 42).fill(theme.vacantInner);
        veil.roundRect(vx + pad, vy + pad, vs - pad * 2, vs - pad * 2, 42).stroke({
          width: 4,
          color: theme.vacantRing,
          alpha: 0.55,
        });
        const radius = SOCKET_UNITS * 100 * 0.27;
        BASE_SOCKETS[seat].forEach((socket) => {
          const sx = socket.x * 100;
          const sy = socket.y * 100;
          veil.circle(sx, sy, radius).fill(this.currentBoardTheme === 'midnight' ? '#25334a' : '#ddd0bb');
          veil.circle(sx, sy, radius).stroke({ width: 4, color: theme.vacantRing, alpha: 0.72 });
        });
        return;
      }

      const poly = yardPolygon(seat, boardSize).map((p) => ({ x: p.x * 100, y: p.y * 100 }));
      const center = yardCenter(seat, boardSize);
      const cx = center.x * 100;
      const cy = center.y * 100;
      const pts = poly.flatMap((p) => [p.x, p.y]);
      const innerPts = poly.flatMap((p) => [cx + (p.x - cx) * 0.76, cy + (p.y - cy) * 0.76]);
      veil.poly(pts).fill(theme.vacantOuter).stroke({ width: 4, color: 0x0e2744, join: 'round' });
      veil.poly(innerPts).fill(theme.vacantInner).stroke({ width: 3.5, color: theme.vacantRing, alpha: 0.55, join: 'round' });
      const radius = socketUnitsFor(boardSize) * 100 * 0.34;
      baseSocketsForSeat(seat, boardSize).forEach((socket) => {
        const sx = socket.x * 100;
        const sy = socket.y * 100;
        veil.circle(sx, sy, radius).fill(this.currentBoardTheme === 'midnight' ? '#25334a' : '#ddd0bb');
        veil.circle(sx, sy, radius).stroke({ width: 3.5, color: theme.vacantRing, alpha: 0.72 });
      });
    });
  }

  private paintActiveYardRings(): void {
    const boardSize = this.currentBoardSize;
    this.activeYardRings.forEach((ring, seat) => {
      ring.clear();
      if (seat >= boardSize) return;
      const style = seatStyle(seat);
      if (boardSize === 4) {
        const rect = YARD_RECTS[seat];
        const rx = rect.x * 100 + 7;
        const ry = rect.y * 100 + 7;
        const rs = rect.w * 100 - 14;
        ring.roundRect(rx, ry, rs, rs, 50).stroke({ width: 7, color: style.glow, alpha: 0.42 });
        ring.roundRect(rx + 4, ry + 4, rs - 8, rs - 8, 46).stroke({ width: 3.5, color: 0xffd54f, alpha: 0.85 });
        const tick = 22;
        const corners: Array<[number, number, number, number]> = [
          [rx + 18, ry + 18, 1, 1],
          [rx + rs - 18, ry + 18, -1, 1],
          [rx + 18, ry + rs - 18, 1, -1],
          [rx + rs - 18, ry + rs - 18, -1, -1],
        ];
        corners.forEach(([cx, cy, dx, dy]) => {
          ring
            .moveTo(cx, cy + dy * tick)
            .lineTo(cx, cy)
            .lineTo(cx + dx * tick, cy)
            .stroke({ width: 3.5, color: 0xfff3c4, alpha: 0.9, cap: 'round', join: 'round' });
        });
        return;
      }

      const poly = yardPolygon(seat, boardSize).map((p) => ({ x: p.x * 100, y: p.y * 100 }));
      const pts = poly.flatMap((p) => [p.x, p.y]);
      ring.poly(pts).stroke({ width: 6, color: style.glow, alpha: 0.45, join: 'round' });
      ring.poly(pts).stroke({ width: 3, color: 0xffd54f, alpha: 0.88, join: 'round' });
    });
  }

  private syncDeployGlowPositions(): void {
    const boardSize = this.currentBoardSize;
    const glowSize = socketUnitsFor(boardSize) * 100 * 1.45;
    for (let seat = 0; seat < 8; seat += 1) {
      const sockets = seat < boardSize ? baseSocketsForSeat(seat, boardSize) : baseSocketsForSeat(0, 4);
      for (let tok = 0; tok < 4; tok += 1) {
        const idx = seat * 4 + tok;
        const glow = this.deployGlows[idx];
        const socket = sockets[tok];
        if (!glow || !socket) continue;
        glow.width = glowSize;
        glow.height = glowSize;
        this.deployGlowScale[idx] = glow.scale.x;
        glow.position.set(socket.x * 100, socket.y * 100);
        if (seat >= boardSize) glow.visible = false;
      }
    }
  }

  private buildPawns(): void {
    this.pawns = [];
    for (let seat = 0; seat < 8; seat += 1) {
      for (let token = 0; token < 4; token += 1) {
        const texture = this.pawnTextures[seat] ?? this.pawnTextures[0];
        const sprite = new Sprite(texture);
        sprite.anchor.set(0.5);
        sprite.eventMode = 'none';
        sprite.hitArea = new Rectangle(-texture.width / 2, -texture.height / 2, texture.width, texture.height);

        const glow = new Sprite(this.glowTexture!);
        glow.anchor.set(0.5);
        glow.tint = 0xffc83d;
        glow.visible = false;
        glow.eventMode = 'none';

        const shadow = new Sprite(this.shadowTexture!);
        shadow.anchor.set(0.5);
        shadow.eventMode = 'none';
        shadow.visible = false;

        const view: PawnView = {
          seat,
          token,
          sprite,
          glow,
          shadow,
          restX: 0,
          restY: 0,
          baseScaleX: 1,
          baseScaleY: 1,
          shadowScaleX: 1,
          shadowScaleY: 1,
          kind: 'track',
          legal: false,
          threatened: false,
          selected: false,
          hover: false,
          hoverBlend: 0,
          flying: false,
          visible: true,
        };

        sprite.on('pointerdown', (e) => {
          this.pointerPress = {
            x: e.global.x,
            y: e.global.y,
            seat: view.seat,
            token: view.token,
          };
        });
        sprite.on('pointertap', () => {
          this.pointerPress = null;
          this.activatePawn(view);
        });
        sprite.on('pointerupoutside', (e) => {
          const press = this.pointerPress;
          this.pointerPress = null;
          if (!press || press.seat !== view.seat || press.token !== view.token) return;
          if (Math.hypot(e.global.x - press.x, e.global.y - press.y) <= 18) {
            this.activatePawn(view);
          }
        });
        sprite.on('pointercancel', () => {
          this.pointerPress = null;
        });
        sprite.on('pointerover', () => {
          view.hover = true;
          this.updateLandingPreview();
          this.ensureTicker();
        });
        sprite.on('pointerout', () => {
          view.hover = false;
          this.updateLandingPreview();
          this.ensureTicker();
        });

        this.pawnLayer.addChild(shadow, glow, sprite);
        this.pawns.push(view);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* State -> visuals                                                    */
  /* ------------------------------------------------------------------ */

  private canAct(): boolean {
    const state = this.state;
    return (
      !!state &&
      !state.isMoving &&
      !this.flight &&
      state.localSeat >= 0 &&
      state.localSeat === state.currentPlayer &&
      state.legal.length > 0
    );
  }

  private selectableTokens(): number[] {
    return this.canAct() ? this.state!.legal.slice() : [];
  }

  private effectiveTargetSeat(state: BoardSceneState): number {
    return state.actionSeat !== undefined && state.actionSeat >= 0 ? state.actionSeat : state.localSeat;
  }

  private syncPawnPointerBox(pawn: PawnView): void {
    const tex = pawn.sprite.texture;
    const isTouchOrCompact =
      typeof window !== 'undefined' &&
      (Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) ||
        (this.lastBoardPx > 0 && this.lastBoardPx < 420));
    const legalPad = isTouchOrCompact ? 0.94 : 0.72;
    const pad =
      pawn.legal && (pawn.kind === 'track' || pawn.kind === 'base' || (isTouchOrCompact && pawn.kind === 'cluster'))
        ? legalPad
        : 0.52;
    pawn.sprite.hitArea = new Rectangle(-tex.width * pad, -tex.height * pad, tex.width * pad * 2, tex.height * pad * 2);
    pawn.sprite.zIndex = Math.round(pawn.restY * 10) + pawn.token + (pawn.legal ? 500 : 0);
  }

  private computeThreatened(): Set<string> {
    const threatened = new Set<string>();
    const state = this.state;
    if (!state || !state.showCaptureHints || state.localSeat < 0) return threatened;
    const targetSeat = this.effectiveTargetSeat(state);
    if (targetSeat < 0) return threatened;
    const boardSize = this.currentBoardSize;
    const pathLen = pathLengthFor(boardSize);
    const maxTrack = maxPathProgressFor(boardSize);
    const safeCells = safeCellsFor(boardSize);
    const rules = resolveGameRules(state.rules);
    const myTokens = state.tokens[targetSeat] || [];
    myTokens.forEach((pos, tokenIdx) => {
      if (pos.kind !== 'path') return;
      const myCell = absoluteCell(targetSeat as PlayerIndex, pos.progress, boardSize);
      if (safeCells.has(myCell)) return;
      if (rules.pairFortress) {
        let allies = 0;
        for (const p of state.players) {
          if (!isSameTeam(p.seat as PlayerIndex, targetSeat as PlayerIndex, rules)) continue;
          allies += (state.tokens[p.seat] || []).filter(
            (t) => t.kind === 'path' && absoluteCell(p.seat as PlayerIndex, t.progress, boardSize) === myCell
          ).length;
        }
        if (allies >= 2) return;
      }
      state.players.forEach((player) => {
        if (isSameTeam(player.seat as PlayerIndex, targetSeat as PlayerIndex, rules)) return;
        (state.tokens[player.seat] || []).forEach((opponent) => {
          if (opponent.kind !== 'path' || opponent.progress >= maxTrack) return;
          const opponentCell = absoluteCell(player.seat as PlayerIndex, opponent.progress, boardSize);
          let distance = (myCell - opponentCell + pathLen) % pathLen;
          if (distance === 0) distance = pathLen;
          if (distance >= 1 && distance <= 6 && opponent.progress + distance <= maxTrack) {
            threatened.add(`${targetSeat}-${tokenIdx}`);
          }
        });
      });
    });
    return threatened;
  }

  private pawnSizes(): PawnSizes {
    const source = this.state?.compactPawns ? COMPACT_PAWN_SIZES : FALLBACK_PAWN_SIZES;
    const scale = (BOARD_DESIGN / REFERENCE_BOARD_PX) * boardCellUnits(this.currentBoardSize);
    const baseScale =
      this.currentBoardSize === 4
        ? scale
        : (BOARD_DESIGN / REFERENCE_BOARD_PX) * (this.currentBoardSize === 6 ? 0.68 : 0.56);
    return {
      track: source.track * scale,
      cluster: source.cluster * scale,
      base: source.base * baseScale,
      goal: source.goal * scale,
    };
  }

  private applyPawnState(): void {
    const state = this.state;
    if (!state) return;
    const boardSize = this.currentBoardSize;
    const activeSeats = new Set(state.players.map((player) => player.seat));
    const canAct = this.canAct();
    const selectable = this.selectableTokens();
    const targetSeat = this.effectiveTargetSeat(state);
    const isTeam = resolveGameRules(state.rules).mode === 'team';

    this.pawns.forEach((pawn) => {
      const token = state.tokens[pawn.seat]?.[pawn.token];
      const isActive = pawn.seat < boardSize && activeSeats.has(pawn.seat) && !!token;
      pawn.visible = isActive;
      pawn.legal =
        canAct &&
        pawn.seat === targetSeat &&
        selectable.includes(pawn.token);
      pawn.threatened = state.showCaptureHints && this.threatened.has(`${pawn.seat}-${pawn.token}`);
      pawn.selected = pawn.legal && this.keyboardIndex === pawn.token;
      pawn.sprite.visible = isActive || pawn.flying;
      pawn.shadow.visible = isActive || pawn.flying;
      pawn.sprite.eventMode = pawn.legal && !pawn.flying ? 'static' : 'none';
      pawn.sprite.cursor = pawn.legal ? 'pointer' : 'default';
      this.syncPawnPointerBox(pawn);
    });

    // Yard hints and labels.
    this.badges.forEach((badge) => {
      if (badge.seat >= boardSize) {
        badge.container.visible = false;
        return;
      }
      badge.container.visible = true;
      const player = state.players.find((p) => p.seat === badge.seat);
      const teamTag = player && isTeam ? (teamOf(player.seat as PlayerIndex) === 0 ? ' · A' : ' · B') : '';
      this.updateBadge(badge, player ? `${player.name}${teamTag}` : 'VACANT', !!player);
    });
    this.inactiveVeils.forEach((veil, seat) => {
      veil.visible = seat < boardSize && !activeSeats.has(seat);
    });
    this.activeYardRings.forEach((ring, seat) => {
      ring.visible = seat < boardSize && state.currentPlayer === seat && state.isMoving !== true;
      ring.alpha = 0.88;
    });

    this.updateCenterGoalProgress();
    this.updateTacticalOverlays();

    this.deployGlows.forEach((glow, index) => {
      const seat = Math.floor(index / 4);
      const token = index % 4;
      const pawn = this.pawns.find((p) => p.seat === seat && p.token === token);
      glow.visible = seat < boardSize && !!pawn?.legal && !state.isMoving;
    });

    this.updateLandingPreview();
    this.updateTicker();
  }

  private updateLandingPreview(): void {
    const state = this.state;
    const dice = state?.dice;
    const previewPawn =
      this.canAct() && typeof dice === 'number' && dice >= 1 && dice <= 6
        ? this.pawns.find((p) => p.legal && (p.hover || p.selected))
        : undefined;

    if (!state || !previewPawn || typeof dice !== 'number') {
      if (this.previewGraphic.visible) {
        this.previewGraphic.clear();
        this.previewGraphic.visible = false;
      }
      this.previewTargetRing.clear();
      this.previewTargetRing.visible = false;
      if (this.previewGhostSprite) this.previewGhostSprite.visible = false;
      return;
    }

    const cur = state.tokens[previewPawn.seat]?.[previewPawn.token];
    if (!cur) {
      this.previewGraphic.visible = false;
      this.previewTargetRing.visible = false;
      if (this.previewGhostSprite) this.previewGhostSprite.visible = false;
      return;
    }

    const engineState: GameState = {
      players: state.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        seat: p.seat as PlayerIndex,
      })),
      tokens: state.tokens.map((ts) => ts.map((t) => ({ ...t }))),
      currentPlayer: state.currentPlayer as PlayerIndex,
      dice,
      consecutiveSixes: 0,
      status: 'playing',
      winner: null,
      rankings: [],
      version: 0,
      rules: state.rules,
      capturedSeats: state.capturedSeats,
    };

    const outcome = previewMoveOutcome(
      engineState,
      state.currentPlayer as PlayerIndex,
      previewPawn.token,
      dice
    );
    const dest = outcome?.destination ?? previewTokenDestination(cur, dice, state.rules);
    if (!dest) {
      this.previewGraphic.visible = false;
      this.previewTargetRing.visible = false;
      if (this.previewGhostSprite) this.previewGhostSprite.visible = false;
      return;
    }

    const destBoardToken: BoardToken = {
      kind: dest.kind,
      progress: 'progress' in dest ? dest.progress : 0,
    };
    const boardSize = this.currentBoardSize;
    const pt = tokenPoint(destBoardToken, previewPawn.seat, previewPawn.token, boardSize);
    const tx = pt.x * 100;
    const ty = pt.y * 100;
    const sx = previewPawn.restX;
    const sy = previewPawn.restY;

    const isCapture = outcome?.isCapture ?? false;
    const isFortressBlocked = outcome?.capturedFortressBlocked ?? false;
    const isGoal = outcome?.isGoal ?? (dest.kind === 'home' && dest.progress >= 6);
    const isSafe = outcome?.isSafe ?? false;
    const isRisky = Boolean(outcome?.isThreatenedAfterMove && !isCapture && !isSafe);

    const g = this.previewGraphic;
    g.clear();

    // Actual curved track/lane path waypoints hugging board corners step-by-step
    const wayPts = tokenWaypoints(cur, destBoardToken, previewPawn.seat, previewPawn.token, boardSize).map((p) => ({
      x: p.x * 100,
      y: p.y * 100,
    }));
    const routePts = wayPts.length >= 2 ? [{ x: sx, y: sy }, ...wayPts.slice(1, -1), { x: tx, y: ty }] : [{ x: sx, y: sy }, { x: tx, y: ty }];
    const lineColor = isCapture ? 0xff4c61 : isFortressBlocked ? 0x38bdf8 : isRisky ? 0xf97316 : 0xffdf7a;
    if (routePts.length >= 2) {
      g.moveTo(routePts[0].x, routePts[0].y);
      for (let idx = 1; idx < routePts.length; idx += 1) {
        g.lineTo(routePts[idx].x, routePts[idx].y);
      }
      g.stroke({ width: 10, color: lineColor, alpha: 0.16, cap: 'round', join: 'round' });

      for (let seg = 0; seg < routePts.length - 1; seg += 1) {
        const ax = routePts[seg].x;
        const ay = routePts[seg].y;
        const bx = routePts[seg + 1].x;
        const by = routePts[seg + 1].y;
        const segDist = Math.hypot(bx - ax, by - ay);
        if (segDist > 12) {
          const steps = Math.max(2, Math.floor(segDist / 24));
          for (let i = 0; i < steps; i += 2) {
            const u0 = i / steps;
            const u1 = Math.min(1, (i + 0.62) / steps);
            g.moveTo(ax + (bx - ax) * u0, ay + (by - ay) * u0)
              .lineTo(ax + (bx - ax) * u1, ay + (by - ay) * u1)
              .stroke({ width: 4.5, color: lineColor, alpha: 0.78, cap: 'round' });
          }
        }
        if (seg > 0) {
          g.circle(ax, ay, 5.5).fill({ color: 0xfff8dc, alpha: 0.72 }).stroke({
            width: 1.8,
            color: lineColor,
            alpha: 0.85,
          });
        }
      }
    }

    const color = isCapture
      ? 0xff4356
      : isFortressBlocked
        ? 0x38bdf8
        : isGoal
          ? 0xffd76a
          : isSafe
            ? 0x2bd68b
            : isRisky
              ? 0xf97316
              : 0xffc83d;
    const previewSeatColor = seatStyle(previewPawn.seat).yard[1];
    g.circle(tx, ty, 38).fill({ color, alpha: isCapture ? 0.24 : 0.16 });
    g.circle(tx, ty, 38).stroke({ width: 5.5, color, alpha: 0.94 });
    // Translucent landing ghost silhouette for crisp spatial projection
    if (this.previewGhostSprite) {
      const ghostTex = this.pawnTextures[previewPawn.seat] ?? this.pawnTextures[0];
      const sizes = this.pawnSizes();
      const targetSize = (isGoal ? sizes.goal : sizes.track) * 0.92;
      const ghostHeight = targetSize / PAWN_TEXTURE_ASPECT;
      this.previewGhostSprite.texture = ghostTex;
      this.previewGhostScaleX = (ghostHeight * PAWN_TEXTURE_ASPECT) / Math.max(1, ghostTex.width);
      this.previewGhostScaleY = ghostHeight / Math.max(1, ghostTex.height);
      this.previewGhostSprite.scale.set(this.previewGhostScaleX, this.previewGhostScaleY);
      this.previewGhostBaseY = ty - 6;
      this.previewGhostSprite.position.set(tx, this.previewGhostBaseY);
      this.previewGhostSprite.alpha = isCapture ? 0.66 : 0.54;
      this.previewGhostSprite.visible = true;
    } else {
      g.circle(tx, ty, 19)
        .fill({ color: previewSeatColor, alpha: 0.42 })
        .stroke({ width: 2.5, color: 0xfff8e6, alpha: 0.85 });
      g.circle(tx, ty, 5.5).fill({ color: 0xffffff, alpha: 0.78 });
    }

    if (isCapture) {
      // Tactical crosshair ticks indicating guaranteed elimination target
      const rIn = 30;
      const rOut = 48;
      g.moveTo(tx - rOut, ty).lineTo(tx - rIn, ty)
        .moveTo(tx + rIn, ty).lineTo(tx + rOut, ty)
        .moveTo(tx, ty - rOut).lineTo(tx, ty - rIn)
        .moveTo(tx, ty + rIn).lineTo(tx, ty + rOut)
        .stroke({ width: 4.5, color: 0xffd6da, alpha: 0.96 });
    } else if (isFortressBlocked) {
      // Shield halo showing enemy Pair Fortress cannot be captured
      g.circle(tx, ty, 47).stroke({ width: 3.5, color: 0xbae6fd, alpha: 0.88 });
    } else if (isGoal) {
      g.circle(tx, ty, 48).stroke({ width: 3.5, color: 0xfff3b8, alpha: 0.82 });
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        g.moveTo(tx + Math.cos(a) * 32, ty + Math.sin(a) * 32)
          .lineTo(tx + Math.cos(a) * 44, ty + Math.sin(a) * 44)
          .stroke({ width: 2.8, color: 0xffefad, alpha: 0.86, cap: 'round' });
      }
    } else if (isSafe) {
      // Emerald sanctuary ring indicating protected star/home landing
      g.circle(tx, ty, 47).stroke({ width: 3, color: 0x86efac, alpha: 0.85 });
    } else if (isRisky) {
      // Subtle outer caution ring warning that an enemy is within 1-6 steps behind
      const segments = 8;
      for (let s = 0; s < segments; s++) {
        const a0 = (s / segments) * Math.PI * 2;
        const a1 = a0 + Math.PI / segments;
        g.arc(tx, ty, 47, a0, a1).stroke({ width: 3, color: 0xfdba74, alpha: 0.85 });
      }
    }

    g.visible = true;

    const ring = this.previewTargetRing;
    ring.clear();
    ring.position.set(tx, ty);
    const ringColor = isCapture
      ? 0xff4d64
      : isFortressBlocked
        ? 0x38bdf8
        : isGoal
          ? 0xffe066
          : isSafe
            ? 0x4ade80
            : this.currentSeasonalEdition === 'winter'
              ? 0x8ad8ff
              : 0xffd54f;
    ring.circle(0, 0, 44).stroke({ width: 3.2, color: ringColor, alpha: 0.72 });
    ring.circle(0, 0, 51).stroke({ width: 1.6, color: 0xffffff, alpha: 0.42 });
    ring.visible = true;
  }

  private updateBadge(
    badge: { container: Container; bg: Graphics; label: Text; seat: number },
    name: string,
    active: boolean
  ): void {
    const theme = this.boardTheme();
    const boardSize = this.currentBoardSize;
    const text = active ? name : 'VACANT';
    if (badge.label.text !== text) badge.label.text = text;
    const fontScale = boardSize === 4 ? 1 : boardSize === 6 ? 0.68 : 0.56;
    badge.label.style.fontSize = Math.round((active ? 27 : 22) * fontScale);
    badge.label.style.letterSpacing = active ? 0.3 : 1.0;
    badge.label.style.fill = active ? (this.currentBoardTheme === 'midnight' ? '#fff4d6' : theme.crownDark) : '#ffffff';

    const width = Math.min(boardSize === 4 ? 260 : 156, Math.max(boardSize === 4 ? 114 : 74, badge.label.width + 26 * fontScale));
    const height = Math.round((active ? 48 : 40) * fontScale);
    badge.bg.clear();
    if (active) {
      badge.bg
        .roundRect(0, 0, width, height, height / 2)
        .fill(theme.badge)
        .stroke({ width: 2.2, color: theme.badgeBorder, alpha: 0.94 });
    } else {
      badge.bg
        .roundRect(0, 0, width, height, height / 2)
        .fill(theme.vacantPill)
        .stroke({ width: 1.8, color: theme.vacantRing, alpha: 0.9 });
    }
    badge.label.position.set((width - badge.label.width) / 2, (height - badge.label.height) / 2 - 1);

    if (boardSize === 4) {
      const rect = YARD_RECTS[badge.seat];
      const x = rect.x * 100;
      const y = rect.y * 100;
      const size = rect.w * 100;
      const cx = x + (size - width) / 2;
      if (!active) {
        badge.container.position.set(cx, y + size - height - 12);
      } else if (badge.seat === 0 || badge.seat === 1) {
        badge.container.position.set(cx, y + 12);
      } else {
        badge.container.position.set(cx, y + size - height - 12);
      }
      return;
    }

    // Place pill along the outermost rim of the radial yard wedge clear of all 4 base pawns
    const poly = yardPolygon(badge.seat, boardSize);
    const outerMid = poly[2] ?? yardCenter(badge.seat, boardSize);
    const center = yardCenter(badge.seat, boardSize);
    const bx = (outerMid.x * 0.88 + center.x * 0.12) * 100;
    const by = (outerMid.y * 0.88 + center.y * 0.12) * 100;
    badge.container.position.set(bx - width / 2, by - height / 2);
  }

  /* ------------------------------------------------------------------ */
  /* Resting layout                                                      */
  /* ------------------------------------------------------------------ */

  private layoutResting(): void {
    const state = this.state;
    if (!state) return;
    const boardSize = this.currentBoardSize;
    const safeCells = safeCellsFor(boardSize);
    const sizes = this.pawnSizes();
    const activeSeats = new Set(state.players.map((player) => player.seat));
    const groups = new Map<string, PawnView[]>();

    this.pawns.forEach((pawn) => {
      if (pawn.flying || pawn.seat >= boardSize) return;
      const token = state.tokens[pawn.seat]?.[pawn.token];
      if (!token || !activeSeats.has(pawn.seat)) return;
      const key = occupancyKey(token, pawn.seat, pawn.token, boardSize);
      const list = groups.get(key);
      if (list) list.push(pawn);
      else groups.set(key, [pawn]);
    });

    this.stackBadges.forEach((badge) => {
      badge.container.visible = false;
    });
    let stackBadgeIdx = 0;

    groups.forEach((list, key) => {
      // Stable order so a stack never shuffles between state updates.
      list.sort((a, b) => a.seat - b.seat || a.token - b.token);
      const count = list.length;
      const packed = key.startsWith('lane-') || key.startsWith('goal-');
      list.forEach((pawn, index) => {
        const token = state.tokens[pawn.seat][pawn.token];
        const anchor = tokenPoint(token, pawn.seat, pawn.token, boardSize);
        const offset = stackOffset(index, count, packed, boardSize);
        const kind: PawnKind =
          count > 1
            ? token.kind === 'base'
              ? 'base'
              : key.startsWith('goal-')
                ? 'goal'
                : 'cluster'
            : token.kind === 'base'
              ? 'base'
              : token.kind === 'home' && token.progress >= 6
                ? 'goal'
                : 'track';

        this.placePawn(pawn, anchor.x + offset.x, anchor.y + offset.y, sizes[kind], kind);
      });

      if (count > 1 && !key.startsWith('base-') && stackBadgeIdx < this.stackBadges.length) {
        const lead = list[0];
        const leadToken = state.tokens[lead.seat][lead.token];
        const center = tokenPoint(leadToken, lead.seat, lead.token, boardSize);
        const badge = this.stackBadges[stackBadgeIdx];
        stackBadgeIdx += 1;
        const rules = resolveGameRules(state.rules);
        const isFortressCell =
          rules.pairFortress &&
          key.startsWith('track-') &&
          leadToken.kind === 'path' &&
          !safeCells.has(absoluteCell(lead.seat as PlayerIndex, leadToken.progress, boardSize)) &&
          list.some((a, i) => list.some((b, j) => i !== j && isSameTeam(a.seat as PlayerIndex, b.seat as PlayerIndex, rules)));
        const text = isFortressCell ? `🛡×${count}` : `×${count}`;
        if (badge.label.text !== text) badge.label.text = text;
        const pw = Math.max(30, badge.label.width + 13);
        const ph = 22;
        badge.bg.clear();
        badge.bg
          .roundRect(0, 0, pw, ph, ph / 2)
          .fill(isFortressCell ? 0x0b2a3c : 0x0c1e38)
          .stroke({ width: 2.2, color: isFortressCell ? 0x38bdf8 : 0xf4bf37, alpha: 0.98 });
        badge.label.position.set((pw - badge.label.width) / 2, (ph - badge.label.height) / 2 - 0.5);
        badge.container.position.set(center.x * 100 + 21, center.y * 100 - 42);
        badge.container.visible = true;
      }
    });
  }

  private placePawn(pawn: PawnView, x: number, y: number, size: number, kind: PawnKind): void {
    pawn.restX = x * 100;
    pawn.restY = y * 100;
    pawn.kind = kind;
    const height = size / PAWN_TEXTURE_ASPECT;
    const texture = pawn.sprite.texture;
    pawn.baseScaleX = (height * PAWN_TEXTURE_ASPECT) / texture.width;
    pawn.baseScaleY = height / texture.height;
    const width = size;

    pawn.sprite.position.set(pawn.restX, pawn.restY);
    pawn.sprite.scale.set(pawn.baseScaleX, pawn.baseScaleY);
    this.syncPawnPointerBox(pawn);

    const shadowTex = pawn.shadow.texture;
    pawn.shadowScaleX = (width * 0.92) / Math.max(1, shadowTex.width);
    pawn.shadowScaleY = (width * 0.65) / Math.max(1, shadowTex.height);
    pawn.shadow.position.set(pawn.restX, pawn.restY + width * 0.34);
    pawn.shadow.scale.set(pawn.shadowScaleX, pawn.shadowScaleY);
    pawn.shadow.alpha = 1;
    pawn.shadow.zIndex = Math.round(pawn.restY * 10) - 2;
    pawn.shadow.visible = pawn.sprite.visible;

    pawn.glow.width = width * 1.9;
    pawn.glow.height = width * 1.9;
    pawn.glow.position.set(pawn.restX, pawn.restY);
    pawn.glow.zIndex = pawn.sprite.zIndex - 1;
    pawn.glow.visible = !pawn.flying && (pawn.legal || pawn.threatened || pawn.selected);
  }

  /* ------------------------------------------------------------------ */
  /* Movement animation                                                  */
  /* ------------------------------------------------------------------ */

  private startFlight(changes: Change[], targetTokens: BoardToken[][], previousState?: BoardSceneState): void {
    const capturedChange = changes.find((c) => c.from.kind === 'path' && c.to.kind === 'base');
    const mover =
      changes.find((c) => c !== capturedChange && !(c.from.kind === 'path' && c.to.kind === 'base')) ??
      changes.find((c) => c.from.kind === 'base' || c.to.kind !== 'base');

    this.lastTokens = targetTokens;

    if (!mover) {
      this.layoutResting();
      return;
    }

    const view = this.pawns.find((p) => p.seat === mover.seat && p.token === mover.token);
    if (!view) {
      this.layoutResting();
      return;
    }

    const boardSize = this.currentBoardSize;
    const waypoints = tokenWaypoints(mover.from, mover.to, mover.seat, mover.token, boardSize);
    if (waypoints.length <= 1) {
      this.layoutResting();
      return;
    }

    const sizes = this.pawnSizes();
    const mode: Flight['mode'] =
      mover.from.kind === 'base'
        ? 'deploy'
        : mover.to.kind === 'home' && mover.to.progress >= 6
          ? 'goal'
          : mover.to.kind === 'home'
            ? 'home'
            : 'move';
    const rawSegmentCount = Math.max(1, waypoints.length - 1);
    // Keep normal single-turn hop cadence unchanged (170/210/240ms), while compressing
    // long queued catch-up flights (>12 hops) so multi-turn bursts stay snappy.
    const stepMs =
      rawSegmentCount > 12
        ? Math.max(48, Math.round(1400 / rawSegmentCount))
        : mode === 'deploy'
          ? 240
          : mode === 'goal'
            ? 210
            : 170;

    const designPoints = waypoints.map((p) => ({ x: p.x * 100, y: p.y * 100 }));
    const { lengths, total } = measurePath(designPoints);
    const segmentCount = rawSegmentCount;
    const targetSize = mode === 'goal' ? sizes.goal : sizes.track;

    const capture: CaptureFlight | null = (() => {
      if (!capturedChange) return null;
      const capturedView = this.pawns.find(
        (p) => p.seat === capturedChange.seat && p.token === capturedChange.token
      );
      if (!capturedView) return null;
      const points = captureWaypoints(
        capturedChange.from,
        capturedChange.seat,
        capturedChange.token,
        boardSize
      ).map((p) => ({ x: p.x * 100, y: p.y * 100 }));
      const measured = measurePath(points);
      const startAt = segmentCount * stepMs + 80 + 120;
      const duration = Math.max(240, (points.length - 1) * 28);
      capturedView.flying = true;
      capturedView.sprite.visible = true;
      capturedView.glow.visible = false;
      capturedView.sprite.zIndex = 9998 + capturedChange.token;
      capturedView.baseScaleX = targetSize / capturedView.sprite.texture.width;
      capturedView.baseScaleY = targetSize / capturedView.sprite.texture.height;
      capturedView.sprite.scale.set(capturedView.baseScaleX, capturedView.baseScaleY);
      capturedView.sprite.position.set(points[0].x, points[0].y);
      capturedView.sprite.rotation = 0;
      return {
        seat: capturedChange.seat,
        token: capturedChange.token,
        points,
        lengths: measured.lengths,
        total: measured.total,
        startAt,
        duration,
        spin: -Math.PI * 3,
      };
    })();

    view.flying = true;
    view.glow.visible = false;
    view.sprite.visible = true;
    view.sprite.zIndex = 10000;
    view.sprite.rotation = 0;
    view.baseScaleX = targetSize / view.sprite.texture.width;
    view.baseScaleY = targetSize / view.sprite.texture.height;

    const launchScale = mode === 'deploy' ? sizes.base / Math.max(1, targetSize) : 1;
    view.sprite.position.set(designPoints[0].x, designPoints[0].y);
    view.sprite.scale.set(view.baseScaleX * launchScale, view.baseScaleY * launchScale);

    const moveDuration = segmentCount * stepMs;
    const settleMs = 80;
    const captureEnd = capture ? capture.startAt + capture.duration + 60 : 0;

    if (!this.state?.reducedMotion && !prefersReducedMotion()) {
      const trailColor = seatStyle(mover.seat).glow;
      this.buildLastMoveTrail(designPoints, trailColor);
      this.lastMoveTrail = {
        points: designPoints,
        color: trailColor,
        ageMs: 0,
        durationMs: moveDuration + 1400,
      };
      if (mode === 'deploy' && designPoints.length > 0) {
        this.spawnRing(designPoints[0].x, designPoints[0].y, trailColor, 420, 1.55);
      }
    } else {
      this.lastMoveTrail = null;
      this.trailGraphic.clear();
      this.trailGraphic.visible = false;
    }

    const captureTag: CaptureTag | undefined = (() => {
      if (!capture || !capturedChange) return undefined;
      if (this.state?.lastCaptureTag === 'revenge' || this.state?.lastCaptureTag === 'bounty') {
        return this.state.lastCaptureTag;
      }
      if (previousState?.lastCapturedBy?.[mover.seat] === capturedChange.seat) {
        return 'revenge';
      }
      if (previousState?.tokens) {
        const totals = Array.from({ length: boardSize }, (_, s) =>
          seatTotalProgress(previousState.tokens[s] || [], boardSize)
        );
        const maxTotal = Math.max(...totals);
        const oppTokens = previousState.tokens[capturedChange.seat] || [];
        let oppMaxPath = -1;
        for (const t of oppTokens) {
          if (t.kind === 'path' && t.progress > oppMaxPath) oppMaxPath = t.progress;
        }
        if (
          totals[capturedChange.seat] > 0 &&
          totals[capturedChange.seat] === maxTotal &&
          capturedChange.from.progress === oppMaxPath
        ) {
          return 'bounty';
        }
      }
      return undefined;
    })();

    this.flight = {
      seat: mover.seat,
      token: mover.token,
      mode,
      points: designPoints,
      lengths,
      total,
      moveDuration,
      hop: mode === 'deploy' ? 200 : mode === 'goal' ? 50 : 72,
      launchScale,
      targetSize,
      elapsed: 0,
      landed: false,
      goalFx: mode === 'goal',
      capture,
      captureTag,
      finishAt: Math.max(moveDuration + settleMs + 40, captureEnd),
      lastSegment: 0,
      targetTokens,
    };

    this.keyboardIndex = -1;
    this.ensureTicker();
  }

  private advanceFlight(deltaMs: number): void {
    const flight = this.flight;
    if (!flight) return;
    const view = this.pawns.find((p) => p.seat === flight.seat && p.token === flight.token);
    if (!view) {
      this.finishFlight();
      return;
    }

    flight.elapsed += deltaMs;
    const t = flight.elapsed;

    if (t < flight.moveDuration) {
      const progress = Math.min(1, t / flight.moveDuration);
      const eased = mix(progress, soft(progress), 0.72);
      const sample = samplePath(flight.points, flight.lengths, flight.total, eased);
      const glide = smoothCornerPosition(flight.points, sample);
      const arc = Math.sin(Math.PI * sample.u);
      const squash = sample.u > 0.86 ? Math.sin(Math.PI * ((sample.u - 0.86) / 0.14)) : 0;
      const launchScale =
        flight.launchScale === 1 ? 1 : flight.launchScale + (1 - flight.launchScale) * eased;
      const pFrom = flight.points[sample.segment] ?? sample;
      const pTo = flight.points[Math.min(flight.points.length - 1, sample.segment + 1)] ?? sample;
      const segDx = pTo.x - pFrom.x;
      const leanDir = Math.abs(segDx) > 4 ? Math.sign(segDx) : 0;
      const targetRot = leanDir * 0.13 * arc;
      view.sprite.position.set(
        glide.x,
        glide.y - arc * flight.hop
      );
      view.sprite.rotation += (targetRot - view.sprite.rotation) * Math.min(1, deltaMs / 55);
      view.shadow.position.set(glide.x, glide.y + flight.targetSize * 0.34);
      const shadowFactor = Math.max(0.55, 1 - 0.38 * arc);
      view.shadow.scale.set(view.shadowScaleX * shadowFactor, view.shadowScaleY * shadowFactor);
      view.shadow.alpha = Math.max(0.18, 1 - 0.65 * arc);
      view.shadow.visible = true;
      view.sprite.scale.set(
        view.baseScaleX * (1 + 0.06 * squash + 0.02 * arc) * launchScale,
        view.baseScaleY * (1 - 0.08 * squash + 0.04 * arc) * launchScale
      );
      if (this.currentSeasonalEdition === 'winter' && t - (flight.lastWakeMs ?? -42) >= 42) {
        flight.lastWakeMs = t;
        this.spawnFrostWake(glide.x, glide.y - arc * flight.hop * 0.42);
      }
      if (sample.segment > flight.lastSegment) {
        flight.lastSegment = sample.segment;
        AudioEngine.playHop();
        if (flight.points.length <= 13) {
          const stepPt = flight.points[sample.segment];
          if (stepPt) {
            this.spawnStepRipple(stepPt.x, stepPt.y, seatStyle(flight.seat).glow);
            if (this.currentSeasonalEdition === 'winter') {
              this.spawnParticles(stepPt.x, stepPt.y, 0xbfe8ff, 3, 48);
            }
            this.spawnAfterimage(view, stepPt.x, stepPt.y);
          }
        }
      }
    } else if (!flight.landed) {
      flight.landed = true;
      const end = flight.points[flight.points.length - 1];
      view.sprite.position.set(end.x, end.y);
      view.sprite.rotation = 0;
      view.sprite.scale.set(view.baseScaleX, view.baseScaleY);
      view.shadow.position.set(end.x, end.y + flight.targetSize * 0.34);
      view.shadow.scale.set(view.shadowScaleX, view.shadowScaleY);
      view.shadow.alpha = 1;

      const isWinter = this.currentSeasonalEdition === 'winter';
      if (flight.capture) {
        AudioEngine.playStrike();
        const attackerGlow = seatStyle(flight.seat).glow;
        this.spawnRing(end.x, end.y, isWinter ? 0x9be0ff : attackerGlow, 680, 2.85);
        this.spawnRing(end.x, end.y, isWinter ? 0xe0f4ff : 0xff4356, 520, 2.1);
        this.spawnCaptureBurst(end.x, end.y);
        this.spawnScorchEmblem(end.x, end.y);
        this.spawnArenaFlash(end.x, end.y, isWinter ? 0xd4f1ff : 0xffdf80);
        this.spawnParticles(end.x, end.y, isWinter ? 0x9be0ff : 0xffd34e, isWinter ? 18 : 16, isWinter ? 195 : 175);
        const calloutText =
          flight.captureTag === 'revenge'
            ? 'REVENGE!'
            : flight.captureTag === 'bounty'
              ? 'LEADER BOUNTY!'
              : 'CAPTURED!';
        const calloutBg =
          flight.captureTag === 'revenge'
            ? 0xbe123c
            : flight.captureTag === 'bounty'
              ? isWinter
                ? 0x0369a1
                : 0xb45309
              : isWinter
                ? 0x0c4a6e
                : 0xdc2626;
        const calloutFg =
          flight.captureTag === 'bounty'
            ? isWinter
              ? 0xe0f2fe
              : 0xfef08a
            : isWinter
              ? 0xe0f2fe
              : 0xffffff;
        this.spawnCallout(end.x, end.y - 30, calloutText, calloutBg, calloutFg);
        if (!this.state?.reducedMotion && !prefersReducedMotion()) {
          this.recoilX.snap(2.4);
          this.recoilX.setVelocity(-92);
          this.recoilY.snap(3.6);
          this.recoilY.setVelocity(118);
          this.recoilX.setTarget(0);
          this.recoilY.setTarget(0);
        }
      } else if (flight.goalFx) {
        this.spawnRing(end.x, end.y, isWinter ? 0xa6e3ff : 0xffd76a, 800, 2.45);
        this.spawnRing(end.x, end.y, seatStyle(flight.seat).glow, 620, 1.8);
        this.spawnGoalLotusBurst(end.x, end.y, seatStyle(flight.seat).glow);
        this.spawnArenaFlash(end.x, end.y, isWinter ? 0xe0f4ff : 0xffe490);
        if (isWinter) this.spawnBoardRimFlash(0xc4ecff);
        this.spawnParticles(end.x, end.y, isWinter ? 0xb8e8ff : 0xffd76a, 16, 170);
        this.spawnCallout(end.x, end.y - 28, 'HOME +1', isWinter ? 0x164e63 : 0xf6b92b, isWinter ? 0xf0f9ff : 0x0e2744);
        const homeCount = (flight.targetTokens[flight.seat] || []).filter(
          (tok) => tok.kind === 'home' && tok.progress >= 6
        ).length;
        if (homeCount >= 4) {
          this.spawnRing(BOARD_DESIGN / 2, BOARD_DESIGN / 2, isWinter ? 0x9de1ff : 0xffd34e, 920, 2.8);
          this.spawnParticles(BOARD_DESIGN / 2, BOARD_DESIGN / 2, isWinter ? 0xc2ecff : 0xffd34e, 20, 210);
        }
      } else if (flight.mode === 'deploy') {
        this.spawnRing(end.x, end.y, isWinter ? 0x9fe0ff : seatStyle(flight.seat).glow, 520, 1.85);
        this.spawnParticles(end.x, end.y, isWinter ? 0xbbe9ff : seatStyle(flight.seat).glow, 10, 120);
      } else {
        const landedToken = flight.targetTokens[flight.seat]?.[flight.token];
        const safeCells = safeCellsFor(this.currentBoardSize);
        if (
          landedToken?.kind === 'path' &&
          safeCells.has(absoluteCell(flight.seat as PlayerIndex, landedToken.progress, this.currentBoardSize))
        ) {
          this.spawnParticles(end.x, end.y, isWinter ? 0xbef5ea : 0xffe485, 8, 95);
          this.spawnCallout(end.x, end.y - 26, 'SAFE ★', 0x15803d, 0xf0fdf4);
        }
      }
    } else {
      // D3Motion spring settle + capture recoil right after landing frame
      const settleAge = t - flight.moveDuration;
      if (settleAge >= 0 && settleAge < 120) {
        const u = settleAge / 120;
        const damped = 1 - spring(u);
        const impactBoost = flight.capture ? 0.13 : 0.08;
        view.sprite.scale.set(
          view.baseScaleX * (1 + impactBoost * damped),
          view.baseScaleY * (1 - impactBoost * damped)
        );
      } else {
        view.sprite.scale.set(view.baseScaleX, view.baseScaleY);
      }
    }

    if (flight.capture) {
      const capture = flight.capture;
      const capturedView = this.pawns.find(
        (p) => p.seat === capture.seat && p.token === capture.token
      );
      const ct = t - capture.startAt;
      if (capturedView && ct >= 0) {
        const progress = Math.min(1, ct / capture.duration);
        const eased = soft(progress);
        const sample = samplePath(capture.points, capture.lengths, capture.total, eased);
        const knockArc = Math.sin(Math.PI * progress) * 182;
        capturedView.sprite.position.set(sample.x, sample.y - knockArc);
        capturedView.shadow.position.set(sample.x, sample.y + flight.targetSize * 0.34);
        const capShadowFactor = Math.max(0.5, 1 - 0.45 * Math.sin(Math.PI * progress));
        capturedView.shadow.scale.set(
          capturedView.shadowScaleX * capShadowFactor,
          capturedView.shadowScaleY * capShadowFactor
        );
        capturedView.shadow.alpha = Math.max(0.15, 1 - 0.72 * Math.sin(Math.PI * progress));
        capturedView.sprite.rotation = capture.spin * eased;
        const scale = 0.88 + 0.24 * Math.sin(Math.PI * progress);
        capturedView.sprite.scale.set(capturedView.baseScaleX * scale, capturedView.baseScaleY * scale);
        if (this.currentSeasonalEdition === 'winter' && ct - (flight.lastCaptureWakeMs ?? -55) >= 55) {
          flight.lastCaptureWakeMs = ct;
          this.spawnFrostWake(sample.x, sample.y - knockArc * 0.55);
        }
      }
    }

    if (t >= flight.finishAt) this.finishFlight();
  }

  private finishFlight(): void {
    const flight = this.flight;
    if (!flight) return;

    this.flight = null;
    this.lockedUntil = 0;
    this.pawns.forEach((pawn) => {
      pawn.flying = false;
      pawn.sprite.rotation = 0;
    });

    if (flight.capture) AudioEngine.playExit();

    this.lastTokens = flight.targetTokens;
    // Reconcile any token changes queued during flight, lay out resting pawns,
    // and re-evaluate legal clickability now that this.flight is settled.
    this.reconcile();
    if (!this.flight) {
      this.layoutResting();
    }
    this.applyPawnState();
    this.updateTicker();
    this.renderNow();
  }

  /** Animate the newest authoritative snapshot if it moved while we were busy. */
  private reconcile(): void {
    const state = this.state;
    if (!state || this.flight) return;
    const base = this.lastTokens ?? state.tokens;
    const changes = diffTokens(base, state.tokens);
    if (changes.length === 0) return;
    const isHidden = typeof document !== 'undefined' && document.hidden;
    const reduced = state.reducedMotion || prefersReducedMotion() || isHidden;
    if (reduced) {
      this.lastTokens = state.tokens;
      this.layoutResting();
      this.applyPawnState();
      return;
    }
    this.startFlight(changes, state.tokens);
  }

  private activatePawn(view: PawnView): void {
    if (!view.legal || !this.canAct()) return;
    if (this.currentSeasonalEdition === 'winter') {
      this.spawnStepRipple(view.restX, view.restY, 0xa8e2ff);
      this.spawnParticles(view.restX, view.restY, 0xdcf4ff, 4, 62);
    }
    this.activateToken(view.token);
  }

  private activateToken(tokenIdx: number): void {
    if (!this.canAct() || !this.state?.legal.includes(tokenIdx)) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now < this.lockedUntil) return;
    if (now - this.lastActivation < 220) return;
    this.lastActivation = now;
    this.lockedUntil = now + 300;
    this.onActivate(tokenIdx);
  }

  /* ------------------------------------------------------------------ */
  /* Frame loop + effects                                                */
  /* ------------------------------------------------------------------ */

  private tick = (ticker: Ticker): void => {
    if (this.disposed) return;
    const delta = Math.min(120, ticker.deltaMS || 16.67);
    this.pulse += delta / 1000;

    if (this.flight) this.advanceFlight(delta);

    if (this.effects.length > 0) {
      this.effects = this.effects.filter((effect) => {
        effect.elapsed += delta;
        const progress = Math.min(1, effect.elapsed / effect.duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const base = effect.baseScale ?? 1;
        const s = base * (1 + (effect.scaleTo - 1) * eased);
        effect.graphic.scale.set(s, s);
        effect.graphic.alpha = 1 - progress;
        if (progress >= 1) {
          effect.graphic.destroy();
          return false;
        }
        return true;
      });
    }

    if (this.particles.length > 0) {
      const dt = delta / 1000;
      this.particles = this.particles.filter((p) => {
        p.elapsed += delta;
        const progress = Math.min(1, p.elapsed / p.duration);
        p.graphic.x += p.vx * dt;
        p.graphic.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.graphic.alpha = 1 - progress;
        const s = 1 - 0.55 * progress;
        p.graphic.scale.set(s, s);
        if (progress >= 1) {
          p.graphic.visible = false;
          if (this.particlePool.length < 48) {
            this.particlePool.push(p.graphic);
          } else {
            p.graphic.destroy();
          }
          return false;
        }
        return true;
      });
    }

    if (this.callouts.length > 0) {
      this.callouts = this.callouts.filter((callout) => {
        callout.elapsed += delta;
        const progress = Math.min(1, callout.elapsed / callout.duration);
        const rise = soft(progress);
        callout.container.y = callout.startY - rise * 42;
        const popScale = mix(0.76, 1.0, spring(Math.min(1, progress / 0.34)));
        callout.container.scale.set(popScale, popScale);
        callout.container.alpha = progress > 0.65 ? Math.max(0, 1 - (progress - 0.65) / 0.35) : 1;
        if (progress >= 1) {
          callout.container.destroy({ children: true });
          return false;
        }
        return true;
      });
    }

    if (this.afterimages.length > 0) {
      this.afterimages = this.afterimages.filter((ghost) => {
        ghost.elapsed += delta;
        const progress = Math.min(1, ghost.elapsed / ghost.duration);
        ghost.sprite.alpha = ghost.startAlpha * (1 - progress);
        if (progress >= 1) {
          ghost.sprite.visible = false;
          if (this.afterimagePool.length < 12) {
            this.afterimagePool.push(ghost.sprite);
          } else {
            ghost.sprite.destroy();
          }
          return false;
        }
        return true;
      });
    }

    const pulseSin = Math.sin(this.pulse * 3.1);
    const reduced = !!this.state?.reducedMotion || prefersReducedMotion();
    if (!reduced) {
      this.centreOrbitGraphic.rotation = this.pulse * 0.26;
    }
    if (this.previewGhostSprite?.visible) {
      const floatOff = reduced ? 0 : -5 * (0.5 + 0.5 * pulseSin);
      const pulseRatio = reduced ? 1 : 1 + 0.045 * (0.5 + 0.5 * pulseSin);
      this.previewGhostSprite.y = this.previewGhostBaseY + floatOff;
      this.previewGhostSprite.scale.set(
        this.previewGhostScaleX * pulseRatio,
        this.previewGhostScaleY * pulseRatio
      );
    }
    if (this.previewTargetRing.visible) {
      const ringScale = reduced ? 1 : 0.94 + 0.14 * (0.5 + 0.5 * pulseSin);
      this.previewTargetRing.scale.set(ringScale, ringScale);
      this.previewTargetRing.alpha = reduced ? 0.78 : 0.55 + 0.35 * (0.5 + 0.5 * pulseSin);
    }
    if ((!this.recoilX.isSettled(0.05) || !this.recoilY.isSettled(0.05)) && !reduced) {
      const dtSec = delta / 1000;
      const sx = this.recoilX.step(dtSec);
      const sy = this.recoilY.step(dtSec);
      this.root.position.set(this.rootCenterX + sx, this.rootCenterY + sy);
    } else if (
      this.rootCenterX > 0 &&
      (this.root.position.x !== this.rootCenterX || this.root.position.y !== this.rootCenterY)
    ) {
      this.recoilX.snap(0);
      this.recoilY.snap(0);
      this.root.position.set(this.rootCenterX, this.rootCenterY);
    }
    this.activeYardRings.forEach((ring) => {
      if (ring.visible) ring.alpha = 0.72 + 0.24 * (0.5 + 0.5 * pulseSin);
    });
    this.pawns.forEach((pawn) => {
      if (pawn.flying) return;
      const targetHover = pawn.hover && pawn.legal ? 1 : 0;
      if (reduced) {
        pawn.hoverBlend = targetHover;
      } else {
        pawn.hoverBlend += (targetHover - pawn.hoverBlend) * Math.min(1, delta / 55);
        if (Math.abs(targetHover - pawn.hoverBlend) < 0.01) pawn.hoverBlend = targetHover;
      }
      if (!pawn.legal && !pawn.threatened && !pawn.selected && pawn.hoverBlend === 0) {
        if (pawn.glow.visible) pawn.glow.visible = false;
        return;
      }
      const bob = pawn.legal ? -7 - 6 * (0.5 + 0.5 * pulseSin) : 0;
      const lift = pawn.selected ? 1.08 : 1 + 0.07 * pawn.hoverBlend;
      const pulseScale = pawn.legal ? 1 + 0.03 * (0.5 + 0.5 * pulseSin) : 1;
      pawn.sprite.position.set(pawn.restX, pawn.restY + bob);
      pawn.sprite.scale.set(
        pawn.baseScaleX * lift * pulseScale,
        pawn.baseScaleY * lift * pulseScale
      );
      const bobFactor = Math.max(0.78, 1 + bob / 75);
      pawn.shadow.scale.set(pawn.shadowScaleX * bobFactor, pawn.shadowScaleY * bobFactor);
      pawn.shadow.alpha = Math.max(0.55, 1 + bob / 45);
      pawn.glow.visible = true;
      pawn.glow.position.set(pawn.restX, pawn.restY + bob * 0.5);
      pawn.glow.rotation = pawn.legal ? this.pulse * 1.35 : 0;
      pawn.glow.alpha = pawn.legal || pawn.selected ? 0.34 + 0.24 * (0.5 + 0.5 * pulseSin) : 0.3;
      pawn.glow.tint = pawn.legal || pawn.selected ? 0xffc83d : 0xff5b6b;
    });

    this.deployGlows.forEach((glow, index) => {
      if (!glow.visible) return;
      const base = this.deployGlowScale[index] ?? 1;
      glow.alpha = 0.28 + 0.26 * (0.5 + 0.5 * pulseSin);
      const pulse = 1 + 0.04 * (0.5 + 0.5 * pulseSin);
      glow.scale.set(base * pulse, base * pulse);
    });

    if (this.lastMoveTrail) {
      this.lastMoveTrail.ageMs += delta;
      const trail = this.lastMoveTrail;
      if (trail.ageMs >= trail.durationMs) {
        this.lastMoveTrail = null;
        this.trailGraphic.clear();
        this.trailGraphic.visible = false;
      } else {
        const fadeStart = trail.durationMs - 650;
        const alpha = trail.ageMs > fadeStart ? Math.max(0, 1 - (trail.ageMs - fadeStart) / 650) : 1;
        this.trailGraphic.alpha = alpha;
      }
    }

    if (
      !this.flight &&
      this.effects.length === 0 &&
      this.particles.length === 0 &&
      this.callouts.length === 0 &&
      this.afterimages.length === 0 &&
      !this.lastMoveTrail &&
      this.recoilX.isSettled(0.05) &&
      this.recoilY.isSettled(0.05) &&
      !this.needsPulse()
    ) {
      this.app.ticker.stop();
    }
  };

  /** Redraw dynamic courtyard inlays & outer-edge jewel pips only when goal counts change. */
  private updateCenterGoalProgress(): void {
    const state = this.state;
    const g = this.centerProgressGraphic;
    if (!state || !g) return;
    const boardSize = this.currentBoardSize;
    const activeSeats = new Set(state.players.map((p) => p.seat));
    const counts = Array.from({ length: boardSize }, (_, seat) => {
      if (!activeSeats.has(seat)) return -1;
      const list = state.tokens[seat] || [];
      return Math.min(4, list.filter((t) => t.kind === 'home' && t.progress >= 6).length);
    });
    const key = `${boardSize}|${this.currentBoardTheme}|${this.currentSeasonalEdition}|${counts.join(',')}`;
    if (key === this.lastCenterProgressKey) return;
    this.lastCenterProgressKey = key;

    g.clear();
    const isWinter = this.currentSeasonalEdition === 'winter';
    const cx = BOARD_CENTER * 100;
    const cy = BOARD_CENTER * 100;

    if (boardSize !== 4) {
      counts.forEach((count, seat) => {
        if (count < 0) return;
        const tri = goalSectorPolygon(seat, boardSize).map((p) => ({ x: p.x * 100, y: p.y * 100 }));
        const c1 = tri[0];
        const c2 = tri[1];
        const midX = (c1.x + c2.x) / 2;
        const midY = (c1.y + c2.y) / 2;
        const dx = (midX - cx) / Math.max(1, Math.hypot(midX - cx, midY - cy));
        const dy = (midY - cy) / Math.max(1, Math.hypot(midX - cx, midY - cy));
        const tx = -dy;
        const ty = dx;
        if (count > 0) {
          const reach = Math.min(0.95, 0.28 + 0.165 * count);
          const lerp = (pt: UnitPoint, t: number): UnitPoint => ({
            x: cx + (pt.x - cx) * t,
            y: cy + (pt.y - cy) * t,
          });
          const outerA = lerp(c1, 0.94);
          const outerB = lerp(c2, 0.94);
          const innerStart = 1 - reach * 0.65;
          const innerA = lerp(c1, Math.max(0.36, innerStart));
          const innerB = lerp(c2, Math.max(0.36, innerStart));
          g.poly([outerA.x, outerA.y, innerA.x, innerA.y, innerB.x, innerB.y, outerB.x, outerB.y]).fill({
            color: isWinter ? 0xa4e2ff : 0xffdf7a,
            alpha: 0.16 + count * 0.065,
          });
          if (count === 4) {
            g.poly([cx + dx * 52, cy + dy * 52, outerA.x, outerA.y, outerB.x, outerB.y]).stroke({
              width: 3,
              color: isWinter ? 0xdff5ff : 0xfff3b8,
              alpha: 0.88,
            });
          }
        }
        const edgeDist = Math.hypot(midX - cx, midY - cy) * 0.88;
        const pipOffsets = [-42, -14, 14, 42];
        pipOffsets.forEach((off, idx) => {
          const px = cx + dx * edgeDist + tx * off;
          const py = cy + dy * edgeDist + ty * off;
          const lit = idx < count;
          g.moveTo(px, py - 5.5)
            .lineTo(px + 5.5, py)
            .lineTo(px, py + 5.5)
            .lineTo(px - 5.5, py)
            .closePath()
            .fill({ color: lit ? (isWinter ? 0x9fe4ff : 0xffd54f) : 0x0e2744, alpha: lit ? 0.96 : 0.28 })
            .stroke({ width: 1.5, color: lit ? (isWinter ? 0xf0f9ff : 0xfff9e2) : 0xffffff, alpha: lit ? 0.94 : 0.42 });
        });
      });
      return;
    }

    const x = CENTRE_RECT.x * 100;
    const y = CENTRE_RECT.y * 100;
    const size = CENTRE_RECT.w * 100;

    const specs: Array<{
      c1: UnitPoint;
      c2: UnitPoint;
      dx: number;
      dy: number;
      tx: number;
      ty: number;
    }> = [
      { c1: { x, y }, c2: { x, y: y + size }, dx: -1, dy: 0, tx: 0, ty: 1 },
      { c1: { x, y }, c2: { x: x + size, y }, dx: 0, dy: -1, tx: 1, ty: 0 },
      { c1: { x: x + size, y }, c2: { x: x + size, y: y + size }, dx: 1, dy: 0, tx: 0, ty: 1 },
      { c1: { x, y: y + size }, c2: { x: x + size, y: y + size }, dx: 0, dy: 1, tx: 1, ty: 0 },
    ];

    const offsets = [-86, -64, 64, 86];
    counts.forEach((count, seat) => {
      if (count < 0) return;
      const spec = specs[seat];
      if (count > 0) {
        const reach = Math.min(0.95, 0.28 + 0.165 * count);
        const lerp = (pt: UnitPoint, t: number): UnitPoint => ({
          x: cx + (pt.x - cx) * t,
          y: cy + (pt.y - cy) * t,
        });
        const outerA = lerp(spec.c1, 0.94);
        const outerB = lerp(spec.c2, 0.94);
        const innerStart = 1 - reach * 0.65;
        const innerA = lerp(spec.c1, Math.max(0.36, innerStart));
        const innerB = lerp(spec.c2, Math.max(0.36, innerStart));
        g.poly([outerA.x, outerA.y, innerA.x, innerA.y, innerB.x, innerB.y, outerB.x, outerB.y]).fill({
          color: isWinter ? 0xa4e2ff : 0xffdf7a,
          alpha: 0.16 + count * 0.065,
        });
        if (count === 4) {
          g.poly([
            cx + spec.dx * 54,
            cy + spec.dy * 54,
            outerA.x,
            outerA.y,
            outerB.x,
            outerB.y,
          ]).stroke({ width: 3.5, color: isWinter ? 0xdff5ff : 0xfff3b8, alpha: 0.88 });
          // Crown diamond crest celebrating 4/4 finished triangle
          const bx = cx + spec.dx * 82;
          const by = cy + spec.dy * 82;
          g.moveTo(bx, by - 9)
            .lineTo(bx + 9, by)
            .lineTo(bx, by + 9)
            .lineTo(bx - 9, by)
            .closePath()
            .fill({ color: isWinter ? 0x8ad8ff : 0xffd54f, alpha: 0.96 })
            .stroke({ width: 2, color: 0xffffff, alpha: 0.95 });
        }
      }

      // 4 diamond jewel pips tucked symmetrically in the triangle corners (clear of center rosette & goal pawns)
      offsets.forEach((offset, idx) => {
        const px = cx + spec.dx * 134 + spec.tx * offset;
        const py = cy + spec.dy * 134 + spec.ty * offset;
        const lit = idx < count;
        g.moveTo(px, py - 6.5)
          .lineTo(px + 6.5, py)
          .lineTo(px, py + 6.5)
          .lineTo(px - 6.5, py)
          .closePath()
          .fill({ color: lit ? (isWinter ? 0x9fe4ff : 0xffd54f) : 0x0e2744, alpha: lit ? 0.96 : 0.28 })
          .stroke({ width: 1.8, color: lit ? (isWinter ? 0xf0f9ff : 0xfff9e2) : 0xffffff, alpha: lit ? 0.94 : 0.42 });
      });
    });
  }

  /** Draw octagonal Pair Fortress armor domes, deploy/home-entry portals, and capture threat brackets. */
  private updateTacticalOverlays(): void {
    const state = this.state;
    const g = this.tacticalOverlayGraphic;
    if (!state || !g) return;
    if (this.flight || state.isMoving) {
      if (this.lastTacticalOverlayKey !== 'moving') {
        this.lastTacticalOverlayKey = 'moving';
        g.clear();
      }
      return;
    }

    const canAct = this.canAct();
    const targetSeat = this.effectiveTargetSeat(state);
    const rules = resolveGameRules(state.rules);
    const key = [
      this.currentBoardTheme,
      rules.pairFortress ? '1' : '0',
      rules.mode,
      canAct ? `${targetSeat}:${state.dice ?? ''}:${state.legal.join(',')}` : 'idle',
      Array.from(this.threatened).join(';'),
      state.players
        .map((p) => `${p.seat}:${(state.tokens[p.seat] || []).map((t) => `${t.kind[0]}${t.progress}`).join(',')}`)
        .join('|'),
    ].join('#');
    if (key === this.lastTacticalOverlayKey) return;
    this.lastTacticalOverlayKey = key;
    g.clear();

    // 1. Pair Fortress Octagonal Armor Domes around stacked allied path pawns
    const boardSize = this.currentBoardSize;
    const cellU = boardCellUnits(boardSize);
    if (rules.pairFortress) {
      const cellCounts = new Map<string, { cell: number; count: number; seat: number }>();
      state.players.forEach((p) => {
        (state.tokens[p.seat] || []).forEach((tok) => {
          if (tok.kind !== 'path') return;
          const abs = absoluteCell(p.seat as PlayerIndex, tok.progress, boardSize);
          const ownerKey = rules.mode === 'team' ? `t${teamOf(p.seat as PlayerIndex)}` : `s${p.seat}`;
          const mapKey = `${abs}-${ownerKey}`;
          const prev = cellCounts.get(mapKey);
          if (prev) prev.count += 1;
          else cellCounts.set(mapKey, { cell: abs, count: 1, seat: p.seat });
        });
      });

      cellCounts.forEach(({ cell, count }) => {
        if (count < 2) return;
        const coord = trackPoint(cell, boardSize);
        const cx = coord.x * 100;
        const cy = coord.y * 100;
        const r = 44 * cellU;
        const oct: number[] = [];
        for (let i = 0; i < 8; i += 1) {
          const a = (i * Math.PI) / 4 + Math.PI / 8;
          oct.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        g.poly(oct).fill({ color: 0x38bdf8, alpha: 0.14 }).stroke({ width: 3.5 * cellU, color: 0x7dd3fc, alpha: 0.9 });
        for (let i = 0; i < 4; i += 1) {
          const a = (i * Math.PI) / 2;
          g.circle(cx + Math.cos(a) * (43 * cellU), cy + Math.sin(a) * (43 * cellU), 3.2 * cellU).fill(0xffd76a);
        }
      });
    }

    // 2. Active Deploy & Home-Runway Entry Portals when local player has matching legal moves
    if (canAct && typeof state.dice === 'number' && state.dice >= 1 && state.dice <= 6) {
      const seatToks = state.tokens[targetSeat] || [];
      const hasLegalDeploy = state.legal.some((idx) => seatToks[idx]?.kind === 'base');
      if (hasLegalDeploy) {
        const startPt = trackPoint(startOffsetFor(targetSeat), boardSize);
        const sx = startPt.x * 100;
        const sy = startPt.y * 100;
        const isWinterPortal = this.currentSeasonalEdition === 'winter';
        g.circle(sx, sy, 41 * cellU).stroke({ width: 3.5 * cellU, color: isWinterPortal ? 0x9ce2ff : 0xffdf7a, alpha: 0.88 });
        g.circle(sx, sy, 35 * cellU).stroke({ width: 2 * cellU, color: isWinterPortal ? 0xf0f9ff : 0xfff8dc, alpha: 0.72 });
      }

      const hasLegalHomeEntry = state.legal.some((idx) => {
        const cur = seatToks[idx];
        if (!cur || cur.kind !== 'path') return false;
        const dest = previewTokenDestination(cur, state.dice!, state.rules);
        return dest?.kind === 'home';
      });
      if (hasLegalHomeEntry) {
        const entryPt = homeLanePoint(targetSeat, 1, boardSize);
        const hx = entryPt.x * 100;
        const hy = entryPt.y * 100;
        const half = 43 * cellU;
        const isWinterPortal = this.currentSeasonalEdition === 'winter';
        g.roundRect(hx - half, hy - half, half * 2, half * 2, 12 * cellU).stroke({
          width: 3.5 * cellU,
          color: isWinterPortal ? 0x9ce2ff : 0xffd76a,
          alpha: 0.9,
        });
      }
    }

    // 3. Notched crimson threat radar corner brackets beneath threatened path pawns
    if (state.showCaptureHints && this.threatened.size > 0) {
      const drawnThreatCells = new Set<number>();
      this.threatened.forEach((keyStr) => {
        const [seatStr, tokStr] = keyStr.split('-');
        const seat = Number(seatStr);
        const tokIdx = Number(tokStr);
        const tok = state.tokens[seat]?.[tokIdx];
        if (!tok || tok.kind !== 'path') return;
        const abs = absoluteCell(seat as PlayerIndex, tok.progress, boardSize);
        if (drawnThreatCells.has(abs)) return;
        drawnThreatCells.add(abs);
        const coord = trackPoint(abs, boardSize);
        const cx = coord.x * 100;
        const cy = coord.y * 100;
        const r = 39 * cellU;
        const arm = 12 * cellU;
        const corners: Array<[number, number, number, number]> = [
          [cx - r, cy - r, 1, 1],
          [cx + r, cy - r, -1, 1],
          [cx - r, cy + r, 1, -1],
          [cx + r, cy + r, -1, -1],
        ];
        corners.forEach(([ox, oy, dx, dy]) => {
          g.moveTo(ox, oy + dy * arm)
            .lineTo(ox, oy)
            .lineTo(ox + dx * arm, oy)
            .stroke({ width: 3.5 * cellU, color: 0xff4d64, alpha: 0.9, cap: 'round', join: 'round' });
        });
      });
    }
  }

  /** Draw the static move-trail geometry once per flight; tick() updates only alpha. */
  private buildLastMoveTrail(pts: UnitPoint[], color: number): void {
    const g = this.trailGraphic;
    g.clear();
    if (pts.length < 2) {
      g.visible = false;
      return;
    }
    g.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) {
      g.lineTo(pts[i].x, pts[i].y);
    }
    const isWinterTrail = this.currentSeasonalEdition === 'winter';
    g.stroke({ width: 6, color, alpha: 0.22, cap: 'round', join: 'round' });
    g.stroke({ width: 2.5, color: isWinterTrail ? 0xb8ecff : 0xffdf84, alpha: isWinterTrail ? 0.62 : 0.48, cap: 'round', join: 'round' });
    for (let i = 0; i < pts.length; i += 1) {
      const pt = pts[i];
      const isEnd = i === pts.length - 1;
      g.circle(pt.x, pt.y, isEnd ? 11 : 4.5).fill({
        color: isEnd ? (isWinterTrail ? 0xdff5ff : 0xffe285) : color,
        alpha: isEnd ? 0.6 : 0.42,
      });
    }
    g.alpha = 1;
    g.visible = true;
  }

  private spawnStepRipple(x: number, y: number, color: number): void {
    if (this.state?.reducedMotion || prefersReducedMotion() || !this.glowTexture) return;
    const ripple = new Sprite(this.glowTexture);
    ripple.anchor.set(0.5);
    ripple.tint = color;
    ripple.width = 48;
    ripple.height = 48;
    ripple.position.set(x, y);
    const baseScale = ripple.scale.x;
    this.fxLayer.addChild(ripple);
    this.effects.push({ graphic: ripple, elapsed: 0, duration: 240, scaleTo: 1.55, baseScale });
    this.ensureTicker();
  }

  private spawnGoalLotusBurst(x: number, y: number, color: number): void {
    if (this.state?.reducedMotion || prefersReducedMotion()) return;
    const isWinter = this.currentSeasonalEdition === 'winter';
    const bloom = new Graphics();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const tipX = Math.cos(a) * 56;
      const tipY = Math.sin(a) * 56;
      const leftX = Math.cos(a - 0.28) * 24;
      const leftY = Math.sin(a - 0.28) * 24;
      const rightX = Math.cos(a + 0.28) * 24;
      const rightY = Math.sin(a + 0.28) * 24;
      bloom.moveTo(0, 0).lineTo(leftX, leftY).lineTo(tipX, tipY).lineTo(rightX, rightY).closePath();
      bloom.fill({ color: i % 2 === 0 ? (isWinter ? 0xbae6fd : 0xffd54f) : color, alpha: 0.88 }).stroke({ width: 2, color: isWinter ? 0xf0f9ff : 0xfff7dc, alpha: 0.9 });
    }
    bloom.circle(0, 0, 14).fill(isWinter ? 0xe0f2fe : 0xfff6d2);
    bloom.position.set(x, y);
    this.fxLayer.addChild(bloom);
    this.effects.push({ graphic: bloom, elapsed: 0, duration: 620, scaleTo: 2.35 });
    this.ensureTicker();
  }

  private needsPulse(): boolean {
    return this.pawns.some((pawn) => !pawn.flying && (pawn.legal || pawn.threatened || pawn.selected || pawn.hoverBlend > 0));
  }

  private spawnRing(x: number, y: number, color: number, duration: number, scaleTo: number): void {
    const ring = new Graphics();
    ring.circle(0, 0, 46).stroke({ width: 9, color, alpha: 0.95 });
    ring.circle(0, 0, 30).stroke({ width: 4, color: 0xffffff, alpha: 0.55 });
    ring.position.set(x, y);
    this.fxLayer.addChild(ring);
    this.effects.push({ graphic: ring, elapsed: 0, duration, scaleTo });
    this.ensureTicker();
  }

  /** Multi-point palace starburst OR arctic crystal-shatter burst spawned on capture impact. */
  private spawnCaptureBurst(x: number, y: number): void {
    const isWinter = this.currentSeasonalEdition === 'winter';
    const burst = new Graphics();
    const spikes = isWinter ? 12 : 10;
    const outerR = isWinter ? 72 : 64;
    const innerR = isWinter ? 22 : 26;
    for (let i = 0; i < spikes * 2; i += 1) {
      const angle = (i * Math.PI) / spikes;
      const r = i % 2 === 0 ? outerR : innerR;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) burst.moveTo(px, py);
      else burst.lineTo(px, py);
    }
    burst.closePath();
    burst
      .fill({ color: isWinter ? 0x8ad8ff : 0xffd34e, alpha: 0.92 })
      .stroke({ width: 4, color: isWinter ? 0xf2fbff : 0xfff6d4, alpha: 0.94 });
    burst.position.set(x, y);
    this.fxLayer.addChild(burst);
    this.effects.push({ graphic: burst, elapsed: 0, duration: 480, scaleTo: 2.15 });
    this.ensureTicker();
  }

  /** Persistent fading crimson-gold scorch OR frost-fracture crack emblem stamped briefly onto capture square. */
  private spawnScorchEmblem(x: number, y: number): void {
    if (this.state?.reducedMotion || prefersReducedMotion()) return;
    const isWinter = this.currentSeasonalEdition === 'winter';
    const emblem = new Graphics();
    emblem.circle(0, 0, 42).stroke({ width: 4, color: isWinter ? 0x7dd3fc : 0xff4356, alpha: 0.82 });
    const count = isWinter ? 6 : 4;
    for (let i = 0; i < count; i += 1) {
      const a = (i * Math.PI) / (count / 2) + Math.PI / 4;
      emblem
        .moveTo(Math.cos(a) * 14, Math.sin(a) * 14)
        .lineTo(Math.cos(a) * 48, Math.sin(a) * 48)
        .stroke({ width: 3.5, color: isWinter ? 0xe0f2fe : 0xffd54f, alpha: 0.88, cap: 'round' });
    }
    emblem.position.set(x, y);
    this.fxLayer.addChild(emblem);
    this.effects.push({ graphic: emblem, elapsed: 0, duration: 760, scaleTo: 1.48 });
    this.ensureTicker();
  }

  /** Fast translucent impact highlight over key captures and center-goal arrivals. */
  private spawnArenaFlash(x: number, y: number, color: number): void {
    if (this.state?.reducedMotion || prefersReducedMotion()) return;
    const flash = new Graphics();
    flash.circle(0, 0, 110).fill({ color, alpha: 0.24 });
    flash.position.set(x, y);
    this.fxLayer.addChild(flash);
    this.effects.push({ graphic: flash, elapsed: 0, duration: 280, scaleTo: 2.2 });
    this.ensureTicker();
  }

  /** Repaints the center orbit halo between warm palace gold and winter glacier crystal. */
  private paintCentreOrbit(): void {
    const isWinter = this.currentSeasonalEdition === 'winter';
    const g = this.centreOrbitGraphic;
    g.clear();
    g.circle(0, 0, 57).stroke({ width: 1.6, color: isWinter ? 0x9cd6ff : 0xf4c24d, alpha: 0.5 });
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI * 2) / 12;
      const rIn = i % 3 === 0 ? 53 : 56;
      const rOut = i % 3 === 0 ? 64 : 61;
      g.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn)
        .lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut)
        .stroke({ width: i % 3 === 0 ? 2.4 : 1.5, color: isWinter ? 0xdcf4ff : 0xffe596, alpha: 0.82, cap: 'round' });
      if (i % 3 === 0) {
        g.circle(Math.cos(a) * 67, Math.sin(a) * 67, 2.4).fill({
          color: isWinter ? 0x8ad8ff : 0xffd54f,
          alpha: 0.9,
        });
      }
    }
  }

  /** Lightweight fading frost mist wake dropped behind fast-moving Winter pawns. */
  private spawnFrostWake(x: number, y: number): void {
    if (this.state?.reducedMotion || prefersReducedMotion() || !this.glowTexture) return;
    if (this.effects.length > 26) return;
    const mist = new Sprite(this.glowTexture);
    mist.anchor.set(0.5);
    mist.tint = 0xbbe9ff;
    mist.width = 46;
    mist.height = 46;
    mist.alpha = 0.34;
    mist.position.set(x, y);
    const baseScale = mist.scale.x;
    this.fxLayer.addChild(mist);
    this.effects.push({ graphic: mist, elapsed: 0, duration: 360, scaleTo: 1.48, baseScale });
    this.ensureTicker();
  }

  /** Brief crystalline perimeter rim flash around the board frame on 6 rolls or goal arrivals. */
  private spawnBoardRimFlash(color: number): void {
    if (this.state?.reducedMotion || prefersReducedMotion()) return;
    const rim = new Graphics();
    rim.roundRect(6, 6, BOARD_DESIGN - 12, BOARD_DESIGN - 12, 32).stroke({
      width: 12,
      color,
      alpha: 0.65,
    });
    rim.roundRect(14, 14, BOARD_DESIGN - 28, BOARD_DESIGN - 28, 28).stroke({
      width: 4,
      color: 0xffffff,
      alpha: 0.55,
    });
    this.fxLayer.addChild(rim);
    this.effects.push({ graphic: rim, elapsed: 0, duration: 480, scaleTo: 1.012 });
    this.ensureTicker();
  }

  /** Lightweight radial diamond OR faceted ice-shard crystal particles for hops, 6-deploys, safe stars, and captures. */
  private spawnParticles(x: number, y: number, color: number, count: number, speed: number): void {
    if (this.state?.reducedMotion || prefersReducedMotion()) return;
    const isWinter = this.currentSeasonalEdition === 'winter';
    for (let i = 0; i < count; i += 1) {
      const angle = (i * Math.PI * 2) / count + ((i % 2) * 0.25);
      let g = this.particlePool.pop();
      if (!g) {
        g = new Graphics();
        if (isWinter) {
          g.moveTo(0, -10).lineTo(4.2, -1).lineTo(0, 10).lineTo(-4.2, 1).closePath();
          g.fill({ color: 0xffffff, alpha: 0.96 }).stroke({ width: 1.6, color: 0xe6f6ff, alpha: 0.95 });
        } else {
          g.moveTo(0, -7).lineTo(5, 0).lineTo(0, 7).lineTo(-5, 0).closePath();
          g.fill({ color: 0xffffff, alpha: 0.95 }).stroke({ width: 1.5, color: 0xfff9e6, alpha: 0.9 });
        }
        g.eventMode = 'none';
        this.fxLayer.addChild(g);
      }
      g.tint = color;
      g.alpha = 1;
      g.scale.set(1);
      g.rotation = isWinter ? angle + Math.PI / 2 : 0;
      g.position.set(x, y);
      g.visible = true;
      const v = speed * (0.75 + ((i * 37) % 10) * 0.04);
      this.particles.push({
        graphic: g,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        elapsed: 0,
        duration: 480,
      });
    }
    this.ensureTicker();
  }

  /** Crisp rising badge popup on captures, safe star landings, and home goals. */
  private spawnCallout(
    x: number,
    y: number,
    message: string,
    bgColor: number,
    textColor: number
  ): void {
    if (this.state?.reducedMotion || prefersReducedMotion()) return;
    if (this.callouts.length >= 4) {
      const oldest = this.callouts.shift();
      oldest?.container.destroy({ children: true });
    }
    const container = new Container();
    const label = new Text({
      text: message,
      style: {
        fontFamily: 'Erode, Georgia, serif',
        fontSize: 23,
        fontWeight: '500',
        fill: textColor,
        letterSpacing: 0.4,
      },
    });
    label.resolution = 2.5;
    const padX = 16;
    const padY = 8;
    const w = label.width + padX * 2;
    const h = label.height + padY * 2;
    const bg = new Graphics();
    bg.roundRect(-w / 2, -h / 2, w, h, h / 2)
      .fill({ color: bgColor, alpha: 0.95 })
      .stroke({ width: 2.5, color: 0xfff7dc, alpha: 0.92 });
    label.position.set(-label.width / 2, -label.height / 2);
    container.addChild(bg, label);
    const clampedX = Math.max(120, Math.min(BOARD_DESIGN - 120, x));
    const clampedY = Math.max(84, Math.min(BOARD_DESIGN - 84, y));
    container.position.set(clampedX, clampedY);
    this.fxLayer.addChild(container);
    this.callouts.push({ container, startY: clampedY, elapsed: 0, duration: 920 });
    this.ensureTicker();
  }

  /** Lightweight fading comet silhouette spawned behind fast multi-cell hops. */
  private spawnAfterimage(view: PawnView, x: number, y: number): void {
    if (this.state?.reducedMotion || prefersReducedMotion()) return;
    let ghost: Sprite | undefined;
    if (this.afterimages.length >= 6) {
      const oldest = this.afterimages.shift();
      if (oldest) ghost = oldest.sprite;
    } else {
      ghost = this.afterimagePool.pop();
    }
    if (!ghost) {
      ghost = new Sprite(view.sprite.texture);
      ghost.anchor.set(0.5);
      ghost.eventMode = 'none';
      this.fxLayer.addChild(ghost);
    } else {
      ghost.texture = view.sprite.texture;
    }
    ghost.position.set(x, y);
    ghost.scale.set(view.baseScaleX * 0.94, view.baseScaleY * 0.94);
    ghost.tint = seatStyle(view.seat).glow;
    ghost.alpha = 0.42;
    ghost.visible = true;
    this.afterimages.push({ sprite: ghost, elapsed: 0, duration: 240, startAlpha: 0.42 });
    this.ensureTicker();
  }

  private ensureTicker(): void {
    if (this.disposed || !this.ready) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (!this.app.ticker.started) this.app.ticker.start();
  }

  private updateTicker(): void {
    if (this.disposed || !this.ready) return;
    if (typeof document !== 'undefined' && document.hidden) {
      this.app.ticker.stop();
      if (this.flight) this.finishFlight();
      return;
    }
    if (
      this.flight ||
      this.effects.length > 0 ||
      this.particles.length > 0 ||
      this.callouts.length > 0 ||
      this.afterimages.length > 0 ||
      this.lastMoveTrail ||
      this.needsPulse()
    ) {
      this.ensureTicker();
    } else if (this.app.ticker.started) {
      this.app.ticker.stop();
    }
    this.renderNow();
  }

  private renderNow(): void {
    if (this.disposed || !this.ready) return;
    this.app.render();
  }

  /* ------------------------------------------------------------------ */
  /* Sizing                                                              */
  /* ------------------------------------------------------------------ */

  private scheduleResize(): void {
    if (this.resizeFrame) return;
    this.resizeFrame = requestAnimationFrame(() => {
      this.resizeFrame = 0;
      this.resize();
    });
  }

  resize(): void {
    if (!this.ready || this.disposed) return;
    const bounds = this.canvasHost.getBoundingClientRect();
    if (bounds.width < 2 || bounds.height < 2) return;

    const resolution = Math.min(
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      MAX_RESOLUTION
    );
    this.app.renderer.resize(bounds.width, bounds.height, resolution);

    const boardPx = Math.min(bounds.width, bounds.height) / (1 + CANVAS_MARGIN * 2);
    this.lastBoardPx = boardPx;
    this.rootCenterX = bounds.width / 2;
    this.rootCenterY = bounds.height / 2;
    this.root.position.set(this.rootCenterX, this.rootCenterY);
    this.root.scale.set(boardPx / BOARD_DESIGN);
    this.renderNow();
  }

  /* ------------------------------------------------------------------ */
  /* Diagnostics (used by the browser audits)                            */
  /* ------------------------------------------------------------------ */

  private installDebugApi(): void {
    const api = {
      scene: this,
      version: 1,
      state: () => this.debugState(),
      token: (seat: number, token: number) => this.debugPawn(seat, token),
      sample: (seat: number, token: number) => this.debugPawn(seat, token),
      activate: (seat: number, token: number) => {
        const pawn = this.pawns.find((p) => p.seat === seat && p.token === token);
        const expectedSeat = this.state ? this.effectiveTargetSeat(this.state) : -1;
        if (!pawn || !pawn.legal || pawn.seat !== expectedSeat) return false;
        this.activateToken(token);
        return true;
      },
    };
    (window as unknown as { __LUDO_BOARD__?: typeof api }).__LUDO_BOARD__ = api;
  }

  private debugState() {
    const state = this.state;
    if (!state) {
      return { ready: this.ready, animating: false, seat: -1, currentPlayer: -1, legal: [], tokens: [], pawns: [] };
    }
    const rect = this.app.canvas.getBoundingClientRect();
    return {
      ready: this.ready,
      animating: !!this.flight,
      // True only while the ticker is driving frames (a move or a legal pulse).
      tickerRunning: this.app.ticker.started,
      boardTheme: this.currentBoardTheme,
      pawnSkin: this.currentPawnSkin,
      seasonalEdition: this.currentSeasonalEdition,
      seat: state.localSeat,
      currentPlayer: state.currentPlayer,
      legal: state.legal.slice(),
      tokens: state.tokens.map((seatTokens) => seatTokens.map((t) => ({ kind: t.kind, progress: t.progress }))),
      pawns: this.pawns
        .filter((pawn) => pawn.visible || pawn.flying)
        .map((pawn) => this.debugPawn(pawn.seat, pawn.token, rect)),
    };
  }

  private debugPawn(seat: number, token: number, cachedRect?: DOMRect) {
    const state = this.state;
    const pawn = this.pawns.find((p) => p.seat === seat && p.token === token);
    const position = state?.tokens[seat]?.[token];
    if (!pawn || !position) {
      return { seat, token, kind: null, progress: null, visible: false, legal: false, animating: false };
    }
    const rect = cachedRect ?? this.app.canvas.getBoundingClientRect();
    const global = pawn.sprite.getGlobalPosition();
    const width = pawn.sprite.width;
    const height = pawn.sprite.height;
    return {
      seat,
      token,
      kind: position.kind,
      progress: position.progress,
      visible: pawn.sprite.visible,
      legal: pawn.legal,
      animating: pawn.flying,
      x: pawn.sprite.position.x,
      y: pawn.sprite.position.y,
      width,
      height,
      screenX: rect.left + global.x,
      screenY: rect.top + global.y,
      screenWidth: width,
      screenHeight: height,
    };
  }

}

/* -------------------------------------------------------------------------- */
/* Path helpers (allocations only when a move starts)                         */
/* -------------------------------------------------------------------------- */

function measurePath(points: UnitPoint[]): { lengths: number[]; total: number } {
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    const length = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y) || 1;
    lengths.push(length);
    total += length;
  }
  return { lengths, total };
}

function samplePath(
  points: UnitPoint[],
  lengths: number[],
  total: number,
  progress: number
): { x: number; y: number; u: number; segment: number } {
  if (points.length === 0) return { x: 0, y: 0, u: 0, segment: 0 };
  if (points.length === 1) return { x: points[0].x, y: points[0].y, u: 0, segment: 0 };

  let remaining = total * Math.min(1, Math.max(0, progress));
  let segment = 0;
  while (segment < lengths.length - 1 && remaining > lengths[segment]) {
    remaining -= lengths[segment];
    segment += 1;
  }
  const u = Math.min(1, Math.max(0, remaining / (lengths[segment] || 1)));
  const from = points[segment];
  const to = points[segment + 1] ?? from;
  return {
    x: from.x + (to.x - from.x) * u,
    y: from.y + (to.y - from.y) * u,
    u,
    segment,
  };
}

/** C1-continuous quadratic corner rounding across 90-degree board turns without splitting segments. */
function smoothCornerPosition(
  points: UnitPoint[],
  sample: { x: number; y: number; u: number; segment: number }
): { x: number; y: number } {
  const span = 0.26;
  const idx = sample.segment;
  if (points.length < 3) return { x: sample.x, y: sample.y };

  if (sample.u > 1 - span && idx + 2 < points.length) {
    const a = points[idx];
    const b = points[idx + 1];
    const c = points[idx + 2];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) > 10) {
      const p0x = b.x - (b.x - a.x) * span;
      const p0y = b.y - (b.y - a.y) * span;
      const p2x = b.x + (c.x - b.x) * span;
      const p2y = b.y + (c.y - b.y) * span;
      const s = (sample.u - (1 - span)) / (span * 2);
      const inv = 1 - s;
      return {
        x: inv * inv * p0x + 2 * inv * s * b.x + s * s * p2x,
        y: inv * inv * p0y + 2 * inv * s * b.y + s * s * p2y,
      };
    }
  } else if (sample.u < span && idx > 0) {
    const a = points[idx - 1];
    const b = points[idx];
    const c = points[idx + 1];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (Math.abs(cross) > 10) {
      const p0x = b.x - (b.x - a.x) * span;
      const p0y = b.y - (b.y - a.y) * span;
      const p2x = b.x + (c.x - b.x) * span;
      const p2y = b.y + (c.y - b.y) * span;
      const s = 0.5 + sample.u / (span * 2);
      const inv = 1 - s;
      return {
        x: inv * inv * p0x + 2 * inv * s * b.x + s * s * p2x,
        y: inv * inv * p0y + 2 * inv * s * b.y + s * s * p2y,
      };
    }
  }

  return { x: sample.x, y: sample.y };
}
