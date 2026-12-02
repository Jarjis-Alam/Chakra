/**
 * Shared browser choreography for the Ludo homepage.
 *
 * "Create Room" opens the create sheet, while "Join Room" (or any `/?room=CODE`
 * invite link) opens the join sheet. Both sheets live in `.rv-entry` and submit
 * through `.rv-entry-submit`, so every audit goes through these helpers.
 */
import type { Page } from 'playwright';

export async function enterAsGuestIfNeeded(page: Page): Promise<void> {
  const guestBtn = page.locator('.welcome-guest-btn');
  const homeRoot = page.locator('main.rv-home');
  await Promise.race([
    guestBtn.waitFor({ state: 'visible', timeout: 15000 }).catch(() => undefined),
    homeRoot.waitFor({ state: 'visible', timeout: 15000 }).catch(() => undefined),
  ]);
  if (await guestBtn.isVisible().catch(() => false)) {
    await guestBtn.click();
  }
  await homeRoot.waitFor({ state: 'visible', timeout: 15000 });
}

export async function openEntrySheet(page: Page, mode: 'create' | 'join'): Promise<void> {
  if (await page.locator('.rv-entry').isVisible().catch(() => false)) return;
  await enterAsGuestIfNeeded(page);
  const label = mode === 'join' ? 'Join Room' : 'Create Room';
  await page.getByRole('button', { name: label }).first().click();
  await page.locator('.rv-entry').waitFor({ state: 'visible', timeout: 15000 });
}

export async function fillEntryName(page: Page, name: string): Promise<void> {
  await page.locator('.rv-entry .royal-input').first().fill(name);
}

/** The submit button is disabled until the socket is ready and the fields are valid. */
export async function submitEntry(page: Page): Promise<void> {
  await page
    .waitForFunction(
      () => {
        const socket = (window as any).__SOCKET__;
        const button = document.querySelector<HTMLButtonElement>('.rv-entry-submit');
        // Astryx keeps the native attribute off and blocks the click through
        // aria-disabled, so both have to be checked before pressing.
        const enabled = !!button && !button.disabled && button.getAttribute('aria-disabled') !== 'true';
        return enabled && (!socket || socket.connected);
      },
      null,
      { timeout: 15000 }
    )
    .catch(() => undefined);
  await page.locator('.rv-entry-submit').click();
}

/** Creates a private table from the homepage and returns its six-character room code. */
export async function createTable(page: Page, name: string): Promise<string> {
  await openEntrySheet(page, 'create');
  await fillEntryName(page, name);
  await submitEntry(page);
  const tag = page.locator('.room-code-tag');
  await tag.waitFor({ state: 'visible', timeout: 20000 });
  const text = (await tag.textContent()) ?? '';
  return text.replace('ROOM #', '').trim();
}

/** Opens the invite link, fills the join sheet and waits for the lobby. */
export async function joinTable(page: Page, name: string, roomCode: string): Promise<void> {
  const url = new URL(page.url());
  if (url.searchParams.get('room') !== roomCode) {
    await page.goto(`${url.origin}/?room=${roomCode}`, { waitUntil: 'domcontentloaded' });
  }
  await page.locator('.rv-entry').waitFor({ state: 'visible', timeout: 15000 });
  const inputs = page.locator('.rv-entry .royal-input');
  await inputs.nth(0).fill(name);
  if ((await inputs.count()) > 1) await inputs.nth(1).fill(roomCode);
  await submitEntry(page);
  await page.waitForSelector('.lobby-container', { timeout: 20000 });
}
