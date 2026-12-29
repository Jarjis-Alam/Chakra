import {
  CELLS_PER_ARM,
  maxPathProgressFor,
  pathLengthFor,
  startOffsetFor,
  type BoardSize,
} from '@ludo/game-engine';
import type { BoardToken } from './types';

/**
 * THE board coordinate system.
 *
 * All layouts live in a normalized 15 × 15 unit canvas (BOARD_DESIGN = 1500
 * design units centered at (7.5, 7.5)) so camera framing, zoom, shadows and
 * pawn hit-areas work uniformly across:
 *   - 4-player classic 15 × 15 square cross
 *   - 6-player radial hexagonal board (6 × 13 = 78 track cells)
 *   - 8-player radial octagonal board (8 × 13 = 104 track cells)
 */
export const BOARD_CELLS = 15;
/** Design units used to draw the board art (100 per cell, 1500 per board). */
export const CELL_DESIGN = 100;
export const BOARD_DESIGN = BOARD_CELLS * CELL_DESIGN;
export const BOARD_CENTER = 7.5;

export type Cell = { col: number; row: number };
export type UnitPoint = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };

/** 52 outer-track cells in clockwise order from red's first cell. */
export const TRACK_COORDS: readonly Cell[] = [
  { col: 1, row: 6 },
  { col: 2, row: 6 },
  { col: 3, row: 6 },
  { col: 4, row: 6 },
  { col: 5, row: 6 },
  { col: 6, row: 5 },
  { col: 6, row: 4 },
  { col: 6, row: 3 },
  { col: 6, row: 2 },
  { col: 6, row: 1 },
  { col: 6, row: 0 },
  { col: 7, row: 0 },
  { col: 8, row: 0 },
  { col: 8, row: 1 },
  { col: 8, row: 2 },
  { col: 8, row: 3 },
  { col: 8, row: 4 },
  { col: 8, row: 5 },
  { col: 9, row: 6 },
  { col: 10, row: 6 },
  { col: 11, row: 6 },
  { col: 12, row: 6 },
  { col: 13, row: 6 },
  { col: 14, row: 6 },
  { col: 14, row: 7 },
  { col: 14, row: 8 },
  { col: 13, row: 8 },
  { col: 12, row: 8 },
  { col: 11, row: 8 },
  { col: 10, row: 8 },
  { col: 9, row: 8 },
  { col: 8, row: 9 },
  { col: 8, row: 10 },
  { col: 8, row: 11 },
  { col: 8, row: 12 },
  { col: 8, row: 13 },
  { col: 8, row: 14 },
  { col: 7, row: 14 },
  { col: 6, row: 14 },
  { col: 6, row: 13 },
  { col: 6, row: 12 },
  { col: 6, row: 11 },
  { col: 6, row: 10 },
  { col: 6, row: 9 },
  { col: 5, row: 8 },
  { col: 4, row: 8 },
  { col: 3, row: 8 },
  { col: 2, row: 8 },
  { col: 1, row: 8 },
  { col: 0, row: 8 },
  { col: 0, row: 7 },
  { col: 0, row: 6 },
];

/** Home-lane cells, nearest-to-track first (progress 1..5). */
export const HOME_LANE_COORDS: Record<number, readonly Cell[]> = {
  0: [
    { col: 1, row: 7 },
    { col: 2, row: 7 },
    { col: 3, row: 7 },
    { col: 4, row: 7 },
    { col: 5, row: 7 },
  ],
  1: [
    { col: 7, row: 1 },
    { col: 7, row: 2 },
    { col: 7, row: 3 },
    { col: 7, row: 4 },
    { col: 7, row: 5 },
  ],
  2: [
    { col: 13, row: 7 },
    { col: 12, row: 7 },
    { col: 11, row: 7 },
    { col: 10, row: 7 },
    { col: 9, row: 7 },
  ],
  3: [
    { col: 7, row: 13 },
    { col: 7, row: 12 },
    { col: 7, row: 11 },
    { col: 7, row: 10 },
    { col: 7, row: 9 },
  ],
};

/**
 * Centre of each finished-pawn quadrant. The centre block is the 3x3 square at
 * cols 6..9 / rows 6..9; the CSS places each quadrant 44% box 28% in from its
 * edge, so the centres sit at 22%/78% of that square (6.66, 7.5, 8.34).
 */
