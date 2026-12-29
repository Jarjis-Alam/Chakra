/** Palace board & cosmetic material palettes over warm ivory, onyx, sandstone, and jade. */
export type BoardThemeId = 'ivory' | 'midnight' | 'sandstone' | 'jade';
export type PawnSkinId = 'lacquer' | 'gemstone' | 'brass' | 'pearl';

export type BoardThemePalette = {
  id: BoardThemeId;
  label: string;
  swatch: string;
  grout: string;
  ivory: string;
  ivoryWarm: string;
  ivoryTop: string;
  seam: string;
  seamAlpha: number;
  safe: string;
  safeCore: string;
  safeStar: string;
  safeStarStroke: string;
  gold: string;
  goldDark: string;
  goldSoft: string;
  ink: string;
  inkDeep: string;
  badge: string;
  badgeBorder: string;
  crownDark: string;
  vacantOuter: string;
  vacantInner: string;
  vacantRing: string;
  vacantPill: string;
  frameBg: string;
  chevronBg: number;
  chevronStroke: number;
  chevronFill: string;
};

export const BOARD_COLORS = {
  grout: '#152b47',
  ivory: '#fbf2df',
  ivoryWarm: '#f2e4c7',
  ivoryTop: '#fffaf0',
  seam: '#1e3552',
  safe: '#fff6e2',
  safeCore: '#fffcf4',
  gold: '#f7bc2a',
  goldDark: '#c9890b',
  goldSoft: 'rgba(247, 188, 42, 0.9)',
  ink: '#0e2744',
  inkDeep: '#091b31',
  badge: '#fff9ec',
  badgeBorder: '#0e2744',
  crownDark: '#0e2744',
  vacantOuter: '#c7b093',
  vacantInner: '#e7d7bf',
  vacantRing: '#998268',
  vacantPill: '#776553',
} as const;

export const BOARD_THEMES: Record<BoardThemeId, BoardThemePalette> = {
  ivory: {
    id: 'ivory',
    label: 'Ivory Durbar',
    swatch: '#fbf2df',
    ...BOARD_COLORS,
    seam: '#162b46',
    seamAlpha: 0.48,
    safeStar: '#ffc62e',
    safeStarStroke: '#0e2744',
    frameBg: '#fbf2df',
    chevronBg: 0x102845,
    chevronStroke: 0xfbf2df,
    chevronFill: '#fff9ec',
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight Onyx',
    swatch: '#132641',
    grout: '#07111f',
    ivory: '#132641',
    ivoryWarm: '#0d1b31',
    ivoryTop: '#1c375d',
    seam: '#c99730',
    seamAlpha: 0.56,
    safe: '#183052',
    safeCore: '#203f6a',
    safeStar: '#ffd452',
    safeStarStroke: '#091628',
    gold: '#f7bc2a',
    goldDark: '#b87c09',
    goldSoft: 'rgba(247, 188, 42, 0.92)',
    ink: '#091628',
    inkDeep: '#050d18',
    badge: '#102542',
    badgeBorder: '#f4bf37',
    crownDark: '#f4bf37',
    vacantOuter: '#273449',
    vacantInner: '#1b2638',
    vacantRing: '#495a78',
    vacantPill: '#3d4c66',
    frameBg: '#0c1c33',
    chevronBg: 0x071222,
    chevronStroke: 0xffd56b,
    chevronFill: '#fff4d4',
  },
  sandstone: {
    id: 'sandstone',
    label: 'Jaipur Rose',
    swatch: '#f2d9c9',
    grout: '#47211c',
    ivory: '#f4dfd2',
    ivoryWarm: '#e6c6b3',
    ivoryTop: '#fbf0e8',
    seam: '#6c352c',
    seamAlpha: 0.5,
    safe: '#d7efe9',
    safeCore: '#e8f7f3',
    safeStar: '#f29f33',
    safeStarStroke: '#3c1b17',
    gold: '#f4b538',
    goldDark: '#ba7a0f',
    goldSoft: 'rgba(244, 181, 56, 0.92)',
    ink: '#3a1a16',
    inkDeep: '#240f0c',
    badge: '#fff5ec',
    badgeBorder: '#3a1a16',
    crownDark: '#3a1a16',
    vacantOuter: '#c49d8a',
    vacantInner: '#e3c7b9',
    vacantRing: '#8c6554',
    vacantPill: '#735042',
    frameBg: '#f2d9c9',
    chevronBg: 0x3f1b16,
    chevronStroke: 0xfff0e4,
    chevronFill: '#fff7ee',
  },
  jade: {
    id: 'jade',
    label: 'Royal Jade',
    swatch: '#d6ecdf',
    grout: '#0d3126',
    ivory: '#dcf0e5',
    ivoryWarm: '#c2e2d2',
    ivoryTop: '#edf8f2',
    seam: '#1a5643',
    seamAlpha: 0.48,
    safe: '#f8f0d8',
    safeCore: '#fffaf0',
    safeStar: '#f4b82e',
    safeStarStroke: '#0d3126',
    gold: '#f5be35',
    goldDark: '#b87f0c',
    goldSoft: 'rgba(245, 190, 53, 0.92)',
    ink: '#0d3126',
    inkDeep: '#071f17',
    badge: '#f5fcf8',
    badgeBorder: '#0d3126',
    crownDark: '#0d3126',
    vacantOuter: '#9cbca9',
    vacantInner: '#c8dfd1',
    vacantRing: '#638874',
    vacantPill: '#4c6f5c',
    frameBg: '#d6ecdf',
    chevronBg: 0x0b2c22,
    chevronStroke: 0xfbf4df,
    chevronFill: '#fff8ea',
  },
};

