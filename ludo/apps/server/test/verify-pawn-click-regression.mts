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
import { pawnInfo, tapPawn, waitForBoard, waitForBoardIdle, waitForLegalPawn, waitForPawn } from './helpers/pixi-board.js';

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
        const socket = (window as any).__SOCKET__;
        socket.emit(
          'roll_dice',
          { roomCode, actionId: `roll_${Date.now()}_${Math.random()}`, deterministicDice },
          resolve
        );
      }),
    { roomCode, deterministicDice }
  );
}

async function assertPawnInteractive(page: Page, seat: number, token: number) {
  const details = await page.evaluate(
    ({ seat, token }) => {
      const api = (window as any).__LUDO_BOARD__;
      const boardState = api.state();
      const pawnState = api.token(seat, token);
      const rawPawn = api.scene.pawns.find((p: any) => p.seat === seat && p.token === token);
      return {
        animating: boardState.animating,
        legalList: boardState.legal,
        pawnLegal: pawnState?.legal ?? false,
        eventMode: rawPawn?.sprite?.eventMode ?? null,
        visible: rawPawn?.sprite?.visible ?? false,
        cursor: rawPawn?.sprite?.cursor ?? null,
      };
    },
    { seat, token }
  );

  assert.equal(details.animating, false, `Expected board idle, got animating=${details.animating}`);
  assert.ok(details.legalList.includes(token), `Expected token ${token} in legal list ${JSON.stringify(details.legalList)}`);
  assert.equal(details.pawnLegal, true, `Expected pawn(${seat},${token}).legal === true`);
  assert.equal(
    details.eventMode,
    'static',
    `Expected sprite.eventMode === 'static' after flight settle, got ${details.eventMode}`
  );
  assert.equal(details.visible, true, `Expected pawn(${seat},${token}) sprite visible`);
}

async function waitUntilAnimating(page: Page, timeout = 3000): Promise<void> {
  await page.waitForFunction(
    () => {
      const api = (window as any).__LUDO_BOARD__;
      return !!api && api.state().animating === true;
    },
    null,
    { timeout }
  );
}