export const GOAL_POINTS: Record<number, UnitPoint> = {
  0: { x: 6.66, y: 7.5 },
  1: { x: 7.5, y: 6.66 },
  2: { x: 8.34, y: 7.5 },
  3: { x: 7.5, y: 8.34 },
};

/** Yard panels follow the CSS grid: 6x6 cells in each corner. */
export const YARD_RECTS: readonly Rect[] = [
  { x: 0, y: 0, w: 6, h: 6 },
  { x: 9, y: 0, w: 6, h: 6 },
  { x: 9, y: 9, w: 6, h: 6 },
  { x: 0, y: 9, w: 6, h: 6 },
];

export const YARD_ORIGINS: readonly Cell[] = [
  { col: 0, row: 0 },
  { col: 9, row: 0 },
  { col: 9, row: 9 },
  { col: 0, row: 9 },
];

/** The 3x3 centre block (victory hub). */
export const CENTRE_RECT: Rect = { x: 6, y: 6, w: 3, h: 3 };

/** Outer-track index where each seat enters the circuit. */
export const START_TRACK_CELL: Record<number, number> = {
  0: startOffsetFor(0),
  1: startOffsetFor(1),
  2: startOffsetFor(2),
  3: startOffsetFor(3),
  4: startOffsetFor(4),
  5: startOffsetFor(5),
  6: startOffsetFor(6),
  7: startOffsetFor(7),
};

export const START_DIRECTION: Record<number, 'right' | 'down' | 'left' | 'up'> = {
  0: 'right',
  1: 'down',
  2: 'left',
  3: 'up',
};

/**
 * Yard socket centres. The yard has 8% padding, the inner plate 8% padding and
 * a 5% gap, all as percentages of their own box (the CSS does the same), which
 * puts the two socket centres at 12.52% and 27.47% of the board for the top
 * row and, mirrored, for the bottom row. Deriving them here keeps the sockets,
 * the resting pawns and the deployment flights on exactly the same point at any
 * board size.
 */
const YARD_SPAN = 6;
const YARD_PAD = YARD_SPAN * 0.08;
const INNER_SPAN = YARD_SPAN - YARD_PAD * 2;
const INNER_PAD = INNER_SPAN * 0.08;
const SOCKET_GAP = INNER_SPAN * 0.05;
const SOCKET_SIZE = (INNER_SPAN - INNER_PAD * 2 - SOCKET_GAP) / 2;
const SOCKET_LOW = YARD_PAD + INNER_PAD + SOCKET_SIZE / 2;
const SOCKET_HIGH = SOCKET_LOW + SOCKET_SIZE + SOCKET_GAP;

/** Socket size in board units (also used for art + hit areas). */
export const SOCKET_UNITS = SOCKET_SIZE;

const SOCKET_LOCAL: readonly UnitPoint[] = [
  { x: SOCKET_LOW, y: SOCKET_LOW },
  { x: SOCKET_HIGH, y: SOCKET_LOW },
  { x: SOCKET_LOW, y: SOCKET_HIGH },
  { x: SOCKET_HIGH, y: SOCKET_HIGH },
];

export const BASE_SOCKETS: Record<number, readonly UnitPoint[]> = {
  0: SOCKET_LOCAL.map((p) => ({ x: p.x, y: p.y })),
  1: SOCKET_LOCAL.map((p) => ({ x: p.x + 9, y: p.y })),
  2: SOCKET_LOCAL.map((p) => ({ x: p.x + 9, y: p.y + 9 })),
  3: SOCKET_LOCAL.map((p) => ({ x: p.x, y: p.y + 9 })),
};

export const cellPoint = (cell: Cell): UnitPoint => ({ x: cell.col + 0.5, y: cell.row + 0.5 });

/** Grid cell size in 0..15 board units. */
export function boardCellUnits(boardSize: BoardSize = 4): number {
  if (boardSize === 6) return 0.8;
  if (boardSize === 8) return 0.72;
  return 1;
}

/** Socket diameter in 0..15 board units. */
export function socketUnitsFor(boardSize: BoardSize = 4): number {
  if (boardSize === 6) return 0.66;
  if (boardSize === 8) return 0.56;
  return SOCKET_SIZE;
}

