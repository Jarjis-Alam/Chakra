# Art direction — contemporary playful, Indian geometric

Phase 1 foundation. Tokens live in `apps/web/src/design-tokens.css`; Astryx
components are themed from `apps/web/src/ludo-theme.ts` (which builds
`src/rollverse-table.css`, guarded by `theme:check` in CI).

Scope: this phase establishes the system. The board, pawns, homepage layout,
PixiJS rendering and gameplay are **not** redesigned here.

## 1. Colour

Two families only: warm cream / midnight navy for structure, four lacquers for
players. Brass/violet are gone.

| Token | Value | Role |
|---|---|---|
| `--ds-cream` | `#F5EBD8` | board field, light surfaces |
| `--ds-cream-raised` | `#FFF8EA` | cards, dialogs |
| `--ds-cream-sunk` | `#EADFC8` | inert wells |
| `--ds-navy` | `#172B46` | app background (dark stop) |
| `--ds-navy-raised` | `#1F3757` | panels, dialogs |
| `--ds-navy-deep` | `#0E1C2E` | keyline ink |
| `--ds-coral` | `#E65B48` | seat 1 |
| `--ds-cobalt` | `#275DA8` | seat 2 |
| `--ds-ochre` | `#E8B63E` | seat 3, focus, primary action |
| `--ds-teal` | `#33866A` | seat 4 |
| `--ds-coral-deep` | `#B23B2B` | coral as text on cream |

Measured sRGB contrast, which decides what each colour may do:

| Pair | Ratio | Verdict |
|---|---|---|
| cream on navy | 12.1:1 | body text, safe everywhere |
| cream on `--ds-navy-raised` | 12.4:1 | body text |
| cobalt on cream | 5.5:1 | the only player colour safe for text |
| teal on cream | 3.7:1 | shapes only |
| coral on cream | 2.99:1 | **fails 3:1** — needs the navy keyline |
| ochre on cream | 1.59:1 | **fill only**, never a shape on cream without a keyline |
| navy ink on ochre | 7.6:1 | the most robust CTA pairing |
| `--ds-text-secondary` on surface | 8.0:1 | labels, secondary copy |

Consequences: coral and ochre pawns are unreadable against the board without a
keyline, which is why the keyline is applied to **all four** seats — the rule
unifies the set and fixes the two weak colours at once. Coral text on cream
must use `--ds-coral-deep`; coral buttons need cream text at 18px/700 or larger
(3.5:1 clears AA for large text only).

## 2. Typography

Six steps, no intermediate sizes. Families are the ones already loaded.

| Step | Size | Weight | Leading | Tracking | Use |
|---|---|---|---|---|---|
| hero | 56 | 700 | 1.05 | -0.02em | wordmark, victory |
| page | 36 | 700 | 1.1 | -0.015em | screen titles |
| section | 24 | 600 | 1.2 | -0.01em | lobby / dialog sections |
| component | 20 | 600 | 1.3 | -0.005em | card and dialog titles |
| body | 16 | 400 | 1.5 | 0 | paragraphs |
| label | 13 | 500 | 1.4 | +0.06em | seat numbers, room, rolls |

Numerals (dice value, timer, seat numbers) use `--ds-font-numeric` with
`font-variant-numeric: tabular-nums`. No all-caps body copy; labels are sentence
case with tracking, not shouting.

## 3. Keyline and hard offset

One grammar for everything drawn:

- Edge: `--ds-keyline-width` (1.5px) in `--ds-keyline-color` (`#0E1C2E`). On
  navy surfaces the same edge lifts to `--ds-keyline-color-on-navy`.
- Shadow: `0 4px 0` in the keyline colour. **Zero blur.** Never two shadows,
  never a coloured shadow.
- Press: the element travels down exactly one shadow width
  (`--ds-press-travel`) and its shadow collapses to nothing. Hover raises the
  shadow to 6px with no transform.
- Focus: a 2px `--ds-focus` (ochre) outline at 2px offset. Never a glow.
- Disabled: shadow removed, opacity 0.55, text at `--ds-disabled-text`
  (3.6:1) so it stays understandable.
- Radii: 8 / 12 / 16 only.

Applied in this phase to: Astryx solid buttons (keyline, offset, press travel),
dialogs (keyline edge, single hard offset), and the opt-in `.ds-keyline`,
`.ds-keyline-flat`, `.ds-press` primitives for Phase 2.

Not applied to: page containers, cards that merely hold content, the board, or
any governance-free wrapper. An outlined board inside an outlined card inside an
outlined page reads as a puzzle, not a design.

## 4. Flat illustration rules

For every piece, die and ornament drawn in Phase 2:

- Strictly 2D. Top-down, orthographic, straight edges.
- Strong silhouette first; detail second.
- Controlled outline: the same 1.5px keyline as the UI.
- At most one flat darker facet (20% navy overlay); no gradients, no highlights.
- Hard offset shadow only; no blurred or coloured shadows.
- No bevels, no photorealistic material, no specular, no ambient occlusion.
- A gradient must never be the reason a shape is readable. If removing the
  gradient destroys the form, the drawing is wrong.

## 5. Ornamentation boundaries

Ornament is budgeted, and the budget is total rather than per-screen.

Allowed:

1. **Perimeter jali band** — navy band on the board frame with a repeating
   geometric lattice at low contrast, interrupted at the four cardinals by a
   stepped temple motif.
2. **Four stepped corners** — one stepped-square ornament per corner.
3. **Central eight-fold rosette** — the identity anchor; the only place all four
   seat colours meet. Diameter ≈ 22% of the board.
4. **Home-zone watermarks** — one 8-petal rosette per home zone at 12% navy.

Forbidden:

- Any pattern, tint or texture inside a movement cell. The 52-cell track is
  clean by definition.
- Paisley, mandala wallpaper, gold filigree, glitter.
- Repeating rosettes across the field; motif-filled tiles.
- More than two decorative elements on any non-gameplay screen.

## 6. Accessibility: identity beyond colour

Four seats, four finials, one shared construction (base disc + tapered stem, so
the set reads as a family):

| Seat | Colour | Finial | Safe-cell glyph |
|---|---|---|---|
| 1 | coral | sphere | dot |
| 2 | cobalt | cone | star (4-point) |
| 3 | ochre | stepped cube | diamond |
| 4 | teal | ring | ring |

Rendering rules for Phase 2: pawns sit at 62% of a cell's width and 88% of its
height, never touching the grid; the selected pawn gets a navy ring plus the
4px offset shadow; legal moves are a 2px navy ring plus a centred 6px navy dot —
never colour-only, never a glow.

## 7. Deferred to later phases

- Board reskin (field, track, home zones, rosette, jali band, corners).
- Pawn and dice illustration.
- Homepage / lobby / victory redesign onto the new tokens.
- Migration of the legacy `--bg-*`, `--player-*`, `--text-*` tokens: they still
  power the existing screens and the PixiJS board this phase must not disturb.
- Any change to rules, timers, socket protocol, persistence or board geometry.
