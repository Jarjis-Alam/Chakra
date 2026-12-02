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
import { createTable, enterAsGuestIfNeeded } from './helpers/ui-entry.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distPath = path.resolve(__dirname, '../../web/dist');
/** Capture output directory. Override with LUDO_ARTIFACT_DIR; defaults to docs/artifacts. */
const artifactDir = process.env.LUDO_ARTIFACT_DIR
  ? path.resolve(process.env.LUDO_ARTIFACT_DIR)
  : path.resolve(__dirname, '../../../../docs/artifacts');
fs.mkdirSync(artifactDir, { recursive: true });

const WEB_PORT = 5173;
const SERVER_PORT = 3001;

// Static web server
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
    };
    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    fs.createReadStream(path.join(distPath, 'index.html')).pipe(res);
  }
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const ctaColumns = (page: any) =>
  page.evaluate(() => {
    const el = document.querySelector('.home-cta-row');
    if (!el) return 0;
    return window.getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length;
  });

const tileColumns = (page: any) =>
  page.evaluate(() => {
    const el = document.querySelector('.home-tiles-grid');
    if (!el) return 0;
    return window.getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length;
  });

async function runHomepageVerification() {
  console.log('================================================================');
  console.log('--- STARTING HOMEPAGE (PALACE) PLAYWRIGHT AUDIT ---');
  console.log('================================================================\n');

  const ludoServer = await createLudoServer();
  await new Promise((resolve) => ludoServer.httpServer.listen(SERVER_PORT, resolve as () => void));
  console.log(`[Backend] Server listening on port ${SERVER_PORT}`);

  await new Promise<void>((resolve) => webServer.listen(WEB_PORT, resolve));
  console.log(`[Frontend] Web app listening on port ${WEB_PORT}`);

  const browser = await chromium.launch({ headless: true });

  try {
    const page = await browser.newPage();

    // 0. The game homepage is the default entry — no Welcome / Sign-In screen.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`http://localhost:${WEB_PORT}`);
    await page.waitForSelector('main.rv-home', { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await sleep(300);

    assert.equal(
      await page.locator('main.welcome-palace-root').count(),
      0,
      'No standalone Welcome / Sign-In landing page is rendered'
    );
    const authPill = (await page.textContent('.home-auth-pill'))?.replace(/\s+/g, ' ').trim() ?? '';
    assert.ok(
      authPill.includes('Guest Mode') && authPill.includes('Sign in with Google'),
      'Homepage keeps the "Guest Mode · Sign in with Google" option'
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      true,
      'Desktop homepage entry has zero horizontal overflow'
    );
    await page.screenshot({ path: path.join(artifactDir, 'homepage_entry_desktop_1440.png'), fullPage: false });
    console.log('  - Captured homepage_entry_desktop_1440.png ✅');

    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(250);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      true,
      'Mobile homepage entry has zero horizontal overflow'
    );
    await page.screenshot({ path: path.join(artifactDir, 'homepage_entry_mobile_390.png'), fullPage: false });
    console.log('  - Captured homepage_entry_mobile_390.png ✅');

    // 1. Enter as Guest and audit Desktop landing (1440x900)
    await page.setViewportSize({ width: 1440, height: 900 });
    await enterAsGuestIfNeeded(page);
    await page.evaluate(() => document.fonts.ready);
    await sleep(400);

    const profileText = (await page.textContent('.home-profile-chip'))?.replace(/\s+/g, ' ').trim();
    assert.ok(profileText?.includes('Jarvis'), 'Profile chip shows "Jarvis"');
    assert.ok(profileText?.includes('Level 1'), 'Profile chip shows real starting "Level 1"');
    console.log('  - Header profile badge verified ✅');

    const desktopHeaderBtns = await page.locator('.home-header-actions > button:visible').count();
    assert.equal(desktopHeaderBtns, 4, 'Desktop header shows 4 framed square buttons');
    console.log('  - Desktop 4 utility icon buttons verified ✅');

    const subtitle = (await page.textContent('.home-subtitle'))?.replace(/\s+/g, ' ').trim() ?? '';
    assert.ok(subtitle.includes('Multiplayer Board Game'), 'Subtitle reads "Multiplayer Board Game"');
    assert.ok(await page.locator('.home-wordmark-svg').isVisible(), 'Chakra brand logo renders');
    assert.ok(await page.locator('.home-centerpiece-svg').isVisible(), 'Illustrated 4 pawns & die centerpiece renders');
    console.log('  - Hero Chakra logo & centerpiece verified ✅');

    const ctaLabels = await page.locator('.rv-cta-row > button').allTextContents();
    assert.equal(ctaLabels.length, 2, 'Two calls to action render');
    assert.ok(ctaLabels[0].includes('Create Room'), 'Primary gold button is "Create Room"');
    assert.ok(ctaLabels[1].includes('Join Room'), 'Secondary blue button is "Join Room"');
    assert.equal(await ctaColumns(page), 2, 'Desktop CTAs render side-by-side in 2 columns');
    console.log('  - Both calls to action verified ✅');

    const tileLabels = await page.locator('.home-tile-card').allTextContents();
    assert.equal(tileLabels.length, 4, 'Four quick-action tiles render');
    for (const expected of ['Play withFriends', 'QuickMatch', 'Leaderboard', 'How to Play']) {
      const normalized = expected.replace(/\s+/g, '');
      assert.ok(
        tileLabels.some((label) => label.replace(/\s+/g, '').includes(normalized)),
        `Tile grid keeps "${expected}"`
      );
    }
    assert.equal(await tileColumns(page), 4, 'Desktop tiles render in a single 4-column row');
    console.log('  - Secondary 4-card strip verified ✅');

    await page.screenshot({ path: path.join(artifactDir, 'homepage_desktop_1440.png'), fullPage: true });
    console.log('  - Captured homepage_desktop_1440.png ✅');

    // 2. Mobile viewports: 320, 360, 375, 390, 430
    const mobileWidths = [
      { name: 'compact_320', w: 320, h: 650 },
      { name: 'android_360', w: 360, h: 780 },
      { name: 'iphone_375', w: 375, h: 812 },
      { name: 'iphone_390', w: 390, h: 844 },
      { name: 'max_430', w: 430, h: 932 },
    ];

    for (const dev of mobileWidths) {
      await page.setViewportSize({ width: dev.w, height: dev.h });
      await sleep(250);

      assert.equal(await ctaColumns(page), 1, `CTAs stack in one column on ${dev.name} (${dev.w}px)`);
      assert.equal(await tileColumns(page), 2, `Tiles collapse to 2x2 grid on ${dev.name} (${dev.w}px)`);
      const mobileHeaderBtns = await page.locator('.home-header-actions > button:visible').count();
      assert.equal(mobileHeaderBtns, 3, `Mobile header shows 3 utility buttons on ${dev.name}`);

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const clientWidth = await page.evaluate(() => document.documentElement.clientWidth);
      assert.ok(scrollWidth <= clientWidth, `No horizontal overflow on ${dev.name} (${dev.w}px)`);

      const ctaVisible = await page.locator('.rv-cta-row > button').first().isVisible();
      assert.ok(ctaVisible, `Primary call to action is visible on ${dev.name}`);

      await page.screenshot({ path: path.join(artifactDir, `homepage_${dev.name}.png`), fullPage: false });
      console.log(`  - Verified ${dev.name} (${dev.w}px): stacked CTAs, 2x2 cards, 3 header icons, 0 overflow ✅`);
    }

    // Also test opening Settings Modal directly from Homepage gear button
    await page.getByRole('button', { name: 'Open settings' }).click();
    await page.locator('.settings-modal-card').waitFor({ state: 'visible', timeout: 5000 });
    assert.equal(
      await page.locator('.btn-danger-outline').count(),
      0,
      'Homepage settings hides Leave match table when not in a room'
    );
    await page.click('.settings-modal-card button[aria-label="Close"]');
    await sleep(200);
    console.log('  - Homepage Settings modal verified ✅');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(artifactDir, 'homepage_iphone_390_fullpage.png'), fullPage: true });

    // Also audit Profile modal account card + achievements on desktop
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.click('.home-profile-chip');
    await page.locator('.profile-account-banner').waitFor({ state: 'visible', timeout: 5000 });
    await sleep(320);
    assert.ok(await page.locator('.profile-xp-panel').isVisible(), 'Profile modal shows XP progress bar');
    assert.equal(await page.locator('.profile-achievement-card').count(), 6, 'Profile modal shows all 6 achievement cards');
    await page.screenshot({ path: path.join(artifactDir, 'profile_account_desktop.png'), fullPage: false });
    await page.click('.info-modal-card button[aria-label="Close"]');
    await sleep(200);
    console.log('  - Profile account & achievements modal verified ✅');

    // 3. Entry sheet: create a table from the landing page
    await page.setViewportSize({ width: 390, height: 844 });
    const roomCode = await createTable(page, 'Maharaja');
    assert.equal(roomCode.length, 6, `Room creation returns a six-character code (${roomCode})`);
    console.log(`  - Room creation tested successfully: ROOM #${roomCode} ✅`);

    const seatCount = await page.locator('.master-slot-card').count();
    assert.equal(seatCount, 4, 'Lobby renders all four seats after creation');
    console.log('  - Lobby reached with four seats ✅');

    console.log('\n================================================================');
    console.log('--- ALL HOMEPAGE AUDIT TESTS PASSED! ---');
    console.log('================================================================\n');
  } catch (err) {
    console.error('Homepage audit failed:', err);
    await browser.close().catch(() => undefined);
    ludoServer.httpServer.close();
    ludoServer.io.close();
    webServer.close();
    process.exit(1);
  }

  await browser.close();
  ludoServer.httpServer.close();
  ludoServer.io.close();
  webServer.close();
  process.exit(0);
}

runHomepageVerification().catch((err) => {
  console.error('Fatal Homepage Audit failure:', err);
  process.exit(1);
});
