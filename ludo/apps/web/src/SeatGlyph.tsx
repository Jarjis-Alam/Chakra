import React from 'react';

/**
 * Seat identity symbols. Colour is never the only way to tell players apart:
 * every seat owns one silhouette that is reused on pawns, player cards,
 * yards, turn indicators and the match timeline.
 */
export const SEAT_SYMBOLS = [
  'circle',
  'triangle',
  'diamond',
  'square',
  'star',
  'pentagon',
  'hexagon',
  'cross',
] as const;
export type SeatSymbol = (typeof SEAT_SYMBOLS)[number];

const COLOR_TO_SEAT: Record<string, number> = {
  red: 0,
  green: 1,
  yellow: 2,
  blue: 3,
  purple: 4,
  orange: 5,
  teal: 6,
  pink: 7,
};

export const seatForColor = (color?: string): number =>
  color && color in COLOR_TO_SEAT ? COLOR_TO_SEAT[color] : 0;

/** Bare 24×24 shape, for embedding inside another SVG. */
export const SeatSymbolShape: React.FC<{ seat: number }> = ({ seat }) => {
  switch (((seat % 8) + 8) % 8) {
    case 1:
      return <path d="M12 2.8 L21.4 20.4 H2.6 Z" />;
    case 2:
      return <path d="M12 2.2 L21.8 12 L12 21.8 L2.2 12 Z" />;
    case 3:
      return <rect x="3.4" y="3.4" width="17.2" height="17.2" rx="2.6" />;
    case 4:
      return <path d="M12 2.1 L14.8 8.6 L21.8 9.2 L16.5 13.8 L18.1 20.7 L12 17.0 L5.9 20.7 L7.5 13.8 L2.2 9.2 L9.2 8.6 Z" />;
    case 5:
      return <path d="M12 2.4 L21.2 9.1 L17.7 19.9 H6.3 L2.8 9.1 Z" />;
    case 6:
      return <path d="M12 2.2 L20.5 7.1 V16.9 L12 21.8 L3.5 16.9 V7.1 Z" />;
    case 7:
      return <path d="M9 3 H15 V9 H21 V15 H15 V21 H9 V15 H3 V9 H9 Z" />;
    default:
      return <circle cx="12" cy="12" r="8.9" />;
  }
};

export const SeatGlyph: React.FC<{
  seat: number;
  size?: number;
  tone?: 'current' | 'cream' | 'gold';
  className?: string;
  title?: string;
}> = ({ seat, size = 12, tone = 'current', className = '', title }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={`seat-glyph seat-glyph-${tone} seat-glyph-${SEAT_SYMBOLS[((seat % 8) + 8) % 8]} ${className}`}
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
    focusable="false"
  >
    {title && <title>{title}</title>}
    <SeatSymbolShape seat={seat} />
  </svg>
);

export const SeatSymbolLabel: React.FC<{ seat: number }> = ({ seat }) => (
  <span className="sr-only">{`${
    ['Circle', 'Triangle', 'Diamond', 'Square', 'Star', 'Pentagon', 'Hexagon', 'Cross'][
      ((seat % 8) + 8) % 8
    ]
  } symbol`}</span>
);
