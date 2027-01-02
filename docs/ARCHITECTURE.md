# How Skaldry's code is organized

Skaldry is a desktop app built with [Tauri](https://v2.tauri.app). The window shows a web page, `src/index.html`, and everything you see is plain JavaScript and CSS. There is no framework and no build step: edit a file while `npm run dev` is running and the window reloads with the change. F5 reloads it by hand after saving anything unsaved. It works only in development; an installed Skaldry ignores it.

## Loading order

`src/index.html` loads the scripts in this order. They are classic scripts that share one global scope, not ES modules, so a function defined in one file can be called from any other.

Every file except `src/js/main.js` only defines functions and constants. `main.js` loads last and does the startup work: it builds the page, registers keyboard shortcuts, and opens the project. Because of that, the order of the other files only matters for constants that are computed from other constants when the page loads.

## Files

| File | What it does |
| --- | --- |
| `src/store.js` | Reads and writes the project folder through Tauri (`FolderStore`). In an ordinary browser it saves to browser storage instead (`BrowserStore`), which is only for development. |
| `src/shared-store.js` | Lets several windows work on one project (`SharedStore`, built on `FolderStore`). See "Several windows" below. |
| `js/core.js` | Shared state (see below) and small helpers: `h()` to create elements, `recordsOf()`, word counts. |
| `js/data.js` | Creating, changing and trashing records, saving them, version history, and upgrading old project data. |
| `js/format.js` | The text format stored in files, converting it to and from the editor, the editor itself, and the formatting toolbar. |
| `js/links.js` | `[[Name]]` links between entries, the `@` picker, and renaming linked names. |
| `js/ui.js` | Shared interface pieces: buttons, select fields, dialogs, toasts, the `⋯` menu. |
| `js/settings.js` | Preferences, the Light and Dark themes (their colors live in `app.css`), the Settings window, and window zoom. Themes of your own are derived from a background and an accent by `features/custom-themes.js`. |
| `js/shell.js` | The frame around every view: `render()`, navigation, the header and menus, the footer, and deleting records. |
| `js/views/*.js` | One file per screen: `write.js`, `board.js`, `outline.js`, `timeline.js`, `codex.js` (character, plot, location and knowledge pages), `mentions.js` (the Mentions section under every entry: what names it, what it names, and its scenes; `features/name-matching.js` finds the names), `mind-map.js` (every entry and the lines between them, with a panel to edit them; it saves only the layout), `idea-board.js` (freeform notes, the lines between them and cards for other records), `world-notes.js`, `search.js`, `page-view.js`, `book-pages.js` (the pages before and after the story; `features/book-pages.js` says what each one is and holds), `templates.js`, `polish.js` (what the checks find, the list of what is ignored, and stepping through the finds in a scene), `help.js`. |
| `js/features/*.js` | Features used across screens: comments (`comments.js`, and `comment-card.js` for the ones opened on the page), find in page, the sidebar and tabs (`binder.js`: styles the open screen's list beside the rail, the Write and Free write tabs, and page strip titles), the rail on every screen (`rail.js`: icons when collapsed, icons and names when expanded, and the views chosen in View > Rail items), menus inside menus (`submenu.js`), resizable sidebars, sidebar trees (collapsing, renaming, drag and drop), categories, sorting, the entry each Codex screen opens on (`last-entry.js`: kept in this computer's `localStorage` by project folder), and custom themes, categories and the folders inside them, project structure (acts and series), plot colors, board filters, the plot grid, custom fields, outline export, the screens opened from the menus with their bar and Esc (`menu-sheet.js`), Back on every screen (`go-back.js`), the command palette (`command-palette.js`: goes to any screen or record by name, and runs any command in `menus()`), the selection toolbar, collapsible panel sections, manuscript or story order, keyboard navigation, research, the story concept page (`story-concept.js`), keywords and collections, footnotes, cut and paste between editors (`clipboard.js`), undo and redo for the editors (`undo.js`), keeping the cursor through menus, windows and redraws (`cursor.js`), Markdown typed into the editors (`typed-markdown.js`), Tab in the editors (`tab-indent.js`), the large first letter of a scene (`drop-cap.js`), the first line indent (`first-line-indent.js`), the checks behind Polish (`polish-checks.js`: repeated words, phrases and dialogue tags; `spelling-checks.js`: names and words spelled two ways; `loose-ends.js`: quotes without a partner, notes to yourself and the like; they only read), the spell check in longer writing (`spell-check.js`: its word lists are in `vendor/spelling-words.js` and load when first needed; the red lines are CSS highlights, never part of the text), folding a whole list at once (`fold-all.js`), version history for every record (`record-history.js`), reading aloud with the computer's own voices (`read-aloud.js`), the panel of entries beside an idea board (`idea-entries.js`), the bars both of them show above the page (`write-bar.js`), scene statuses (`scene-statuses.js`) and the Accomplishments checklist (`accomplishments.js`), whose lists share one editing window (`list-editor.js`), the manuscript's version number and status (`manuscript-details.js`), export formatting, the name generator, and writing statistics. |
| `js/export.js` | Word, EPUB and Markdown export, and importing drafts. |
| `js/images.js` | Images in documents and character photos. |
| `js/projects.js` | Creating, opening and switching projects, and the welcome screen. |
| `js/main.js` | Startup. |

## Shared state

A handful of globals hold everything; their meaning is written next to them in `core.js`.

- `records`: every record in the project, by id. A record is a plain object with at least `id`, `type`, `name`, `order` and usually `text`. Types are `chapter`, `scene`, `char`, `plot`, `place`, `note`, `fact` and `event`, plus single settings records such as `templates` and `build` (export options).
- `uiState`: what the interface is showing, such as the open record in each view and which groups are collapsed. It is not saved.
- `prefs`: preferences saved on this computer, such as the theme, sidebar widths, Outline column widths and sort orders. A change reaches every open window, except for the layout settings in `WINDOW_PREFS`.
- `view`: the screen on display, named as in the rail (`'Write'`, `'Characters'`, and so on).

In a series, `scenes()` lists every scene across all books in reading order (used by knowledge and mention graphs), while `bookChapters()` and `bookScenes()` list only the book on screen (used by Write, the Board, the Outline, Page view and Export).

Some field names inside records and preferences are short (`prefs.lw` is the left sidebar width, `uiState.osel` the record selected in the Outline). They are part of saved data, so renaming them would break existing projects and settings; where they are used, a nearby comment or the surrounding code says what they hold.

## Changing data

Change records through the helpers in `data.js` rather than assigning fields directly:

- `createRecord(type, fields)` makes a record and returns its id.
- `setField(id, key, value)` changes one field and schedules a save.
- `trashRecord(id)` moves a record to the Trash with an Undo option.
- `linkRecords(sceneId, type, id, on)` adds or removes a character or plot on a scene.

Saving is automatic. `saveRecord(id)` marks a record as changed and starts a half-second timer (`SAVE_EVERY`). Later changes do not restart that timer, so the file keeps up even while someone types without stopping. A failed save is tried again on its own, with longer waits between tries. Closing a window waits for the last writes (`saveBeforeClosing`, up to `CLOSE_WAIT`) and asks before closing if they fail; this relies on the `core:window:allow-destroy` permission, without which a window could not close at all. Version history looks at a record only when typing pauses (`TYPING_PAUSE`) or when `writeRecord(id)` is called directly.

### Several windows

Every window is the whole app with its own copy of `records`, but only one of them, the keeper, reads and writes the project's files. The others send their changes to it as Tauri events, and it sends every change it saves to all of them. `src-tauri/src/keepers.rs` records which window is the keeper, so there is never more than one. When the keeper closes, changes project or stops answering, the next window with something to save takes its place and reads the project from disk first.

- Code outside the store doesn't need to know any of this: `store.put()` and the rest work the same in every window. Never write project files with `tauri.fs` directly.
- `takeChange(id, item)` in `data.js` receives a change from another window. It fills in the record that is already there instead of replacing the object, because the page on screen holds on to it, and `showChanges()` redraws soon after.
- If a window changes a record before it has heard of a newer save, `keepOverwritten()` puts the text being replaced into version history.
- `openInNewWindow(record)` and `openScreenInNewWindow(name)` in `shell.js` open windows. The address carries the project and what to open: `index.html#<id>&project=<folder>` or `#view=<screen>&project=<folder>`.
- A button that leads to a record needs `data-open` (or `opensRecord(id, button)`), and one that opens a screen needs `data-view`. That gives it the right-click menu with Open in new window.

Moving a record (its order, parent or category) does not count as editing it, so "Recently edited" sorting reflects writing.

## Drawing the interface

`render()` in `shell.js` clears the main area and calls the current view's function, such as `writeView(main)`. Views build their content with `h()`. After a view draws, `decorateView()` adds the pieces shared by every screen: the rail, sidebar trees, resize handles, status dots and highlights.

Typing in an editor does not re-render; it updates the record and the word counts in place. Most other actions call `render()`.

## Naming

- Functions and variables use descriptive camelCase names. Constants that never change are in `UPPER_CASE`.
- `h()` and `$()` are kept short on purpose: they appear on most lines, and the names follow common conventions (`h` for "hyperscript", `$` for a DOM lookup).
- Short local names are used only for short-lived values: `e` for an event, `i` for an index, `x` for the record being handled in a callback.
- CSS classes are hyphenated words that say what the element is, such as `.outline-row` or `.collapse-tab`.

## Tests

- `npm test` boots the app in a simulated browser (jsdom) with a fake file system and checks behavior: saving and loading, formatting, deleting, exports, sorting, themes and more. It does not check layout or appearance.
- `npm run test:visual` takes screenshots of every main screen in a light and a dark theme with a real Chrome or Chromium and compares them pixel for pixel with a baseline saved on your computer. See [CONTRIBUTING.md](../CONTRIBUTING.md).
