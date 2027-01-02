# Design tokens

Skaldry's look is set by a small set of CSS custom properties at the top of `src/app.css`. Use them for every new rule, so all screens share one scale. A future brand language can change the look by changing these values alone.

## Layers

| Layer | Tokens | Who sets them |
| --- | --- | --- |
| Brand | `--font-ui`, `--font-display`, `--font-label`, `--font-mono`, `--brand-parchment`, `--brand-espresso`, `--brand-rust` | `app.css`. Replace these to rebrand. |
| Fixed marks | `--status-draft`, `--status-revised`, `--status-final`, `--hl-find`, `--hl-find-current`, `--hl-select`, `--hl-moved`, `--hl-revisit`, `--hl-spelling` | `app.css`. The same in every theme, except that Nightwatch gets lighter versions of `--hl-select`, `--hl-moved`, `--hl-revisit` and `--hl-spelling`. `--hl-select` (selected text) is a neutral gray so it never looks like a comment, flag or moved text. |
| Theme colors | `--pg`, `--bar`, `--side`, `--ctl`, `--ink`, `--mut`, `--ln`, `--hov`, `--sel`, `--acc`, `--accbg`, `--trk`, `--hl-comment` | Vellum and Nightwatch in `app.css`. A theme of your own sets the first twelve from a background and an accent (`features/custom-themes.js`). |
| Scale | `--text-*`, `--space-*`, `--radius-*`, `--button-ln`, `--shadow-dialog`, `--dur` | `app.css`. Shared by every theme. |

The theme color names are short because saved custom themes store them. Keep the names, and change only their values.

## Themes

Settings > Appearance offers **Match system** (the default), **Light** and **Dark**, or your own colors. There are no preset themes: anyone who wants another look makes it with the color picker. A saved choice of a preset from before December 2026 (Parchment, Raven, Espresso and the rest) opens as Match system.

| Token | Role | Vellum (light) | Nightwatch (dark) |
| --- | --- | --- | --- |
| `--bar` | Menu and status bars | #e0d9cd | #141210 |
| `--side` | Binder, inspector, tab strip | #ede7dd | #1a1815 |
| `--pg` | The desk behind the sheet | #e6dfd2 | #151311 |
| `--ctl` | Writing sheet, fields, dialogs | #fcfaf5 | #201d19 |
| `--ink` | Text | #2a2420 | #ddd4c5 |
| `--mut` | Labels, counts, hints | #6e6156 | #9a8f80 |
| `--ln` | Hairlines between regions | #d6cdbf | #2e2a25 |
| `--hov` | Hover background | #e4ddd1 | #25221e |
| `--sel` | Selected row, solid | #dcd3c4 | #2f2a24 |
| `--acc` | Rust: current tab, focus, targets, primary buttons | #7a4a30 | #c99475 |
| `--accbg` | Soft rust: focus halo | #edd9c8 | #3e2b20 |
| `--trk` | Progress tracks | #e4ddd1 | #2a2622 |
| `--hl-comment` | Commented passage | #ecdcbc | #46392a |

Four surface steps, darkest at the edge of the window and brightest on the sheet. In Nightwatch the order holds: the sheet is the lightest dark. Rust is the only color in the chrome.

Status is shown by shape and word, so it reads in any theme, by color-blind writers and in print. The shape is a circle that fills from the first status on the project's list (empty) to the last (solid), drawn by `statusCircle()` in `features/scene-statuses.js`. The status colors stay for the Board's and Outline's quiet marks. Plot colors are six earth pigments of similar weight (#9a4a3a, #a8743a, #6b7a3e, #3f6b70, #45597e, #74506f), the first defaults for new plots, with six more (#bd6678, #b8952f, #3e7f5a, #5a8fa8, #8573b5, #625d58) for books with many; saved colors stay as the writer set them. On the Board a plot is a 10px band across the top of a card, named in the legend above the columns. Writers can pick any color, so every plot mark carries a 1px edge in the ink color at 22%.

The mind map gives each other type of entry a muted color, `--type-char`, `--type-place`, `--type-note`, `--type-fact`, `--type-research` and `--type-event`, with a lighter set for dark themes. They tint a circle that always carries the type's icon from the rail, and plots are filled with their own color, so no type is told by color alone.

The idea board uses the same six pigments for notes and lines, softened over `--ctl` for a note's fill. They carry no meaning of their own: their names stay empty until the writer types one.

## House rules

