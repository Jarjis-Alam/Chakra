import { Texture } from 'pixi.js';
import type { Renderer } from 'pixi.js';
import type { PawnSkinId, SeatStyle } from './palette';
import type { SeasonalEditionId } from '../seasonalTheme';

/**
 * Mughal gold-inlaid lacquerware pawn artwork drawn in a 40x54 logical space
 * (matching PAWN_TEXTURE_ASPECT) onto a high-DPI 2D canvas texture per seat.
 * Keeping identical aspect and silhouette bounds preserves BoardScene scaling,
 * compact socket clearance, and click hitAreas across all viewports.
 */
const PAWN_W = 40;
const PAWN_H = 54;
const CANVAS_SCALE = 8; // 320 x 432 px canvas for crisp gold filigree downscaling

type PawnPalette = {
  /** Lacquer gradient stops (lit highlight -> rich mid -> deep shadow edge). */
  lacquerHi: string;
  lacquerMid: string;
  lacquerDeep: string;
  /** Enamel recess color for band dots, frieze arches & embossed motif shadow. */
  enamelDark: string;
  /** Crisp outer ink outline. */
  ink: string;
  /** Metallic gold inlay gradient stops. */
  goldHi: string;
  goldMid: string;
  goldDeep: string;
  /** Subtle edge stroke on gold inlay so it stays sharp on Amber/Gold pawns. */
  goldEdge: string;
};

export const PAWN_PALETTES: readonly PawnPalette[] = [
  // Seat 0: Ruby Crimson Lacquer
  {
    lacquerHi: '#f44736',
    lacquerMid: '#c61b14',
    lacquerDeep: '#6c0806',
    enamelDark: '#5d0907',
    ink: '#240705',
    goldHi: '#fff09c',
    goldMid: '#f3be34',
    goldDeep: '#a66806',
    goldEdge: '#7a190c',
  },
  // Seat 1: Emerald Lacquer
  {
    lacquerHi: '#24a36d',
    lacquerMid: '#0d6d43',
    lacquerDeep: '#04351e',
    enamelDark: '#04361f',
    ink: '#061d12',
    goldHi: '#fff09c',
    goldMid: '#f3be34',
    goldDeep: '#a66806',
    goldEdge: '#074026',
  },
  // Seat 2: Saffron Amber Lacquer (rich burnt-gold body so pale gold filigree pops)
  {
    lacquerHi: '#ffbe2c',
    lacquerMid: '#de830d',
    lacquerDeep: '#8c4403',
    enamelDark: '#692f02',
    ink: '#301402',
    goldHi: '#fffad0',
    goldMid: '#ffe26d',
    goldDeep: '#d49a18',
    goldEdge: '#753803',
  },
  // Seat 3: Royal Sapphire Lacquer
  {
    lacquerHi: '#2c7fe2',
    lacquerMid: '#0e52a3',
    lacquerDeep: '#05255a',
    enamelDark: '#06285f',
    ink: '#061530',
    goldHi: '#fff09c',
    goldMid: '#f3be34',
    goldDeep: '#a66806',
    goldEdge: '#08336e',
  },
  // Seat 4: Royal Amethyst Lacquer (Purple)
  {
    lacquerHi: '#b388ff',
    lacquerMid: '#7c3aed',
    lacquerDeep: '#3b0764',
    enamelDark: '#2e1065',
    ink: '#1a063b',
    goldHi: '#fff09c',
    goldMid: '#f3be34',
    goldDeep: '#a66806',
    goldEdge: '#4c1d95',
  },
  // Seat 5: Marigold Vermilion Lacquer (Orange)
  {
    lacquerHi: '#ff9e4a',
    lacquerMid: '#e85d04',
    lacquerDeep: '#7c2d12',
    enamelDark: '#5a1e08',
    ink: '#2d0d04',
    goldHi: '#fff4ba',
    goldMid: '#f5c43d',
    goldDeep: '#b07208',
    goldEdge: '#6b290b',
  },
  // Seat 6: Peacock Turquoise Lacquer (Teal)
  {
    lacquerHi: '#4ce0f5',
    lacquerMid: '#0891b2',
    lacquerDeep: '#0e4152',
    enamelDark: '#083344',
    ink: '#041f2a',
    goldHi: '#fff09c',
    goldMid: '#f3be34',
    goldDeep: '#a66806',
    goldEdge: '#155e75',
  },
  // Seat 7: Lotus Rose Lacquer (Pink)
  {
    lacquerHi: '#ff78bd',
    lacquerMid: '#db2777',
    lacquerDeep: '#6b0f37',
    enamelDark: '#500724',
    ink: '#2c0414',
    goldHi: '#fff09c',
    goldMid: '#f3be34',
    goldDeep: '#a66806',
    goldEdge: '#831843',
  },
];

