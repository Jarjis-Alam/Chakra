process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.CLIENT_ORIGIN = '*';

import { chromium, type Browser, type Page } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import assert from 'node:assert/strict';
import { createLudoServer } from '../src/index.js';
import { createTable, joinTable } from './helpers/ui-entry.js';
import { tapPawn, waitForBoard, waitForBoardIdle, waitForLegalPawn, waitForPawn } from './helpers/pixi-board.js';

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
      '.jpg': 'image/jpeg',
      '.woff2': 'font/woff2',
    };
    res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    fs.createReadStream(path.join(distPath, 'index.html')).pipe(res);
  }
});

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function emitRoll(page: Page, roomCode: string, deterministicDice: number): Promise<any> {
  return page.evaluate(
    ({ roomCode, deterministicDice }) =>
      new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ ok: false, error: 'roll_dice ack timeout' }), 5000);
        const socket = (window as any).__SOCKET__;
        if (!socket) {
          clearTimeout(timer);
          resolve({ ok: false, error: 'no socket' });
          return;
        }
        socket.emit(
          'roll_dice',
          { roomCode, actionId: `roll_${Date.now()}_${Math.random()}`, deterministicDice },
          (res: any) => {
            clearTimeout(timer);
            resolve(res);
          }
        );
      }),
    { roomCode, deterministicDice }
  );
}

async function emitMove(page: Page, roomCode: string, token: number): Promise<any> {
  return page.evaluate(
    ({ roomCode, token }) =>
      new Promise((resolve) => {
        const timer = setTimeout(() => resolve({ ok: false, error: 'move_token ack timeout' }), 5000);
        const socket = (window as any).__SOCKET__;
        if (!socket) {
          clearTimeout(timer);
          resolve({ ok: false, error: 'no socket' });
          return;
        }
        socket.emit(
          'move_token',
          { roomCode, token, actionId: `move_${Date.now()}_${Math.random()}` },
          (res: any) => {
            clearTimeout(timer);
            resolve(res);
          }
        );
      }),
    { roomCode, token }
  );
}

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    metrics.scrollWidth <= metrics.innerWidth + 1,
    `Horizontal overflow in ${label}: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
  );
}

async function testPassAndPlayWithUndo(browser: Browser) {
  console.log('\n--- Flow 1: Pass & Play Local Couch Mode + Undo + Mobile Overflow ---');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const page = await ctx.newPage();

  try {
    await page.goto(`http://localhost:${WEB_PORT}`);
    await page.waitForSelector('.home-tile-card', { timeout: 15000 });

    await page.locator('.home-tile-card', { hasText: 'Quick' }).click();
    await page.waitForSelector('.quick-match-body', { timeout: 5000 });

    // Ensure Quick Match modal does not collide with .rv-entry selector
    assert.equal(await page.locator('.quick-match-body .rv-entry').count(), 0);

    await page.locator('.quick-match-card', { hasText: 'Pass & Play' }).click();
    await page.waitForSelector('.rv-entry', { timeout: 5000 });
    assert.ok(
      ((await page.locator('.entry-mode-tab.is-active').textContent()) || '').includes('Pass & Play'),
      'Pass & Play tab should be active'
    );
    assert.ok((await page.locator('.passplay-seat-input').count()) >= 2, 'Expected Pass & Play seat name inputs');

    await page.locator('.rv-entry-submit').click();
    await waitForBoard(page);

    const startSnap = await page.evaluate(() => (window as any).__GET_SNAPSHOT__());
    assert.equal(startSnap.roomCode, 'LOCAL1', 'Pass & Play runs locally on LOCAL1');
    assert.equal(startSnap.status, 'playing');

    await assertNoHorizontalOverflow(page, 'Pass & Play desktop');

    // Roll deterministically to 6 via local RNG stub on click so undo after pawn move is verified cleanly
    await page.evaluate(() => {
      (window as any).__origMathRandom = Math.random;
      Math.random = () => 0.99;
    });
    await page.keyboard.press('Space');
    await sleep(320);
    await page.evaluate(() => {
      if ((window as any).__origMathRandom) {
        Math.random = (window as any).__origMathRandom;
        delete (window as any).__origMathRandom;
      }
    });

    await waitForLegalPawn(page, 0, 0);
    await page.waitForSelector('.dice-elevated-stage .dice-settle-ring.is-six-wave', { state: 'attached', timeout: 3000 });
    await tapPawn(page, 0, 0);
    await waitForPawn(page, 0, 0, { kind: 'path', progress: 0 });
    await waitForBoardIdle(page);

    const undoBtn = page.locator('.match-pill-action', { hasText: 'Undo' });
    await undoBtn.waitFor({ state: 'visible', timeout: 5000 });
    await undoBtn.click();

    await waitForPawn(page, 0, 0, { kind: 'base', progress: 0 });
    const revertedSnap = await page.evaluate(() => (window as any).__GET_SNAPSHOT__());
    assert.equal(revertedSnap.tokens[0][0].kind, 'base', 'Undo should restore pawn 0 back to base');

    // Check mobile viewport layout + mobile Undo button visibility
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(250);
    await assertNoHorizontalOverflow(page, 'Pass & Play mobile 390x844');
    console.log('✅ Flow 1 passed');
  } finally {
    await ctx.close();
  }
}

