import React, { useRef } from 'react';
import { useD3RubberIndicator } from './useD3Motion';

export interface D3RubberGroupProps {
  activeKey: string | number | null;
  className?: string;
  pillClassName?: string;
  itemSelector?: string;
  reducedMotion?: boolean;
  role?: React.AriaRole;
  'aria-label'?: string;
  children: React.ReactNode;
}

/**
 * Segmented control container that glides a single shared indicator pill across
 * active buttons using D3Motion dual-edge (`lead` + `trail`) springs.
 */
export const D3RubberGroup: React.FC<D3RubberGroupProps> = ({
  activeKey,
  className = '',
  pillClassName = '',
  itemSelector = 'button',
  reducedMotion = false,
  role,
  'aria-label': ariaLabel,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);

  useD3RubberIndicator(containerRef, pillRef, activeKey, {
    itemSelector,
    reducedMotion,
  });

  return (
    <div
      ref={containerRef}
      className={`d3-rubber-group ${className}`}
      role={role}
      aria-label={ariaLabel}
    >
      <span ref={pillRef} className={`d3-rubber-pill ${pillClassName}`} aria-hidden="true" />
      {children}
    </div>
  );
};
