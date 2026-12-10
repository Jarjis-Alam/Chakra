/**
 * Helpers for asserting against the PixiJS board.
 *
 * The board no longer renders one DOM node per cell and pawn, so these tests
 * read the renderer's live state through `window.__LUDO_BOARD__` (exposed by
 * BoardScene) and click the canvas where the pawn actually is. That keeps the
 * assertions about the real rendered geometry while still driving real pointer
 * input through the Pixi hit test.
 */
import type { Page } from 'playwright';

export type TokenKind = 'base' | 'path' | 'home';
export type TokenPosition = { kind: TokenKind; progress: number };

export type BoardPawnInfo = {
  seat: number;
  token: number;
  kind: TokenKind | null;
  progress: number | null;
  visible: boolean;
  legal: boolean;
  animating: boolean;
  x: number;
  y: number;
  screenX: number;
  screenY: number;
  screenWidth: number;
  screenHeight: number;
};

export type BoardSnapshot = {
  ready: boolean;
  animating: boolean;
  seat: number;
  currentPlayer: number;
  legal: number[];
  tokens: TokenPosition[][];
  pawns: BoardPawnInfo[];
};

export async function waitForBoard(page: Page, timeout = 15000): Promise<void> {
  await page.waitForFunction(
    () => {
      const api = (window as unknown as { __LUDO_BOARD__?: { state: () => BoardSnapshot } }).__LUDO_BOARD__;
      return !!api && api.state().ready;
    },
    null,
    { timeout }
  );
}

export async function pixiBoardState(page: Page): Promise<BoardSnapshot> {
  return page.evaluate(
    () => (window as unknown as { __LUDO_BOARD__: { state: () => BoardSnapshot } }).__LUDO_BOARD__.state()
  );
}

export async function pawnInfo(page: Page, seat: number, token: number): Promise<BoardPawnInfo> {
  return page.evaluate(
    ({ seat, token }) =>
      (
        window as unknown as {
          __LUDO_BOARD__: { token: (s: number, t: number) => BoardPawnInfo };
        }
      ).__LUDO_BOARD__.token(seat, token),
    { seat, token }
  );
}

/** Waits until the renderer shows a pawn at an authoritative position and has settled. */
export async function waitForPawn(
  page: Page,
  seat: number,
  token: number,
  expected: TokenPosition,
  timeout = 10000
): Promise<BoardPawnInfo> {
  await page.waitForFunction(
    ({ seat, token, expected }) => {
      const api = (
        window as unknown as {
          __LUDO_BOARD__?: { token: (s: number, t: number) => BoardPawnInfo };
        }
      ).__LUDO_BOARD__;
      if (!api) return false;
      const pawn = api.token(seat, token);
      return (
        !!pawn &&
        pawn.kind === expected.kind &&
        pawn.progress === expected.progress &&
        !pawn.animating
      );
    },
    { seat, token, expected },
    { timeout }
  );
  return pawnInfo(page, seat, token);
}

/** Waits until this pawn is selectable on this client's board. */
export async function waitForLegalPawn(page: Page, seat: number, token: number, timeout = 8000): Promise<BoardPawnInfo> {
  await page.waitForFunction(
    ({ seat, token }) => {
      const api = (
        window as unknown as {
          __LUDO_BOARD__?: { token: (s: number, t: number) => BoardPawnInfo };
        }
      ).__LUDO_BOARD__;
      if (!api) return false;
      const pawn = api.token(seat, token);
      return !!pawn && pawn.legal;
    },
    { seat, token },
    { timeout }
  );
  return pawnInfo(page, seat, token);
}

/** Real mouse click on the canvas at the pawn's rendered position. */
export async function tapPawn(page: Page, seat: number, token: number): Promise<BoardPawnInfo> {
  await waitForBoardIdle(page, 5000).catch(() => undefined);
  const pawn = await pawnInfo(page, seat, token);
  if (!pawn || !Number.isFinite(pawn.screenX)) {
    throw new Error(`Pawn ${seat}-${token} is not rendered, cannot tap it`);
  }
  await page.mouse.move(pawn.screenX, pawn.screenY);
  await page.mouse.click(pawn.screenX, pawn.screenY, { delay: 40 });
  return pawn;
}

/** Waits until every move/capture animation on the board has finished. */
export async function waitForBoardIdle(page: Page, timeout = 10000): Promise<void> {
  await page.waitForFunction(
    () => {
      const api = (window as unknown as { __LUDO_BOARD__?: { state: () => BoardSnapshot } }).__LUDO_BOARD__;
      return !!api && !api.state().animating;
    },
    null,
    { timeout }
  );
}
