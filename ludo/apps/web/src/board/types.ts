/** Authoritative token position as delivered by the server snapshot. */
export type BoardToken = { kind: 'base' | 'path' | 'home'; progress: number };

export type BoardPlayer = {
  id: string;
  name: string;
  color: string;
  seat: number;
  connected?: boolean;
};

/** Board-space sizes, in CSS pixels at the 540px reference board. */
export type PawnSizes = { track: number; cluster: number; base: number; goal: number };
