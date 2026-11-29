/** Board colours, taken from the existing board stylesheet (BOARD 2.0 theme). */
export const BOARD_COLORS = {
  grout: '#e3d2b3',
  ivory: '#fbf3e2',
  ivoryWarm: '#f6e8d0',
  ivoryTop: '#fffdf6',
  seam: '#ecd8be',
  safe: '#fbeccd',
  safeCore: '#fffdf2',
  gold: '#ffc83d',
  goldDark: '#b45309',
  goldSoft: 'rgba(255, 226, 160, 0.85)',
  ink: '#1a1334',
  inkDeep: '#100c20',
  badge: 'rgba(16, 12, 32, 0.62)',
  badgeBorder: 'rgba(255, 226, 160, 0.38)',
  crownDark: '#241a48',
} as const;

export type SeatStyle = {
  key: 'red' | 'green' | 'yellow' | 'blue';
  label: string;
  /** Enamel panel colours (light -> deep). */
  yard: readonly [string, string, string];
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
    label: 'Ruby',
    yard: ['#ff8b96', '#e42c3c', '#9a0d21'],
    lane: ['#ff7b86', '#e2323f', '#b01528'],
    start: ['#ff6a78', '#cf1730', '#8f0c21'],
    socketRim: '#f4909b',
    glow: 0xffb3b8,
  },
  {
    key: 'green',
    label: 'Emerald',
    yard: ['#7ee6b0', '#10a866', '#05643a'],
    lane: ['#63dca1', '#10a865', '#067242'],
    start: ['#52d699', '#079653', '#025a34'],
    socketRim: '#69d8a3',
    glow: 0xa7f5c4,
  },
  {
    key: 'yellow',
    label: 'Amber',
    yard: ['#ffe6a8', '#f9ae1c', '#b46803'],
    lane: ['#ffdf92', '#f8ab16', '#c27105'],
    start: ['#ffd97c', '#e9920a', '#a75d02'],
    socketRim: '#f6cd72',
    glow: 0xffe08a,
  },
  {
    key: 'blue',
    label: 'Sapphire',
    yard: ['#96ccff', '#2f7fe0', '#123f86'],
    lane: ['#8ec6ff', '#2f7fe0', '#18519f'],
    start: ['#7dbdff', '#2568c4', '#103a78'],
    socketRim: '#82b5f8',
    glow: 0xa9d4ff,
  },
];

export const seatStyle = (seat: number): SeatStyle => SEAT_STYLES[seat] ?? SEAT_STYLES[0];
