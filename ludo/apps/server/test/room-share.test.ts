import { describe, expect, it } from 'vitest';
import {
  buildCanonicalRoomUrl,
  buildRoomShareMessage,
  extractRoomCodeFromLocation,
  normalizeRoomCode,
} from '../../web/src/roomShare.js';

describe('roomShare utilities', () => {
  it('normalizes room codes safely and strips invalid characters', () => {
    expect(normalizeRoomCode(' ab-12_cd ')).toBe('AB12CD');
    expect(normalizeRoomCode('xy99')).toBe('XY99');
    expect(normalizeRoomCode('')).toBe('');
    expect(normalizeRoomCode(null)).toBe('');
  });

  it('extracts room codes from canonical /room/:roomCode paths and legacy query strings', () => {
    expect(extractRoomCodeFromLocation({ pathname: '/room/ab12cd', search: '' })).toBe('AB12CD');
    expect(extractRoomCodeFromLocation({ pathname: '/room/ab12cd/', search: '' })).toBe('AB12CD');
    expect(extractRoomCodeFromLocation({ pathname: '/', search: '?room=ef34gh' })).toBe('EF34GH');
    expect(extractRoomCodeFromLocation({ pathname: '/settings', search: '' })).toBe('');
  });

  it('builds canonical CHAKRA room invite URLs', () => {
    expect(buildCanonicalRoomUrl('ab12cd', 'https://playchakra.in')).toBe(
      'https://playchakra.in/room/AB12CD'
    );
    expect(buildCanonicalRoomUrl('ab12cd', '')).toBe('/room/AB12CD');
    expect(buildCanonicalRoomUrl('', 'https://playchakra.in')).toBe('https://playchakra.in');
  });

  it('formats structured CHAKRA invite text with clean spacing and canonical link', () => {
    const url = buildCanonicalRoomUrl('K9M2P4', 'https://playchakra.in');
    const msg = buildRoomShareMessage('k9m2p4', url);

    expect(msg).toBe(
      [
        "You're invited to play CHAKRA!",
        '',
        'Join my multiplayer Ludo room.',
        '',
        'Room Code: K9M2P4',
        '',
        'Join directly:',
        'https://playchakra.in/room/K9M2P4',
        '',
        'Or open CHAKRA, select Join Room, and enter the code above.',
        '',
        "Let's play!",
      ].join('\n')
    );
    expect(msg).not.toMatch(/Ludo King/i);
  });
});