async function testLobbyVariantsAndBlitzHud(browser: Browser) {
  console.log('\n--- Flow 2: Lobby Mode Switcher, AI Difficulty, Rules & Royal Blitz HUD ---');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const page = await ctx.newPage();

  try {
    await page.goto(`http://localhost:${WEB_PORT}`);
    const code = await createTable(page, 'BlitzHost');
    assert.ok(code.length === 6);

    await page.locator('.lobby-mode-pill', { hasText: 'Team 2v2' }).click();
    await page.waitForFunction(() => (window as any).__GET_SNAPSHOT__()?.rules?.mode === 'team', null, {
      timeout: 5000,
    });

    await page.locator('.lobby-mode-pill', { hasText: '5-Min Royal Blitz' }).click();
    await page.waitForFunction(() => (window as any).__GET_SNAPSHOT__()?.rules?.mode === 'blitz', null, {
      timeout: 5000,
    });

    const hunterBtn = page.locator('.lobby-ai-diff-btn', { hasText: 'Hunter' });
    await hunterBtn.click();
    await hunterBtn.waitFor({ state: 'visible' });
    assert.ok(
      ((await hunterBtn.getAttribute('class')) || '').includes('is-active'),
      'Hunter AI difficulty should become active'
    );

    await page.locator('.lobby-rule-chip', { hasText: 'Pair Fortress' }).click();
    await page.locator('.lobby-rule-chip', { hasText: 'Deploy 1 or 6' }).click();
    await page.waitForFunction(
      () => {
        const r = (window as any).__GET_SNAPSHOT__()?.rules;
        return r?.pairFortress === true && r?.deployOnOneOrSix === true;
      },
      null,
      { timeout: 5000 }
    );

    await page.locator('button', { hasText: 'Fill Seats with AI' }).click();
    await page.waitForFunction(() => (window as any).__GET_SNAPSHOT__()?.players?.length === 4, null, {
      timeout: 5000,
    });

    await page.locator('button:has-text("Start game"):not([aria-disabled="true"])').click();
    await waitForBoard(page);

    await page.waitForSelector('.match-blitz-timer', { timeout: 5000 });
    const blitzTimerText = (await page.locator('.match-blitz-timer').textContent()) || '';
    assert.ok(blitzTimerText.includes('BLITZ'), `Expected Blitz timer HUD, got: ${blitzTimerText}`);
    assert.equal(await page.locator('.match-blitz-score-chip').count(), 4, 'Expected 4 Blitz score chips');

    await assertNoHorizontalOverflow(page, 'Blitz desktop');
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(250);
    await assertNoHorizontalOverflow(page, 'Blitz mobile 390x844');
    console.log('✅ Flow 2 passed');
  } finally {
    await ctx.close();
  }
}

