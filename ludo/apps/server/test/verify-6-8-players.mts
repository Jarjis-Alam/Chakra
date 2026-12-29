process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.CLIENT_ORIGIN = '*';

import { chromium, type Page } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import assert from 'node:assert/strict';
import { createLudoServer } from '../src/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../../web/dist');
const artifactDir =
  '/Users/munshijarjisalam/.gemini/antigravity/brain/2ceb4a3f-d798-4612-8298-8cc9b9e896a4';

const WEB_PORT = 5173;
const SERVER_PORT = 3001;

const webServer = http.createServer((req, res) => {
  let reqUrl = req.url?.split('?')[0] || '/';
  if (reqUrl === '/') reqUrl = '/index.html';
  const filePath = path.join(distPath, reqUrl);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath);
    const mime: Record<string, string> = {
      '.html': 'text/html',
      '.js': 'application/javascript',
      '.css': 'text/css',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.mp3': 'audio/mpeg',
      '.woff2': 'font/woff2',
      '.webmanifest': 'application/manifest+json',
    };
    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    fs.createReadStream(path.join(distPath, 'index.html')).pipe(res);
  }
});

async function runBoardFlow(
  page: Page,
  boardSize: 6 | 8,
  viewportName: string,
  width: number,
  height: number
) {
  await page.setViewportSize({ width, height });
  await page.goto(`http://localhost:${WEB_PORT}`, { waitUntil: 'networkidle' });

  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));

  await page.getByRole('button', { name: /Create Room/i }).first().click();
  await page.getByPlaceholder('Enter your name').fill(`Host${boardSize}P`);
  await page
    .getByRole('button', { name: boardSize === 6 ? /6P Hex/i : /8P Oct/i })
    .click();
  await page.getByRole('button', { name: /^Create Room$/i }).last().click();

  await page.waitForSelector('.lobby-jharokha-content');
  await page.getByRole('button', { name: /Fill Seats with AI/i }).click();
  await page.waitForFunction(
    (expected) => document.querySelectorAll('.royal-slot-card.occupied').length === expected,
    boardSize
  );

  await page.screenshot({
    path: path.join(artifactDir, `verify_${boardSize}p_${viewportName}_lobby.png`),
  });

  await page.getByRole('button', { name: new RegExp(`Start game \\(${boardSize} Players\\)`, 'i') }).click();
  await page.waitForSelector('.board-pixi-canvas-el');
  await page.waitForFunction(
    (expectedCount) => {
      const api = (window as unknown as { __LUDO_BOARD__?: { state: () => any } }).__LUDO_BOARD__;
      const st = api?.state();
      return st && st.ready && st.pawns.length === expectedCount;
    },
    boardSize * 4
  );
  await page.waitForTimeout(450);

  const metrics = await page.evaluate(() => {
    const api = (window as unknown as { __LUDO_BOARD__?: { state: () => any } }).__LUDO_BOARD__;
    const st = api!.state();
    const canvas = document.querySelector('.board-pixi-canvas-el') as HTMLCanvasElement;
    const rect = canvas.getBoundingClientRect();
    const outOfBounds = st.pawns.filter(
      (p: any) =>
        p.screenX < rect.left - 8 ||
        p.screenX > rect.right + 8 ||
        p.screenY < rect.top - 8 ||
        p.screenY > rect.bottom + 8
    );
    return {
      pawnCount: st.pawns.length,
      outOfBoundsCount: outOfBounds.length,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      canvasW: Math.round(rect.width),
      canvasH: Math.round(rect.height),
    };
  });

  assert.equal(errors.length, 0, `Page errors on ${boardSize}P ${viewportName}: ${errors.join('; ')}`);
  assert.equal(metrics.pawnCount, boardSize * 4, `Expected ${boardSize * 4} visible pawns`);
  assert.equal(metrics.outOfBoundsCount, 0, `All pawns should render within canvas bounds on ${boardSize}P`);
  assert.ok(metrics.overflowX <= 1, `Horizontal overflow ${metrics.overflowX}px on ${boardSize}P ${viewportName}`);

  await page.screenshot({
    path: path.join(artifactDir, `verify_${boardSize}p_${viewportName}_match.png`),
  });
  console.log(`✅ Verified ${boardSize}P ${viewportName}:`, metrics);
}

async function main() {
  const { httpServer } = await createLudoServer();
  await new Promise<void>((res) => httpServer.listen(SERVER_PORT, res));
  await new Promise<void>((res) => webServer.listen(WEB_PORT, res));

  const browser = await chromium.launch();
  try {
    for (const [size, vp, w, h] of [
      [6, 'desktop', 1440, 900],
      [8, 'desktop', 1440, 900],
      [6, 'mobile', 390, 844],
      [8, 'mobile', 390, 844],
    ] as const) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await runBoardFlow(page, size, vp, w, h);
      await ctx.close();
    }
    console.log('✅ verify-6-8-players passed all checks!');
  } finally {
    await browser.close();
    httpServer.close();
    webServer.close();
  }
}

main().catch((err) => {
  console.error('❌ verify-6-8-players failed:', err);
  process.exit(1);
});