/** Outward angle (radians, clockwise from Left = PI) of arm `seat`. */
export function armAngleRad(seat: number, boardSize: BoardSize = 4): number {
  return Math.PI + (((seat % boardSize) + boardSize) % boardSize) * ((Math.PI * 2) / boardSize);
}

/** Inward-pointing direction angle into Seat `seat`'s arm / home lane. */
export function armInwardAngleRad(seat: number, boardSize: BoardSize = 4): number {
  return armAngleRad(seat, boardSize) + Math.PI;
}

/** Radial layout constants for 6-arm and 8-arm regular polygonal boards. */
function radialMetrics(boardSize: 6 | 8) {
  const cellU = boardCellUnits(boardSize);
  const halfAngle = Math.PI / boardSize;
  const rIn = (1.5 * cellU) / Math.tan(halfAngle);
  const armOuter = rIn + 6 * cellU;
  return { cellU, halfAngle, rIn, armOuter };
}

function armPoint(armIdx: number, boardSize: 6 | 8, radialFromIn: number, lateral: number): UnitPoint {
  const { cellU, rIn } = radialMetrics(boardSize);
  const theta = armAngleRad(armIdx, boardSize);
  const dx = Math.cos(theta);
  const dy = Math.sin(theta);
  const cwx = -Math.sin(theta);
  const cwy = Math.cos(theta);
  const dist = rIn + radialFromIn * cellU;
  return {
    x: BOARD_CENTER + dx * dist + cwx * lateral * cellU,
    y: BOARD_CENTER + dy * dist + cwy * lateral * cellU,
  };
}

function armCellQuad(
  armIdx: number,
  boardSize: 6 | 8,
  lCenter: number,
  sCenter: number
): [UnitPoint, UnitPoint, UnitPoint, UnitPoint] {
  return [
    armPoint(armIdx, boardSize, lCenter - 0.5, sCenter - 0.5),
    armPoint(armIdx, boardSize, lCenter + 0.5, sCenter - 0.5),
    armPoint(armIdx, boardSize, lCenter + 0.5, sCenter + 0.5),
    armPoint(armIdx, boardSize, lCenter - 0.5, sCenter + 0.5),
  ];
}

function trackSlotFor(
  absCell: number,
  boardSize: 6 | 8
): { arm: number; l: number; s: number } {
  const pathLen = pathLengthFor(boardSize);
  const abs = ((absCell % pathLen) + pathLen) % pathLen;
  const k = Math.floor(abs / CELLS_PER_ARM) % boardSize;
  const offset = abs % CELLS_PER_ARM;
  if (offset <= 4) {
    return { arm: k, l: 4.5 - offset, s: 1 };
  }
  const nextArm = (k + 1) % boardSize;
  if (offset <= 10) {
    return { arm: nextArm, l: offset - 5 + 0.5, s: -1 };
  }
  if (offset === 11) {
    return { arm: nextArm, l: 5.5, s: 0 };
  }
  return { arm: nextArm, l: 5.5, s: 1 };
}

/** Outer radius (units from board center) enclosing arms & yards for 6P/8P boards. */
export function boardRadiusUnits(boardSize: BoardSize = 4): number {
  if (boardSize === 6) return 7.22;
  if (boardSize === 8) return 7.26;
  return 7.5;
}

/** Polygonal outline of the whole board face in 0..15 units. */
export function boardPolygon(boardSize: BoardSize = 4): UnitPoint[] {
  if (boardSize === 4) {
    return [
      { x: 0, y: 0 },
      { x: 15, y: 0 },
      { x: 15, y: 15 },
      { x: 0, y: 15 },
    ];
  }
  const sides = boardSize * 2;
  const radius = boardRadiusUnits(boardSize);
  const pts: UnitPoint[] = [];
  for (let i = 0; i < sides; i += 1) {
    // Vertices align with both arm outer sides and yard bisectors cleanly.
    const angle = Math.PI - Math.PI / sides + i * ((Math.PI * 2) / sides);
    pts.push({
      x: BOARD_CENTER + Math.cos(angle) * radius,
      y: BOARD_CENTER + Math.sin(angle) * radius,
    });
  }
  return pts;
}