async function testSpectatorFromFullRoom(browser: Browser) {
  console.log('\n--- Flow 3: Spectator Mode from Full-Room Join Error Prompt ---');
  const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const specCtx = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const hostPage = await hostCtx.newPage();
  const specPage = await specCtx.newPage();

  try {
    await hostPage.goto(`http://localhost:${WEB_PORT}`);
    const code = await createTable(hostPage, 'RoomHost');
    await hostPage.locator('button', { hasText: 'Fill Seats with AI' }).click();
    await hostPage.waitForFunction(() => (window as any).__GET_SNAPSHOT__()?.players?.length === 4, null, {
      timeout: 5000,
    });
    await hostPage.locator('button:has-text("Start game"):not([aria-disabled="true"])').click();
    await waitForBoard(hostPage);

    // 5th player attempts to join the full 4/4 match
    await specPage.goto(`http://localhost:${WEB_PORT}`);
    await specPage.waitForSelector('.home-cta-join', { timeout: 15000 });
    await specPage.locator('.home-cta-join').click();
    await specPage.waitForSelector('.rv-entry', { timeout: 5000 });
    await specPage.fill('.rv-entry input[placeholder="Enter your name"]', 'SpectatorRoy');
    await specPage.fill('.rv-entry input[placeholder="ABC123"]', code);
    await specPage.locator('.rv-entry-submit').click();

    await specPage.waitForSelector('.spectate-prompt-btn', { timeout: 5000 });
    const errText = (await specPage.locator('.table-error-banner').textContent()) || '';
    assert.ok(/full|started/i.test(errText), `Expected full/started error, got: ${errText}`);

    await specPage.locator('.spectate-prompt-btn').click();
    await waitForBoard(specPage);
    await specPage.waitForSelector('.match-spectator-pill', { timeout: 5000 });

    const specSnap = await specPage.evaluate(() => (window as any).__GET_SNAPSHOT__());
    assert.equal(specSnap.status, 'playing');

    // Spectator sends table reaction without interrupting match
    await specPage.locator('button[aria-label="Send table reaction"]').first().click();
    await specPage.locator('.match-reaction-option').first().click();
    await assertNoHorizontalOverflow(specPage, 'Spectator view');
    console.log('✅ Flow 3 passed');
  } finally {
    await hostCtx.close();
    await specCtx.close();
  }
}

async function testPublicQueueInstantAi(browser: Browser) {
  console.log('\n--- Flow 4: Public Matchmaking Queue + Start Now with AI ---');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const page = await ctx.newPage();

  try {
    await page.goto(`http://localhost:${WEB_PORT}`);
    await page.waitForSelector('.home-tile-card', { timeout: 15000 });
    await page.locator('.home-tile-card', { hasText: 'Quick' }).click();
    await page.waitForSelector('.quick-match-body', { timeout: 5000 });

    await page.locator('.quick-match-card', { hasText: 'Public Arena (2P)' }).click();
    await page.waitForSelector('button:has-text("Start Now with AI")', { timeout: 5000 });
    await page.locator('button', { hasText: 'Start Now with AI' }).click();

    await waitForBoard(page);
    const snap = await page.evaluate(() => (window as any).__GET_SNAPSHOT__());
    assert.equal(snap.status, 'playing');
    assert.equal(snap.players.length, 2);
    assert.ok(snap.players.some((p: any) => p.isBot), 'Expected matched AI opponent');
    console.log('✅ Flow 4 passed');
  } finally {
    await ctx.close();
  }
}

