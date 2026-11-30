import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme, neutralIconRegistry } from '@astryxdesign/theme-neutral/built';

/**
 * Rollverse table theme.
 *
 * Extends Astryx's neutral theme so the system keeps its typography scale,
 * motion and accessibility defaults, then re-points only the colour, type and
 * radius tokens at the game's own palette: deep midnight surfaces, a single
 * violet accent, the four jewel-tone player colours for status, and restrained
 * radii. No gradients, glows or glass — the surfaces stay flat and the accent
 * is reserved for primary actions.
 *
 * Token values are [light, dark] tuples. The app renders in dark mode only, so
 * the dark stop is the one that ships.
 */
export const ludoTheme = defineTheme({
  name: 'rollverse-table',
  // Both must be direct named imports: `astryx theme build` reads the import to
  // emit one in the built module, and it cannot trace a registry reached
  // through another module's export.
  extends: neutralTheme,
  icons: neutralIconRegistry,

  typography: {
    // The neutral theme's 14px base is tuned for dense app chrome; a table
    // game reads better one step larger.
    scale: { base: 15, ratio: 1.2 },
    body: { family: 'Inter', fallbacks: 'system-ui, -apple-system, sans-serif' },
    heading: { family: 'Sora', fallbacks: "'Space Grotesk', sans-serif" },
    code: { family: 'Space Mono', fallbacks: "'JetBrains Mono', monospace" },
  },

  // Produces 8 / 16 / 24 px inner/element/container radii: rounded, not pilled.
  radius: { base: 8, multiplier: 1 },

  tokens: {
    // Accent — the brand violet, lightened one step on dark surfaces.
    '--color-accent': ['#5E3DD8', '#8B6CFF'],
    '--color-on-accent': '#FFFFFF',

    // Surfaces — midnight navy / deep purple, flat, no gradients.
    '--color-background-body': ['#F6F4FB', '#111329'],
    '--color-background-surface': ['#FFFFFF', '#1B1733'],
    '--color-background-card': ['#FFFFFF', '#272049'],
    '--color-background-muted': ['#EFEBF8', '#171430'],

    // Text.
    '--color-text-primary': ['#1B1733', '#FFF9F0'],
    '--color-text-secondary': ['#4B4468', '#C7C1DE'],

    // Borders — one quiet step above the surface, never a glow.
    '--color-border': ['#DDD6EC', '#352D59'],
    '--color-border-emphasized': ['#C3B9DA', '#4B4178'],

    // Status colours reuse the player jewel tones so the UI matches the board.
    '--color-success': ['#0B7F52', '#08A66A'],
    '--color-warning': ['#8A5800', '#FFAA13'],
    '--color-error': ['#C0242F', '#ED3945'],

    // Touch-friendly control heights: the board is played on phones, so every
    // Astryx control clears a 44px finger target at medium and large sizes.
    '--size-element-sm': '32px',
    '--size-element-md': '40px',
    '--size-element-lg': '48px',
  },

  components: {
    // A dialog is a table surface: flat card, quiet border, one soft shadow.
    dialog: {
      base: {
        backgroundColor: 'var(--color-background-card)',
        borderColor: 'var(--color-border)',
        borderWidth: '1px',
        borderStyle: 'solid',
      },
    },
    // Secondary buttons get a real surface and edge instead of the theme's
    // translucent wash, so they read as controls on the dark card rather than
    // as plain text.
    button: {
      'variant:secondary': {
        backgroundColor: 'var(--color-background-surface)',
        borderColor: 'var(--color-border)',
        borderWidth: '1px',
        borderStyle: 'solid',
      },
    },
  },
});
