# Skaldry

Skaldry is a free, open-source desktop app for writing novels. You draft scenes, plan your plot, and keep track of your characters and world in one place, and every word is saved as plain Markdown files in a folder you choose.

It runs on Windows, macOS and Linux, works entirely offline, and has no accounts, subscriptions or tracking.

![Writing a scene in Skaldry](docs/images/write.png)

## Contents

- [Features](#features)
- [Install](#install)
- [Getting started](#getting-started)
- [Your project folder](#your-project-folder)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Privacy](#privacy)
- [Build from source](#build-from-source)
- [Development](#development)
- [Making a release](#making-a-release)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License and acknowledgments](#license-and-acknowledgments)

## Features

### Writing

- Write one scene at a time, or open a chapter to read and edit all its scenes as one continuous page. Choose whether a divider, the scene's name, both or neither marks each scene there (Settings > Writing).
- Everything you write sits on a writing sheet, set apart from the title and fields around it: scenes, chapters, events, Free write, Codex entries, tasks and the reference panel all share it.
- **Free write:** one long page for writing with no scene or chapter. Select a passage (Ctrl+Shift+S), or mark where a scene starts and ends (Ctrl+Shift+B and Ctrl+Shift+E, or right-click), then choose its chapter and place. The text is copied into the new scene and stays on the page, shaded, with a note.
- Format with bold, italic, underline, strikethrough, headings, alignment and lists. Select text to get a small formatting toolbar, right-click it for headings and body text, or turn on the full toolbar from the View menu. Markdown such as `## ` and `**bold**` works as you type.
- Turn on a first line indent (Format > First line indent) and each new paragraph is set in as you write. The opening of a scene stays flush left, as in a printed book, unless you choose to indent it too (Settings > Writing).
- Press Tab to indent the paragraph you are in, or every paragraph you have selected, and Shift+Tab to take the indent off.
- **Scene statuses:** follow each scene from Not started to Final, or set a whole chapter or the whole manuscript at once. Rename and reorder the statuses to suit you, and group the Outline by them.
- **Manuscript version:** give the draft you are working on a version number, shown at the top of the Write list.
- Set word targets for scenes and chapters from their ⋯ menu.
- Leave comments on passages in scenes and research documents. A comment opens beside its words: point at a shaded passage to read it, and click to change, resolve or delete it. The side panel lists them all. Comments never appear in exports.
- **Revisit flags:** flag a passage (Ctrl+Shift+R, or Revisit on the selection toolbar), a scene or a chapter to come back to, with an optional note. Revisit, beside the Write and Free write tabs, lists every open flag in book order, with resolved ones under their own tab.
- **Tasks:** a to-do list for everything around the writing, as a board or a table. Columns start as To do, In progress and Done and can be renamed, reordered, added or deleted. Each task has a title, priority, due date and notes with @ links, and entries list the tasks that link to them.
- Ctrl+N (File > New) makes a new scene, or on a Codex screen, the Timeline, Tasks or an idea board, a new entry, event, task or note. Anything new opens with its name selected, ready to type.
- Find and replace within a page, and search the whole project.
- The reference panel (View > Reference panel) keeps a second record beside the one you are writing, and any record or screen can have a window of its own, for a second monitor. Right-click it and choose Open in new window, or use File > New window. The windows stay in step as you write.
- Add footnotes with Edit > Insert footnote (Ctrl+Shift+F). They export as real footnotes in Word and as linked notes in an EPUB.
- Focus mode hides everything but the page.
- Every scene keeps its last 30 versions, and deleted items wait in the Trash until you empty it.

### Planning

- **Story concept:** one page per project for the premise, the themes and the pitch, with headings you can change. Open it beside a scene while you write.
- **Board:** scenes as cards in columns, grouped by chapter, plot, character or location. Drag cards to move them. Each card is as tall as what is written on it.
- **Purpose:** a note under each scene's summary for what the scene has to do. It shows on the Board, in the Outline and, if you tick it, in an exported outline.
- **Accomplishments:** a checklist on each scene of what it does for the book, such as advancing the plot or building the characters. Change the list to suit your project, and show it as a column in the Outline to find scenes with nothing ticked.
- **Plot grid:** plots as rows and scenes as columns, in manuscript order or story order. Click a cell to add or remove a plot from a scene.
- **Filters:** show only the scenes with certain characters, plots or locations.
- **Outline:** a table of every scene, grouped by chapter, point of view, status, location or plot, sortable by any column, with columns you can choose and drag to size. A tree view is also available.
- **Timeline:** story events on a calendar of your own design, linked to the scenes they happen in, viewed in story time or manuscript order. Keep as many parallel timelines as the story needs, put one event on several of them, or lay the chart out by character or plot. Fit shows the whole story across the window; zoom in with Ctrl and the mouse wheel or a pinch, and Skaldry remembers the zoom.
- **Idea boards:** blank pages for loose ideas, as many as you like, each with its own name. Put notes anywhere, connect them with lines that snap on (solid, dashed or dotted, with arrows and labels), and color both if you like, with your own names for the colors. Any note can become a scene (in the chapter you pick), a chapter, Codex entry, event or task. Pictures and titled areas fit on a board too. To add scenes and entries you already have, drag them from the panel beside the board, tick several and add them together, or right-click one on any screen. Ctrl+Shift+P sends selected text there from a scene. `@` links work in notes as they do in scenes.
- **Plot colors:** each plot has a color that marks its scenes across the Board, Outline, Timeline and grid. A legend on the Board counts the scenes in each plot, so you can see how evenly they are spread. Click a color to open its plot, and pick any color you like on the plot's page.
- **Keywords:** colored tags on scenes and records, shown as dots, usable as Board filters, and found by search. Save any search as a collection to run it again.
- **Writing statistics:** words written today and this session, your streak and averages, history by day, week or month, and progress toward every scene and chapter target. Daily totals are kept in the project, so they follow it to another computer.

![The plot grid](docs/images/plot-grid.png)

### The Codex

The Codex holds what you know about your story world:

- **Characters**, with photos, aliases, and an Appears in graph of the scenes they are in.
- **Plots and sub-plots.**
- **Locations**, nested as deeply as you like (a market inside a district inside a city).
- **World Notes** for history, culture, technology and anything else.
- **Knowledge**: facts and who learns them when, so you can check what a character knows in any scene.

Each of these screens opens on the entry you had open there last.

Every entry lists its **mentions**: the entries that name it, the ones it names, and its scenes, each with the sentence that does. Plain names and aliases count, with no `@` needed (a new character gets its first name as an alias), and a line marks where an entry is absent for several scenes or chapters in a row.

The **mind map** draws the whole Codex: entries as circles colored by type, with lines between the ones that name each other, sit inside one another or, if you like, share scenes. It opens with everything in view, and clicking an entry shows what it is connected to and the sentences behind it. Double-click one to edit it beside the map, or add a new one there. Every entry and event also has an Open in Mind Map button. The map arranges itself so that no name covers another; Edit layout lets you move entries where you want them, and Reset goes back.

**Research** keeps documents you write yourself, PDFs, images, audio, video and web links with your book. A document starts as a blank page; files and links each have a page for notes. Any of them can sit beside your writing in the reference panel.

Type `@` while writing, or in a comment, task or event's notes, to link a name to its Codex entry. Typing `@` right in front of a name that is already there links it, and Ctrl+Z turns a link back into what you typed. In a title, `@` fills in a name as plain text. A name generator (the die above the list of characters, or Edit > Name generator) suggests character names by origin (English, Celtic, Germanic, Norse, Slavic, Mediterranean, Middle Eastern, Hebrew, East Asian or invented), or from one culture within an origin, such as Anglo-Saxon, Irish, Old Norse, Sephardi, Persian or Japanese. Organize entries into categories with the button at the top of each sidebar, and add folders inside a category; deleting either one asks whether to keep, move or trash its entries. Characters start with Main, Secondary and Supporting Characters categories. Give each category its own template, choose which templates new projects start with, and add custom fields (text, numbers, yes or no, or a choice from a list) to any kind of record.

![A character page in a dark theme](docs/images/codex-dark.png)

### Structure

- **Acts:** group chapters into acts. Turn this on at any time; your chapters go into Act 1 and nothing moves.
- **Series:** grow a standalone into a series without losing work. Everything written so far becomes Book 1, and the Codex and timeline are shared across every book.

### Polishing

- **Polish** (Edit > Polish, or F7) checks the whole book or one chapter for words repeated close together, phrases and filler words you lean on, filter words such as saw and felt, and dialogue tags that need a look: punctuation, actions used as tags, adverbs, and verbs other than said and asked. Consistency finds names and words spelled two ways, and Loose ends finds quotes that never close, mixed quotation marks, extra spaces, notes to yourself, empty scenes and open comments and flags. The Polish button above the page in Write opens it on the chapter you are in. Click a find to open its scene there and step on to the next. Ignore the ones you meant, and Skaldry remembers. The checks are for English.
- **Spell check** underlines misspelled words as you write. Right-click one for suggestions, Ignore, Ignore all and Add to dictionary. It knows English; for another language, switch to your computer's own check in Settings.
- **Read aloud** (Edit > Read aloud, or Ctrl+Shift+L) reads from the cursor and marks its place in the text, with a choice of speed and voice. It uses only the voices installed on your computer, so your text stays there. On Linux it depends on the system's web view and may not be available.

### Finishing

- **Manuscript:** a Word file in standard manuscript format for agents and publishers. Export the whole book or only some chapters; the title page still gives the full word count.
- **Book:** a print interior in Word, 6 × 9 inches or another common size, and an EPUB ebook for self-publishing, with the author and title at the top of the printed pages.
- **Front and back matter:** type your title, author, publisher and ISBNs once, and Skaldry makes the half title, title and copyright pages. Write the dedication, acknowledgments and other pages where you can see how they print. Each page can go in the print book, the ebook or both, in the order you like, and there is an optional table of contents.
- **Outline:** a chapter-by-chapter synopsis in Word or Markdown, useful for planning or a query package.
- **Page view:** preview the book as printed pages, and change its formatting beside them.
- **Formatting:** set the book's font, page size, chapter titles and subtitles, drop caps and opening lines, and put ornaments between scenes and under chapter titles. Pick one that comes with Skaldry or add your own SVG or PNG. Save the look as a preset.

### Look and feel

A light and a dark theme (Vellum and Nightwatch) that follow your system, plus your own colors from a background and an accent. Sidebars resize and collapse, View > Rail items picks which views the rail on the left shows, and most actions have a keyboard shortcut. The command palette (Ctrl+Shift+K) opens any page or runs any menu command by name. Back, on every screen, returns to where you were, with the cursor where you left it.

## Install

Download the installer for your system from the [Releases](https://github.com/skaldry/skaldry/releases) page:

| System | File |
| :-- | :-- |
| Windows | `.msi` or `-setup.exe` |
| macOS (Apple silicon) | `aarch64.dmg` |
| macOS (Intel) | `x64.dmg` |
| Linux | `.AppImage`, `.deb` or `.rpm` |

The installers are not yet code-signed, so your system will warn you the first time:

- **Windows:** choose **More info**, then **Run anyway**.
- **macOS:** right-click the app, choose **Open**, then confirm. If macOS says the app is damaged, open Terminal and run `xattr -cr /Applications/Skaldry.app`.
- **Linux:** make the AppImage executable (`chmod +x Skaldry*.AppImage`) and run it, or install the `.deb` or `.rpm` with your package manager.

## Getting started

1. Open Skaldry and choose **New project**. Give it a name, then choose where to keep it. Skaldry makes a folder with that name, and that folder is your book.
2. Click **New chapter**, then the **+** beside it to add a scene, and start writing.
3. Add characters, plots and locations from the rail on the left. Open **Help** from the menu bar for a feature list and step-by-step walkthroughs.

Saving is automatic: your files are updated as you write, within about half a second. You can also open an existing project folder, or switch between recent projects from the **File** menu.

## Your project folder

Everything lives in ordinary files you can read, copy and back up with any tool:

```
My Novel/
├── skaldry.json          project settings and templates
├── manuscript/
│   └── 01 Low Tide/
│       ├── _chapter.md   the chapter's summary and details
│       └── 01 The supply boat.md
├── characters/  plots/  locations/  notes/  facts/  timeline/
├── books/  acts/          only for series and acts
├── research/              research items and their notes
├── concept/               the story concept page
├── freewrite/             the free write page
├── assets/                images and research files
├── trash/                 deleted items
└── .skaldry/versions/     earlier versions of each scene
```

Each scene and record is a Markdown file with a short header of details. [docs/STORAGE.md](docs/STORAGE.md) describes the format in full.

**Keeping it safe:** put the folder inside OneDrive, Dropbox, iCloud Drive or Google Drive to back it up and sync it between computers, or track it with Git. Avoid editing the same project on two computers at once; whichever saves last wins.

## Keyboard shortcuts

On macOS, use Cmd in place of Ctrl.

| Keys | Action |
| :-- | :-- |
| Ctrl+N | New scene in the current chapter; on a Codex screen, the Timeline, Tasks or an idea board, a new entry, event, task or note |
| Ctrl+Shift+N | New chapter |
| Ctrl+1 to Ctrl+9 | Go to Write, Board, Outline, Timeline, then Characters to Knowledge |
| Alt+1 to Alt+8 (Option+Cmd on a Mac) | Go to Free write, Tasks, Idea boards, Story concept, Research, Mind map, Revisit or Front and back matter |
| Ctrl+F | Find on this page |
| F3 or Ctrl+G, Shift+F3 | Next match, previous match |
| Ctrl+H | Find and replace (Option+Cmd+F on a Mac) |
| F7 | Polish: repeated words, overused phrases, dialogue tags, consistency and loose ends; F3 and Shift+F3 step through what it found |
| Ctrl+Shift+L | Read aloud from the cursor, or pause |
| Ctrl+K | Search the whole project |
| Ctrl+Shift+K | Command palette: go to any page or run any command by name |
| Ctrl+B, Ctrl+I, Ctrl+U | Bold, italic, underline |
| Ctrl+Shift+X | Strikethrough |
| Ctrl+Shift+8, Ctrl+Shift+7 | Bulleted list, numbered list |
| Ctrl+Z, Ctrl+Y | Undo, redo |
| Ctrl+X, Ctrl+C, Ctrl+V | Cut, copy, paste, with formatting, links and footnotes |
| Ctrl+Shift+V | Paste only the words |
| Ctrl+A | Select all of the text you are in |
| Ctrl+P | Page view, for printing |
| Ctrl+S | Save now |
| Alt+← (Control+Command+← on a Mac) | Back to the page or screen you were on before |
| Ctrl+[ and Ctrl+] | Hide or show the sidebars |
| Ctrl+Shift+A | Collapse or expand everything in the list on Write and the Codex screens |
| Ctrl+Shift+O | New window |
| Ctrl+Shift+F | Insert a footnote |
| Ctrl+Shift+M | Comment on the selected text, or open the comment at the cursor |
| Ctrl+Shift+R | Flag the selected text to revisit |
| Ctrl+Enter | Save and close a revisit note |
| Ctrl+, | Settings |
| F1 | Help |
| Ctrl+/ | List of shortcuts |
| F11 (Shift+Cmd+Enter on a Mac) | Focus mode |
| Ctrl+Shift+D | Open or close the reference panel |
| Ctrl+Shift+Y | Version history of the open page |
| Ctrl+\ | Clear formatting |
| @ | Link to a Codex entry while writing; in a title, fill in a name |
| ↑ ↓, Home, End | Move through sidebars and the Outline |
| Ctrl+Shift+P | Send the selected text to an idea board |
| Ctrl+Enter | On an idea board, make a new note connected to this one |
| ← ↑ → ↓, Enter | On an idea board, go to the nearest note, write in the selected one |
| Ctrl+← ↑ → ↓ | Move the selected notes on an idea board |
| L, Delete | On an idea board, select the note's lines one after another, delete what is selected |
| ← ↑ → ↓, Enter | On the mind map, go to the nearest entry, edit the selected one |
| Shift+← ↑ → ↓ | Move the selected entry while editing the mind map's layout |
| +, - and 0 | On the mind map and an idea board, zoom in or out, or fit it all in |
| Ctrl+mouse wheel | Zoom the mind map, an idea board or the Timeline (or pinch on a trackpad; two fingers scroll it) |
| Shift+mouse wheel | Scroll the mind map, an idea board or the Timeline sideways |
| F2 | Rename the selected item |
| Tab, Shift+Tab | While writing, indent the paragraph or the selected ones, or take the indent off |
| F6, Shift+F6 | Leave the text for the next or previous button or box |
| Tab | Next column or card title on the Board |
| F10 | Open the File menu, then use the arrow keys |
| Alt | Go to the menu bar, then use the arrow keys or an underlined letter (not on a Mac) |
| Alt+F, Alt+E, Alt+V, Alt+O, Alt+H | Open the File, Edit, View, Format or Help menu (Windows and Linux) |
| Esc | Close a menu or window, leave focus mode, or go back from a screen such as Help |

While a window such as Settings is open, shortcuts that make something or go somewhere wait until you close it. The full list is in **Help > Keyboard shortcuts**.

## Privacy

Skaldry never connects to the internet. It has no accounts, analytics, telemetry or update checks, and your writing never leaves your computer unless you move it yourself. The only time it opens anything online is when you click a link that you added.

Skaldry is built with help from AI coding tools. The app itself has no AI features, and nothing you write is sent to an AI service or anywhere else.

## Build from source

You need:

- [Node.js](https://nodejs.org) (the LTS version)
- [Rust](https://rustup.rs)
- The system libraries in Tauri's [prerequisites guide](https://v2.tauri.app/start/prerequisites/) for your system

Then:

```sh
git clone https://github.com/skaldry/skaldry.git
cd skaldry
npm install
npm run dev     # opens Skaldry in a development window
npm run build   # builds an installer for your system into src-tauri/target/release/bundle
```

## Development

Skaldry is built with [Tauri 2](https://v2.tauri.app) and plain JavaScript, HTML and CSS. There is no framework and no build step for the interface: edit a file in `src/` while `npm run dev` is running and the window reloads with the change. F5 reloads it by hand (development only).

```sh
npm test               # behavior tests in a simulated browser
npm run test:visual    # screenshot comparison with a real Chrome or Chromium (set CHROME_PATH)
```

| Path | Contents |
| :-- | :-- |
| `src/index.html` | The page that loads the app |
| `src/js/` | The interface: shared code, one file per screen in `views/`, and shared features in `features/` |
| `src/store.js` | Reading and writing the project folder |
| `src/app.css` | All styles. The design tokens at the top are described in [docs/DESIGN-TOKENS.md](docs/DESIGN-TOKENS.md) |
| `src-tauri/` | The desktop shell (Rust) and app configuration |
| `tests/` | Automated tests |
| `docs/` | How the code is organized and how projects are stored |

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the code fits together and its naming conventions.

## Making a release

1. Set the new version number in all three of `package.json`, `src-tauri/tauri.conf.json` and `src-tauri/Cargo.toml`.
2. Commit and push.
3. On GitHub, open **Actions > Release > Run workflow**. It builds installers for Windows, macOS and Linux, which takes about 15 to 30 minutes, and creates a draft release named after the version.
4. Download and test the installers from the draft, then publish it.

## Roadmap

Planned work is tracked in [Issues](https://github.com/skaldry/skaldry/issues) and on the Feature Roadmap project board.

Next:

- PDF export ([#6](https://github.com/skaldry/skaldry/issues/6))
- A warning when the same project is edited on two computers ([#8](https://github.com/skaldry/skaldry/issues/8))
- Automatic backups to a folder you choose ([#2](https://github.com/skaldry/skaldry/issues/2))

Later:

- Fading the interface while you type ([#10](https://github.com/skaldry/skaldry/issues/10))
- Scrivener import ([#4](https://github.com/skaldry/skaldry/issues/4))

Parked for now:

- Contributors with roles such as editor, commenter or reader ([#3](https://github.com/skaldry/skaldry/issues/3))
- Sync between computers ([#7](https://github.com/skaldry/skaldry/issues/7))
- A phone version ([#9](https://github.com/skaldry/skaldry/issues/9))

Ideas and bug reports are welcome in [Issues](https://github.com/skaldry/skaldry/issues).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, testing and code conventions. If you change what is saved in a project file, make sure older projects still open.

## License and acknowledgments

Skaldry is released under the [MIT License](LICENSE).

It is built with [Tauri](https://tauri.app) and includes:

- [JSZip](https://stuk.github.io/jszip/), for Word and EPUB files (MIT)
- English word lists from [SCOWL](http://wordlist.aspell.net), by way of [dictionary-en](https://github.com/wooorm/dictionaries) and [wordlist-english](https://github.com/jacksonrayhamilton/wordlist-english), for the spell check (permissive licenses)
- [Alegreya](https://github.com/huertatipografica/Alegreya), [Alegreya Sans](https://github.com/huertatipografica/Alegreya-Sans), [Spectral SC](https://github.com/productiontype/Spectral), [Literata](https://github.com/googlefonts/literata), [EB Garamond](https://github.com/octaviopardo/EBGaramond12), [Courier Prime](https://quoteunquoteapps.com/courierprime/) and [Ubuntu](https://design.ubuntu.com/font) fonts (SIL Open Font License and Ubuntu Font Licence)

Their licenses are in the [third_party](third_party) folder.