async function testVictoryAwardsAndDailyQuestClaim(browser: Browser) {
  console.log('\n--- Flow 5: End-of-Match Awards + Daily Quest Claim UI ---');
  const ctx1 = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const p1 = await ctx1.newPage();
  const p2 = await ctx2.newPage();

  try {
    await p1.goto(`http://localhost:${WEB_PORT}`);
    const code = await createTable(p1, 'QuestChampion');
    // Enable Quick Start (fast capture setup) and toggle off Strict 3 Sixes for clean fast deterministic victory
    await p1.locator('.lobby-rule-chip', { hasText: 'Quick Start' }).click();
    await p1.locator('.lobby-rule-chip', { hasText: 'Strict 3 Sixes' }).click();
    await p1.waitForFunction(
      () => {
        const r = (window as any).__GET_SNAPSHOT__()?.rules;
        return r?.quickStart === true && r?.strictThreeSixes === false;
      },
      null,
      { timeout: 5000 }
    );
    await p2.goto(`http://localhost:${WEB_PORT}/?room=${code}`);
    await joinTable(p2, 'QuestRival', code);

    await p1.waitForFunction(() => (window as any).__GET_SNAPSHOT__()?.players?.length === 2, null, {
      timeout: 5000,
    });
    await p1.locator('button:has-text("Start game"):not([aria-disabled="true"])').click();
    await waitForBoard(p1);
    await waitForBoard(p2);

    // Seat 0 advances pawn 0 by 2 (cell 2), Seat 1 advances pawn 0 by 2 (cell 15), Seat 0 captures at 15!
    const seq: Array<{ page: Page; roll: number; token: number }> = [
      { page: p1, roll: 2, token: 0 },
      { page: p2, roll: 2, token: 0 },
      { page: p1, roll: 6, token: 0 },
      { page: p1, roll: 6, token: 0 },
      { page: p1, roll: 1, token: 0 }, // captures Seat 1 at cell 15 + earns bonus roll!
      // Finish pawn 0 from progress 15 -> 21,27,33,39,45,51(home 1),56(home 6 = GOAL + homeBonusRoll!)
      { page: p1, roll: 6, token: 0 },
      { page: p1, roll: 6, token: 0 },
      { page: p1, roll: 6, token: 0 },
      { page: p1, roll: 6, token: 0 },
      { page: p1, roll: 6, token: 0 },
      { page: p1, roll: 6, token: 0 },
      { page: p1, roll: 5, token: 0 },
    ];

    // Finish pawns 1, 2, 3 from base: 6 (deploy) + 9x6 (home 4) + 2 (home 6 = GOAL + homeBonusRoll)
    for (const token of [1, 2, 3]) {
      for (let i = 0; i < 10; i++) {
        seq.push({ page: p1, roll: 6, token });
      }
      seq.push({ page: p1, roll: 2, token });
    }

    for (const step of seq) {
      const rr = await emitRoll(step.page, code, step.roll);
      assert.equal(rr.ok, true, `Roll ${step.roll} for token ${step.token} failed: ${JSON.stringify(rr)}`);
      // When only 1 legal move exists (e.g. initial roll of 2 with 1 active pawn), server auto-moves immediately
      if (rr.state?.dice !== null && rr.state?.status === 'playing') {
        const mr = await emitMove(step.page, code, step.token);
        assert.equal(mr.ok, true, `Move token ${step.token} failed: ${JSON.stringify(mr)}`);
      }
    }

    // Verify Victory Podium renders End-of-Match Awards, winner halo & petal confetti
    await p1.waitForSelector('.victory-awards-grid', { timeout: 10000 });
    assert.ok((await p1.locator('.victory-award-chip').count()) >= 1, 'Expected at least 1 match award chip');
    assert.ok((await p1.locator('.confetti-particle.particle-petal').count()) >= 1, 'Expected golden lotus petal confetti');
    assert.equal(await p1.locator('.victory-stage .victory-winner-halo').count(), 1);
    assert.equal(await p1.locator('.victory-stage .victory-champion-beam').count(), 1);
    assert.equal(await p1.locator('.victory-chamber-confetti .victory-firework').count(), 2);
    assert.equal(await p1.locator('.victory-stage .victory-stage-spark').count(), 4);
    assert.equal(await p1.locator('.victory-stage').getAttribute('data-winner-color'), 'red');

    // Return home and verify Daily Quest beacon appears until claimed
    await p1.locator('button', { hasText: 'Back to Lobby' }).click();
    await p1.waitForSelector('.home-profile-chip', { timeout: 10000 });
    await p1.waitForSelector('.home-profile-chip .home-quest-dot', { timeout: 5000 });
    await p1.locator('.home-profile-chip').click();
    await p1.waitForSelector('.profile-quest-card', { timeout: 5000 });

    const readyQuestBtn = p1.locator('.profile-quest-claim-btn:not(:disabled)').first();
    await readyQuestBtn.waitFor({ state: 'visible', timeout: 5000 });
    const btnTextBefore = ((await readyQuestBtn.textContent()) || '').trim();
    assert.ok(btnTextBefore.includes('Claim'), `Expected Claim CTA, got: ${btnTextBefore}`);

    await readyQuestBtn.click();
    await p1.waitForFunction(
      () => Array.from(document.querySelectorAll('.profile-quest-claim-btn')).some((el) => (el.textContent || '').includes('Claimed')),
      null,
      { timeout: 5000 }
    );
    assert.equal(await p1.locator('.profile-achievement-card').count(), 6, 'Preserve exact 6 achievement cards');
    await p1.locator('.info-modal-card[open] button[aria-label="Close"]').click();
    await p1.waitForFunction(() => document.querySelectorAll('.home-profile-chip .home-quest-dot').length === 0, null, {
      timeout: 5000,
    });
    console.log('✅ Flow 5 passed');
  } finally {
    await ctx1.close();
    await ctx2.close();
  }
}