const GEMSTONE_PALETTES: readonly PawnPalette[] = [
  {
    lacquerHi: '#ff7b6b',
    lacquerMid: '#e12d39',
    lacquerDeep: '#6e0b1a',
    enamelDark: '#470610',
    ink: '#24050c',
    goldHi: '#ffffff',
    goldMid: '#e2e8f0',
    goldDeep: '#94a3b8',
    goldEdge: '#475569',
  },
  {
    lacquerHi: '#5ae6a9',
    lacquerMid: '#109964',
    lacquerDeep: '#06472e',
    enamelDark: '#042f1e',
    ink: '#041f14',
    goldHi: '#ffffff',
    goldMid: '#e2e8f0',
    goldDeep: '#94a3b8',
    goldEdge: '#064e3b',
  },
  {
    lacquerHi: '#ffe57f',
    lacquerMid: '#f59e0b',
    lacquerDeep: '#8c4403',
    enamelDark: '#5b2803',
    ink: '#2d1302',
    goldHi: '#ffffff',
    goldMid: '#fef3c7',
    goldDeep: '#d97706',
    goldEdge: '#78350f',
  },
  {
    lacquerHi: '#7dd3fc',
    lacquerMid: '#1d6ce0',
    lacquerDeep: '#092d6e',
    enamelDark: '#061d4a',
    ink: '#051433',
    goldHi: '#ffffff',
    goldMid: '#e0f2fe',
    goldDeep: '#93c5fd',
    goldEdge: '#1e3a8a',
  },
  {
    lacquerHi: '#ddd6fe',
    lacquerMid: '#8b5cf6',
    lacquerDeep: '#4c1d95',
    enamelDark: '#2e1065',
    ink: '#170736',
    goldHi: '#ffffff',
    goldMid: '#ede9fe',
    goldDeep: '#c4b5fd',
    goldEdge: '#4c1d95',
  },
  {
    lacquerHi: '#fed7aa',
    lacquerMid: '#f97316',
    lacquerDeep: '#9a3412',
    enamelDark: '#6c220a',
    ink: '#331004',
    goldHi: '#ffffff',
    goldMid: '#ffedd5',
    goldDeep: '#fdba74',
    goldEdge: '#9a3412',
  },
  {
    lacquerHi: '#a5f3fc',
    lacquerMid: '#06b6d4',
    lacquerDeep: '#155e75',
    enamelDark: '#083344',
    ink: '#041f2a',
    goldHi: '#ffffff',
    goldMid: '#cffafe',
    goldDeep: '#67e8f9',
    goldEdge: '#155e75',
  },
  {
    lacquerHi: '#fbcfe8',
    lacquerMid: '#ec4899',
    lacquerDeep: '#831843',
    enamelDark: '#500724',
    ink: '#2d0415',
    goldHi: '#ffffff',
    goldMid: '#fce7f3',
    goldDeep: '#f9a8d4',
    goldEdge: '#831843',
  },
];

