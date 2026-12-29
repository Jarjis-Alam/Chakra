import { useEffect, useRef, useState } from 'react';
import { createSpring, mix, prefersReducedMotion, soft, SPRING_PRESETS, type SpringPresetName } from './d3motionCore';

/**
 * Dual-edge Rubber Dock spring indicator (`lead` {620, 36} + `trail` {190, 19})
 * rendered directly into a tracking pill element inside a segmented control.
 * Mutates GPU transforms (`translate3d` / `scaleX`) in rAF so React never re-renders per frame.
 */
export function useD3RubberIndicator(
  containerRef: React.RefObject<HTMLElement | null>,
  pillRef: React.RefObject<HTMLElement | null>,
  activeKey: string | number | null,
  options?: { itemSelector?: string; reducedMotion?: boolean }
): void {
  const itemSelector = options?.itemSelector ?? 'button';
  const reducedMotion = Boolean(options?.reducedMotion);
  const springsRef = useRef<{
    left: ReturnType<typeof createSpring>;
    right: ReturnType<typeof createSpring>;
    initialized: boolean;
    rafId: number;
    lastKey: string | number | null;
  } | null>(null);

  if (!springsRef.current) {
    springsRef.current = {
      left: createSpring(0, 'lead'),
      right: createSpring(0, 'trail'),
      initialized: false,
      rafId: 0,
      lastKey: null,
    };
  }

  useEffect(() => {
    const container = containerRef.current;
    const pill = pillRef.current;
    const state = springsRef.current!;
    if (!container || !pill) return;

    const measureActive = (): { left: number; width: number; top: number; height: number } | null => {
      const items = container.querySelectorAll<HTMLElement>(itemSelector);
      let activeEl: HTMLElement | null = null;
      for (let i = 0; i < items.length; i++) {
        const el = items[i];
        if (el.classList.contains('is-active') || el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true') {
          activeEl = el;
          break;
        }
      }
      if (!activeEl) return null;
      const cRect = container.getBoundingClientRect();
      const aRect = activeEl.getBoundingClientRect();
      if (aRect.width <= 0 || aRect.height <= 0 || cRect.width <= 0) return null;
      return {
        left: aRect.left - cRect.left,
        width: aRect.width,
        top: aRect.top - cRect.top,
        height: aRect.height,
      };
    };

    const applyGeometry = (left: number, right: number, top: number, height: number) => {
      const w = Math.max(4, right - left);
      pill.style.opacity = '1';
      pill.style.width = `${w.toFixed(2)}px`;
      pill.style.height = `${height.toFixed(2)}px`;
      pill.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;
    };

    const syncTarget = (instant: boolean) => {
      const box = measureActive();
      if (!box) {
        pill.style.opacity = '0';
        return;
      }
      const nextLeft = box.left;
      const nextRight = box.left + box.width;

      if (instant || !state.initialized || reducedMotion || prefersReducedMotion()) {
        state.left.snap(nextLeft);
        state.right.snap(nextRight);
        state.initialized = true;
        applyGeometry(nextLeft, nextRight, box.top, box.height);
        return;
      }

      const movingRight = nextLeft >= state.left.value;
      state.left.setTarget(nextLeft, movingRight ? SPRING_PRESETS.trail : SPRING_PRESETS.lead);
      state.right.setTarget(nextRight, movingRight ? SPRING_PRESETS.lead : SPRING_PRESETS.trail);

      if (state.rafId) return;
      let lastTime = performance.now();
      const top = box.top;
      const height = box.height;

      const tick = (now: number) => {
        state.rafId = 0;
        const dt = (now - lastTime) / 1000;
        lastTime = now;
        const l = state.left.step(dt);
        const r = state.right.step(dt);
        applyGeometry(l, r, top, height);
        if (!state.left.isSettled(0.08) || !state.right.isSettled(0.08)) {
          state.rafId = requestAnimationFrame(tick);
        } else {
          applyGeometry(state.left.target, state.right.target, top, height);
        }
      };

      state.rafId = requestAnimationFrame(tick);
    };

    const isFirst = !state.initialized || state.lastKey === null;
    state.lastKey = activeKey;
    syncTarget(isFirst);

    const onResize = () => syncTarget(true);
    window.addEventListener('resize', onResize, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => syncTarget(true)) : null;
    ro?.observe(container);

    return () => {
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
    };
  }, [activeKey, containerRef, pillRef, itemSelector, reducedMotion]);
}

