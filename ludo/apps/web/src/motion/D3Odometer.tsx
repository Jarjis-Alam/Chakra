import React, { useEffect, useRef, useState } from 'react';
import { clamp, mix, prefersReducedMotion, soft, spring } from './d3motionCore';

export interface D3OdometerNumberProps {
  value: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
  staggerMs?: number;
  padZero?: number;
  reducedMotion?: boolean;
  className?: string;
}

/**
 * Per-digit vertical odometer counter derived from `d3motion-pro/scripts/d3motion-core.js` (`rollDigits`).
 * Animates each changing digit column along Y using the from-rest damped `spring(p)` curve
 * while preserving `tabular-nums` so counters never jitter horizontally.
 */
export const D3OdometerNumber: React.FC<D3OdometerNumberProps> = React.memo(({
  value,
  suffix = '',
  prefix = '',
  durationMs = 460,
  staggerMs = 36,
  padZero = 0,
  reducedMotion = false,
  className = '',
}) => {
  const safeVal = Number.isFinite(value) ? Math.round(value) : 0;
  const formatNum = (n: number) => {
    const abs = String(Math.abs(n));
    const padded = padZero > 0 ? abs.padStart(padZero, '0') : abs;
    return n < 0 ? `-${padded}` : padded;
  };

  const targetStr = formatNum(safeVal);
  const [fromStr, setFromStr] = useState(targetStr);
  const [elapsedMs, setElapsedMs] = useState(durationMs + 200);
  const prevTargetRef = useRef(targetStr);
  const rafRef = useRef(0);

  const isReduced = reducedMotion || prefersReducedMotion();

  useEffect(() => {
    const prev = prevTargetRef.current;
    if (prev === targetStr) return;

    if (isReduced || durationMs <= 0) {
      prevTargetRef.current = targetStr;
      setFromStr(targetStr);
      setElapsedMs(durationMs + 200);
      return;
    }

    setFromStr(prev);
    prevTargetRef.current = targetStr;
    setElapsedMs(0);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const start = performance.now();
    const totalWindow = durationMs + staggerMs * Math.max(1, targetStr.length);

    const tick = (now: number) => {
      const elapsed = now - start;
      setElapsedMs(elapsed);
      if (elapsed < totalWindow) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setFromStr(targetStr);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [targetStr, durationMs, staggerMs, isReduced]);

  if (isReduced) {
    return (
      <span className={`d3-tnum ${className}`}>
        {prefix}
        {targetStr}
        {suffix}
      </span>
    );
  }

  const len = Math.max(fromStr.length, targetStr.length);
  const f = fromStr.padStart(len, ' ');
  const t = targetStr.padStart(len, ' ');

  return (
    <span className={`d3-odo-wrap d3-tnum ${className}`} aria-label={`${prefix}${targetStr}${suffix}`}>
      {prefix && <span aria-hidden="true">{prefix}</span>}
      {Array.from({ length: len }, (_, idx) => {
        const a = f[idx];
        const b = t[idx];
        const localMs = Math.max(0, elapsedMs - idx * staggerMs);
        const p = clamp(localMs / durationMs);

        if (/\d/.test(a) && /\d/.test(b)) {
          if (a === b) {
            return (
              <span key={idx} className="d3-odo-col" aria-hidden="true">
                {b}
              </span>
            );
          }
          const y = mix(Number(a), Number(b), spring(p));
          return (
            <span key={idx} className="d3-odo-col" aria-hidden="true">
              <span
                className="d3-odo-strip"
                style={{ transform: `translate3d(0, ${(-y * 1.2).toFixed(4)}em, 0)` }}
              >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                  <b key={d} className="d3-odo-digit">
                    {d}
                  </b>
                ))}
              </span>
            </span>
          );
        }

        if (a === b) {
          return a === ' ' ? null : (
            <span key={idx} className="d3-odo-col" aria-hidden="true">
              {a}
            </span>
          );
        }

        const fadeP = soft(clamp(localMs / (durationMs * 0.65)));
        return (
          <span
            key={idx}
            className="d3-odo-col"
            style={{ opacity: b === ' ' ? 1 - fadeP : fadeP }}
            aria-hidden="true"
          >
            {b === ' ' ? a : b}
          </span>
        );
      })}
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
});
