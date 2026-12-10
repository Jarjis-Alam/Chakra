/**
 * Canonical room invite URL and share message utilities for CHAKRA.
 */

export function normalizeRoomCode(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 12);
}

/**
 * Parses a room code from either the canonical `/room/:roomCode` route
 * or legacy `/?room=:roomCode` query parameter.
 */
export function extractRoomCodeFromLocation(loc: Pick<Location, 'pathname' | 'search'>): string {
  const pathMatch = loc.pathname.match(/^\/room\/([A-Za-z0-9]{4,12})\/?$/i);
  if (pathMatch?.[1]) {
    return normalizeRoomCode(pathMatch[1]);
  }
  const queryRoom = new URLSearchParams(loc.search).get('room');
  return normalizeRoomCode(queryRoom);
}

/**
 * Generates the canonical shareable CHAKRA room URL (`/room/:roomCode`).
 */
export function buildCanonicalRoomUrl(roomCode: string, origin?: string): string {
  const code = normalizeRoomCode(roomCode);
  const resolvedOrigin = origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  if (!code) return resolvedOrigin || '/';
  return resolvedOrigin ? `${resolvedOrigin}/room/${code}` : `/room/${code}`;
}

/**
 * Formats CHAKRA's clean, structured room invite message with blank lines
 * and a standalone clickable URL for WhatsApp, Telegram, Discord, and Email.
 */
export function buildRoomShareMessage(roomCode: string, roomUrl: string): string {
  const code = normalizeRoomCode(roomCode);
  return [
    "You're invited to play CHAKRA!",
    '',
    'Join my multiplayer Ludo room.',
    '',
    `Room Code: ${code}`,
    '',
    'Join directly:',
    roomUrl,
    '',
    'Or open CHAKRA, select Join Room, and enter the code above.',
    '',
    "Let's play!",
  ].join('\n');
}