async function runRegressionTests() {
  console.log('================================================================');
  console.log('--- PAWN INTERACTION & FLIGHT SETTLE REGRESSION TESTS ---');
  console.log('================================================================\n');

  const ludoServer = await createLudoServer();
  await new Promise<void>((resolve) => ludoServer.httpServer.listen(SERVER_PORT, resolve));
  await new Promise<void>((resolve) => webServer.listen(WEB_PORT, resolve));
  const browser: Browser = await chromium.launch({ headless: true });

  try {
    // =========================================================================
    // PART 1 (DESKTOP): ROLL DURING ACTIVE FLIGHT + CAPTURE RETURN FLIGHT
    // =========================================================================
    console.log('[Part 1] Testing flight-overlap & capture-flight pawn clickability on desktop...');
    const ctx0 = await browser.newContext({ viewport: { width: 1280, height: 850 } });
    const ctx1 = await browser.newContext({ viewport: { width: 1280, height: 850 } });
    const p0 = await ctx0.newPage();
    const p1 = await ctx1.newPage();

    p0.on('pageerror', (err) => {
      throw new Error(`Alice pageerror: ${err.message}`);
    });
    p1.on('pageerror', (err) => {
      throw new Error(`Bob pageerror: ${err.message}`);
    });

    await p0.goto(`http://localhost:${WEB_PORT}`);
    const roomCode = await createTable(p0, 'Alice');
    await p1.goto(`http://localhost:${WEB_PORT}/?room=${roomCode}`);
    await joinTable(p1, 'Bob', roomCode);

    await p0.waitForSelector('.lobby-footer-bar:has-text("2/4 Players")', { timeout: 8000 });
    await p0.click('button:has-text("Start game"):not([aria-disabled="true"])');
    await waitForBoard(p0);
    await waitForBoard(p1);

    const room = ludoServer.service['rooms'].get(roomCode)!;
    assert.equal(room.state.status, 'playing');
    assert.equal(room.state.currentPlayer, 0);

    // 1. Deploy Alice pawn 0 -> path(0), advance it to path(5), have Bob reach global 15,
    //    then deploy Alice pawn 1 -> path(0) so two pawns sit on separate cells cleanly.
    await emitRoll(p0, roomCode, 6);
    await waitForLegalPawn(p0, 0, 0);
    await tapPawn(p0, 0, 0);
    await waitForPawn(p0, 0, 0, { kind: 'path', progress: 0 });

    await emitRoll(p0, roomCode, 5); // single active pawn -> server auto-moves pawn 0 to progress 5
    await waitForPawn(p0, 0, 0, { kind: 'path', progress: 5 });
    await waitForBoardIdle(p0);
    assert.equal(room.state.currentPlayer, 1);

    // 2. Bob deploys pawn 0 (global cell 13) and rolls 2 (auto-moves to progress 2, global 15 - unsafe!).
    await emitRoll(p1, roomCode, 6);
    await waitForLegalPawn(p1, 1, 0);
    await tapPawn(p1, 1, 0);
    await waitForPawn(p1, 1, 0, { kind: 'path', progress: 0 });

    await emitRoll(p1, roomCode, 2);
    await waitForPawn(p1, 1, 0, { kind: 'path', progress: 2 });
    await waitForBoardIdle(p0);
    assert.equal(room.state.currentPlayer, 0);

    // Alice deploys pawn 1 -> path(0) so BOTH pawns (0 at 5, 1 at 0) are active -> no auto-move on roll!
    await emitRoll(p0, roomCode, 6);
    await waitForLegalPawn(p0, 0, 1);
    await tapPawn(p0, 0, 1);
    await waitForPawn(p0, 0, 1, { kind: 'path', progress: 0 });

    // 3. SCENARIO A: Alice rolls 6 and starts a 6-step flight on pawn 0 (5 -> 11).
    //    Immediately roll 4 WHILE this.flight is STILL active!
    await emitRoll(p0, roomCode, 6);
    await waitForLegalPawn(p0, 0, 0);
    await tapPawn(p0, 0, 0);
    await waitUntilAnimating(p0);

    // Critical reproduction: roll arrives while flight is still running (both pawns 0 & 1 are legal -> manual choice).
    const overlapRoll = await emitRoll(p0, roomCode, 4);
    assert.ok(overlapRoll?.ok, `Expected overlap roll to succeed, got ${JSON.stringify(overlapRoll)}`);

    // Wait for flight to finish WITHOUT emitting any extra state changes
    await waitForBoardIdle(p0);
    await assertPawnInteractive(p0, 0, 0);
    await assertPawnInteractive(p0, 0, 1);

    // 4. SCENARIO B (chained cleanly!): Clicking pawn 0 advances 11 -> 15 AND captures Bob on cell 15!
    //    Capture triggers long return flight (~1.5s) AND awards Alice a bonus turn!
    await tapPawn(p0, 0, 0);
    await p0.waitForFunction(
      () => {
        const snap = (window as any).__GET_SNAPSHOT__?.();
        const api = (window as any).__LUDO_BOARD__;
        return snap?.tokens?.[0]?.[0]?.progress === 15 && api?.state().animating === true;
      },
      null,
      { timeout: 3000 }
    );
    assert.deepEqual(room.state.tokens[0][0], { kind: 'path', progress: 15 });
    assert.deepEqual(room.state.tokens[1][0], { kind: 'base' });
    console.log('  ✅ Scenario A passed: Pawns remained clickable after roll arrived mid-flight (prog 11 -> 15)');

    //    Roll 4 immediately WHILE capture return flight is STILL running!
    const animatingBeforeRoll = await p0.evaluate(() => (window as any).__LUDO_BOARD__.state().animating);
    assert.equal(animatingBeforeRoll, true, 'Expected capture flight to still be animating when rolling');
    const postCaptureRoll = await emitRoll(p0, roomCode, 4);
    assert.ok(postCaptureRoll?.ok, `Expected post-capture roll to succeed: ${JSON.stringify(postCaptureRoll)}`);

    await waitForBoardIdle(p0);
    await assertPawnInteractive(p0, 0, 0);
    await tapPawn(p0, 0, 0);
    await waitForPawn(p0, 0, 0, { kind: 'path', progress: 19 });
    assert.deepEqual(room.state.tokens[0][0], { kind: 'path', progress: 19 });
    console.log('  ✅ Scenario B passed: Pawn clickable after bonus roll during capture return flight (prog 15 -> 19)');

    await ctx0.close();
    await ctx1.close();

    // =========================================================================
    // PART 2 (MOBILE): STACKED CLUSTER + POINTER DRIFT + DISCONNECT RECOVERY
    // =========================================================================
    console.log('\n[Part 2] Testing mobile stacked cluster tap drift & disconnect/reconnect recovery...');
    const mCtx0 = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const mCtx1 = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const m0 = await mCtx0.newPage();
    const m1 = await mCtx1.newPage();

    m0.on('pageerror', (err) => {
      throw new Error(`Mobile Alice pageerror: ${err.message}`);
    });
    m1.on('pageerror', (err) => {
      throw new Error(`Mobile Bob pageerror: ${err.message}`);
    });

    await m0.goto(`http://localhost:${WEB_PORT}`);
    const mCode = await createTable(m0, 'MobileAlice');
    await m1.goto(`http://localhost:${WEB_PORT}/?room=${mCode}`);
    await joinTable(m1, 'MobileBob', mCode);

    await m0.waitForSelector('.lobby-footer-bar:has-text("2/4 Players")', { timeout: 8000 });
    await m0.click('button:has-text("Start game"):not([aria-disabled="true"])');
    await waitForBoard(m0);
    await waitForBoard(m1);

    const mRoom = ludoServer.service['rooms'].get(mCode)!;

    // Deploy BOTH Red token 0 and Red token 1 onto the same cell (progress 0 -> cluster size 2)
    await emitRoll(m0, mCode, 6);
    await waitForLegalPawn(m0, 0, 0);
    await tapPawn(m0, 0, 0);
    await waitForPawn(m0, 0, 0, { kind: 'path', progress: 0 });

    await emitRoll(m0, mCode, 6);
    await waitForLegalPawn(m0, 0, 1);
    await tapPawn(m0, 0, 1);
    await waitForPawn(m0, 0, 1, { kind: 'path', progress: 0 });
    await waitForBoardIdle(m0);

    // Roll 4 -> both stacked tokens (0 and 1) are legal on cell 0!
    await emitRoll(m0, mCode, 4);
    await waitForLegalPawn(m0, 0, 1);
    await assertPawnInteractive(m0, 0, 1);

    const p0Info = await pawnInfo(m0, 0, 0);
    const p1Info = await pawnInfo(m0, 0, 1);
    // Tap token 1 with a realistic slight mobile finger drift (8px away from token 0)
    const dirX = p1Info.screenX >= p0Info.screenX ? 1 : -1;
    const dirY = p1Info.screenY >= p0Info.screenY ? 1 : -1;
    await m0.mouse.move(p1Info.screenX, p1Info.screenY);
    await m0.mouse.down();
    await m0.mouse.move(p1Info.screenX + dirX * 8, p1Info.screenY + dirY * 8);
    await m0.mouse.up();

    await waitForPawn(m0, 0, 1, { kind: 'path', progress: 4 });
    assert.deepEqual(mRoom.state.tokens[0][1], { kind: 'path', progress: 4 });
    console.log('  ✅ Scenario C1 passed: Mobile stacked pawn responded accurately with 8px touch drift');

    // Bob rolls 3 -> auto-passes turn back to Alice
    await emitRoll(m1, mCode, 3);
    await sleep(250);
    assert.equal(mRoom.state.currentPlayer, 0);

    // Simulate a dropped move_token packet leaving React isMoving=true before a socket disconnect,
    // then reconnect -> verifies onDisconnect clears isMoving/rolling and restores interactive pawns!
    await emitRoll(m0, mCode, 3);
    await waitForLegalPawn(m0, 0, 0);
    await m0.evaluate(() => {
      const sock = (window as any).__SOCKET__;
      const origEmit = sock.emit.bind(sock);
      (window as any).__ORIG_EMIT__ = origEmit;
      sock.emit = (ev: string, ...args: any[]) => {
        if (ev === 'move_token') {
          // Drop packet without calling ack to simulate network blackout mid-click
          sock.emit = origEmit;
          return sock;
        }
        return origEmit(ev, ...args);
      };
    });
    await tapPawn(m0, 0, 0);
    await sleep(120);
    assert.deepEqual(mRoom.state.tokens[0][0], { kind: 'path', progress: 0 });

    // Disconnect & reconnect while React's isMoving lock was held from the dropped packet
    await m0.evaluate(() => {
      const sock = (window as any).__SOCKET__;
      sock.disconnect();
    });
    await sleep(150);
    await m0.evaluate(() => {
      const sock = (window as any).__SOCKET__;
      sock.connect();
    });
    await m0.waitForFunction(
      () => {
        const sock = (window as any).__SOCKET__;
        return !!sock && sock.connected;
      },
      null,
      { timeout: 8000 }
    );
    await waitForLegalPawn(m0, 0, 0);
    await assertPawnInteractive(m0, 0, 0);
    await tapPawn(m0, 0, 0);
    await waitForPawn(m0, 0, 0, { kind: 'path', progress: 3 });
    assert.deepEqual(mRoom.state.tokens[0][0], { kind: 'path', progress: 3 });
    console.log('  ✅ Scenario C2 passed: Reconnect cleared stuck isMoving & recovered pawn clickability cleanly');

    await mCtx0.close();
    await mCtx1.close();

    console.log('\n================================================================');
    console.log('--- ALL PAWN INTERACTION REGRESSION TESTS PASSED 100% ✅ ---');
    console.log('================================================================');
  } finally {
    await browser.close().catch(() => undefined);
    webServer.close();
    ludoServer.httpServer.close();
    ludoServer.service.close();
  }
}

runRegressionTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('REGRESSION TEST FAILED:', err);
    process.exit(1);
  });