export const BOARD_THEME_OPTIONS: Array<{ id: BoardThemeId; label: string; swatch: string }> = [
  { id: 'ivory', label: 'Ivory Durbar', swatch: '#fbf2df' },
  { id: 'midnight', label: 'Midnight Onyx', swatch: '#132641' },
  { id: 'sandstone', label: 'Jaipur Rose', swatch: '#f2d9c9' },
  { id: 'jade', label: 'Royal Jade', swatch: '#d6ecdf' },
];

export const PAWN_SKIN_OPTIONS: Array<{ id: PawnSkinId; label: string; swatch: string }> = [
  { id: 'lacquer', label: 'Mughal Lacquer', swatch: '#d83328' },
  { id: 'gemstone', label: 'Cut Gemstone', swatch: '#38bdf8' },
  { id: 'brass', label: 'Royal Brass', swatch: '#f3be34' },
  { id: 'pearl', label: 'Mother of Pearl', swatch: '#f8f3e8' },
];

export function resolveBoardTheme(id?: string | null): BoardThemePalette {
  if (id === 'midnight' || id === 'sandstone' || id === 'jade' || id === 'ivory') {
    return BOARD_THEMES[id];
  }
  return BOARD_THEMES.ivory;
}

export function resolvePawnSkin(id?: string | null): PawnSkinId {
  if (id === 'gemstone' || id === 'brass' || id === 'pearl' || id === 'lacquer') {
    return id;
  }
  return 'lacquer';
}

export type SeatStyle = {
  key: 'red' | 'green' | 'yellow' | 'blue' | 'purple' | 'orange' | 'teal' | 'pink';
  label: string;
  /** Enamel panel colours (light -> deep). */
  yard: readonly [string, string, string];
  /** Pastel Mughal quatrefoil center plate fill + socket stroke. */
  plate: string;
  /** Home-lane ribbon colours (light -> deep). */
  lane: readonly [string, string, string];
  /** Start-cell colours (light -> deep). */
  start: readonly [string, string, string];
  socketRim: string;
  glow: number;
};

export const SEAT_STYLES: readonly SeatStyle[] = [
  {
    key: 'red',
    label: 'Coral',
    yard: ['#f05a46', '#d83328', '#a41d15'],
    plate: '#f7bfa8',
    lane: ['#ed4c3a', '#d83226', '#9f1d16'],
    start: ['#e84231', '#c8261c', '#941812'],
    socketRim: '#c93a2b',
    glow: 0xf48c78,
  },
  {
    key: 'green',
    label: 'Teal',
    yard: ['#28966e', '#13704f', '#0c4f37'],
    plate: '#9ed2b7',
    lane: ['#238c65', '#13704f', '#0b4b34'],
    start: ['#1d815c', '#106345', '#09432e'],
    socketRim: '#166e4e',
    glow: 0x62c79d,
  },
  {
    key: 'yellow',
    label: 'Ochre',
    yard: ['#ffd55c', '#f7bc28', '#cf8d0b'],
    plate: '#fce08e',
    lane: ['#ffd049', '#f2b11e', '#c68308'],
    start: ['#f9c634', '#e39e14', '#b47407'],
    socketRim: '#c68410',
    glow: 0xffd66b,
  },
  {
    key: 'blue',
    label: 'Cobalt',
    yard: ['#2e78cf', '#1357a8', '#0c3b75'],
    plate: '#9ac0e6',
    lane: ['#286fc4', '#1356a6', '#0b3870'],
    start: ['#2265b8', '#104991', '#092e5f'],
    socketRim: '#19579e',
    glow: 0x7cb3ed,
  },
  {
    key: 'purple',
    label: 'Amethyst',
    yard: ['#9d6ef5', '#7c3aed', '#4c1d95'],
    plate: '#d5c2fc',
    lane: ['#8f5cf0', '#7032df', '#461a8a'],
    start: ['#834ee8', '#6227cf', '#3d157d'],
    socketRim: '#6d34d9',
    glow: 0xc4a5fd,
  },
  {
    key: 'orange',
    label: 'Marigold',
    yard: ['#fb923c', '#ea580c', '#9a3412'],
    plate: '#fed7aa',
    lane: ['#f97b24', '#dd4e0a', '#912e0e'],
    start: ['#ef6d18', '#c84208', '#832709'],
    socketRim: '#c2410c',
    glow: 0xfdba74,
  },
  {
    key: 'teal',
    label: 'Peacock',
    yard: ['#22d3ee', '#0891b2', '#155e75'],
    plate: '#a5f3fc',
    lane: ['#14c3df', '#0683a3', '#13556b'],
    start: ['#0db5cf', '#057593', '#10495d'],
    socketRim: '#0e7490',
    glow: 0x67e8f9,
  },
  {
    key: 'pink',
    label: 'Lotus',
    yard: ['#f472b6', '#db2777', '#831843'],
    plate: '#fbcfe8',
    lane: ['#ef5ea7', '#cb1f6c', '#7a153e'],
    start: ['#e84998', '#ba1960', '#6d1236'],
    socketRim: '#be185d',
    glow: 0xf9a8d4,
  },
];

export const seatStyle = (seat: number): SeatStyle => SEAT_STYLES[seat] ?? SEAT_STYLES[0];