/** Vertices of the central victory hub polygon (`boardSize` sides). */
export function centerPolygon(boardSize: BoardSize = 4): UnitPoint[] {
  if (boardSize === 4) {
    return [
      { x: 6, y: 6 },
      { x: 9, y: 6 },
      { x: 9, y: 9 },
      { x: 6, y: 9 },
    ];
  }
  const verts: UnitPoint[] = [];
  for (let k = 0; k < boardSize; k += 1) {
    // Shared corner between arm k (-1.5) and arm (k - 1) (+1.5) in clockwise order
    verts.push(armPoint(k, boardSize, 0, -1.5));
  }
  return verts;
}

/** Triangle wedge inside the central hub belonging to Seat `seat`. */
export function goalSectorPolygon(seat: number, boardSize: BoardSize = 4): UnitPoint[] {
  if (boardSize === 4) {
    const corners: UnitPoint[] = [
      { x: 6, y: 9 },
      { x: 6, y: 6 },
      { x: 9, y: 6 },
      { x: 9, y: 9 },
    ];
    const s = ((seat % 4) + 4) % 4;
    const c1 = corners[s];
    const c2 = corners[(s + 1) % 4];
    return [c1, c2, { x: BOARD_CENTER, y: BOARD_CENTER }];
  }
  const s = ((seat % boardSize) + boardSize) % boardSize;
  return [
    armPoint(s, boardSize, 0, -1.5),
    armPoint(s, boardSize, 0, 1.5),
    { x: BOARD_CENTER, y: BOARD_CENTER },
  ];
}

export function goalPoint(seat: number, boardSize: BoardSize = 4): UnitPoint {
  if (boardSize === 4) {
    return GOAL_POINTS[((seat % 4) + 4) % 4] ?? { x: BOARD_CENTER, y: BOARD_CENTER };
  }
  const { rIn } = radialMetrics(boardSize);
  const theta = armAngleRad(seat, boardSize);
  const dist = rIn * 0.56;
  return {
    x: BOARD_CENTER + Math.cos(theta) * dist,
    y: BOARD_CENTER + Math.sin(theta) * dist,
  };
}

export function trackPoint(absoluteCell: number, boardSize: BoardSize = 4): UnitPoint {
  if (boardSize === 4) {
    const cell = TRACK_COORDS[((absoluteCell % 52) + 52) % 52];
    return cellPoint(cell);
  }
  const { arm, l, s } = trackSlotFor(absoluteCell, boardSize);
  return armPoint(arm, boardSize, l, s);
}

export function trackCellQuad(
  absoluteCell: number,
  boardSize: BoardSize = 4
): [UnitPoint, UnitPoint, UnitPoint, UnitPoint] {
  if (boardSize === 4) {
    const cell = TRACK_COORDS[((absoluteCell % 52) + 52) % 52];
    return [
      { x: cell.col, y: cell.row },
      { x: cell.col + 1, y: cell.row },
      { x: cell.col + 1, y: cell.row + 1 },
      { x: cell.col, y: cell.row + 1 },
    ];
  }
  const { arm, l, s } = trackSlotFor(absoluteCell, boardSize);
  return armCellQuad(arm, boardSize, l, s);
}

export function trackCellAngle(absoluteCell: number, boardSize: BoardSize = 4): number {
  if (boardSize === 4) return 0;
  const { arm } = trackSlotFor(absoluteCell, boardSize);
  return armAngleRad(arm, boardSize);
}

export function trackCellForProgress(
  seat: number,
  progress: number,
  boardSize: BoardSize = 4
): number {
  const pathLen = pathLengthFor(boardSize);
  return (startOffsetFor(seat) + progress) % pathLen;
}

export function homeLanePoint(
  seat: number,
  progress: number,
  boardSize: BoardSize = 4
): UnitPoint {
  const step = Math.min(4, Math.max(0, progress - 1));
  if (boardSize === 4) {
    return cellPoint(HOME_LANE_COORDS[seat][step]);
  }
  // Progress 1..5 walks inward from l=4.5 down to l=0.5 along s=0
  return armPoint(seat, boardSize, 4.5 - step, 0);
}

export function homeLaneCellQuad(
  seat: number,
  step0to4: number,
  boardSize: BoardSize = 4
): [UnitPoint, UnitPoint, UnitPoint, UnitPoint] {
  const step = Math.min(4, Math.max(0, step0to4));
  if (boardSize === 4) {
    const cell = HOME_LANE_COORDS[seat][step];
    return [
      { x: cell.col, y: cell.row },
      { x: cell.col + 1, y: cell.row },
      { x: cell.col + 1, y: cell.row + 1 },
      { x: cell.col, y: cell.row + 1 },
    ];
  }
  return armCellQuad(seat, boardSize, 4.5 - step, 0);
}