const BRASS_PALETTES: readonly PawnPalette[] = [
  {
    lacquerHi: '#fff0aa',
    lacquerMid: '#d99b26',
    lacquerDeep: '#784806',
    enamelDark: '#5b1312',
    ink: '#2c1704',
    goldHi: '#ff6f5e',
    goldMid: '#d92820',
    goldDeep: '#85100c',
    goldEdge: '#470907',
  },
  {
    lacquerHi: '#fff0aa',
    lacquerMid: '#d99b26',
    lacquerDeep: '#784806',
    enamelDark: '#08452d',
    ink: '#2c1704',
    goldHi: '#42d392',
    goldMid: '#138252',
    goldDeep: '#094b2e',
    goldEdge: '#052b1a',
  },
  {
    lacquerHi: '#fff5bf',
    lacquerMid: '#e3a62b',
    lacquerDeep: '#875106',
    enamelDark: '#1a2740',
    ink: '#2c1704',
    goldHi: '#ffd966',
    goldMid: '#e07a16',
    goldDeep: '#944306',
    goldEdge: '#4f2102',
  },
  {
    lacquerHi: '#fff0aa',
    lacquerMid: '#d99b26',
    lacquerDeep: '#784806',
    enamelDark: '#0b2554',
    ink: '#2c1704',
    goldHi: '#6cb2ff',
    goldMid: '#1d66c2',
    goldDeep: '#0b3878',
    goldEdge: '#062047',
  },
  {
    lacquerHi: '#fff0aa',
    lacquerMid: '#d99b26',
    lacquerDeep: '#784806',
    enamelDark: '#2e1065',
    ink: '#2c1704',
    goldHi: '#c4b5fd',
    goldMid: '#7c3aed',
    goldDeep: '#4c1d95',
    goldEdge: '#2e1065',
  },
  {
    lacquerHi: '#fff0aa',
    lacquerMid: '#d99b26',
    lacquerDeep: '#784806',
    enamelDark: '#6c220a',
    ink: '#2c1704',
    goldHi: '#fdba74',
    goldMid: '#ea580c',
    goldDeep: '#9a3412',
    goldEdge: '#4f1b06',
  },
  {
    lacquerHi: '#fff0aa',
    lacquerMid: '#d99b26',
    lacquerDeep: '#784806',
    enamelDark: '#083344',
    ink: '#2c1704',
    goldHi: '#67e8f9',
    goldMid: '#0891b2',
    goldDeep: '#155e75',
    goldEdge: '#083344',
  },
  {
    lacquerHi: '#fff0aa',
    lacquerMid: '#d99b26',
    lacquerDeep: '#784806',
    enamelDark: '#500724',
    ink: '#2c1704',
    goldHi: '#f9a8d4',
    goldMid: '#db2777',
    goldDeep: '#831843',
    goldEdge: '#500724',
  },
];

const PEARL_PALETTES: readonly PawnPalette[] = [
  {
    lacquerHi: '#ffffff',
    lacquerMid: '#f4e6dc',
    lacquerDeep: '#cfb4aa',
    enamelDark: '#7a1914',
    ink: '#3a1414',
    goldHi: '#ff7d6b',
    goldMid: '#d62d24',
    goldDeep: '#8a140f',
    goldEdge: '#590b08',
  },
  {
    lacquerHi: '#ffffff',
    lacquerMid: '#e2f2eb',
    lacquerDeep: '#a7cabd',
    enamelDark: '#0c4d34',
    ink: '#0f2f24',
    goldHi: '#46d395',
    goldMid: '#137c51',
    goldDeep: '#094b30',
    goldEdge: '#052e1d',
  },
  {
    lacquerHi: '#ffffff',
    lacquerMid: '#faf0d6',
    lacquerDeep: '#d4bd8a',
    enamelDark: '#694004',
    ink: '#362105',
    goldHi: '#ffe066',
    goldMid: '#e39612',
    goldDeep: '#9c5b04',
    goldEdge: '#5e3502',
  },
  {
    lacquerHi: '#ffffff',
    lacquerMid: '#e2edf9',
    lacquerDeep: '#a4bddb',
    enamelDark: '#0e336b',
    ink: '#102347',
    goldHi: '#74b7ff',
    goldMid: '#1c63c4',
    goldDeep: '#0c397d',
    goldEdge: '#07224d',
  },
  {
    lacquerHi: '#ffffff',
    lacquerMid: '#ede9fe',
    lacquerDeep: '#c4b5fd',
    enamelDark: '#3b0764',
    ink: '#240b4d',
    goldHi: '#c4b5fd',
    goldMid: '#7c3aed',
    goldDeep: '#4c1d95',
    goldEdge: '#2e1065',
  },
  {
    lacquerHi: '#ffffff',
    lacquerMid: '#ffedd5',
    lacquerDeep: '#fdba74',
    enamelDark: '#7c2d12',
    ink: '#431407',
    goldHi: '#fdba74',
    goldMid: '#ea580c',
    goldDeep: '#9a3412',
    goldEdge: '#5a1e08',
  },
  {
    lacquerHi: '#ffffff',
    lacquerMid: '#cffafe',
    lacquerDeep: '#67e8f9',
    enamelDark: '#0e4152',
    ink: '#083344',
    goldHi: '#67e8f9',
    goldMid: '#0891b2',
    goldDeep: '#155e75',
    goldEdge: '#083344',
  },
  {
    lacquerHi: '#ffffff',
    lacquerMid: '#fce7f3',
    lacquerDeep: '#f9a8d4',
    enamelDark: '#6b0f37',
    ink: '#4a0622',
    goldHi: '#f9a8d4',
    goldMid: '#db2777',
    goldDeep: '#831843',
    goldEdge: '#500724',
  },
];

