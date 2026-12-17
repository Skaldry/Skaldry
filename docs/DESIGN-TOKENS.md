# Design tokens

Skaldry's look is set by a small set of CSS custom properties at the top of `src/app.css`. Use them for every new rule, so all screens share one scale. A future brand language can change the look by changing these values alone.

## Layers

| Layer | Tokens | Who sets them |
| --- | --- | --- |
| Brand | `--font-ui`, `--font-display`, `--font-mono` | `app.css`. Replace these to rebrand. |
| Theme colors | `--pg`, `--bar`, `--side`, `--ctl`, `--ink`, `--mut`, `--ln`, `--hov`, `--sel`, `--acc`, `--accbg`, `--trk` | Each theme in `js/settings.js`, derived from three colors by `features/custom-themes.js`. Custom themes set them too. |
| Scale | `--text-*`, `--radius-*`, `--shadow-dialog`, `--dur` | `app.css`. Shared by every theme. |

The theme color names are short because saved custom themes store them. Keep the names, and change only their values.

## Color roles

| Token | Role |
| --- | --- |
| `--pg` | Page and editor background |
| `--bar` | Menu bar and status bar |
| `--side` | Sidebars, dialog title bars |
| `--ctl` | Buttons, fields and dialogs |
| `--ink` | Main text |
| `--mut` | Secondary text, labels, hints |
| `--ln` | Borders and dividers |
| `--hov` | Hover background |
| `--sel` | Selected row |
| `--acc` | Accent: the selected item's edge, focus ring, primary buttons |
| `--accbg` | Soft accent: text selection, focus halo |
| `--trk` | Progress tracks |

Status colors (Draft, Revised, Final) and plot colors sit outside the theme on purpose, so they mean the same thing in every theme.

## Type scale

| Token | Size | Use |
| --- | --- | --- |
| `--text-2xs` | 11px | Tiny captions, chart axis labels |
| `--text-xs` | 12px | Counts, chips, small labels |
| `--text-sm` | 13px | Field labels, sidebar headings, secondary text |
| `--text-md` | 14.5px | Body text of the interface |
| `--text-lg` | 17px | Dialog headings, section titles |
| `--text-xl` | 22px | Large numbers, record subtitles |
| `--text-2xl` | 28px | Page headings |
| `--text-3xl` | 32px | Record titles |

The manuscript's own font and size come from Settings > Writing (`--pf`, `--ps`), not from this scale.

## Spacing

Padding, margins and gaps use this scale: 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 32, 40px. Values of 1 to 3px are allowed for hairline nudges. Spacing is not a variable yet, because it is not part of a brand.

## Corners

| Token | Size | Use |
| --- | --- | --- |
| `--radius-xs` | 3px | Marks, small tags |
| `--radius-sm` | 6px | Buttons, fields, drop-down lists |
| `--radius-md` | 8px | Cards, menus, rows |
| `--radius-lg` | 12px | Dialogs, sheets, board columns |
| `--radius-pill` | 999px | Chips and keyword pills |

## States

- Hover: buttons take `--hov`. Fields darken their border slightly.
- Focus: a 2px `--acc` outline. Fields show an `--acc` border with an `--accbg` halo.
- Disabled: 50% opacity and a plain cursor.
- Selected: `--sel` background with a 3px `--acc` edge on the left.

## Dialogs

Every dialog opens with the same title bar: centered title, `--side` background and a bottom border. Small dialogs (Settings, confirmations) close with their buttons. Full-size sheets (Statistics, Export, Help, Templates) add a close button and, when you came from another sheet, Back.
