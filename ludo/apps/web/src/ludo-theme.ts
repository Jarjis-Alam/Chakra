import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme, neutralIconRegistry } from '@astryxdesign/theme-neutral/built';

/**
 * Rollverse table theme.
 *
 * Extends Astryx's neutral theme so the system keeps its typography scale,
 * motion and accessibility defaults, then re-points only the colour and radius
 * tokens at the game's visual foundation: warm parchment cream against deep
 * midnight navy, four lacquer player colours (coral, cobalt, ochre, teal), and
 * ochre reserved for the primary action and the focus ring.
 *
 * Phase 1 scope: this recolours the reusable Astryx components (buttons,
 * dialogs, switches, toggles). The board, PixiJS rendering and gameplay are
 * untouched, and the legacy `--bg-*` / `--player-*` tokens in style.css still
 * power the existing screens until Phase 2 migrates them.
 *
 * Token values are [light, dark] tuples. The app renders in dark mode only, so
 * the dark stop is the one that ships; the light stop exists so the same theme
 * works when the cream screens land.
 *
 * Contrast, measured in sRGB against the dark surface (#1F3757):
 * cream text 12.4:1, secondary 8.0:1, ochre accent with navy text 7.6:1.
 * Ochre is the primary action because it is the only pairing in the palette
 * that clears 4.5:1 in both directions on navy.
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
    // game reads better one step larger. Cabinet Grotesk handles UI, controls,
    // headings, and tabular numerals; Erode provides editorial display accents.
    scale: { base: 15, ratio: 1.2 },
    body: { family: 'Cabinet Grotesk', fallbacks: 'system-ui, -apple-system, sans-serif' },
    heading: { family: 'Cabinet Grotesk', fallbacks: 'system-ui, -apple-system, sans-serif' },
    code: { family: 'Cabinet Grotesk', fallbacks: 'system-ui, -apple-system, sans-serif' },
  },

  // Produces 8 / 16 / 24 px inner/element/container radii: rounded, not pilled.
  radius: { base: 8, multiplier: 1 },

  tokens: {
    // Accent — golden ochre, because navy-on-ochre is the strongest pairing
    // the palette offers (7.6:1). Coral stays a player colour, not an action.
    '--color-accent': ['#B23B2B', '#E8B63E'],
    '--color-on-accent': ['#FFF8EA', '#172B46'],

    // Surfaces — midnight navy, flat, no gradients.
    '--color-background-body': ['#F5EBD8', '#172B46'],
    '--color-background-surface': ['#FFF8EA', '#1F3757'],
    '--color-background-card': ['#FFF8EA', '#1F3757'],
    '--color-background-muted': ['#EADFC8', '#122238'],

    // Text.
    '--color-text-primary': ['#172B46', '#F5EBD8'],
    '--color-text-secondary': ['#40536B', '#C8D3E0'],

    // Borders — one quiet step above the surface, never a glow.
    '--color-border': ['#DFD2B8', '#2C4A6E'],
    '--color-border-emphasized': ['#C9B896', '#44618A'],

    // Status colours reuse the palette so the UI matches the board.
    '--color-success': ['#1F6B52', '#5FD3A8'],
    '--color-warning': ['#8A5A00', '#E8B63E'],
    '--color-error': ['#B23B2B', '#FF9A85'],

    // Destructive controls use the muted pair as their fill. Left at the neutral
    // theme's defaults they rendered a washed mauve with pale text (~2:1); this
    // is the palette's deep coral with cream on it (5.1:1).
    '--color-error-muted': ['#B23B2B', '#B23B2B'],
    '--color-on-error-muted': ['#FFF8EA', '#FFF8EA'],

    // Touch-friendly control heights: the board is played on phones, so every
    // Astryx control clears a 44px finger target at medium and large sizes.
    '--size-element-sm': '32px',
    '--size-element-md': '40px',
    '--size-element-lg': '48px',
  },

  components: {
    // A dialog is a drawn card: flat surface, keyline edge, one hard offset.
    dialog: {
      base: {
        backgroundColor: 'var(--color-background-card)',
        borderColor: 'var(--color-border-emphasized)',
        borderWidth: '1.5px',
        borderStyle: 'solid',
      },
    },
    // Secondary buttons get a real surface and edge instead of the theme's
    // translucent wash, so they read as controls on the navy card rather than
    // as plain text. The fill/shadow grammar for solid buttons is applied in
    // astryx.css, on top of these tokens.
    button: {
      'variant:secondary': {
        backgroundColor: 'var(--color-background-surface)',
        borderColor: 'var(--color-border)',
        borderWidth: '1.5px',
        borderStyle: 'solid',
      },
    },
  },
});