export const PAWN_TEXTURE_ASPECT = PAWN_W / PAWN_H;

/** Metallic horizontal/diagonal gold fill covering the given local rectangle. */
function makeGoldGradient(
  ctx: CanvasRenderingContext2D,
  pal: PawnPalette,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): CanvasGradient {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, pal.goldDeep);
  grad.addColorStop(0.28, pal.goldMid);
  grad.addColorStop(0.46, pal.goldHi);
  grad.addColorStop(0.68, pal.goldMid);
  grad.addColorStop(1, pal.goldDeep);
  return grad;
}

/**
 * Draw a symmetric 5-petal Mughal lotus plus lower diamond jewel centered at (cx, cy).
 * Scale `sx`/`sy` allows slight vertical compression when projected onto curved surfaces.
 */
function traceLotusMotif(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sx: number,
  sy: number
): void {
  // Center vertical crown petal
  ctx.beginPath();
  ctx.moveTo(cx, cy - 5.2 * sy);
  ctx.bezierCurveTo(cx + 1.55 * sx, cy - 3.3 * sy, cx + 1.45 * sx, cy - 1.1 * sy, cx, cy);
  ctx.bezierCurveTo(cx - 1.45 * sx, cy - 1.1 * sy, cx - 1.55 * sx, cy - 3.3 * sy, cx, cy - 5.2 * sy);
  ctx.closePath();

  // Inner left & right petals
  for (const dir of [-1, 1] as const) {
    ctx.moveTo(cx + dir * 0.45 * sx, cy - 0.1 * sy);
    ctx.bezierCurveTo(
      cx + dir * 2.55 * sx,
      cy - 1.2 * sy,
      cx + dir * 3.55 * sx,
      cy - 3.0 * sy,
      cx + dir * 3.25 * sx,
      cy - 4.35 * sy
    );
    ctx.bezierCurveTo(
      cx + dir * 1.9 * sx,
      cy - 3.55 * sy,
      cx + dir * 1.15 * sx,
      cy - 2.0 * sy,
      cx + dir * 0.45 * sx,
      cy - 0.1 * sy
    );
    ctx.closePath();

    // Outer sweeping scroll petals
    ctx.moveTo(cx + dir * 0.9 * sx, cy + 0.15 * sy);
    ctx.bezierCurveTo(
      cx + dir * 3.55 * sx,
      cy - 0.15 * sy,
      cx + dir * 5.2 * sx,
      cy - 1.15 * sy,
      cx + dir * 5.6 * sx,
      cy - 2.65 * sy
    );
    ctx.bezierCurveTo(
      cx + dir * 4.15 * sx,
      cy - 2.35 * sy,
      cx + dir * 2.45 * sx,
      cy - 1.35 * sy,
      cx + dir * 0.9 * sx,
      cy + 0.15 * sy
    );
    ctx.closePath();
  }

  // Lower jewel diamond beneath lotus base
  ctx.moveTo(cx, cy + 0.4 * sy);
  ctx.lineTo(cx + 0.92 * sx, cy + 1.3 * sy);
  ctx.lineTo(cx, cy + 2.2 * sy);
  ctx.lineTo(cx - 0.92 * sx, cy + 1.3 * sy);
  ctx.closePath();
}