- Hairlines divide regions. No floating cards in the chrome.
- Selection is a solid row, rounded and inset 6px from the panel's edge. No colored edge stripes.
- Titles are centered by default: record pages, the writing sheet and the start of a chapter set their title on the page's center line. Toolbar strips and side panels, which read left to right, set their labels left.
- An action shows once on a screen. A button on the page, a toolbar icon and a link at the foot of a list are never the same action. The menu bar, right-click menus, the selection toolbar and shortcuts are other ways to reach it and don't count.
- No uppercase letter-spaced labels, no pill chips, no colored rules under titles or headings, no gradients or glows.
- Labels are words. Icons only where the meaning is universal, and only the app's own icons.
- Empty fields ask a question in the manuscript face.
- One large shadow in the whole app, under dialogs; the sheet has a small one.

## Fonts

| Token | Font | Use |
| --- | --- | --- |
| `--font-display` | Alegreya 700 (as Alegreya Titles) | Record titles; italic for scene titles |
| `--font-label` | Spectral SC 600 | Section labels, page titles, running heads, inspector headings, dialog titles |
| `--font-ui` | The system face: Segoe UI on Windows, SF on macOS, Cantarell on Linux | Controls and everything else, so they feel native |
| `--pf` | Chosen in Settings > Writing (Literata by default in the designs) | The manuscript |

Alegreya, Spectral SC and Literata are under the SIL Open Font License and ship in `src/fonts`, so the app works offline. Spectral SC has real small caps: write labels in normal case and the face draws them. Never use `text-transform: uppercase` with letter spacing for a label.

Titles are set in `'Alegreya Titles'`, the same files as Alegreya with a shorter ascent and descent, and Spectral SC is trimmed the same way. Selected lines are shaded to the font's full height, so a line spacing smaller than that makes the shading overlap. The trimmed heights are 1.11 for Alegreya Titles and 1 for Spectral SC. The system face needs 1.35 where text can wrap and be selected.

Every number in the interface uses the UI face with lining, even-width figures (`font-feature-settings: 'lnum' 1, 'tnum' 1` on `body`), even beside a small-caps heading: counts inside a label or title are set back in `--font-ui` (the `.num` and `.item-count` classes). The writing sheet and Page view switch back to `normal`, so your writing keeps its font's own figures.

## Type scale

Sized for the system UI face, which controls set at 13.5 to 14px.

| Token | Size | Use |
| --- | --- | --- |
| `--text-2xs` | 11px | Tiny captions, chart axis labels |
| `--text-xs` | 12px | Counts, chips, small labels |
| `--text-sm` | 13px | Field labels, sidebar headings, secondary text |
| `--text-md` | 14px | Body text of the interface |
| `--text-lg` | 16px | Dialog headings, section titles |
| `--text-xl` | 20px | Large numbers, record subtitles |
| `--text-2xl` | 28px | Page headings |
| `--text-3xl` | 36px | Record titles |

The manuscript's own font and size come from Settings > Writing (`--pf`, `--ps`), not from this scale.

## Spacing

Padding, margins and gaps use one scale, numbered from the smallest step up.

| Token | Size | Typical use |
| --- | --- | --- |
| `--space-1` | 2px | Gaps between icon buttons |
| `--space-2` | 4px | Small gaps inside a control |
| `--space-3` | 6px | Inside small buttons and rows |
| `--space-4` | 8px | Between controls in a row |
| `--space-5` | 10px | Side padding of fields and buttons |
| `--space-6` | 12px | Inside cards and menus |
| `--space-7` | 14px | Page strips and the status bar |
| `--space-8` | 16px | Between groups of controls |
| `--space-9` | 20px | Inside side panels |
| `--space-10` | 24px | Sides of dialogs, above section headings |
| `--space-11` | 32px | Page margins |
| `--space-12` | 40px | Space at the foot of a page |

Write a negative margin as `calc(-1 * var(--space-10))`. The scale is for padding, margins and gaps only: widths, heights, offsets and borders keep their own values.

A test fails when padding, a margin or a gap is written in pixels at a size the scale has. Values of 1 and 3px are allowed for hairline nudges. Some rules still use a size between two steps, mostly 18, 22 and 28px. They stay as they are until that part of the screen is redesigned, and new rules pick a step.

## Corners

| Token | Size | Use |
| --- | --- | --- |
| `--radius-xs` | 2px | Marks, small tags |
| `--radius-sm` | 5px | Buttons, fields, drop-down lists |
| `--radius-md` | 6px | Cards, menus, rows |
| `--radius-lg` | 8px | Dialogs, sheets, board columns |
| `--radius-pill` | 5px | Chips, keywords and the search field: the button corner, never round |

## Fields and drop-downs

Text fields and drop-down lists share one shape: `--field-h` (32px) tall, `--field-pad-x` (10px) side padding, `--radius-sm` corners, `--ctl` fill and a 1px `--ln` border. The label sits above in `--mut` at medium weight; the value inside is regular weight in `--ink`. Hints (placeholders) are muted italic and disappear as you type. Drop-downs draw a small muted chevron in place of the system arrow; the open list keeps the system's own menu, tinted with the theme where the system allows. Disabled fields lose their fill. Boxes for longer text in a side panel (a summary, a purpose, a comment, an entry's notes) wear the same frame; on a Board card or a page a summary stays plain until you point at it.

