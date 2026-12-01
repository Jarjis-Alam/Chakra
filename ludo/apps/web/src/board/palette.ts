/** Palace board palette — rich jewel tones over warm parchment ivory. */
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

export type SeatStyle = {
  key: 'red' | 'green' | 'yellow' | 'blue';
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
];

export const seatStyle = (seat: number): SeatStyle => SEAT_STYLES[seat] ?? SEAT_STYLES[0];