/** Wedge/trapezoid yard boundary for Seat `seat` on 6P/8P boards (or corner square for 4P). */
export function yardPolygon(seat: number, boardSize: BoardSize = 4): UnitPoint[] {
  if (boardSize === 4) {
    const r = YARD_RECTS[((seat % 4) + 4) % 4];
    return [
      { x: r.x, y: r.y },
      { x: r.x + r.w, y: r.y },
      { x: r.x + r.w, y: r.y + r.h },
      { x: r.x, y: r.y + r.h },
    ];
  }
  const { cellU, halfAngle, armOuter } = radialMetrics(boardSize);
  const bisector = armAngleRad(seat, boardSize) + halfAngle;
  const edgeD = 1.5 * cellU + (boardSize === 6 ? 0.16 : 0.14);
  const rInner = boardSize === 6 ? 3.85 : 4.22;
  const rOuter = Math.min(armOuter - 0.06, boardRadiusUnits(boardSize) - 0.34);
  const widthAt = (u: number) => Math.max(0.25, (u * Math.sin(halfAngle) - edgeD) / Math.cos(halfAngle));
  const w0 = widthAt(rInner);
  const w1 = widthAt(rOuter);
  const toWorld = (u: number, v: number): UnitPoint => {
    const bx = Math.cos(bisector);
    const by = Math.sin(bisector);
    const tx = -Math.sin(bisector);
    const ty = Math.cos(bisector);
    return {
      x: BOARD_CENTER + bx * u + tx * v,
      y: BOARD_CENTER + by * u + ty * v,
    };
  };
  return [
    toWorld(rInner, -w0),
    toWorld(rOuter, -w1),
    toWorld(rOuter + (boardSize === 6 ? 0.24 : 0.16), 0),
    toWorld(rOuter, w1),
    toWorld(rInner, w0),
  ];
}

export function yardCenter(seat: number, boardSize: BoardSize = 4): UnitPoint {
  if (boardSize === 4) {
    const r = YARD_RECTS[((seat % 4) + 4) % 4];
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  }
  const halfAngle = Math.PI / boardSize;
  const bisector = armAngleRad(seat, boardSize) + halfAngle;
  const rMid = boardSize === 6 ? 5.52 : 5.66;
  return {
    x: BOARD_CENTER + Math.cos(bisector) * rMid,
    y: BOARD_CENTER + Math.sin(bisector) * rMid,
  };
}

export function baseSocketsForSeat(
  seat: number,
  boardSize: BoardSize = 4
): readonly UnitPoint[] {
  if (boardSize === 4) {
    return BASE_SOCKETS[((seat % 4) + 4) % 4] ?? BASE_SOCKETS[0];
  }
  const halfAngle = Math.PI / boardSize;
  const bisector = armAngleRad(seat, boardSize) + halfAngle;
  const bx = Math.cos(bisector);
  const by = Math.sin(bisector);
  const tx = -Math.sin(bisector);
  const ty = Math.cos(bisector);
  const toWorld = (u: number, v: number): UnitPoint => ({
    x: BOARD_CENTER + bx * u + tx * v,
    y: BOARD_CENTER + by * u + ty * v,
  });
  if (boardSize === 6) {
    return [
      toWorld(4.76, -0.42),
      toWorld(4.76, 0.42),
      toWorld(5.76, -0.68),
      toWorld(5.76, 0.68),
    ];
  }
  return [
    toWorld(4.95, -0.32),
    toWorld(4.95, 0.32),
    toWorld(5.78, -0.48),
    toWorld(5.78, 0.48),
  ];
}

/** Authoritative resting position of a token, in board units. */
export function tokenPoint(
  pos: BoardToken,
  seat: number,
  tokenIdx: number,
  boardSize: BoardSize = 4
): UnitPoint {
  if (pos.kind === 'base') {
    return baseSocketsForSeat(seat, boardSize)[tokenIdx] ?? { x: 2.5, y: 2.5 };
  }
  if (pos.kind === 'home') {
    if (pos.progress >= 6) return goalPoint(seat, boardSize);
    return homeLanePoint(seat, pos.progress, boardSize);
  }
  return trackPoint(trackCellForProgress(seat, pos.progress, boardSize), boardSize);
}