function drawLotusInlay(
  ctx: CanvasRenderingContext2D,
  pal: PawnPalette,
  cx: number,
  cy: number,
  sx: number,
  sy: number
): void {
  // Subtle recessed dark drop for carved inlay depth
  ctx.save();
  traceLotusMotif(ctx, cx, cy + 0.28 * sy, sx, sy);
  ctx.fillStyle = pal.enamelDark;
  ctx.globalAlpha = 0.72;
  ctx.fill();
  ctx.restore();

  traceLotusMotif(ctx, cx, cy, sx, sy);
  ctx.fillStyle = makeGoldGradient(ctx, pal, cx - 5.5 * sx, cy - 4 * sy, cx + 5.5 * sx, cy + 2 * sy);
  ctx.fill();
  ctx.lineWidth = 0.34;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = pal.goldEdge;
  ctx.stroke();

  // Faceted jewel center glinting inside the inlaid lotus motif
  ctx.beginPath();
  ctx.arc(cx, cy - 1.15 * sy, 0.9 * sx, 0, Math.PI * 2);
  ctx.fillStyle = pal.goldHi;
  ctx.fill();
  ctx.lineWidth = 0.28;
  ctx.strokeStyle = pal.enamelDark;
  ctx.stroke();
}

/** Trace the continuous flared bell skirt of the pawn (in 40x54 logical space). */
function traceBodyPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.moveTo(14.0, 22.8);
  ctx.bezierCurveTo(12.2, 27.6, 8.2, 34.4, 5.2, 41.6);
  ctx.bezierCurveTo(3.9, 44.7, 3.6, 46.8, 4.9, 48.2);
  ctx.bezierCurveTo(9.2, 51.3, 30.8, 51.3, 35.1, 48.2);
  ctx.bezierCurveTo(36.4, 46.8, 36.1, 44.7, 34.8, 41.6);
  ctx.bezierCurveTo(31.8, 34.4, 27.8, 27.6, 26.0, 22.8);
  ctx.closePath();
}

/** Curved horizontal ribbon band spanning x=[xL, xR] dipping through (20, yMid). */
function fillCurvedBand(
  ctx: CanvasRenderingContext2D,
  pal: PawnPalette,
  xL: number,
  xR: number,
  yMid: number,
  lift: number,
  thickness: number
): void {
  const halfT = thickness / 2;
  const cx = (xL + xR) / 2;
  const yEdgeTop = yMid - halfT - lift;
  const yEdgeBot = yMid + halfT - lift;

  ctx.beginPath();
  ctx.moveTo(xL, yEdgeTop);
  ctx.quadraticCurveTo(cx, yMid - halfT + lift, xR, yEdgeTop);
  ctx.lineTo(xR, yEdgeBot);
  ctx.quadraticCurveTo(cx, yMid + halfT + lift, xL, yEdgeBot);
  ctx.closePath();

  ctx.fillStyle = makeGoldGradient(ctx, pal, xL, yMid, xR, yMid);
  ctx.fill();
  ctx.lineWidth = 0.38;
  ctx.strokeStyle = pal.goldEdge;
  ctx.stroke();
}