/**
 * Triggers a transient D3Motion spring impulse (`pop` by default) directly on a target element's
 * transform without causing React re-renders. Useful for copy confirmations or badge ticks.
 */
export function useD3Impulse(
  ref: React.RefObject<HTMLElement | null>,
  trigger: boolean | number,
  options?: { peakScale?: number; preset?: SpringPresetName; reducedMotion?: boolean }
): void {
  const prevTriggerRef = useRef<boolean | number>(trigger);
  const peakScale = options?.peakScale ?? 1.07;
  const preset = options?.preset ?? 'pop';
  const reducedMotion = Boolean(options?.reducedMotion);

  useEffect(() => {
    const prev = prevTriggerRef.current;
    prevTriggerRef.current = trigger;
    const fired = typeof trigger === 'boolean' ? trigger && !prev : trigger !== prev && trigger > 0;
    const el = ref.current;
    if (!fired || !el || reducedMotion || prefersReducedMotion()) return;

    const scaleSpring = createSpring(peakScale, preset);
    scaleSpring.setTarget(1);

    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const val = scaleSpring.step(dt);
      el.style.transform = `scale(${val.toFixed(4)})`;
      if (!scaleSpring.isSettled(0.0015)) {
        rafId = requestAnimationFrame(step);
      } else {
        el.style.transform = '';
      }
    };

    el.style.transform = `scale(${peakScale.toFixed(4)})`;
    rafId = requestAnimationFrame(step);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      el.style.transform = '';
    };
  }, [trigger, ref, peakScale, preset, reducedMotion]);
}

/**
 * Smoothly interpolates an integer readout using D3Motion's critically-damped `soft(p)` curve
 * on mount or target change so numeric counters count cleanly without layout jitter (`tabular-nums`).
 */
export function useD3AnimatedNumber(
  target: number,
  options?: { durationMs?: number; delayMs?: number; reducedMotion?: boolean }
): number {
  const durationMs = options?.durationMs ?? 520;
  const delayMs = options?.delayMs ?? 90;
  const reduced = Boolean(options?.reducedMotion) || prefersReducedMotion();
  const [display, setDisplay] = useState<number>(() => (reduced ? target : 0));
  const lastTargetRef = useRef<number>(reduced ? target : 0);

  useEffect(() => {
    if (reduced || durationMs <= 0) {
      lastTargetRef.current = target;
      setDisplay(target);
      return;
    }

    const from = lastTargetRef.current;
    if (from === target) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const startedAt = performance.now() + delayMs;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      if (elapsed < 0) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const p = Math.min(1, elapsed / durationMs);
      const next = Math.round(mix(from, target, soft(p)));
      setDisplay(next);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        lastTargetRef.current = target;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      lastTargetRef.current = target;
    };
  }, [target, durationMs, delayMs, reduced]);

  return display;
}

/**
 * Smoothly interpolates a normalized progress value (`0..1`) via a critically-damped
 * D3Motion spring directly into an element's `transform: scaleX(...)` at up to 120 Hz.
 */