async function testVisualUpgradesLive(browser: Browser) {
  console.log('\n--- Flow 6: 3D Dice Cube, Felt Halo, Six-Streak Pips & Live Board/Pawn Themes ---');
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const page = await ctx.newPage();

  try {
    await page.goto(`http://localhost:${WEB_PORT}`);
    await page.waitForSelector('.home-centerpiece', { timeout: 15000 });
    assert.equal(await page.locator('.home-centerpiece .home-hero-sunhalo').count(), 1);
    assert.equal(await page.locator('.home-centerpiece .home-mote').count(), 5);
    assert.equal(await page.locator('.home-palace-horizon .home-sunbeams').count(), 1);
    assert.equal(await page.locator('.home-centerpiece-svg .hc-court-orbit').count(), 1);
    assert.equal(await page.locator('.home-chamber-strip .home-chamber-pill:not(.home-pawn-skin-pill)').count(), 4);
    assert.equal(await page.locator('.home-chamber-strip .home-pawn-skin-pill').count(), 1);
    await page.locator('.home-centerpiece-svg .hc-die').click({ force: true });
    await page.waitForSelector('.home-centerpiece-svg .hc-court-shockwave', { timeout: 3000 });
    await page.waitForSelector('.home-centerpiece-svg .hc-piece.is-wave-hopping', { timeout: 3000 });
    assert.equal(await page.locator('.home-centerpiece-svg .hc-piece.is-wave-hopping').count(), 4);
    await page.locator('.home-chamber-strip .home-chamber-pill', { hasText: 'Midnight' }).click();
    assert.equal(await page.locator('.home-centerpiece').getAttribute('data-board-theme'), 'midnight');
    assert.equal(await page.locator('main.rv-home').getAttribute('data-board-theme'), 'midnight');
    assert.equal(await page.locator('.home-palace-horizon .home-midnight-stars').count(), 1);
    await page.locator('.home-chamber-strip .home-chamber-pill', { hasText: 'Ivory' }).click();
    await page.locator('.home-chamber-strip .home-pawn-skin-pill').click();
    assert.equal(await page.locator('.home-centerpiece').getAttribute('data-pawn-skin'), 'gemstone');
    assert.equal(await page.locator('main.rv-home').getAttribute('data-pawn-skin'), 'gemstone');
    await page.locator('.home-centerpiece-svg .hc-pawn-red').click({ force: true });
    await page.waitForSelector('.home-centerpiece-svg .hc-pawn-red.is-hopping', { timeout: 3000 });

    const code = await createTable(page, 'CosmeticRoy');
    await page.locator('button', { hasText: 'Add AI Bot' }).click();
    await page.waitForFunction(() => (window as any).__GET_SNAPSHOT__()?.players?.length === 2, null, {
      timeout: 5000,
    });

    // Lobby style swatch strip + twinkling starfield + Team 2v2 rim indicator + zero overflow
    await page.waitForSelector('.lobby-style-strip .lobby-style-chip', { timeout: 5000 });
    assert.equal(await page.locator('.lobby-starfield .lobby-star').count(), 6);
    assert.equal(await page.locator('.lobby-jharokha-frame-layer .lobby-arch-lantern').count(), 2);
    assert.equal(await page.locator('.master-slot-card.occupied .lobby-seat-pawn-badge').count(), 2);
    assert.equal(await page.locator('.lobby-style-strip .lobby-style-chip').count(), 8);
    await page.locator('.lobby-style-strip .lobby-style-chip', { hasText: 'Royal Jade' }).click();
    await page.locator('.lobby-style-strip .lobby-style-chip', { hasText: 'Mother of Pearl' }).click();
    assert.equal(await page.locator('.lobby-page-root').getAttribute('data-board-theme'), 'jade');
    assert.equal(await page.locator('.lobby-page-root').getAttribute('data-pawn-skin'), 'pearl');
    assert.equal(await page.locator('.lobby-palace-bg-layer').getAttribute('data-board-theme'), 'jade');
    await page.locator('.lobby-mode-pill', { hasText: 'Team 2v2' }).click();
    await page.waitForSelector('.lobby-page-root.is-team-mode', { timeout: 3000 });
    await page.locator('.lobby-mode-pill', { hasText: 'Classic Ludo' }).click();
    await page.waitForFunction(() => !document.querySelector('.lobby-page-root.is-team-mode'), null, { timeout: 3000 });
    await assertNoHorizontalOverflow(page, 'Lobby style strip desktop');

    await page.locator('button:has-text("Start game"):not([aria-disabled="true"])').click();
    await waitForBoard(page);

    // 1. 3D 6-sided tumbling cube + pedestal shadow + active seat spotlight + avatar ring + bokeh motes + pip telemetry
    assert.equal(await page.locator('.dice-cube-btn .dice-cube-3d .dice-cube-face').count(), 6);
    assert.equal(await page.locator('.dice-elevated-stage .dice-pedestal-shadow').count(), 1);
    assert.equal(await page.locator('.match-table-runner').count(), 1);
    assert.equal(await page.locator('.match-turn-spotlight').count(), 1);
    assert.equal(await page.locator('.player-hud-card.active-turn .avatar-turn-ring').count(), 1);
    assert.equal(await page.locator('.match-bokeh-layer .match-bokeh-mote').count(), 6);
    assert.equal(await page.locator('.player-hud-card[data-seat-color="red"] .hud-mini-pip').count(), 4);
    const activeSeat = await page.locator('.match-palace-screen').getAttribute('data-active-seat');
    assert.equal(activeSeat, 'red', `Expected felt spotlight for active seat red, got ${activeSeat}`);

    // 2. Roll 6 under default Strict 3 Sixes -> Streak pip meter appears (1/3), deploy & move -> pip lights up in-play
    const r1 = await emitRoll(page, code, 6);
    assert.equal(r1.ok, true);
    await page.waitForSelector('.dice-streak-pips.is-hot-six', { timeout: 5000 });
    assert.equal(await page.locator('.dice-streak-pips .streak-pip-dot.is-lit').count(), 1);

    if (r1.state?.dice !== null) {
      await emitMove(page, code, 0);
    }
    await page.waitForFunction(
      () => document.querySelectorAll('.player-hud-card[data-seat-color="red"] .hud-mini-pip.is-inplay').length >= 1,
      null,
      { timeout: 5000 }
    );
    const r2 = await emitRoll(page, code, 6);
    assert.equal(r2.ok, true);
    await page.waitForFunction(
      () => document.querySelectorAll('.dice-streak-pips .streak-pip-dot.is-lit').length === 2,
      null,
      { timeout: 5000 }
    );

    // 3. Open Settings -> switch Board Material & Pawn Finish live
    await page.locator('button.btn-settings:visible').first().click();
    await page.waitForSelector('.settings-modal-card', { timeout: 5000 });
    await page.locator('.palace-swatch-btn', { hasText: 'Midnight Onyx' }).click();
    await page.locator('.palace-swatch-btn', { hasText: 'Cut Gemstone' }).click();

    await page.waitForFunction(
      () => {
        const frameTheme = document.querySelector('.ludo-arena-frame')?.getAttribute('data-board-theme');
        const preview = document.querySelector('.palace-live-preview');
        const bState = (window as any).__LUDO_BOARD__?.state();
        const stars = document.querySelectorAll('.match-shooting-stars .shooting-star').length;
        return (
          frameTheme === 'midnight' &&
          preview?.getAttribute('data-board-theme') === 'midnight' &&
          preview?.getAttribute('data-pawn-skin') === 'gemstone' &&
          bState?.boardTheme === 'midnight' &&
          bState?.pawnSkin === 'gemstone' &&
          stars === 2
        );
      },
      null,
      { timeout: 5000 }
    );

    // Toggle 3D Table Perspective switch on -> verify tilted arena + extruded skirt, then turn back off
    const tiltRow = page.locator('.settings-modal-card .setting-row').filter({ hasText: '3D table view' });
    const tiltSwitch = tiltRow.getByRole('switch');
    await tiltSwitch.click();
    await page.waitForSelector('.ludo-arena-container.palace-board-3d .board-table-3d-skirt', { timeout: 3000 });
    await tiltSwitch.click();
    await page.waitForFunction(() => !document.querySelector('.ludo-arena-container.palace-board-3d'), null, { timeout: 3000 });

    await page.locator('.palace-swatch-btn', { hasText: 'Jaipur Rose' }).click();
    await page.locator('.palace-swatch-btn', { hasText: 'Royal Brass' }).click();
    await page.waitForFunction(
      () => {
        const preview = document.querySelector('.palace-live-preview');
        const bState = (window as any).__LUDO_BOARD__?.state();
        return (
          preview?.getAttribute('data-board-theme') === 'sandstone' &&
          preview?.getAttribute('data-pawn-skin') === 'brass' &&
          bState?.boardTheme === 'sandstone' &&
          bState?.pawnSkin === 'brass'
        );
      },
      null,
      { timeout: 5000 }
    );

    await page.locator('.settings-modal-card button[aria-label="Close"]').click();
    await assertNoHorizontalOverflow(page, 'Visual upgrades desktop');

    // Trigger Triple Six Forfeit event ribbon cleanly
    if (r2.state?.dice !== null) {
      await emitMove(page, code, 1);
    }
    const r3 = await emitRoll(page, code, 6);
    assert.equal(r3.ok, true);
    await page.waitForSelector('.match-event-ribbon.is-sixes', { timeout: 5000 });

    // Mobile check: 3D dice cube & mobile ribbon countdown ring visible without horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(250);
    assert.equal(await page.locator('.master-tactile-dice-btn .dice-cube-3d .dice-cube-face').count(), 6);
    assert.equal(await page.locator('.mobile-player-ribbon .avatar-turn-ring').count(), 1);
    await assertNoHorizontalOverflow(page, 'Visual upgrades mobile 390x844');

    // Return home via Settings -> Leave and confirm Homepage reflects chosen Palace Vault theme
    await page.locator('button.btn-settings:visible').first().click();
    await page.waitForSelector('.settings-modal-card', { timeout: 5000 });
    await page.locator('.settings-modal-card button', { hasText: 'Leave match table' }).click();
    await page.locator('.settings-modal-card button', { hasText: 'Yes, leave' }).click();
    await page.waitForSelector('.home-centerpiece', { timeout: 10000 });
    const homeTheme = await page.locator('.home-centerpiece').getAttribute('data-board-theme');
    const homeSkin = await page.locator('.home-centerpiece').getAttribute('data-pawn-skin');
    assert.equal(homeTheme, 'sandstone', 'Homepage centerpiece reflects selected board theme');
    assert.equal(homeSkin, 'brass', 'Homepage centerpiece reflects selected pawn skin');
    await assertNoHorizontalOverflow(page, 'Homepage visual upgrades mobile 390x844');
    console.log('✅ Flow 6 passed');
  } finally {
    await ctx.close();
  }
}