/** Stable key for "which resting spot does this token occupy", used for stacking. */
export function occupancyKey(
  pos: BoardToken,
  seat: number,
  tokenIdx: number,
  boardSize: BoardSize = 4
): string {
  // Every yard pawn has its own socket, so a base pawn never shares a spot.
  if (pos.kind === 'base') return `base-${seat}-${tokenIdx}`;
  if (pos.kind === 'home') {
    if (pos.progress >= 6) return `goal-${seat}`;
    return `lane-${seat}-${Math.min(4, Math.max(0, pos.progress - 1))}`;
  }
  return `track-${trackCellForProgress(seat, pos.progress, boardSize)}`;
}

/** Offsets (board units) and scale factor for stacked pawns. */
export function stackOffset(
  index: number,
  count: number,
  packed: boolean,
  boardSize: BoardSize = 4
): UnitPoint {
  if (count <= 1) return { x: 0, y: 0 };
  const scale = boardCellUnits(boardSize);
  if (packed) {
    const row = Math.floor(index / 2);
    const col = index % 2;
    const spread = (count > 2 ? 0.17 : 0.14) * scale;
    return { x: col === 0 ? -spread : spread, y: row === 0 ? -spread : spread };
  }
  const table: UnitPoint[] = [
    { x: -0.085 * scale, y: -0.085 * scale },
    { x: 0.06 * scale, y: 0.06 * scale },
    { x: 0, y: 0 },
    { x: 0.085 * scale, y: -0.06 * scale },
  ];
  return table[Math.min(index, table.length - 1)];
}

/**
 * Every board point a pawn passes through for an authoritative state change.
 * A deployment starts on the yard socket and arcs onto the start cell; a normal
 * move walks the outer track cell by cell; entering `home` walks the lane and
 * then the goal quadrant.
 */
export function tokenWaypoints(
  from: BoardToken,
  to: BoardToken,
  seat: number,
  tokenIdx: number,
  boardSize: BoardSize = 4
): UnitPoint[] {
  const points: UnitPoint[] = [];
  const maxTrack = maxPathProgressFor(boardSize);

  if (from.kind === 'base' && to.kind === 'path') {
    const start = tokenPoint(from, seat, tokenIdx, boardSize);
    const end = tokenPoint(to, seat, tokenIdx, boardSize);
    // Apex of the launch arc, expressed as an intermediate waypoint.
    return [start, { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 - 0.5 }, end];
  }

  if (from.kind === 'path') {
    const startProgress = from.progress;
    const endProgress = to.kind === 'path' ? to.progress : maxTrack + to.progress;
    points.push(tokenPoint(from, seat, tokenIdx, boardSize));
    for (let p = startProgress + 1; p <= endProgress; p += 1) {
      if (p <= maxTrack) {
        points.push(trackPoint(trackCellForProgress(seat, p, boardSize), boardSize));
      } else if (p - maxTrack >= 6) {
        points.push(goalPoint(seat, boardSize));
      } else {
        points.push(homeLanePoint(seat, p - maxTrack, boardSize));
      }
    }
    return points;
  }

  if (from.kind === 'home') {
    const startProgress = from.progress;
    const endProgress = to.progress;
    points.push(tokenPoint(from, seat, tokenIdx, boardSize));
    for (let p = startProgress + 1; p <= endProgress; p += 1) {
      if (p >= 6) points.push(goalPoint(seat, boardSize));
      else points.push(homeLanePoint(seat, p, boardSize));
    }
    return points;
  }

  return [tokenPoint(to, seat, tokenIdx, boardSize)];
}

/** A captured pawn walks the outer track back to its yard socket. */
export function captureWaypoints(
  from: BoardToken,
  seat: number,
  tokenIdx: number,
  boardSize: BoardSize = 4
): UnitPoint[] {
  const points: UnitPoint[] = [];
  if (from.kind === 'path') {
    for (let p = from.progress; p >= 0; p -= 1) {
      points.push(trackPoint(trackCellForProgress(seat, p, boardSize), boardSize));
    }
  } else {
    points.push(tokenPoint(from, seat, tokenIdx, boardSize));
  }
  points.push(baseSocketsForSeat(seat, boardSize)[tokenIdx] ?? { x: 2.5, y: 2.5 });
  return points;
}

