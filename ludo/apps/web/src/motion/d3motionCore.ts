/**
 * TypeScript core derived from `d3motion-pro/scripts/d3motion-core.js`.
 * Provides sub-stepped interactive spring physics (up to 120 Hz) and
 * zero-initial-velocity deterministic easing curves.
 */

export const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));

export const mix = (a: number, b: number, p: number): number => a + (b - a) * p;

export const seg = (t: number, a: number, b: number): number => clamp((t - a) / (b - a));

export const md = (k: number, n: number): number => ((k % n) + n) % n;

// From-rest damped spring (zeta ~0.55, ~12% overshoot, normalized to 1 at p = 1)
const sprRaw = (p: number): number =>
  1 - Math.exp(-6.5 * p) * (Math.cos(9.86 * p) + (6.5 / 9.86) * Math.sin(9.86 * p));

export const spring = (p: number): number =>
  p <= 0 ? 0 : p >= 1 ? 1 : sprRaw(p) / sprRaw(1);

// Critically damped curve (zero overshoot, zero initial velocity — ideal for crossfades & travel)
export const soft = (p: number): number => {
  const f = (q: number) => 1 - Math.exp(-7 * q) * (1 + 7 * q);
  return p <= 0 ? 0 : p >= 1 ? 1 : f(p) / f(1);
};

// Ease-out expo (use only for small opacity reveals)
export const expo = (p: number): number =>
  p <= 0 ? 0 : p >= 1 ? 1 : (1 - Math.pow(2, -10 * p)) / (1 - Math.pow(2, -10));

// Quintic in-out (camera pans, longer board/card travel)
export const io = (p: number): number => {
  const c = clamp(p);
  return c < 0.5 ? 16 * c ** 5 : 1 - Math.pow(-2 * c + 2, 5) / 2;
};

export interface SpringConfig {
  stiffness: number;
  damping: number;
}

export const SPRING_PRESETS = {
  follow: { stiffness: 900, damping: 50 },
  settle: { stiffness: 280, damping: 22 },
  soft: { stiffness: 260, damping: 24 },
  lead: { stiffness: 620, damping: 36 },
  trail: { stiffness: 190, damping: 19 },
  pop: { stiffness: 520, damping: 16 },
  fade: { stiffness: 420, damping: 32 },
} as const satisfies Record<string, SpringConfig>;

export type SpringPresetName = keyof typeof SPRING_PRESETS;

export interface SpringInstance {
  readonly value: number;
  readonly velocity: number;
  readonly target: number;
  setTarget(next: number, overridePreset?: SpringPresetName | SpringConfig): void;
  setVelocity(nextVelocity: number): void;
  snap(next: number): void;
  step(dt?: number): number;
  isSettled(eps?: number): boolean;
}

function resolveConfig(preset: SpringPresetName | SpringConfig): SpringConfig {
  if (typeof preset === 'string') {
    const p = SPRING_PRESETS[preset] ?? SPRING_PRESETS.settle;
    return { stiffness: p.stiffness, damping: p.damping };
  }
  return { stiffness: preset.stiffness, damping: preset.damping };
}

/** Creates an interactive semi-implicit Euler spring sub-stepped at max 1/120 s. */
export function createSpring(
  initial = 0,
  preset: SpringPresetName | SpringConfig = 'settle'
): SpringInstance {
  const cfg = resolveConfig(preset);
  let x = initial;
  let v = 0;
  let target = initial;

  return {
    get value() {
      return x;
    },
    get velocity() {
      return v;
    },
    get target() {
      return target;
    },
    setTarget(next: number, overridePreset?: SpringPresetName | SpringConfig) {
      target = next;
      if (overridePreset) {
        const nextCfg = resolveConfig(overridePreset);
        cfg.stiffness = nextCfg.stiffness;
        cfg.damping = nextCfg.damping;
      }
    },
    setVelocity(nextVelocity: number) {
      v = nextVelocity;
    },
    snap(next: number) {
      x = next;
      target = next;
      v = 0;
    },
    step(dt = 1 / 60) {
      const safeDt = Math.min(0.05, Math.max(0.0005, dt));
      const steps = Math.max(1, Math.ceil(safeDt / (1 / 120)));
      const h = safeDt / steps;
      for (let i = 0; i < steps; i++) {
        const force = -cfg.stiffness * (x - target) - cfg.damping * v;
        v += force * h;
        x += v * h;
      }
      return x;
    },
    isSettled(eps = 0.001) {
      return Math.abs(x - target) < eps && Math.abs(v) < eps;
    },
  };
}

/** Checks system or document reduced-motion preference safely in SSR or browser. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}
