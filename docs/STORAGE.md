# How Skaldry stores a project

Everything lives in the project folder you open. Skaldry reads the whole folder when it opens a project and writes one file each time you change something, within about half a second, including while you are still typing. It writes the new copy to a `.tmp` file beside the old one and then swaps it in, so other programs never see a half-written file. A `.tmp` file left behind after a crash is safe to delete.

## Files

Every scene, chapter and record is a Markdown file that starts with a header block:

```
---
id: "s3f9a2c71b04d"
type: "scene"
cast: ["c81b2e09a7f31"]
fmt2: 1
name: "Harbor"
order: 2
parent: "c5e0d4b6f19a2"
pov: "c81b2e09a7f31"
synopsis: "Nora arrives at the lighthouse."
---
Nora stepped off the boat. **Nobody** was waiting.
```

Each header line is `key: value`, where the value is written as JSON. JSON values are also valid YAML, so tools such as Obsidian can read the header.

| Key | Meaning |
| --- | --- |
| `id` | Permanent identifier; links and tags point to it, so never change it |
| `type` | `chapter`, `scene`, `char`, `plot`, `place`, `note`, `fact` or `event` |
| `name` | The title shown in Skaldry |
| `order` | Sorting position; only the relative order matters |
| `parent` | For scenes, the chapter's `id`; for locations, the parent location's `id` |
| `subtitle` | A chapter's subtitle, shown in italics under its title and in exports. Absent or empty when there is none |
| `synopsis` | The summary shown on cards |
| `purpose` | What a scene is there to do, in the author's words. The "Purpose:" in front of it on screen is not saved |
| `accomplishes` | The items ticked on a scene's Accomplishments checklist, as ids from the project's list (see Books, acts and project settings) |
| `cast`, `plots`, `pov`, `loc` | A scene's characters, plots, point-of-view character and location, as ids |
| `aliases`, `photo` | A character's other names and the id of their photo in `assets/` |
| `trashed` | Present when the item is in the Trash, holding the time it was deleted |
| `fmt2`, `fmt3` | Mark text written in the current formatting style |
| `status` | A scene's status, as an id from the project's list (see Books, acts and project settings) |
| `target` | A word target for a scene or chapter |
| `comments` | Comments on a scene or a research document: quote (`q`), text, date, and whether resolved. `before` and `after` hold up to 40 letters on either side of the quote, without spaces, and `at` the number of letters ahead of it, so a comment stays on its own words when they come up more than once. Comments without them, made in older versions, are on the first place the quote appears. Never exported |
| `revisit` | Scenes and chapters: flags to come back to (see Revisit flags below). Never exported |
| `povOwn` | `true` when a scene chose its own point of view instead of following its chapter |
| `povCast` | The character in `cast` who was linked only by being the scene's point of view. The link goes when the point of view changes |
| `cat` | The category a character, plot, location, world note or fact is filed under |
| `parent` | For locations, plots and world notes, the record it sits inside (a sub-plot's parent plot, for example) |
| `aliases` | Other names a character or world note goes by |
| `firstAlias` | The alias Skaldry gave a character from its first name, so a new name can replace it. Empty until there is one, and gone once the alias is removed by hand |
| `color` | A plot's color, as a hex code |
| `fields` | Values of custom fields, keyed by field id |
| `book`, `act` | For chapters, the book (in a series) and act they belong to |
| `cat`, `folder` | A Codex entry's category, and the folder within that category |
| `lines` | The timelines an event sits on, as timeline ids. An event without it is on the first timeline |
| `start`, `end` | An event's first and last day, as a day number on the project's calendar |
| `startTime`, `endTime` | An event's optional time of day, as 24-hour `HH:MM` text. Same-day events sort by it |
| `rich` | `1` when an event's notes are saved in the same Markdown-style form as other records, with `[[Name]]` links. Older events without it have plain-text notes, shown as typed and converted the first time they are edited |

## Text formatting

| You see | Stored as |
| --- | --- |
| *italic* | `*italic*` |
| **bold** | `**bold**` |
| ***both*** | `***both***` |
| Underline | `++underline++` |
| Strikethrough | `~~strikethrough~~` |
| Centered, right or justified paragraph | `<p align="center">…</p>` around the line |
| Bulleted or numbered list | `- item` or `1. item` lines |
| A literal `*`, `++`, `~~`, or a line that starts like a heading, list or alignment | Escaped with a backslash, such as `\*` or `\- not a list` |
| A heading | `## Heading` on its own line |
| An indent made with Tab | A tab character, usually at the start of the line. Some other Markdown apps show such a line as code |
| A link to an entry | `[[Name]]` |
| An image | `![](asset:<id>)` on its own line |

## Where files go

| Item | Location |
| --- | --- |
| Chapter | `manuscript/NN Name/_chapter.md`, where `NN` is its position |
| Scene | `manuscript/NN Chapter/NN Name.md`, numbered within its chapter |
| Character, plot, location, note, fact, event | `characters/`, `plots/`, `locations/`, `notes/`, `facts/`, `timeline/` |
| Free write page | `freewrite/Free write.md` |
| Story concept | `concept/Story concept.md` |
| Pages before and after the story | `book-pages/<name>.md`, once a page has been changed |
| Tasks | `tasks/<title>.md` |
| Idea boards | `idea-boards/<name>.md` |
| Notes on idea boards | `ideas/<title>.md` |
| Deleted item | `trash/` until restored or deleted for good |
| Image | `assets/<id>.<ext>` |
| Versions | `.skaldry/versions/<id>/<time>.md`, the 30 most recent for each scene or record |
| Settings, templates, calendar, export options | `skaldry.json` |

When you rename or reorder something, Skaldry moves and renumbers the affected files. Two items with the same name in one folder get a short id added to the second file name.

## Editing outside Skaldry

Edit files in another program only while Skaldry is closed, or Skaldry may overwrite the change. A Markdown file you add to `characters/`, `plots/`, `locations/`, `notes/`, `facts/`, `ideas/` or `idea-boards/` without a header block is picked up as a new entry the next time Skaldry opens the project, named after the file.

## Books, acts and project settings

Books and acts are records of their own, saved in `books/` and `acts/`. Project settings (whether acts and series are on, the book on screen, and custom field definitions) are saved in `skaldry.json`. Chapters record their book and act in their header, so switching acts or series off and on again never loses an assignment.

The Accomplishments checklist is there too, as `accomplishments`: a list of `{id, name}` in the order shown. Without it, scenes show the four items Skaldry starts with, whose ids are `plot`, `world`, `relationships` and `characters`. Renaming an item changes only this list. Removing one leaves its id on the scenes that had it ticked, where it is ignored.

Scene statuses are there as `statuses`, a list of the same kind, in the order a scene moves through them. New scenes get the first one. Without it, the list is the one Skaldry starts with: `incomplete` (Not started), `draft` (In draft), `drafted` (Draft completed), `revised` (In revision) and `final`. Older versions had only `draft`, `revised` and `final`, and scenes saved with those keep them. A scene whose id is not on the list has no status on screen. Chapters and manuscripts have no status of their own; setting one sets their scenes.

The manuscript's version number is `version` in the project settings, or on each book's record in a series. It is text, so `2.1` works, and it is absent until one is typed.

What you choose to ignore in Polish is there as `polishIgnored`, a list that is absent until something is ignored. An item with `all` (a word, a phrase, or `verb` and a verb) is ignored everywhere, and one with `sid` and `key` is a single place in that scene. `kind` is the tab it belongs to and `name` is how the list shows it. The scenes themselves are never marked or changed. Speed and voice for Read aloud are settings of the computer, like the theme.

Words the spell check leaves alone are there as `spelling`, absent until something is ignored. `words` are ignored all through the project. `once` lists single places, each with the record or comment it is `in`, the `word`, and up to two words `before` and `after` it. The text is never marked. Words added to the dictionary belong to the computer: they are in Skaldry's own settings under the key `skaldry-dictionary`, and don't travel with a project.

## Research, keywords, footnotes and statistics

Research items are records in `research/`. A document is one with no file and no address: only a name and its text. A file you add is copied into `assets/` and the record keeps its `asset`, `mime` and `fileName`; a web link keeps its `url`. Any record may have `tags` (its keywords) and `footnotes` (each footnote's wording by id, matching `[^id]` markers in the text).

`skaldry.json` also keeps keyword colors (`keywords`), saved searches (`collections`), export presets (`exportPresets`) and daily word totals (`history`, by date), which writing statistics compares day to day. The first time a project is counted, the day before holds its total at that moment, so writing already in the book is not counted as written that day. Session figures are never saved.

Categories and the folders inside them are also saved in `skaldry.json` (`categories` and `folders`), so they stay while empty. Deleting a category takes it and its folders out of these lists and clears `cat` and `folder` on its entries, or sets them to the place you move the entries to. Entries already in the Trash lose both. The category's template stays in `templates`. Deleting a folder takes it out of `folders` and clears or changes `folder` (and `cat`, if you move the entries to another category). If you send the entries to the Trash instead, each one gets `trashed` like any other deleted entry, along with those nested inside it. No entry is removed from disk.

The list of timelines is saved with the calendar settings in `skaldry.json` (`timeline.lines`, each with an `id`, a `name` and `hidden` when it is switched off). A project with no list has one timeline, Main. Deleting a timeline removes it from its events and never deletes an event; an event left on no timeline moves to the first one.

The mind map's layout is in `skaldry.json` too, as `mapPlaces`: each entry's id with its place, `[x, y]`. It is written only when an entry is moved with Edit layout, and holds every entry's place from then on. Without it the map arranges itself, which is also what Reset goes back to. An entry with no place, such as a new one, is fitted in around the others. Entries in the Trash keep their place, and ones deleted for good leave the list the next time the layout changes. A place that isn't two numbers is ignored. Entries saved on top of each other are drawn side by side, and the file keeps their places until the layout is changed again.

## Templates for new projects

A project's own templates are in its `skaldry.json` (`templates`), keyed by type, or by type and category such as `char:Antagonists`. The ones chosen with Use in new projects are copied out of the project into Skaldry's settings on that computer, under the key `skaldry-templates`, beside your themes and preferences. They are not in any project folder, so they don't travel with one. A new project copies them into its own `skaldry.json` when it is made, along with any category they need, and is not linked to them afterward. Skaldry never reads them when it opens an existing project. If they are missing or can't be read, new projects start from the built-in templates.

## Story concept

The story concept page is one record of type `concept` with the id `concept`, saved as `concept/Story concept.md` the first time it changes. Its headings (Premise, Themes, The pitch) are part of the text, so a project whose page was never touched has no file. It keeps versions like an entry does. Versions of Skaldry before this page was added ignore the folder and leave it as it is.

## Front and back matter

A page such as the dedication is a record of type `bookpage` in `book-pages/`, and `kind` says which page it is. The nine every book starts with have fixed ids: `page-half`, `page-title`, `page-copyright`, `page-dedication`, `page-epigraph`, `page-contents`, `page-ack`, `page-about` and `page-alsoby`. A page has no file until it is changed. Its words are the text body, and `source` is the line under an epigraph. These fields are there only when they differ from the usual ones for that kind of page: `heading` (empty for none), `at` (`top`, `third`, `middle` or `foot`), `align` (`justify`, `left`, `center` or `right`), `look` (`regular`, `italic` or `small`) and `recto` (true to start on a right-hand page). `own` on the copyright page means the author's wording is used in place of the standard one.

Which pages are exported is in `skaldry.json`, in the export options (`build`), as `pages`: the lists `front` and `back`, in order, each page as `{id, print, ebook}`. The book details are there too: `title`, `subtitle`, `author`, `series`, `seriesNumber`, `publisher`, `holder`, `year`, `edition`, `isbnPrint`, `isbnEbook` and `credits`. Half title, title and contents pages are made from these and from the chapters at export, and are never saved as text.

The look of the book is in `build` as well. Ornaments the author adds are copied into `assets/` as PNG files, black on a clear background, and `ornaments` lists them as `{asset, name, w, h}`, with the size in pixels. `sceneBreak` and `titleOrnament` hold the name of an ornament that comes with Skaldry, or `own:` and the id of an added one. Taking one off the list leaves its file in `assets/`.

Before this screen was added, the text of these pages was kept in the export options as `rights`, `dedication`, `epigraph`, `epiAttr`, `ack`, `about` and `alsoBy`. Skaldry still reads a page from there until it is first changed, and never removes the old fields. After that the page's own file is the one that counts, so an older version of Skaldry keeps showing the earlier text.

## Free write

The free write page is one record of type `freewrite`, saved as `freewrite/Free write.md` the first time you type on it. Its `moved` list notes each passage made into a scene: the scene's `sid`, the time `t`, a short readable `q`, and the passage's first and last 60 characters with spaces removed (`a` and `z`) plus its length `n`, which is how the shading finds the passage again. Making a scene only copies text; nothing on the page is removed. Removing a note never touches the scene. The page keeps text versions the same way a scene does.

## Revisit flags

A scene or chapter can hold a `revisit` list. Each flag has an `id`, the time `t`, an optional `note`, and `done` (true once resolved; resolved flags are kept). A flag on a passage also keeps a short readable `q` and the passage's first and last 30 characters with spaces removed (`a` and `z`) plus its length `n`, the same way Free write finds moved text. A flag with an empty `a` covers the whole scene or chapter. Flagging never changes the text. If the start or end of a flagged passage is rewritten, the shading can no longer find it, but the flag stays listed under Revisit. Older projects have no `revisit` field and open unchanged.

## Tasks

Each task is a record of type `task`, saved in `tasks/` and named after its title. Its notes are the text body, so @ links are kept as `[[Name]]` like everywhere else. Fields: `col` (the id of its column), `order` (its place in the column), `pri` (`high`, `low`, or empty for Normal), `due` (a date as `YYYY-MM-DD`, or empty). A task made from a revisit flag also keeps `src` (the scene or chapter id) and, for a passage, `flag` (the flag id). The columns are saved in `skaldry.json` under the project settings as `taskCols`, a list of `{id, name}`; without it the board uses To do, In progress and Done. A task whose column no longer exists shows in the first column. Deleting a column moves its tasks to another column first. Tasks go to the Trash like other records and keep whole-record versions.

## Idea boards

Each board is a record of type `ideaboard`, saved in `idea-boards/` and named after the board. It holds the board's `name` and its place in the list (`order`), and none of its notes. A note says which board it is on with `board`, the board's id.

The first board has the fixed id `ideaboard-first`, and a note with no `board` belongs to it. A project made when there was a single idea board gets that one file the next time it opens, and none of its files in `ideas/` are rewritten. If a note names a board that no longer exists, it shows on the first board in the list.

Deleting a board moves its own file to `trash/`. Its notes stay in `ideas/` unchanged and are hidden until the board is restored. Deleting the board for good also deletes the notes that were on it, except any that were already in the Trash by themselves. The scenes and entries that had cards on it are not touched. A version of a board holds its name; each note has versions of its own.

Everything on a board is a record of type `idea`, saved in `ideas/` and named after its title. A note's words are the text body, in plain text with `[[Name]]` for an @ link. `name` is always plain words; when the title has links in it, `title` holds the same words with the links and is used as long as the two agree. Fields: `x`, `y` and `w` (its place and width; pictures and titled areas have a height, `h`, too), `color` (a hex code, or absent), and `kind`, which is `picture`, `area` or absent for a note. A picture's `asset` names its file in `assets/`. A note sent from a scene keeps the scene's id as `src`.

`ref` makes a card for another record: the id of a scene, chapter, Codex entry, event or task. The card shows that record's name and holds no copy of it, though its file is named after the record at the time it was added. A note that was turned into a record gets a `ref` and keeps its own words, so undoing the change brings them back. Deleting a card never touches the record.

Lines are kept in `joins` on the note they start from. Each has an `id`, `to` (the note at the other end), `a` and `b` (the sides they are fastened to: `t`, `r`, `b` or `l`), and optionally `style` (`dashed` or `dotted`), `arrow` (`end`, `start` or `both`), `color` and `label`. A line whose other end is gone or in the Trash isn't drawn.

Names for the colors are in `skaldry.json` as `ideaColors`, keyed by hex code. It is absent until one is named. Notes and pictures go to the Trash and keep versions like other records; moving a note or drawing a line makes no new version, and restoring an old version leaves the note's place and lines as they are. A Markdown file put in `ideas/` by hand shows up as a note in the first free spot, and the file is left alone until you change it.

## Version history

A scene's version holds its text. Every other record (chapters, characters, plots, locations, world notes, facts, events, books, acts and research) keeps the whole record: the header line `rec` holds all of its fields as JSON, `full: 1` marks it, and the body holds its text. Skaldry keeps the state from before you start editing a record, then one every five minutes while you edit, and always one before a large cut or a restore. Restoring brings back the name, details, fields and text, and leaves the record's place as it is now (its order, parent, book, act, category and folder, a research document's comments, a chapter's point of view, an event's timelines, and a note's position and lines on the idea board). Links to records deleted for good are left out.