async function testHostSeatSwapAndLobbyKick(browser: Browser) {
  console.log('\n--- Flow 7: Host Seat Swapping (Vacant & Occupied) + Lobby Kick ---');
  const hostCtx = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const hostPage = await hostCtx.newPage();
  const guestPage = await guestCtx.newPage();

  try {
    await hostPage.goto(`http://localhost:${WEB_PORT}`);
    const code = await createTable(hostPage, 'TableHost');
    await hostPage.locator('.lobby-mode-pill', { hasText: 'Team 2v2' }).click();

    await guestPage.goto(`http://localhost:${WEB_PORT}/?room=${code}`);
    await joinTable(guestPage, 'PartnerJoe', code);
    await hostPage.waitForFunction(() => (window as any).__GET_SNAPSHOT__()?.players?.length === 2, null, {
      timeout: 5000,
    });

    // Non-host should NOT see swap or kick buttons on slots
    assert.equal(await guestPage.locator('.lobby-slot-swap-btn').count(), 0, 'Non-host must not see swap buttons');
    assert.equal(await guestPage.locator('.lobby-bot-remove-btn').count(), 0, 'Non-host must not see kick buttons');

    // Host moves PartnerJoe from Seat 1 (Green) -> vacant Seat 2 (Yellow) to pair up in Team Gold
    await hostPage.locator('button[aria-label="Swap PartnerJoe\'s seat"]').click();
    await hostPage.waitForSelector('.lobby-swap-hint', { timeout: 3000 });
    await hostPage.locator('.master-slot-card[data-seat-color="yellow"]').click();

    await hostPage.waitForFunction(
      () => (window as any).__GET_SNAPSHOT__()?.players?.find((p: any) => p.name === 'PartnerJoe')?.seat === 2,
      null,
      { timeout: 5000 }
    );

    // Add an AI bot (goes to Seat 1) and verify occupied <-> occupied swap
    await hostPage.locator('button', { hasText: 'Add AI Bot' }).click();
    await hostPage.waitForFunction(() => (window as any).__GET_SNAPSHOT__()?.players?.length === 3, null, {
      timeout: 5000,
    });
    const botNameBefore = await hostPage.evaluate(
      () => (window as any).__GET_SNAPSHOT__()?.players?.find((p: any) => p.isBot)?.name
    );
    await hostPage.locator('button[aria-label="Swap TableHost\'s seat"]').click();
    await hostPage.locator(`button[aria-label="Swap with ${botNameBefore}"]`).click();
    await hostPage.waitForFunction(
      () => (window as any).__GET_SNAPSHOT__()?.players?.find((p: any) => p.name === 'TableHost')?.seat === 1,
      null,
      { timeout: 5000 }
    );

    // Responsive check in Lobby with host swap & kick controls visible
    await hostPage.setViewportSize({ width: 390, height: 844 });
    await sleep(200);
    await assertNoHorizontalOverflow(hostPage, 'Lobby seat swap & kick mobile 390x844');

    // Host kicks PartnerJoe -> PartnerJoe receives removal notice cleanly on Home & cannot rejoin
    await hostPage.locator('button[aria-label="Kick PartnerJoe"]').click();
    await hostPage.waitForFunction(
      () => !(window as any).__GET_SNAPSHOT__()?.players?.some((p: any) => p.name === 'PartnerJoe'),
      null,
      { timeout: 5000 }
    );

    await guestPage.waitForSelector('.home-recovery-strip.is-warning', { timeout: 5000 });
    const kickText = (await guestPage.locator('.home-recovery-strip.is-warning').textContent()) || '';
    assert.ok(kickText.includes('Removed from Room'), `Expected Removed notice on kicked client, got: ${kickText}`);

    // Verify kicked guest attempting to rejoin sees removal error
    await guestPage.locator('.home-cta-join').click();
    await guestPage.waitForSelector('.rv-entry', { timeout: 5000 });
    await guestPage.fill('.rv-entry input[placeholder="Enter your name"]', 'PartnerJoe');
    await guestPage.fill('.rv-entry input[placeholder="ABC123"]', code);
    await guestPage.locator('.rv-entry-submit').click();
    await guestPage.waitForFunction(
      () => {
        const el = document.querySelector('.table-error-banner');
        const txt = (el?.textContent || '').trim();
        return txt.length > 0 && !txt.includes('Entering');
      },
      null,
      { timeout: 5000 }
    );
    const rejoinErr = (await guestPage.locator('.table-error-banner').textContent()) || '';
    assert.ok(/removed/i.test(rejoinErr), `Expected removed error on rejoin attempt, got: ${rejoinErr}`);

    console.log('✅ Flow 7 passed');
  } finally {
    await hostCtx.close();
    await guestCtx.close();
  }
}

async function run() {
  const ludoServer = await createLudoServer();
  await new Promise((resolve) => ludoServer.httpServer.listen(SERVER_PORT, resolve as () => void));
  await new Promise<void>((resolve) => webServer.listen(WEB_PORT, resolve));

  const browser = await chromium.launch({ headless: true });
  try {
    await testPassAndPlayWithUndo(browser);
    await testLobbyVariantsAndBlitzHud(browser);
    await testSpectatorFromFullRoom(browser);
    await testPublicQueueInstantAi(browser);
    await testVictoryAwardsAndDailyQuestClaim(browser);
    await testVisualUpgradesLive(browser);
    await testHostSeatSwapAndLobbyKick(browser);
    console.log('\n🎉 All 7 Playwright gameplay, lobby & visual upgrade E2E flows passed!');
  } finally {
    await browser.close().catch(() => undefined);
    webServer.close();
    ludoServer.httpServer.close();
    ludoServer.service.close();
  }
}

run()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ E2E gameplay enhancement suite failed:', err);
    process.exit(1);
  });