function drawPawnCanvas(
  pal: PawnPalette,
  skin: PawnSkinId = 'lacquer',
  seasonalEdition: SeasonalEditionId = 'classic'
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = PAWN_W * CANVAS_SCALE;
  canvas.height = PAWN_H * CANVAS_SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.scale(CANVAS_SCALE, CANVAS_SCALE);

  // 1. Soft warm ground shadow under the base
  const shadowGrad = ctx.createRadialGradient(20, 50.2, 4, 20, 50.2, 17);
  shadowGrad.addColorStop(0, 'rgba(20, 11, 5, 0.34)');
  shadowGrad.addColorStop(0.68, 'rgba(20, 11, 5, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(20, 11, 5, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(20, 50.4, 17.2, 3.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Flared Bell Skirt + Interior Shading & Inlay
  ctx.save();
  traceBodyPath(ctx);
  ctx.clip();

  // Base 3D lacquer cylinder shading
  const bodyGrad = ctx.createRadialGradient(15.2, 31.5, 2.0, 19.6, 37.5, 22.0);
  bodyGrad.addColorStop(0, pal.lacquerHi);
  bodyGrad.addColorStop(0.45, pal.lacquerMid);
  bodyGrad.addColorStop(1, pal.lacquerDeep);
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 21, PAWN_W, 32);

  // Subtle right-edge rim shading for stronger conical separation
  const edgeShade = ctx.createLinearGradient(3, 36, 37, 36);
  edgeShade.addColorStop(0, 'rgba(0, 0, 0, 0.24)');
  edgeShade.addColorStop(0.18, 'rgba(0, 0, 0, 0)');
  edgeShade.addColorStop(0.75, 'rgba(0, 0, 0, 0)');
  edgeShade.addColorStop(1, 'rgba(0, 0, 0, 0.36)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(0, 21, PAWN_W, 32);

  // Chest lotus motif on the flared skirt
  drawLotusInlay(ctx, pal, 20, 35.6, 1.32, 1.32);

  // Lower Mughal gold scalloped frieze between two curved gold bands
  // Darkened recessed backdrop for crisp separation around each scroll arch
  ctx.beginPath();
  ctx.moveTo(2, 39.3);
  ctx.quadraticCurveTo(20, 44.3, 38, 39.3);
  ctx.lineTo(38, 45.2);
  ctx.quadraticCurveTo(20, 50.2, 2, 45.2);
  ctx.closePath();
  ctx.fillStyle = pal.enamelDark;
  ctx.globalAlpha = 0.74;
  ctx.fill();
  ctx.globalAlpha = 1;

  // Repeating curved scroll arches & jewel dots around the front skirt
  const thetaPositions = [-0.98, -0.5, 0, 0.5, 0.98];
  const friezeGold = makeGoldGradient(ctx, pal, 5, 44, 35, 44);
  for (const theta of thetaPositions) {
    const t = Math.sin(theta) / Math.sin(1.22); // normalized -0.9..0.9 across skirt width
    const cosF = Math.max(0.44, Math.cos(theta));
    const ax = 20 + t * 14.4;
    const ay = 44.6 - t * t * 2.55;
    const archW = 2.25 * cosF;
    const archH = 2.3;

    // Gold scalloped arch curl
    ctx.beginPath();
    ctx.moveTo(ax - archW, ay + 1.1);
    ctx.bezierCurveTo(
      ax - archW * 0.95,
      ay - archH * 0.75,
      ax + archW * 0.95,
      ay - archH * 0.75,
      ax + archW,
      ay + 1.1
    );
    ctx.lineWidth = 0.88 * (0.74 + 0.26 * cosF);
    ctx.lineCap = 'round';
    ctx.strokeStyle = friezeGold;
    ctx.stroke();

    // Jewel dot nestled inside each arch
    ctx.beginPath();
    ctx.ellipse(ax, ay + 0.35, 0.72 * cosF, 0.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = friezeGold;
    ctx.fill();

    // Small diamond dot between neighboring arches
    if (theta < 0.8) {
      const nextT = Math.sin(theta + 0.25) / Math.sin(1.22);
      const midX = 20 + nextT * 14.4;
      const midY = 44.8 - nextT * nextT * 2.55;
      ctx.beginPath();
      ctx.arc(midX, midY, 0.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.goldMid;
      ctx.fill();
    }
  }

  // Upper & lower golden trim bands bracketing the frieze
  fillCurvedBand(ctx, pal, 2, 38, 41.8, 2.5, 1.45);
  fillCurvedBand(ctx, pal, 2, 38, 47.4, 2.5, 1.55);

  // Subtle vertical lacquer gloss down left side of skirt
  const skirtGloss = ctx.createLinearGradient(9.2, 26, 15.2, 38);
  skirtGloss.addColorStop(0, skin === 'pearl' ? 'rgba(224, 248, 255, 0.56)' : 'rgba(255, 255, 255, 0.38)');
  skirtGloss.addColorStop(0.65, 'rgba(255, 255, 255, 0.12)');
  skirtGloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = skirtGloss;
  ctx.beginPath();
  ctx.moveTo(14.5, 24.4);
  ctx.bezierCurveTo(12.3, 29.8, 8.8, 36.8, 6.9, 44.0);
  ctx.lineTo(10.8, 45.1);
  ctx.bezierCurveTo(12.2, 38.0, 14.7, 30.8, 16.4, 24.8);
  ctx.closePath();
  ctx.fill();

  if (skin === 'gemstone') {
    // Prismatic crystal facet planes across the skirt
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.beginPath();
    ctx.moveTo(15.2, 23.0);
    ctx.lineTo(20.0, 23.0);
    ctx.lineTo(17.5, 42.0);
    ctx.lineTo(8.2, 41.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.beginPath();
    ctx.moveTo(20.0, 23.0);
    ctx.lineTo(25.5, 23.0);
    ctx.lineTo(31.8, 41.5);
    ctx.lineTo(21.8, 42.0);
    ctx.closePath();
    ctx.fill();
  } else if (skin === 'brass') {
    // Horizontal lathe sheen striations for hammered royal brass
    ctx.strokeStyle = 'rgba(255, 245, 200, 0.22)';
    ctx.lineWidth = 0.45;
    for (const ry of [27.5, 31.2, 35.0, 38.8]) {
      ctx.beginPath();
      ctx.moveTo(6, ry);
      ctx.quadraticCurveTo(20, ry + 2.2, 34, ry);
      ctx.stroke();
    }
  }

  ctx.restore();

  // Outer skirt ink contour
  traceBodyPath(ctx);
  ctx.lineWidth = 1.45;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // 3. Golden Neck Ring bridging the head & flared skirt
  ctx.beginPath();
  ctx.moveTo(13.7, 21.8);
  ctx.quadraticCurveTo(20, 24.1, 26.3, 21.8);
  ctx.lineTo(26.6, 23.7);
  ctx.quadraticCurveTo(20, 26.2, 13.4, 23.7);
  ctx.closePath();
  ctx.fillStyle = makeGoldGradient(ctx, pal, 13.4, 23, 26.6, 23);
  ctx.fill();
  ctx.lineWidth = 0.95;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // 4. Spherical Head + Crown Lotus + Beaded Gold Collar
  const headX = 20;
  const headY = 13.3;
  const headR = 10.6;

  ctx.save();
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.clip();

  // 3D sphere radial lacquer shading
  const headGrad = ctx.createRadialGradient(16.0, 8.2, 1.2, 20, 14.2, 14.0);
  headGrad.addColorStop(0, pal.lacquerHi);
  headGrad.addColorStop(0.48, pal.lacquerMid);
  headGrad.addColorStop(1, pal.lacquerDeep);
  ctx.fillStyle = headGrad;
  ctx.fillRect(headX - headR - 1, headY - headR - 1, headR * 2 + 2, headR * 2 + 2);

  // Curved beaded gold collar band near bottom equator of head
  fillCurvedBand(ctx, pal, 8, 32, 20.6, 1.55, 2.75);

  // Colored enamel dots along the gold collar band (foreshortened cleanly near sphere rim)
  const collarThetas = [-0.94, -0.47, 0, 0.47, 0.94];
  for (const theta of collarThetas) {
    const t = Math.sin(theta) / Math.sin(1.15);
    const cosF = Math.max(0.48, Math.cos(theta));
    const dx = 20 + t * 9.1;
    const dy = 20.6 - t * t * 1.48;
    ctx.beginPath();
    ctx.ellipse(dx, dy, 0.85 * cosF, 0.82, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.enamelDark;
    ctx.fill();
    // Tiny upper catchlight dot
    ctx.beginPath();
    ctx.ellipse(dx - 0.15 * cosF, dy - 0.25, 0.3 * cosF, 0.24, 0, 0, Math.PI * 2);
    ctx.fillStyle = pal.goldHi;
    ctx.globalAlpha = 0.5;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Crown Mughal lotus on the dome of the head
  drawLotusInlay(ctx, pal, 20, 14.8, 1.15, 1.12);

  // Glossy specular highlights on upper-left of sphere
  ctx.save();
  ctx.translate(15.2, 6.7);
  ctx.rotate(-0.46);
  ctx.beginPath();
  ctx.ellipse(0, 0, 3.0, 1.35, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(12.2, 9.7, 0.92, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
  ctx.fill();

  // Soft warm rim bounce light along lower-right curve of the crown sphere
  ctx.beginPath();
  ctx.arc(headX, headY, headR - 1.4, 0.18, 1.18);
  ctx.strokeStyle = 'rgba(255, 240, 198, 0.38)';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();

  // Outer sphere ink contour
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.lineWidth = 1.45;
  ctx.strokeStyle = pal.ink;
  ctx.stroke();

  // Subtle realistic 3D sculpted snow cap on upper sphere curve when Winter Edition is active
  if (seasonalEdition === 'winter') {
    ctx.save();
    // Cast micro-shadow directly beneath the scalloped snow skirt onto glossy lacquer
    ctx.beginPath();
    ctx.moveTo(10.8, 9.6);
    ctx.bezierCurveTo(13.2, 11.4, 16.5, 9.4, 20.0, 10.6);
    ctx.bezierCurveTo(23.5, 11.8, 26.8, 9.5, 29.2, 9.6);
    ctx.lineTo(29.0, 8.6);
    ctx.lineTo(11.0, 8.6);
    ctx.closePath();
    ctx.fillStyle = 'rgba(11, 28, 52, 0.24)';
    ctx.fill();

    // Sculpted snowy dome path fitted naturally to top of spherical head
    const capGrad = ctx.createLinearGradient(20, 2.2, 20, 10.8);
    capGrad.addColorStop(0, '#ffffff');
    capGrad.addColorStop(0.55, '#edf6ff');
    capGrad.addColorStop(1, '#a9cde9');

    ctx.beginPath();
    ctx.moveTo(10.6, 9.2);
    ctx.bezierCurveTo(12.2, 4.4, 15.8, 2.4, 20.0, 2.4);
    ctx.bezierCurveTo(24.2, 2.4, 27.8, 4.4, 29.4, 9.2);
    ctx.bezierCurveTo(27.6, 10.2, 25.4, 8.2, 23.0, 9.3);
    ctx.bezierCurveTo(20.6, 10.4, 18.6, 8.2, 16.2, 9.4);
    ctx.bezierCurveTo(13.8, 10.5, 11.8, 9.8, 10.6, 9.2);
    ctx.closePath();
    ctx.fillStyle = capGrad;
    ctx.fill();
    ctx.lineWidth = 0.72;
    ctx.strokeStyle = '#6f9ec9';
    ctx.stroke();

    // Powdery top specular ridge
    ctx.beginPath();
    ctx.ellipse(17.5, 4.5, 3.2, 1.0, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.restore();
  }

  return canvas;
}

/** One high-DPI Mughal pawn texture per seat, skin finish, and seasonal edition, cached on the renderer. */
export function createPawnTextures(
  _renderer: Renderer,
  skin: PawnSkinId = 'lacquer',
  seasonalEdition: SeasonalEditionId = 'classic'
): Texture[] {
  const palettes =
    skin === 'gemstone'
      ? GEMSTONE_PALETTES
      : skin === 'brass'
        ? BRASS_PALETTES
        : skin === 'pearl'
          ? PEARL_PALETTES
          : PAWN_PALETTES;
  return palettes.map((pal) => {
    const canvas = drawPawnCanvas(pal, skin, seasonalEdition);
    const texture = Texture.from(canvas);
    texture.source.scaleMode = 'linear';
    texture.source.autoGenerateMipmaps = true;
    texture.source.updateMipmaps();
    return texture;
  });
}

/**
 * Soft radial glow used for legal-move highlights, capture bursts and yard
 * hints. A pre-baked texture keeps the effect to a single tinted sprite instead
 * of per-frame filters, which is what keeps Safari smooth.
 */
export function createGlowTexture(): Texture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.42)');
    gradient.addColorStop(0.75, 'rgba(255, 255, 255, 0.12)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  return Texture.from(canvas);
}

/** Pre-baked soft oval contact shadow shared across all pawn sprites for single-batch rendering. */
export function createShadowTexture(): Texture {
  const w = 64;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(w / 2, h / 2);
    ctx.scale(1, 0.45);
    const gradient = ctx.createRadialGradient(0, 0, 2, 0, 0, w / 2);
    gradient.addColorStop(0, 'rgba(5, 14, 28, 0.36)');
    gradient.addColorStop(0.65, 'rgba(5, 14, 28, 0.18)');
    gradient.addColorStop(1, 'rgba(5, 14, 28, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  return Texture.from(canvas);
}

export type { SeatStyle };
