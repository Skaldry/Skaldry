# Interface redesign, December 2026

Source of the design canvas "Skaldry design directions". Open the canvas on claude.ai to view and comment; these files are a copy of its artboards for reference. They rely on the canvas runtime (`support.js`) and uploaded images, so they do not render on their own.

## Decisions so far

- Two themes from one layout, following the system setting: **Vellum** (light) and **Nightwatch** (dark). Values for the existing tokens are on `System.dc.html`.
- Brand level: the modified **Strong** treatment on writing surfaces only (small caps, drop cap, double-ruled sheet, a quiet diamond divider). Plain, native chrome everywhere else. No lone raven icons; the mark appears only in the title bar.
- Fonts: Alegreya and Alegreya SC for titles and labels, Literata for the manuscript, the system UI font for controls. Every number in the interface uses lining figures in the UI font.
- Sidebar: Planning (Board, Outline, Timeline, Tasks) at the top, then Manuscript, then Memory (the Codex, with Research). Trash at the bottom.
- Write and Free write are tabs above the page.
- Scene status shown by shape and word: ○ Draft, ◐ In revision, ● Final.

## Still to design

Start screen, Free write page, chapter page, Focus mode, Tasks, Revisit, Plot grid, other Codex entry types and an empty entry, Research, the dialog sheets (Settings, Statistics, Export, Help), small parts (search palette, menus, popovers, version history). Bring the Codex pages onto the new sidebar, and make dark versions of Board, Outline and Timeline.

Round 1 (`Main`, `A-Vellum`, `B-Nightwatch`, `C-Saga`) is the first exploration, kept for reference.