## Buttons

Anything with words that does something when clicked wears a frame: `--ctl` fill, a 1px `--button-ln` border and `--radius-sm` corners. `--button-ln` is the theme's hairline with 18% ink, a step stronger than a field's border, so a button shows in Nightwatch too.

- The plain size suits dialogs, empty pages and full-width buttons such as New scene.
- `.small-button` is for toolbars, side panels, lists and rows. Toolbar drop-downs share its size and frame.
- The accent fill (`.on`) marks the one button to press next, such as Done.
- No frame: menu items, tabs and other view switches, list rows, column headings, section headings that fold, icon buttons, the status bar, and names that open what they name (`.linkish`).

## States

- Hover: buttons take `--hov`. Fields darken their border slightly.
- Focus: a 2px `--acc` outline. Fields show an `--acc` border with an `--accbg` halo.
- Disabled: 50% opacity and a plain cursor.
- Selected: a solid `--sel` row, rounded (`--radius-sm`) and set 6px in from the panel's edge. No colored edge.

## Dialogs

Every dialog has one shape: the `--ctl` sheet color, a small-caps title (`--font-label`, 21px) set left, underlined tabs where it has them (Settings), `--radius-lg` corners and `--shadow-dialog`, the app's only large shadow. Buttons sit in a footer on `--side` with a hairline above. Dialogs are for short choices, plus Settings and a task. Each has a button that closes it, and Esc does too. Anything bigger is a screen with a page strip.

## Popovers

Menus, the right-click menu, the selection toolbar, comment and Revisit cards, the @ list and search share one shape: `--ctl`, a 1px `--ln` border, `--radius-md` corners and `--shadow-pop`. Rows inside are rounded (`--radius-sm`) and take `--sel` when chosen or hovered.

## Page strips

Every screen that is not a page you write on opens with a 38px strip on `--side`: the planning views, the mind map, Revisit, and the screens opened from the menus (Search, Templates, Front and back matter, Page view, Export, Writing statistics, Trash, Help). The screen's name sits left in `--font-label` at 19px, then its tools, with any count at the far right. Back is in the header, on every screen, so the strip has none. The name shows there and nowhere else on the page. A strip too long for a narrow window goes on in a second row. For a new screen, use `screenBar()` and `drawScreen()` (features/menu-sheet.js). View switches in the strip (Columns / Plot grid, Table / Tree, Board / Table, Open / Resolved) read as tabs: plain words, the chosen one in semibold over a 2px `--acc` underline. The Write and Free write tabs above the page use the same underline, with Revisit and the panel buttons at the right. Focus mode is in the View menu.

## Writing sheet

Every place you write puts its text on a sheet, made with `writingSheet()` (ui.js) and styled by `.writing-sheet`: `--ctl` background, a 1px `--ln` border, `--radius-md` corners and the `--sh` shadow, so it reads as a page of its own. Scenes, chapters and Free write set it as a book's page: a double rule (the border and an inner hairline 7px in), a small-caps running head with the chapter and "Scene 2 of 3" (or the word count), the scene's title centered in Alegreya italic under "Chapter One", a quiet diamond divider, and a drop cap on the first paragraph. Codex entries keep their name and Details column beside the sheet.

- Codex entries (character, plot, location, note, fact, research), tasks, event notes and entries in the reference panel: the formatting toolbar sits at the top of the sheet.
- Scenes and Free write: the toolbar stays pinned in the bar above the page, and only the text is on the sheet. Word counts sit below it.
- The Free write sheet is never shorter than a letter page (8.5 to 11) at the current Writing width, and reaches the foot of the window when that is further.
- Chapters: one sheet holds every scene, with a divider line and the scene's name between them. Settings > Writing > Scenes on chapter pages (`prefs.sb`, set as `data-scene-breaks` on the root) can show the divider only, the name only, or neither.
- First line indent (`prefs.ind`, off by default, set as `data-indent` on the root) sets in paragraphs by 1.5em in scenes, chapters and Free write. Openings stay flush unless `prefs.indo` is on. Lines that stay flush carry `data-flush`, and the drop cap's line keeps its own indent.
- Tab puts a tab character in the text (`tab-indent.js`), 2.5em wide in every editor. In front of a drop cap it takes no room (`--cap-tab`).
- Events: the notes sit on a sheet under their Notes label, below the event's fields.
- Focus mode shows only the sheet, with the count and "Esc leaves focus" in small muted type below it.

A page holding a sheet is 70px wider than the Writing width setting, so that setting stays the width of the text itself.
