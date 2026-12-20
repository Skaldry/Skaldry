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

## Still to design

Chapter page, Tasks, Revisit, Plot grid, other Codex entry types and an empty entry, Research, the dialog sheets (Settings, Statistics, Export, Help), small parts (search palette, menus, popovers, version history). Make dark versions of Board, Outline and Timeline.

Round 1 (`Main`, `A-Vellum`, `B-Nightwatch`, `C-Saga`) is the first exploration, kept for reference.
