# Interface redesign, December 2026

Source of the design canvas "Skaldry design directions". Open the canvas on claude.ai to view and comment; these files are a copy of its artboards for reference. They rely on the canvas runtime (`support.js`) and uploaded images, so they do not render on their own.

## Decisions so far

- Two themes from one layout, following the system setting: **Vellum** (light) and **Nightwatch** (dark). Values for the existing tokens are on `System.dc.html`.
- Brand level: the modified **Strong** treatment on writing surfaces only (small caps, drop cap, double-ruled sheet, a quiet diamond divider). Plain, native chrome everywhere else. No lone raven icons; the mark appears only in the title bar.
- Fonts: Alegreya for titles, Spectral SC for section labels and running heads, Literata for the manuscript, the system UI font for controls. Every number in the interface uses lining figures in the UI font.
- Sidebar: Planning (Board, Outline, Timeline, Tasks) at the top, then Manuscript, then Memory (the Codex, with Research). Trash at the bottom.
- Write and Free write are tabs above the page.
- Scene status shown by shape and word: ○ Draft, ◐ In revision, ● Final (PR #67 renames Revised in the app).
- Corners are soft, never round: 2px marks, 5px buttons, fields and the selected row (inset 6px from the panel edge), 6px cards and the sheet, 8px dialogs (PR #68).
- Section labels and page titles stay bold small caps. The typeface is Spectral SC, semibold (chosen on `Labels.dc.html`).
- No colored rules under titles or chapter headings. Board cards name their plots on their own line, each with a color square.
- Timeline: one line per event, a solid diamond for events tied to a scene and a hollow one for the rest, no day gridlines.
- The binder collapses to the icon rail (`Rail-Light.dc.html`): the same groups in the same order (Planning, Manuscript, Memory) divided by short rules, Trash and the expand button at the bottom, and the app's existing icons.

- Start screen (`Start-Light`): the mark, New project and Open a folder on the left, a table of recent books on the right.
- Free write (`FreeWrite-Light`): its own tab beside Write. Passages copied into scenes stay on the page with a pale rust shade and a line naming the scene; an open scene-start mark shows as a bracket in the margin. The side panel lists the shortcuts and every scene made from the page.
- Focus mode (`Focus-Light`): only the sheet on the desk, with the word count and "Esc leaves focus" in small muted type below.

- Themes: Match system (the default), Light and Dark only. Remove the preset themes; anyone who wants another look makes it with the color picker.
- The light theme is less tan than the first pass: bar #dedad3, sidebar #ebe8e2, desk #e4e0d9, sheet #fcfbf8, lines #d2ccc2, selection #d9d3c9, muted text #6d635a, ink #2a2420. `System.dc.html` has the full table.
- Chapter page (`Chapter-Light`): one sheet for the chapter, scene names in small caps between hairlines, chapter settings in the side panel (point of view, what goes between scenes, target) and its scene list.
- Tasks (`Plan-Tasks`): a board of To do, Doing and Done, with a Table view beside it. Each task shows its scene or "Whole book" and an optional due date.
- Revisit (`Plan-Revisit`): open flags grouped by scene in book order, each with the quoted text, the note, Open in the scene and Resolve. A Resolved view sits beside Open.
- Plot grid (`Plan-PlotGrid`): the Board's second view. Plots are rows, scenes are columns, and a cell names what happens to that plot in that scene.

- Codex entries (`Codex-Types`): every type shares the character page's layout. A plot adds its color and its scenes; a location adds a picture; a fact adds a "who knows, and when" table. A new entry opens with its name selected and every section showing an "Unwritten." prompt.
- Research (`Research-Light`): the file on the left with page and zoom controls, the notes on the right with its source and the scenes that use it. "Open beside a scene" puts it in the split view.
- Dialogs (`Settings-Light`, `Dialogs-Light`): one shape for all of them, with a small-caps title, underlined tabs, the sheet color, 8px corners and the app's only large shadow. Settings > Appearance offers Match system, Light and Dark with small previews, then "Use my own colors instead" with a background and an accent.

## Still to design

The other Settings tabs (Writing, Story, Organize), small parts (search palette, menus, popovers, version history). Make dark versions of Board, Outline and Timeline.

Round 1 (`Main`, `A-Vellum`, `B-Nightwatch`, `C-Saga`) is the first exploration, kept for reference.
