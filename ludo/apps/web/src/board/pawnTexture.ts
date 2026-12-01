import { Container, Graphics, Renderer, Texture } from 'pixi.js';
import type { SeatStyle } from './palette';

/**
 * Pawn art, drawn in the same 40x54 space as the original SVG so proportions,
 * plinth and gloss stay identical. Each seat is rendered once into a GPU
 * texture; every pawn on the board is a Sprite sharing that texture, which
 * keeps a move to a couple of draw calls and avoids re-tessellating vector art
 * on every frame (the cause of the jank in the SVG implementation).
 */
const PAWN_W = 40;
const PAWN_H = 54;
const S = 2.5;

type PawnPalette = {
  head: string;
  headDark: string;
  body: string;
  bodyLight: string;
  base: string;
  baseLight: string;
  stroke: string;
  rim: string;
};

export const PAWN_PALETTES: readonly PawnPalette[] = [
  {
    head: '#ef4431',
    headDark: '#a6160e',
    body: '#e53322',
    bodyLight: '#ff7b6b',
    base: '#bd2115',
    baseLight: '#f45e4d',
    stroke: '#0e2440',
    rim: '#ffe1dc',
  },
  {
    head: '#188e61',
    headDark: '#0b5136',
    body: '#158258',
    bodyLight: '#49c392',
    base: '#0f6544',
    baseLight: '#2da677',
    stroke: '#0e2440',
    rim: '#d9f7ea',
  },
  {
    head: '#ffc226',
    headDark: '#bf7c05',
    body: '#f7b618',
    bodyLight: '#ffe885',
    base: '#d8910a',
    baseLight: '#ffd257',
    stroke: '#0e2440',
    rim: '#fff8d4',
  },
  {
    head: '#1d6fd1',
    headDark: '#093b78',
    body: '#1660b8',
    bodyLight: '#68afff',
    base: '#0f4991',
    baseLight: '#3c8ce8',
    stroke: '#0e2440',
    rim: '#d9ecff',
  },
];

export const PAWN_TEXTURE_ASPECT = PAWN_W / PAWN_H;

function drawPawn(pal: PawnPalette): Graphics {
  const g = new Graphics();
  const p = (v: number) => v * S;

  // Contact shadow on the tile.
  g.ellipse(p(20), p(49.4), p(13.6), p(3.1)).fill({ color: '#06030f', alpha: 0.24 });

  // Rounded plinth.
  g.ellipse(p(20), p(44.6), p(15.6), p(5.7)).fill(pal.base).stroke({ width: p(1.5), color: pal.stroke });
  g.ellipse(p(20), p(42.9), p(13.4), p(4.2)).fill({ color: pal.baseLight, alpha: 0.55 });
  g.ellipse(p(20), p(43.4), p(12.2), p(2.6)).fill({ color: '#ffffff', alpha: 0.16 });

  // Flared body (same path as the SVG).
  g.moveTo(p(20), p(22.6));
  g.bezierCurveTo(p(16.4), p(22.6), p(13.3), p(27.6), p(11.6), p(35));
  g.bezierCurveTo(p(10.7), p(38.9), p(10.2), p(42), p(10.5), p(43.5));
  g.bezierCurveTo(p(16.3), p(45.9), p(23.7), p(45.9), p(29.5), p(43.5));
  g.bezierCurveTo(p(29.8), p(42), p(29.3), p(38.9), p(28.4), p(35));
  g.bezierCurveTo(p(26.7), p(27.6), p(23.6), p(22.6), p(20), p(22.6));
  g.closePath();
  g.fill(pal.body).stroke({ width: p(1.7), color: pal.stroke });

  // Vertical gloss down the body.
  g.moveTo(p(15.4), p(27.4));
  g.bezierCurveTo(p(13.7), p(31.4), p(12.6), p(35.1), p(12), p(37.8));
  g.stroke({ width: p(2.8), color: '#ffffff', alpha: 0.45, cap: 'round' });

  // Cream band around the skirt.
  g.moveTo(p(11.4), p(37.2));
  g.bezierCurveTo(p(16.5), p(39.4), p(23.5), p(39.4), p(28.6), p(37.2));
  g.lineTo(p(29.1), p(41.4));
  g.bezierCurveTo(p(23.2), p(44), p(16.8), p(44), p(10.9), p(41.4));
  g.closePath();
  g.fill('#f4e6c6').stroke({ width: p(1), color: pal.stroke });
  g.moveTo(p(11.8), p(38.3));
  g.bezierCurveTo(p(16.7), p(40.3), p(23.3), p(40.3), p(28.2), p(38.3));
  g.stroke({ width: p(0.9), color: '#ffffff', alpha: 0.85, cap: 'round' });

  // Lacquered head.
  g.circle(p(20), p(14), p(11.2)).fill(pal.head).stroke({ width: p(1.6), color: pal.stroke });
  g.circle(p(20), p(16.6), p(9.4)).fill({ color: pal.headDark, alpha: 0.35 });
  g.circle(p(20), p(13.2), p(9.4)).fill({ color: pal.head, alpha: 0.9 });
  g.ellipse(p(15.6), p(9.2), p(4.4), p(2.8)).fill({ color: '#ffffff', alpha: 0.8 });
  g.circle(p(13.9), p(15), p(1.3)).fill({ color: '#ffffff', alpha: 0.42 });
  g.circle(p(20), p(14), p(11.2)).stroke({ width: p(1.6), color: pal.stroke });

  return g;
}

/** One texture per seat, generated at 2x for crisp pawns on retina screens. */
export function createPawnTextures(renderer: Renderer): Texture[] {
  return PAWN_PALETTES.map((pal) => {
    const art = drawPawn(pal);
    const texture = renderer.generateTexture({ target: art, resolution: 2, antialias: true });
    art.destroy();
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

export type { SeatStyle };
