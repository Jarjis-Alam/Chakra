import { START_OFFSETS } from '@ludo/game-engine';
import type { BoardToken } from './types';

/**
 * THE board coordinate system.
 *
 * One unit is one cell of the 15x15 grid, so the board is 15 x 15 units and the
 * centre of cell (col,row) is (col+0.5, row+0.5). Every resting position, every
 * animation waypoint and every piece of board art is derived from this file —
 * nothing else in the renderer calculates coordinates. The authoritative game
 * state only ever says `{kind, progress}`; mapping that to a board position is
 * this module's job, never the renderer's.
 */
export const BOARD_CELLS = 15;
/** Design units used to draw the board art (100 per cell, 1500 per board). */
export const CELL_DESIGN = 100;
export const BOARD_DESIGN = BOARD_CELLS * CELL_DESIGN;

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
  0: START_OFFSETS[0],
  1: START_OFFSETS[1],
  2: START_OFFSETS[2],
  3: START_OFFSETS[3],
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

export function trackPoint(absoluteCell: number): UnitPoint {
  const cell = TRACK_COORDS[((absoluteCell % 52) + 52) % 52];
  return cellPoint(cell);
}

export function trackCellForProgress(seat: number, progress: number): number {
  return (START_OFFSETS[seat] + progress) % 52;
}

export function homeLanePoint(seat: number, progress: number): UnitPoint {
  const step = Math.min(4, Math.max(0, progress - 1));
  return cellPoint(HOME_LANE_COORDS[seat][step]);
}

/** Authoritative resting position of a token, in board units. */
export function tokenPoint(pos: BoardToken, seat: number, tokenIdx: number): UnitPoint {
  if (pos.kind === 'base') {
    return BASE_SOCKETS[seat]?.[tokenIdx] ?? { x: 2.5, y: 2.5 };
  }
  if (pos.kind === 'home') {
    if (pos.progress >= 6) return GOAL_POINTS[seat] ?? { x: 7.5, y: 7.5 };
    return homeLanePoint(seat, pos.progress);
  }
  return trackPoint(trackCellForProgress(seat, pos.progress));
}

/** Stable key for "which resting spot does this token occupy", used for stacking. */
export function occupancyKey(pos: BoardToken, seat: number, tokenIdx: number): string {
  // Every yard pawn has its own socket, so a base pawn never shares a spot.
  if (pos.kind === 'base') return `base-${seat}-${tokenIdx}`;
  if (pos.kind === 'home') {
    if (pos.progress >= 6) return `goal-${seat}`;
    return `lane-${seat}-${Math.min(4, Math.max(0, pos.progress - 1))}`;
  }
  return `track-${trackCellForProgress(seat, pos.progress)}`;
}

/** Offsets (board units) and scale factor for stacked pawns. */
export function stackOffset(index: number, count: number, packed: boolean): UnitPoint {
  if (count <= 1) return { x: 0, y: 0 };
  if (packed) {
    const row = Math.floor(index / 2);
    const col = index % 2;
    const spread = count > 2 ? 0.17 : 0.14;
    return { x: col === 0 ? -spread : spread, y: row === 0 ? -spread : spread };
  }
  const table: UnitPoint[] = [
    { x: -0.085, y: -0.085 },
    { x: 0.06, y: 0.06 },
    { x: 0, y: 0 },
    { x: 0.085, y: -0.06 },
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
  tokenIdx: number
): UnitPoint[] {
  const points: UnitPoint[] = [];

  if (from.kind === 'base' && to.kind === 'path') {
    const start = tokenPoint(from, seat, tokenIdx);
    const end = tokenPoint(to, seat, tokenIdx);
    // Apex of the launch arc, expressed as an intermediate waypoint.
    return [start, { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 - 0.5 }, end];
  }

  if (from.kind === 'path') {
    const startProgress = from.progress;
    const endProgress = to.kind === 'path' ? to.progress : 50 + to.progress;
    points.push(tokenPoint(from, seat, tokenIdx));
    for (let p = startProgress + 1; p <= endProgress; p += 1) {
      if (p <= 50) points.push(trackPoint(trackCellForProgress(seat, p)));
      else if (p - 50 >= 6) points.push(GOAL_POINTS[seat]);
      else points.push(homeLanePoint(seat, p - 50));
    }
    return points;
  }

  if (from.kind === 'home') {
    const startProgress = from.progress;
    const endProgress = to.progress;
    points.push(tokenPoint(from, seat, tokenIdx));
    for (let p = startProgress + 1; p <= endProgress; p += 1) {
      if (p >= 6) points.push(GOAL_POINTS[seat]);
      else points.push(homeLanePoint(seat, p));
    }
    return points;
  }

  return [tokenPoint(to, seat, tokenIdx)];
}

/** A captured pawn walks the outer track back to its yard socket. */
export function captureWaypoints(from: BoardToken, seat: number, tokenIdx: number): UnitPoint[] {
  const points: UnitPoint[] = [];
  if (from.kind === 'path') {
    for (let p = from.progress; p >= 0; p -= 1) {
      points.push(trackPoint(trackCellForProgress(seat, p)));
    }
  } else {
    points.push(tokenPoint(from, seat, tokenIdx));
  }
  points.push(BASE_SOCKETS[seat]?.[tokenIdx] ?? { x: 2.5, y: 2.5 });
  return points;
}

