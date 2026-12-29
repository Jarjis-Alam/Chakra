import { createSpring, prefersReducedMotion, SPRING_PRESETS } from './d3motionCore';

const PRESSABLE_SELECTOR = [
  '.home-cta-btn',
  '.home-tile-card',
  '.home-square-btn',
  '.home-profile-chip',
  '.home-auth-pill',
  '.home-chamber-pill',
  '.lobby-pill-action-btn',
  '.lobby-rule-chip',
  '.lobby-ai-pill-btn',
  '.lobby-start-btn',
  '.lobby-leave-btn',
  '.lobby-style-chip',
  '.lobby-slot-swap-btn',
  '.lobby-bot-remove-btn',
  '.match-palace-icon-btn',
  '.match-pill-action',
  '.victory-btn',
  '.victory-btn-icon',
  '.rv-entry-submit',
  '.quick-match-card',
  '.palace-swatch-btn',
  '.vacant-seat-card',
].join(',');

const MAGNETIC_SELECTOR = [
  '.home-cta-btn',
  '.home-tile-card',
  '.lobby-start-btn',
  '.victory-btn-primary',
  '.rv-entry-submit',
].join(',');

interface SpringElementState {
  scale: ReturnType<typeof createSpring>;
  ty: ReturnType<typeof createSpring>;
  mx: ReturnType<typeof createSpring>;
  my: ReturnType<typeof createSpring>;
  pressed: boolean;
  hovered: boolean;
}

/**
 * Delegated 120 Hz D3Motion spring physics controller for buttons and tactile tiles.
 * Mutates `--d3-scale`, `--d3-ty`, `--d3-mx`, and `--d3-my` CSS custom properties directly
 * on interacted elements with zero React re-renders and full reduced-motion safety.
 */