export function useD3SpringProgress(
  ref: React.RefObject<HTMLElement | null>,
  progress: number,
  options?: { preset?: SpringPresetName; reducedMotion?: boolean }
): void {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const preset = options?.preset ?? 'soft';
  const reducedMotion = Boolean(options?.reducedMotion);
  const springRef = useRef<{
    inst: ReturnType<typeof createSpring>;
    initialized: boolean;
    rafId: number;
  } | null>(null);

  if (!springRef.current) {
    springRef.current = {
      inst: createSpring(clamped, preset),
      initialized: false,
      rafId: 0,
    };
  }

  useEffect(() => {
    const el = ref.current;
    const state = springRef.current!;
    if (!el) return;

    if (!state.initialized || reducedMotion || prefersReducedMotion()) {
      state.inst.snap(clamped);
      state.initialized = true;
      el.style.transform = `scaleX(${clamped.toFixed(4)})`;
      return;
    }

    state.inst.setTarget(clamped, SPRING_PRESETS[preset]);
    if (state.rafId) return;

    let last = performance.now();
    const tick = (now: number) => {
      state.rafId = 0;
      const dt = (now - last) / 1000;
      last = now;
      const val = Math.max(0, Math.min(1, state.inst.step(dt)));
      el.style.transform = `scaleX(${val.toFixed(4)})`;
      if (!state.inst.isSettled(0.0008)) {
        state.rafId = requestAnimationFrame(tick);
      } else {
        el.style.transform = `scaleX(${state.inst.target.toFixed(4)})`;
      }
    };

    state.rafId = requestAnimationFrame(tick);
    return () => {
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
    };
  }, [clamped, ref, preset, reducedMotion]);
}

/**
 * Pointer-driven 2.5D spring tilt & parallax (`follow` {900, 50} while tracking,
 * `settle` {280, 22} spring-back on leave). Mutates GPU transforms only.
 */
export function useD3InteractiveTilt(
  ref: React.RefObject<HTMLElement | null>,
  options?: { maxDeg?: number; maxShiftPx?: number; perspectivePx?: number; reducedMotion?: boolean }
): void {
  const maxDeg = options?.maxDeg ?? 4.5;
  const maxShiftPx = options?.maxShiftPx ?? 6;
  const perspectivePx = options?.perspectivePx ?? 900;
  const reducedMotion = Boolean(options?.reducedMotion);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion || prefersReducedMotion()) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)')?.matches) {
      return;
    }

    const rx = createSpring(0, 'follow');
    const ry = createSpring(0, 'follow');
    const tx = createSpring(0, 'follow');
    const ty = createSpring(0, 'follow');
    let rafId = 0;
    let last = 0;
    let active = false;

    const apply = () => {
      el.style.transform = `perspective(${perspectivePx}px) translate3d(${tx.value.toFixed(2)}px, ${ty.value.toFixed(2)}px, 0) rotateX(${rx.value.toFixed(2)}deg) rotateY(${ry.value.toFixed(2)}deg)`;
    };

    const startLoop = () => {
      if (rafId) return;
      last = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = (now - last) / 1000;
      last = now;
      rx.step(dt);
      ry.step(dt);
      tx.step(dt);
      ty.step(dt);
      apply();

      if (
        active ||
        !rx.isSettled(0.02) ||
        !ry.isSettled(0.02) ||
        !tx.isSettled(0.03) ||
        !ty.isSettled(0.03)
      ) {
        rafId = requestAnimationFrame(tick);
      } else {
        el.style.transform = '';
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      active = true;
      rx.setTarget(-ny * maxDeg, SPRING_PRESETS.follow);
      ry.setTarget(nx * maxDeg, SPRING_PRESETS.follow);
      tx.setTarget(nx * maxShiftPx, SPRING_PRESETS.follow);
      ty.setTarget(ny * maxShiftPx, SPRING_PRESETS.follow);
      startLoop();
    };

    const onLeave = () => {
      active = false;
      rx.setTarget(0, SPRING_PRESETS.settle);
      ry.setTarget(0, SPRING_PRESETS.settle);
      tx.setTarget(0, SPRING_PRESETS.settle);
      ty.setTarget(0, SPRING_PRESETS.settle);
      startLoop();
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (rafId) cancelAnimationFrame(rafId);
      el.style.transform = '';
    };
  }, [ref, maxDeg, maxShiftPx, perspectivePx, reducedMotion]);
}
