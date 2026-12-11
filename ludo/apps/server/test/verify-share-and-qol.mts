process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.CLIENT_ORIGIN = '*';

import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import assert from 'node:assert/strict';
import { createLudoServer } from '../src/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../../web/dist');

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

function expectedShareMessage(roomCode: string, origin: string) {
  return [
    "You're invited to play CHAKRA!",
    '',
    'Join my multiplayer Ludo room.',
    '',
    `Room Code: ${roomCode}`,
    '',
    'Join directly:',
    `${origin}/room/${roomCode}`,
    '',
    'Or open CHAKRA, select Join Room, and enter the code above.',
    '',
    "Let's play!",
  ].join('\n');
}

async function run() {
  const ludoServer = await createLudoServer();
  const { httpServer, service } = ludoServer;
  await new Promise<void>((r) => httpServer.listen(SERVER_PORT, r));
  await new Promise<void>((r) => webServer.listen(WEB_PORT, r));

  const browser = await chromium.launch({ headless: true });
  try {
    // 1. Mobile Host: formatted CHAKRA invite, /room/:roomCode URL, QR, clipboard & Web Share API
    const hostCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const hostPage = await hostCtx.newPage();

    await hostPage.addInitScript(`
      window.__copiedTexts = [];
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (txt) => {
            window.__copiedTexts.push(txt);
          }
        }
      });
    `);

    await hostPage.goto(`http://localhost:${WEB_PORT}`, { waitUntil: 'domcontentloaded' });

    // Open Graph & Twitter card meta + publicly accessible 1200x630 / 1080x1920 assets
    const ogMeta = await hostPage.evaluate(() => ({
      ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '',
      ogDescription: document.querySelector('meta[property="og:description"]')?.getAttribute('content') || '',
      ogImage: document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '',
      ogImageWidth: document.querySelector('meta[property="og:image:width"]')?.getAttribute('content') || '',
      ogImageHeight: document.querySelector('meta[property="og:image:height"]')?.getAttribute('content') || '',
      ogType: document.querySelector('meta[property="og:type"]')?.getAttribute('content') || '',
      twitterCard: document.querySelector('meta[name="twitter:card"]')?.getAttribute('content') || '',
      twitterTitle: document.querySelector('meta[name="twitter:title"]')?.getAttribute('content') || '',
      twitterDescription: document.querySelector('meta[name="twitter:description"]')?.getAttribute('content') || '',
      twitterImage: document.querySelector('meta[name="twitter:image"]')?.getAttribute('content') || '',
    }));
    assert.equal(ogMeta.ogTitle, 'CHAKRA — Multiplayer Ludo');
    assert.equal(ogMeta.ogDescription, 'Your move. Your friends. Your rivalry.');
    assert.equal(ogMeta.ogType, 'website');
    assert.equal(ogMeta.ogImageWidth, '1200');
    assert.equal(ogMeta.ogImageHeight, '630');
    assert.ok(/^https?:\/\/.+\/og-image\.png$/.test(ogMeta.ogImage), `Unexpected og:image URL: ${ogMeta.ogImage}`);
    assert.equal(ogMeta.twitterCard, 'summary_large_image');
    assert.equal(ogMeta.twitterTitle, 'CHAKRA — Multiplayer Ludo');
    assert.equal(ogMeta.twitterDescription, 'Your move. Your friends. Your rivalry.');
    assert.equal(ogMeta.twitterImage, ogMeta.ogImage);

    const ogImgRes = await hostPage.request.get(`http://localhost:${WEB_PORT}/og-image.png`);
    assert.equal(ogImgRes.status(), 200);
    assert.ok((ogImgRes.headers()['content-type'] || '').includes('image/png'));
    const storyImgRes = await hostPage.request.get(`http://localhost:${WEB_PORT}/og-story.png`);
    assert.equal(storyImgRes.status(), 200);
    assert.ok((storyImgRes.headers()['content-type'] || '').includes('image/png'));

    // PWA manifest & self-hosted Cabinet Grotesk + Erode font loading check
    const manifestRes = await hostPage.request.get(`http://localhost:${WEB_PORT}/manifest.webmanifest`);
    assert.equal(manifestRes.status(), 200);
    const manifestJson = await manifestRes.json();
    assert.equal(manifestJson.display, 'standalone');
    assert.ok(Array.isArray(manifestJson.icons) && manifestJson.icons.some((i: any) => i.sizes === '192x192'));

    const fontStatus = await hostPage.evaluate(async () => {
      await document.fonts.ready;
      return {
        hasCabinet: document.fonts.check('500 16px "Cabinet Grotesk"'),
        hasErode: document.fonts.check('500 18px "Erode"'),
        loadedFamilies: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
        bodyFont: getComputedStyle(document.body).fontFamily,
        subtitleFont: getComputedStyle(document.querySelector('.home-subtitle') || document.body).fontFamily,
      };
    });
    assert.ok(fontStatus.loadedFamilies.some((f) => f.includes('Cabinet Grotesk')), `Expected Cabinet Grotesk loaded, got: ${JSON.stringify(fontStatus)}`);
    assert.ok(fontStatus.loadedFamilies.some((f) => f.includes('Erode')), `Expected Erode loaded, got: ${JSON.stringify(fontStatus)}`);
    assert.ok(fontStatus.bodyFont.includes('Cabinet Grotesk'), `Body should use Cabinet Grotesk, got: ${fontStatus.bodyFont}`);
    assert.ok(fontStatus.subtitleFont.includes('Erode'), `Editorial subtitle should use Erode, got: ${fontStatus.subtitleFont}`);

    await hostPage.locator('.home-cta-create').first().click();
    await hostPage.waitForSelector('.rv-entry .royal-input', { timeout: 5000 });
    await hostPage.locator('.rv-entry .royal-input').first().fill('ShareHost');
    await hostPage.locator('.rv-entry-submit').click();
    await hostPage.waitForSelector('.lobby-pill-action-btn', { timeout: 10000 });

    const snap = await hostPage.evaluate(() => (window as any).__GET_SNAPSHOT__());
    const roomCode: string = snap.roomCode;
    assert.equal(
      snap.invitationPath,
      `http://localhost:${WEB_PORT}/room/${roomCode}`,
      'Server invitationPath uses /room/:roomCode'
    );

    const expectedMsg = expectedShareMessage(roomCode, `http://localhost:${WEB_PORT}`);

    // Lobby Copy Invite copies formatted CHAKRA invite message
    await hostPage.locator('.lobby-pill-action-btn', { hasText: 'Copy Invite' }).click();
    await hostPage.locator('.lobby-pill-action-btn', { hasText: 'Invite Copied ✓' }).waitFor({ state: 'visible', timeout: 3000 });
    assert.equal(await hostPage.evaluate(() => (window as any).__copiedTexts.at(-1)), expectedMsg);

    // Open ShareModal -> verify URL readout, Copy Code, QR, Share (fallback & Web Share API)
    await hostPage.locator('.lobby-pill-action-btn', { hasText: 'QR Code' }).click();
    await hostPage.waitForSelector('.share-modal-card', { timeout: 5000 });
    assert.equal((await hostPage.locator('.share-code-text').innerText()).trim(), `#${roomCode}`);
    assert.equal(
      (await hostPage.locator('.share-url-readout').innerText()).trim(),
      `http://localhost:${WEB_PORT}/room/${roomCode}`
    );
    assert.equal(await hostPage.locator('.share-qr-svg-container svg').count(), 1);

    await hostPage.locator('.share-modal-card button', { hasText: 'Copy Code' }).click();
    assert.equal(await hostPage.evaluate(() => (window as any).__copiedTexts.at(-1)), roomCode);

    await hostPage.evaluate('delete navigator.share;');
    await hostPage.locator('.share-modal-card button', { hasText: /^Share$/ }).click();
    await hostPage.locator('.share-status-note').waitFor({ state: 'visible', timeout: 3000 });
    assert.equal(await hostPage.evaluate(() => (window as any).__copiedTexts.at(-1)), expectedMsg);

    await hostPage.evaluate(`
      window.__sharedPayloads = [];
      navigator.share = async (data) => {
        window.__sharedPayloads.push(data);
      };
    `);
    await hostPage.locator('.share-modal-card button', { hasText: /^Share$/ }).click();
    const sharedPayload = await hostPage.evaluate(() => (window as any).__sharedPayloads.at(-1));
    assert.equal(sharedPayload.title, "You're invited to play CHAKRA!");
    assert.equal(sharedPayload.text, expectedMsg);

    // 2. Fresh guest opens /room/:roomCode -> guest modal pre-filled, joins exact lobby
    const freshCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const freshPage = await freshCtx.newPage();
    await freshPage.goto(`http://localhost:${WEB_PORT}/room/${roomCode}`, { waitUntil: 'domcontentloaded' });
    await freshPage.waitForSelector('.rv-entry .royal-input', { timeout: 8000 });
    assert.equal(await freshPage.locator('.rv-entry input[placeholder="ABC123"]').inputValue(), roomCode);
    await freshPage.locator('.rv-entry .royal-input').first().fill('FreshGuest');
    await freshPage.locator('.rv-entry-submit').click();
    await freshPage.waitForSelector('.lobby-container', { timeout: 10000 });
    assert.equal((await freshPage.evaluate(() => (window as any).__GET_SNAPSHOT__())).roomCode, roomCode);

    // 3. Returning guest opening /room/:roomCode enters lobby directly & leaving cleans URL + Back dismisses modal
    const retCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const retPage = await retCtx.newPage();
    await retPage.addInitScript(`localStorage.setItem('ludo_player_name', 'ReturningPro');`);
    await retPage.goto(`http://localhost:${WEB_PORT}/room/${roomCode}`, { waitUntil: 'domcontentloaded' });
    await retPage.waitForSelector('.lobby-container', { timeout: 10000 });
    assert.equal((await retPage.evaluate(() => (window as any).__GET_SNAPSHOT__())).roomCode, roomCode);

    await retPage.locator('.header-controls .btn-settings, button[aria-label="Settings"]').first().click();
    await retPage.waitForSelector('.settings-modal-card[open]', { timeout: 5000 });
    await retPage.locator('.settings-modal-card button', { hasText: 'Leave match table' }).click();
    await retPage.locator('.settings-modal-card button', { hasText: 'Yes, leave' }).click();
    await retPage.waitForSelector('.home-tile-card', { timeout: 8000 });
    assert.equal(new URL(retPage.url()).pathname, '/');

    // Invalid /room/BAD999 preserves room validation feedback
    await retPage.goto(`http://localhost:${WEB_PORT}/room/BAD999`, { waitUntil: 'domcontentloaded' });
    await retPage.waitForFunction(
      () => (document.querySelector('.table-error-banner')?.textContent || '').trim().length > 0,
      null,
      { timeout: 8000 }
    );

    // 4. Desktop QoL: How to Play shortcuts + Settings shortcuts + Pass & Play persistence + Exit Confirm
    await retPage.goto(`http://localhost:${WEB_PORT}`, { waitUntil: 'domcontentloaded' });
    await retPage.waitForSelector('.home-tile-card', { timeout: 8000 });
    await retPage.locator('.home-tile-card').nth(3).click();
    await retPage.waitForSelector('.howto-shortcuts-card', { timeout: 5000 });
    assert.ok((await retPage.locator('.howto-shortcuts-card').innerText()).includes('Space'));
    await retPage.locator('dialog[open] .entry-palace-close-btn').first().click();

    await retPage.locator('.home-tile-card', { hasText: 'Quick' }).click();
    await retPage.locator('.quick-match-card', { hasText: 'Pass & Play' }).click();
    await retPage.waitForSelector('.rv-entry-submit', { timeout: 5000 });
    await retPage.locator('.rv-entry-submit').click();
    await retPage.waitForSelector('.palace-roll-pill', { timeout: 10000 });

    assert.equal(await retPage.locator('.palace-roll-pill .dice-kbd-hint').isVisible(), true);
    assert.equal(await retPage.title(), '🎲 Your Turn! — Chakra');
    await retPage.reload({ waitUntil: 'domcontentloaded' });
    await retPage.waitForSelector('.palace-roll-pill', { timeout: 10000 });
    assert.ok((await retPage.locator('.match-rules-summary').innerText()).includes('Classic Rules'));

    await retPage.locator('.match-right-rail .btn-header-exit').click();
    await retPage.waitForSelector('.leave-confirm-modal[open]', { timeout: 5000 });
    await retPage.locator('.leave-confirm-modal button', { hasText: 'Leave Match' }).click();
    await retPage.waitForSelector('.home-tile-card', { timeout: 8000 });
    assert.equal(await retPage.evaluate(() => localStorage.getItem('ludo_local_passplay_match_v1')), null);
    assert.equal(await retPage.title(), 'Chakra — Multiplayer Ludo');

    await retCtx.close();
    await freshCtx.close();
    await hostCtx.close();
    console.log('✅ verify-share-and-qol passed all checks!');
  } finally {
    await browser.close().catch(() => undefined);
    webServer.close();
    httpServer.close();
    service.close();
  }
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ verify-share-and-qol failed:', err);
    process.exit(1);
  });