export function attachD3TactilePhysics(isReducedFn?: () => boolean): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }

  const active = new Map<HTMLElement, SpringElementState>();
  let pressedEl: HTMLElement | null = null;
  let hoveredEl: HTMLElement | null = null;
  let rafId = 0;
  let lastTime = 0;

  const isReduced = () => Boolean(isReducedFn?.() || prefersReducedMotion());

  const isDisabled = (el: HTMLElement) =>
    el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true';

  const getOrCreate = (el: HTMLElement): SpringElementState => {
    let s = active.get(el);
    if (!s) {
      s = {
        scale: createSpring(1, SPRING_PRESETS.follow),
        ty: createSpring(0, SPRING_PRESETS.follow),
        mx: createSpring(0, SPRING_PRESETS.follow),
        my: createSpring(0, SPRING_PRESETS.follow),
        pressed: false,
        hovered: false,
      };
      active.set(el, s);
    }
    return s;
  };

  const applyVars = (el: HTMLElement, s: SpringElementState) => {
    el.style.setProperty('--d3-scale', s.scale.value.toFixed(4));
    el.style.setProperty('--d3-ty', `${s.ty.value.toFixed(2)}px`);
    el.style.setProperty('--d3-mx', `${s.mx.value.toFixed(2)}px`);
    el.style.setProperty('--d3-my', `${s.my.value.toFixed(2)}px`);
  };

  const clearVars = (el: HTMLElement) => {
    el.style.removeProperty('--d3-scale');
    el.style.removeProperty('--d3-ty');
    el.style.removeProperty('--d3-mx');
    el.style.removeProperty('--d3-my');
  };

  const ensureLoop = () => {
    if (rafId || active.size === 0) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  };

  const tick = (now: number) => {
    rafId = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    for (const [el, s] of active) {
      if (!el.isConnected) {
        active.delete(el);
        continue;
      }
      s.scale.step(dt);
      s.ty.step(dt);
      s.mx.step(dt);
      s.my.step(dt);
      applyVars(el, s);

      const settled =
        !s.pressed &&
        !s.hovered &&
        s.scale.isSettled(0.001) &&
        s.ty.isSettled(0.05) &&
        s.mx.isSettled(0.05) &&
        s.my.isSettled(0.05);

      if (settled) {
        clearVars(el);
        active.delete(el);
      }
    }

    if (active.size > 0) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const findPressable = (target: EventTarget | null): HTMLElement | null => {
    if (!(target instanceof Element)) return null;
    const el = target.closest(PRESSABLE_SELECTOR);
    return el instanceof HTMLElement ? el : null;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (isReduced() || e.button > 0) return;
    const el = findPressable(e.target);
    if (!el || isDisabled(el)) return;
    const s = getOrCreate(el);
    s.pressed = true;
    pressedEl = el;
    s.scale.setTarget(0.955, SPRING_PRESETS.follow);
    s.ty.setTarget(1.8, SPRING_PRESETS.follow);
    ensureLoop();
  };

  const releasePressed = () => {
    if (!pressedEl) return;
    const el = pressedEl;
    pressedEl = null;
    const s = active.get(el);
    if (!s) return;
    s.pressed = false;
    s.scale.setTarget(s.hovered ? 1.02 : 1, SPRING_PRESETS.pop);
    s.ty.setTarget(s.hovered ? -1.5 : 0, SPRING_PRESETS.settle);
    ensureLoop();
  };

  const onPointerOver = (e: PointerEvent) => {
    if (isReduced() || e.pointerType === 'touch') return;
    const el = findPressable(e.target);
    if (el === hoveredEl) return;

    if (hoveredEl) {
      const prev = active.get(hoveredEl);
      if (prev) {
        prev.hovered = false;
        if (!prev.pressed) {
          prev.scale.setTarget(1, SPRING_PRESETS.settle);
          prev.ty.setTarget(0, SPRING_PRESETS.settle);
        }
        prev.mx.setTarget(0, SPRING_PRESETS.settle);
        prev.my.setTarget(0, SPRING_PRESETS.settle);
      }
      hoveredEl = null;
    }

    if (el && !isDisabled(el)) {
      hoveredEl = el;
      const s = getOrCreate(el);
      s.hovered = true;
      if (!s.pressed) {
        s.scale.setTarget(1.018, SPRING_PRESETS.soft);
        s.ty.setTarget(-1.5, SPRING_PRESETS.soft);
      }
      ensureLoop();
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (isReduced() || e.pointerType === 'touch' || !hoveredEl) return;
    if (!hoveredEl.matches(MAGNETIC_SELECTOR) || isDisabled(hoveredEl)) return;
    const s = active.get(hoveredEl);
    if (!s) return;
    const rect = hoveredEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const maxPullX = 3.6;
    const maxPullY = 2.8;
    s.mx.setTarget(Math.max(-maxPullX, Math.min(maxPullX, dx * 0.045)), SPRING_PRESETS.follow);
    s.my.setTarget(Math.max(-maxPullY, Math.min(maxPullY, dy * 0.055)), SPRING_PRESETS.follow);
    ensureLoop();
  };

  const onPointerLeaveWindow = () => {
    releasePressed();
    if (hoveredEl) {
      const prev = active.get(hoveredEl);
      if (prev) {
        prev.hovered = false;
        prev.scale.setTarget(1, SPRING_PRESETS.settle);
        prev.ty.setTarget(0, SPRING_PRESETS.settle);
        prev.mx.setTarget(0, SPRING_PRESETS.settle);
        prev.my.setTarget(0, SPRING_PRESETS.settle);
      }
      hoveredEl = null;
      ensureLoop();
    }
  };

  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  document.addEventListener('pointerup', releasePressed, { passive: true });
  document.addEventListener('pointercancel', releasePressed, { passive: true });
  document.addEventListener('pointerover', onPointerOver, { passive: true });
  document.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('blur', onPointerLeaveWindow, { passive: true });

  return () => {
    document.removeEventListener('pointerdown', onPointerDown);
    document.removeEventListener('pointerup', releasePressed);
    document.removeEventListener('pointercancel', releasePressed);
    document.removeEventListener('pointerover', onPointerOver);
    document.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('blur', onPointerLeaveWindow);
    if (rafId) cancelAnimationFrame(rafId);
    for (const [el] of active) {
      clearVars(el);
    }
    active.clear();
  };
}
