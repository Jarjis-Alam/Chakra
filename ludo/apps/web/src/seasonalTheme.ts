import React, { createContext, useContext, useEffect, useState } from 'react';
import { AudioEngine } from './AudioEngine';

export type SeasonalEditionId = 'classic' | 'winter';

export const SEASONAL_STORAGE_KEY = 'chakra_seasonal_edition';

export const SEASONAL_EDITION_OPTIONS: ReadonlyArray<{
  id: SeasonalEditionId;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  swatch: string;
}> = [
  {
    id: 'classic',
    label: 'Classic Edition',
    shortLabel: 'Classic',
    badge: 'CLASSIC',
    description: 'Original warm Mughal palace atmosphere and golden stonework',
    swatch: 'linear-gradient(135deg, #fff5dc 0%, #f5b429 100%)',
  },
  {
    id: 'winter',
    label: 'Winter Edition',
    shortLabel: 'Winter',
    badge: 'WINTER EDITION',
    description: 'Frosted snowy courtyard, ice-capped pawns, and gentle snowfall',
    swatch: 'linear-gradient(135deg, #ffffff 0%, #a5d3f5 55%, #1d5aa6 100%)',
  },
];

export function resolveSeasonalEdition(raw?: string | null): SeasonalEditionId {
  return raw === 'classic' ? 'classic' : 'winter';
}

export function readStoredSeasonalEdition(): SeasonalEditionId {
  if (typeof window === 'undefined') return 'winter';
  try {
    return resolveSeasonalEdition(window.localStorage.getItem(SEASONAL_STORAGE_KEY));
  } catch {
    return 'winter';
  }
}

export function persistSeasonalEdition(edition: SeasonalEditionId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SEASONAL_STORAGE_KEY, edition);
  } catch {
    // Ignore storage quota or private browsing errors cleanly
  }
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-seasonal-theme', edition);
  }
}

export type SeasonalThemeContextValue = {
  edition: SeasonalEditionId;
  isWinter: boolean;
  setEdition: (edition: SeasonalEditionId) => void;
  toggleEdition: () => void;
  reducedMotion: boolean;
};

const SeasonalThemeContext = createContext<SeasonalThemeContextValue>({
  edition: 'winter',
  isWinter: true,
  setEdition: () => {},
  toggleEdition: () => {},
  reducedMotion: false,
});

export const SeasonalThemeProvider: React.FC<{
  edition: SeasonalEditionId;
  onChangeEdition: (edition: SeasonalEditionId) => void;
  reducedMotion: boolean;
  children: React.ReactNode;
}> = ({ edition, onChangeEdition, reducedMotion, children }) => {
  const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setSystemReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-seasonal-theme', edition);
    }
    AudioEngine.setSeasonalEdition(edition);
  }, [edition]);

  const effectiveReducedMotion = reducedMotion || systemReducedMotion;

  return React.createElement(
    SeasonalThemeContext.Provider,
    {
      value: {
        edition,
        isWinter: edition === 'winter',
        setEdition: onChangeEdition,
        toggleEdition: () => onChangeEdition(edition === 'winter' ? 'classic' : 'winter'),
        reducedMotion: effectiveReducedMotion,
      },
    },
    children
  );
};

export function useSeasonalTheme(): SeasonalThemeContextValue {
  return useContext(SeasonalThemeContext);
}
