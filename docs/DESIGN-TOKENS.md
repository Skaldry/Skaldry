# Design tokens

Skaldry's look is set by a small set of CSS custom properties at the top of `src/app.css`. Use them for every new rule, so all screens share one scale. A future brand language can change the look by changing these values alone.

## Layers

| Layer | Tokens | Who sets them |
| --- | --- | --- |
| Brand | `--font-ui`, `--font-display`, `--font-mono`, `--brand-parchment`, `--brand-espresso`, `--brand-rust` | `app.css`. Replace these to rebrand. |
| Fixed marks | `--status-draft`, `--status-revised`, `--status-final`, `--hl-comment`, `--hl-find`, `--hl-find-current`, `--hl-select` | `app.css`. The same in every theme, except that dark themes get lighter versions of `--hl-select`, `--hl-moved` and `--hl-revisit`. `--hl-select` (selected text) is a neutral gray so it never looks like a comment, flag or moved text. |
| Theme colors | `--pg`, `--bar`, `--side`, `--ctl`, `--ink`, `--mut`, `--ln`, `--hov`, `--sel`, `--acc`, `--accbg`, `--trk` | Each theme in `js/settings.js`, derived from three colors by `features/custom-themes.js`. Custom themes set them too. |
| Scale | `--text-*`, `--radius-*`, `--shadow-dialog`, `--dur` | `app.css`. Shared by every theme. |

The theme color names are short because saved custom themes store them. Keep the names, and change only their values.

## Brand colors

The palette comes from the app icon.

| Token | Value | From the icon |
| --- | --- | --- |
| `--brand-parchment` | #e6d9c9 | The background |
| `--brand-espresso` | #2f1e16 | The raven |
| `--brand-rust` | #7a4a30 | The beak |

Two built-in themes are made from them, and "Match system" uses them:

- **Parchment** (light): page #efe7da, text #2e231d, accent #7a4a30. Text contrast 12.5:1, accent 6.0:1.
- **Raven** (dark): page #1e1814, text #eadfcf, accent #c4977a. Text contrast 13.3:1, accent 6.7:1.

The page is a little lighter than the icon's parchment, and the text a little softer than its espresso, so long sessions stay easy on the eyes. Rust is the only color in the interface chrome. Everything else stays in the parchment-to-espresso range.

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

Status colors (Draft, In revision, Final) and plot colors sit outside the theme on purpose, so they mean the same thing in every theme. Status colors are muted earth tones (ochre, slate, sage) so they read without pulling the eye. Plot colors are unchanged, because plots save their color.

## Fonts

| Token | Font | Use |
| --- | --- | --- |
| `--font-display` | Alegreya | Record titles, page and dialog headings |
| `--font-ui` | Alegreya Sans | Everything else in the interface |
| `--pf` | Chosen in Settings > Writing | The manuscript |

Alegreya and Alegreya Sans come from one family drawn for literature by Huerta Tipográfica, under the SIL Open Font License. They ship in `src/fonts`, so the app works offline. Their default figures are old-style, where a zero looks like the letter o, so the whole interface uses lining figures (`font-feature-settings: 'lnum' 1` on `body`; the `font` shorthand would reset `font-variant-numeric`). The writing sheet and Page view switch back to `normal`, so your writing keeps its font's own figures. Tables and the status bar also use even-width figures. The bundled files have no small caps.

## Type scale

The scale runs about a pixel larger than a typical interface because Alegreya Sans has a small x-height.

| Token | Size | Use |
| --- | --- | --- |
| `--text-2xs` | 11.5px | Tiny captions, chart axis labels |
| `--text-xs` | 12.5px | Counts, chips, small labels |
| `--text-sm` | 14px | Field labels, sidebar headings, secondary text |
| `--text-md` | 15.5px | Body text of the interface |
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

## Fields and drop-downs

Text fields and drop-down lists share one shape: `--field-h` (34px) tall, `--field-pad-x` (10px) side padding, `--radius-sm` corners, `--ctl` fill and a 1px `--ln` border. The label sits above in `--mut` at medium weight; the value inside is regular weight in `--ink`. Hints (placeholders) are muted italic and disappear as you type. Drop-downs draw a small muted chevron in place of the system arrow; the open list keeps the system's own menu, tinted with the theme where the system allows. Disabled fields lose their fill.

## States

- Hover: buttons take `--hov`. Fields darken their border slightly.
- Focus: a 2px `--acc` outline. Fields show an `--acc` border with an `--accbg` halo.
- Disabled: 50% opacity and a plain cursor.
- Selected: `--sel` background with a 3px `--acc` edge on the left.

## Dialogs

Every dialog opens with the same title bar: centered title, `--side` background and a bottom border. Small dialogs (Settings, confirmations) close with their buttons. Full-size sheets (Statistics, Export, Help, Templates) add a close button and, when you came from another sheet, Back.

## Writing sheet

Every place you write puts its text on a sheet, made with `writingSheet()` (ui.js) and styled by `.writing-sheet`: `--ctl` background, a 1px `--ln` border, `--radius-md` corners and the `--sh` shadow, so it reads as a page of its own. Titles, headers and fields stay on the plain page above it.

- Codex entries (character, plot, location, note, fact, research), tasks, event notes and entries in the split panel: the formatting toolbar sits at the top of the sheet.
- Scenes (also in the split panel) and Free write: the toolbar stays pinned in the bar above the page, and only the text is on the sheet. Word counts sit below it.
- Chapters: one sheet holds every scene, with a divider line and the scene's name between them. Settings > Writing > Scenes on chapter pages (`prefs.sb`, set as `data-scene-breaks` on the root) can show the divider only, the name only, or neither.
- Events: the notes sit on a sheet under their Notes label, below the event's fields.
- Focus mode keeps the sheet.

A page holding a sheet is 70px wider than the Writing width setting, so that setting stays the width of the text itself.
