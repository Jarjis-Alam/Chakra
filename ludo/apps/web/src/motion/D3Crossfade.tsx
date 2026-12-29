import React, { useEffect, useRef, useState } from 'react';
import { clamp, prefersReducedMotion, soft } from './d3motionCore';

export interface D3CrossfadeTextProps {
  text: string;
  durationMs?: number;
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Smoothly crossfades (`xswap`) between two labels using D3Motion's critically-damped
 * `soft(p)` curve with a restrained 4px micro-slide, avoiding jarring binary text swaps.
 */
export const D3CrossfadeText: React.FC<D3CrossfadeTextProps> = React.memo(({
  text,
  durationMs = 210,
  reducedMotion = false,
  className = '',
}) => {
  const [prevText, setPrevText] = useState<string | null>(null);
  const [activeText, setActiveText] = useState<string>(text);
  const [progress, setProgress] = useState<number>(1);
  const lastTextRef = useRef<string>(text);
  const rafRef = useRef<number>(0);

  const isReduced = reducedMotion || prefersReducedMotion();

  useEffect(() => {
    if (lastTextRef.current === text) return;
    const outgoing = lastTextRef.current;
    lastTextRef.current = text;

    if (isReduced || durationMs <= 0) {
      setPrevText(null);
      setActiveText(text);
      setProgress(1);
      return;
    }

    setPrevText(outgoing);
    setActiveText(text);
    setProgress(0);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const start = performance.now();

    const tick = (now: number) => {
      const p = clamp((now - start) / durationMs);
      setProgress(p);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setPrevText(null);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [text, durationMs, isReduced]);

  if (!prevText || isReduced || progress >= 1) {
    return <span className={className}>{activeText}</span>;
  }

  const eased = soft(progress);
  const outOpacity = (1 - eased).toFixed(3);
  const inOpacity = eased.toFixed(3);
  const outY = (-4 * eased).toFixed(2);
  const inY = (4 * (1 - eased)).toFixed(2);

  return (
    <span className={`d3-xswap-root ${className}`}>
      <span
        className="d3-xswap-out"
        aria-hidden="true"
        style={{
          opacity: outOpacity,
          transform: `translate3d(0, ${outY}px, 0)`,
        }}
      >
        {prevText}
      </span>
      <span
        className="d3-xswap-in"
        style={{
          opacity: inOpacity,
          transform: `translate3d(0, ${inY}px, 0)`,
        }}
      >
        {activeText}
      </span>
    </span>
  );
});
