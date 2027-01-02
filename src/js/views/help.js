// Help: a list of features and step-by-step walkthroughs.
'use strict';

const HELP_FEATURES = [
  [
    'Writing',
    [
      'Write one scene at a time. Chapters gather scenes, and opening a chapter shows all of its scenes as one page you can keep writing in. Settings > Writing > Scenes on chapter pages picks what marks each scene there: a divider and its name, either one, or neither. If you chose an ornament for the book, the divider is that ornament. At the top or bottom edge of a scene, the Up and Down arrows move into the scene next to it.',
      'Press Ctrl+N (or choose File > New) for a new scene in the current chapter, or Ctrl+Shift+N for a new chapter. On a Codex screen, the Timeline or Tasks, Ctrl+N makes a new entry, event or task instead, and the File menu names what it will make. On the mind map it opens the New entry menu, and on an idea board it adds a note.',
      'Skaldry checks the spelling of scenes, chapters, Free write, entries, notes and comments, and underlines in red what it doesn\u2019t know. Right-click an underlined word for suggestions, or choose Ignore for that one place, Ignore all for the whole project, or Add to dictionary for every project on this computer. None of it changes your text, and the message that follows has Undo. Edit > Dictionary lists the words you have added or ignored, so you can take one out. The check knows English, with American spelling unless your computer is set to another kind. Settings > Writing > Spell check switches to your computer\u2019s own check, which has other languages but not these three choices, or turns it off. Titles, summaries and other small boxes always use your computer\u2019s check.',
      'Click any title to rename it. Long titles wrap onto more lines so you can read the whole name, and Enter leaves the field. Anything new opens with its name selected, so you can type the real name straight away.',
      'To give a chapter a subtitle, open the chapter and choose Add subtitle in its \u22ef menu. It shows in italics under the title, there, in Page view and in every export of the book. Click it to change it, or clear it to take it away. Search finds it too.',
      'Format with bold, italic, underline, strikethrough, headings, alignment and lists from the Format menu, or from the small toolbar that appears when you select text. View > Formatting toolbar keeps a full toolbar above the page.',
      'Heading 1 is the large heading and Heading 2 a smaller one for subtitles. Select text and choose H1, H2 or Body from the small toolbar, or right-click it for Heading 1, Heading 2 and Body text. Enter in a heading goes on in body text.',
      'Markdown works as you type. At the start of a line, # and a space makes Heading 1, ## Heading 2, - a bulleted list and 1. a numbered list. Around words, *asterisks* give italic, **two** give bold and ~~tildes~~ strike them out. Ctrl+Z straight after gives you back the characters you typed. Text you paste in stays as it is.',
      'Tab indents the paragraph you are in, wherever you write longer text: scenes, chapters, Free write, entries, research, notes, and front and back matter. With the cursor further along a line, it moves the words after it along instead. Select text first and every paragraph in the selection is indented; Tab never replaces the words. Shift+Tab takes the indent off again. The paragraph with the large first letter stays at the margin unless you turn off View > Drop caps. When it is only one line long, the next paragraph starts beside the letter, and Tab sets it in no further. Page view and exports leave these indents out and set their own. In titles, fields and comments, Tab still goes to the next box. To leave the text without the mouse, press F6 for the next button or box, or Shift+F6 for the one before.',
      'Give each scene a status in the side panel. The list starts as Not started, In draft, Draft completed, In revision and Final, and new scenes begin with the first one. Edit statuses\u2026 under it adds, renames, reorders and removes them for the whole project. If scenes use a status you remove, you can give them another at the same time. The circle beside a scene\u2019s name fills as the scene moves down your list.',
      'Status in a chapter\u2019s side panel sets every scene in the chapter at once. To set the whole manuscript, click the button under Manuscript at the top of the Write list, or choose File > Manuscript version and status. Unassigned scenes are left out, and Undo in the message that follows puts every scene back as it was. A chapter or manuscript whose scenes differ shows Mixed.',
      'The same window holds the manuscript\u2019s version number. Type whatever you use, such as 2 or 2.1, and it shows under Manuscript in the Write list. In a series, each book has its own. Exports leave it out.',
      'Set a word target for a scene or chapter from its \u22ef menu.',
      'Set a point of view on a chapter and every scene in it follows, unless you have picked a different point of view for that scene.',
      'A scene does not have to be in a chapter. Right-click it (or use the \u22ef menu on a Board card) and choose Unassign scene, press Ctrl+Shift+U (Edit > Unassign scene), pick Unassigned in its side panel, or drag it onto Unassigned at the foot of the Write list. It stays in your project under Unassigned in Write, the Board and the Outline, but export and the book\u2019s word count leave it out until it is back in a chapter.',
      'To put a scene in a chapter, right-click it and choose Add to chapter. Search for the chapter by name, or narrow the list by point of view or plot, then click it or press Enter. The scene goes to the end of that chapter.',
      'Select text in a scene, a chapter page or a research document and right-click to add a comment, or press Ctrl+Shift+M. It opens right beside the words, even with the side panel closed. Point at a commented passage to read its comment, and click it to change, resolve or delete it there; Ctrl+Shift+M does the same with the cursor in the passage. Every comment on a scene is also listed near the top of the side panel, under Scene. A comment stays on the words you picked while you edit around them, even when the same words come up elsewhere. With nothing selected, Ctrl+Shift+M adds a comment on the whole scene. Type @ in a comment to link to an entry. Comments are plain text, without bold or italic, and stay out of every export.',
      'Flag anything you want to come back to. Select text and press Ctrl+Shift+R (or right-click and choose Flag for revisit), or flag a whole scene or chapter from its \u22ef menu. Flagged text is shaded blue; click it to add a note, then choose Done or press Ctrl+Enter (Cancel takes back a flag you just made). Right-click it to resolve it. Revisit, at the right of the tabs above the page, lists every flag in book order, folded under its scene (it can resolve a flag or make it a task), and a small flag marks flagged scenes and chapters in the Write sidebar. Flags never change your text and stay out of every export.',
      'Free write, under Manuscript in the rail and the tab beside Write above the page, is one long page for writing without a scene or chapter. To turn part of it into a scene, select the text and right-click (or press Ctrl+Shift+S), or mark where the scene starts and ends by right-clicking or with Ctrl+Shift+B and Ctrl+Shift+E. Pick a chapter (or make a new one) and where the scene goes. The text is copied, and stays on the page shaded red with a note saying where it went.',
      'Type @ while writing to link to a character, plot, location, note or fact. Move through the list with the arrow keys and press Enter or Tab to pick the shaded name, or click one. To link a name you have already written, type @ right in front of it. A full name links straight away, just as you wrote it; for a first name or an alias, the list offers the entry and puts its full name in place of those words. Ctrl+Z takes a link out again and leaves what you typed. Rename the entry later and every @ mention of it updates in your scenes, entries and comments. Skaldry saves a version of each scene before changing it. In a title or another one-line box, @ suggests names too and types the one you pick as plain text.',
      'Purpose, under Synopsis in a scene\u2019s side panel, is for what you want the scene to do. It also shows on the Board and in the Outline, and Search finds it. Exports leave it out unless you tick it.',
      'Accomplishments, under Purpose in the same panel, is a checklist of what the scene does for the book: advances the plot, explores the world, develops relationships, builds the characters. Tick as many as fit. Edit list\u2026 under it adds, renames, reorders and removes items for every scene in the project. Exports leave the checklist out.',
      'Keep a record open beside the scene you are writing in the reference panel (View > Reference panel, Ctrl+Shift+D, or the book button above the page in Write and Free write), or open it in a window of its own (see Look and layout).',
      'View > Focus mode (F11) hides everything except your writing. Press Esc to come back.',
      'Add pictures to character, plot, location, note and fact pages with Edit > Insert image. Scenes and chapters stay text only.'
    ]
  ],
  [
    'Story concept',
    [
      'Story concept, first under Memory in the rail, is one page for what your book is about. Each project has one. It opens with headings for the premise, the themes and the pitch, and you can rename them, delete them or add your own.',
      'It works like a Codex page: format the text, type @ to link to an entry, and add pictures with Edit > Insert image. An entry named on it lists Story concept under its Mentions.',
      'Click Open beside a scene to keep it next to your writing. The book button above the page in Write and Free write offers it too, first in the list.',
      'Search finds it, and Edit > Version history has its earlier versions. It is left out of exports and the book\u2019s word count.'
    ]
  ],
  [
    'The Board',
    [
      'The Board shows scenes as cards in columns by chapter, plot, character or location. Choose which from Group on the toolbar.',
      'Drag a card to another column to move the scene there. Drop it above or below another card to change where the scene sits in the book. Hold Ctrl or Alt as you drop to add the scene to a second plot or character and keep the first.',
      'The No plot, No characters and None columns appear only when a scene belongs in them. Grouped by chapter, the last column is Unassigned: drag a card there to take the scene out of its chapter, or drag it from there into a chapter. Double-click a card to open its scene.',
      'A card shows the scene\u2019s title, its summary and purpose once you have written them, and its status. To write a missing summary or purpose, open the card\u2019s \u22ef menu and choose Add summary or Add purpose. A new scene opens with its summary ready to fill in.',
      'The \u22ef menus on cards and columns show when you point at a card or a column, or reach them with Tab.',
      'Add a scene with New scene at the bottom of a column. To delete a column, point at it and open the \u22ef in its corner; its scenes stay on the Board.',
      'Plots can have sub-plots, and each sub-plot gets its own column.',
      'The band across the top of a card shows its plots by color, split evenly when there are several. Point at a color to see the plot\u2019s name, and click it to open the plot.',
      'The legend above the columns names each color and counts its scenes, and the bar beside it shows how the plots compare, so you can see when one is running thin. A scene in two plots counts for both. Filters change the counts to match the cards on screen. When there are too many plots for one line, a button at the end lists them all. Click a name, or its part of the bar, to open that plot.',
      'Each plot has a color, shown on the Board, in the Outline and in the plot grid. New plots take one that isn\u2019t in use yet. Change it on the plot\u2019s page, where Custom color lets you pick any color you like.',
      'The Plot grid layout shows plots as rows and scenes as columns. Click a cell to add or remove a plot from a scene.',
      'Filter the Board by characters, plots and locations to see who is doing what, and where.'
    ]
  ],
  [
    'Outline and Timeline',
    [
      'The Outline shows chapters and scenes as a table or a tree. The table opens with each scene\u2019s status, summary, point of view, plots and location. Columns turns any of them off, and adds characters, story time, accomplishments and your own fields. A scene\u2019s purpose sits under its summary. Both show their first two lines; rest the pointer on one to read the rest. In the tree, a panel beside it edits whatever you select.',
      'Group sorts the table under headings by chapter, point of view, status, location or plot. The rows leave out what their heading says. Grouped by plot, a scene sits under its first plot and Other plots lists the rest. Grouped by status, the headings follow the order of your list.',
      'Drag the line at the right of a heading in the Outline table to make the column wider or narrower. Double-click the line to fit the column to its longest entry, or press Shift with the left or right arrow while the heading is selected. Skaldry remembers the widths on this computer. Columns > Reset column widths goes back to the original layout.',
      'Drag scenes and chapters in the Outline tree or the Write sidebar to reorder them. The Outline table allows the same while it is unsorted. Scenes are renumbered after every move.',
      'The Timeline places events on your story\u2019s own calendar and links them to scenes. Under Calendar in its View menu, choose Change calendar to count days, use real dates or set up an invented calendar. Changes to an open event show on the Timeline as you make them.',
      'Add more timelines from the View menu for parallel or overlapping stories, and put an event on as many as you need. Manage timelines adds, renames, reorders and deletes them; deleting a timeline keeps its events.',
      'The diamond beside an event is filled once the event is in a scene, and takes the colors of that scene\u2019s plots, along with any plot ticked on the event itself: one color, or up to four pieces, with a number after the name if there are more. It stays plain if the scene has no plot. A hollow diamond isn\u2019t in a scene yet; its outline takes the color of any plot ticked on the event. Point at an event to see its plots by name, or at the number to see just the ones the diamond leaves out.',
      'The line under an event runs from its start to its end, so you can compare how long events are and see which ones overlap. It goes by the times of day when they are set. Without them it covers whole days, and an event of a single day with only a start time gets the shortest line. When you are zoomed out, very short events all have that shortest line; zoom in to tell them apart.',
      'Give an event a time of day to put several events on one day in order. Events without a time come first, like all-day entries.',
      'Event notes take bold, italics and @ links, the same as a Codex page.',
      'The Timeline opens with a lane for each character, once an event has one. Under Lanes in the View menu, choose Plots for a lane for each plot, or Timelines for a lane for each of your timelines. Manuscript order, in the same menu, lists events by where the book reaches them. Filter shows one character, plot or location at a time.',
      'Zoom opens at Fit, which shows the whole story across the window. To zoom in where you are pointing, hold Ctrl and turn the mouse wheel, or pinch on a trackpad; the Zoom menu has set sizes. In a longer story it also has Hours, which goes to the open event, or the nearest one, and shows the hours of the day along the top. Skaldry keeps the zoom you leave it at.',
      'Zoomed in, move along the Timeline with the scrollbar under it, Shift and the mouse wheel, or two fingers on a trackpad. The name of a long event stays in view while the event runs past the left edge.'
    ]
  ],
  [
    'Tasks',
    [
      'Tasks, with the Planning views in the rail, is a to-do list for the work around the writing, such as research or a redraft. Show it as a board or a table.',
      'Columns start as To do, In progress and Done. Rename, move or delete one from its \u22ef menu, or click Add column. Deleting a column moves its tasks to another column first; no task is deleted.',
      'Drag a card anywhere in a column, the empty space below the cards too, to reorder it or move it to another column; a line shows where it will land. Without the mouse, right-click a card for Move up, Move down and Move to, or press Ctrl+\u2191 and Ctrl+\u2193 to move it in its column and Ctrl+\u2190 and Ctrl+\u2192 to move it to the next column. In the table, change Status instead.',
      'Click a task to open it. Set a priority and a due date, and write notes with @ links to entries. An entry\u2019s page lists the tasks that link to it.',
      'A revisit flag can become a task with Make task, and the task keeps a link back to the passage.'
    ]
  ],
  [
    'Idea boards',
    [
      'An idea board is a blank page for ideas you haven\u2019t placed yet. Idea boards, last under Planning in the rail, lists the ones you have. Click New idea board at the top of the list to start another, and click the name above a board to change it. Drag boards in the list to reorder them.',
      'Double-click anywhere and type. The first line is the title and Enter goes on to the text under it. Drag a note wherever you want it, and drag its corner to make it wider.',
      'To connect two notes, click one and drag from a dot on its edge to the other. The line snaps on and follows both notes when they move. Let go over an empty spot instead and a new note starts there, already connected. Ctrl+Enter makes a connected note from the keyboard.',
      'Click a line to make it solid, dashed or dotted, add arrows, color it or write a label on it. Drag either end to connect it to a different note. The lines are for you to look at: they change nothing in your records.',
      'Give notes and lines one of six colors, or none. The colors mean whatever you decide. Open Colors above the board to name the ones you use, and the names show in a corner of the board.',
      'Type @ in a note to link to an entry, the same as in a scene. Click a note to select it, then click the name to open that entry, or right-click the note and choose it there. The link follows the entry when you rename it, and the note is listed under Mentions on the entry\u2019s page.',
      'Turn into, over a selected note, makes it a scene, a chapter, a Codex entry, an event or a task. The note stays on the board as a card for the new record. For a scene, a window asks which chapter it goes in. It is added at the end of that chapter, or you can leave it under Unassigned. Your note becomes the summary of the scene, so it adds nothing to the word count, and a chapter gets a summary too. Everything else gets the note as its text.',
      'Add, above the board, brings in more: a card for a scene, entry, event or task you already have, a titled area to keep notes together, or a picture. You can also drop a picture on the board, or paste one or some text (on Linux, copied pictures can\u2019t be pasted, so use Add). A card always shows the record\u2019s current name. Moving an area moves everything in it.',
      'The panel on the right lists every scene, chapter, Codex entry, event and task. Drag one onto the board, or tick several and add them together; dragging a ticked one brings the rest. To go by keyboard, type part of a name and press Enter to add the first match. A \u2713 marks what the board already has, and clicking it goes to its card. Ctrl+] hides the panel.',
      'From any other screen, right-click a scene or an entry and choose Add to idea board. With more than one board, a short menu asks which.',
      'Right-click a note and choose Move to another board to send it there, with the lines between the notes you move.',
      'In a scene or in Free write, select some text and right-click, or press Ctrl+Shift+P, to send it to an idea board. The text is copied and your page stays as it was. Right-click the note to go back to its scene.',
      'Drag a box around notes, or Shift+click them, to move, color or delete several at once. Ctrl+Z takes back any change to the board and Ctrl+Y puts it back.',
      'Move around with the wheel or two fingers on a trackpad, or hold Space and drag. Zoom with a pinch, Ctrl and the wheel, or the buttons in the corner. Fit shows the whole board.',
      'Deleted notes go to the Trash with their lines, and restoring one puts it back where it was. Taking a card off the board leaves its record alone. Notes show up in Search, and Find looks through the whole board.',
      'Deleting a board from its right-click menu sends it to the Trash with its notes, and restoring it brings all of them back. Entries that had cards on it are not affected. Version history on a board keeps its earlier names. Each note keeps its own history.'
    ]
  ],
  [
    'The Codex',
    [
      'The Codex holds your characters, plots, locations, World Notes, knowledge and research. Each entry has its own page and document, and the Memory views in the rail open them, with each type’s entries listed beside the rail.',
      'Each of these screens opens on the entry you had open there last, even after you close Skaldry. The first time, it opens the first entry in the list, and when you delete the open entry, the next one takes its place. This is remembered on this computer, separately for each project, and never in the project\u2019s files.',
      'Details holds an entry\u2019s category, folder, keywords and custom fields. It sits beside the page, or under the writing in a narrow window and on research files and links. On characters, plots, locations and World Notes, Appears in shows a bar for every scene in reading order. For characters and World Notes a taller bar means more mentions, and for plots and locations a longer scene. A faint dash is a scene without the entry. Point at a bar to read the scene\u2019s name, or click it to go there.',
      'Make a new entry with the + button at the top of each sidebar, or press Ctrl+N. A list with nothing in it has the button on the page instead. The same row has buttons for New category and for sorting. Research has three buttons, always above the list: New document for a blank page, Add files and Add a web link. Ctrl+N there makes a document.',
      'File any entry into a category, add folders inside a category, and drag an entry onto a category or folder to move it there. Drag a category or folder heading to change its order. Folders stay inside their own category. To rename a category, click the \u22ef on its heading, right-click it, double-click it or press F2. Its entries, folders and template go with the new name. Folders rename the same way.',
      'To delete a category, choose Delete category from the same \u22ef or right-click menu. Settings > Organize can rename and delete categories too. If it has entries, choose what happens to them: keep them without a category, move them to another category or folder, or move them to the Trash. Entries nested inside them go along, and the category\u2019s own folders are deleted. Undo on the message puts everything back. If the category had its own template, a new category with the same name uses it again.',
      'To delete a folder, choose Delete folder from its \u22ef or right-click menu. It asks the same question, and you can also keep the entries in the category without a folder.',
      'Locations, plots and World Notes nest: drag one onto the middle of another of the same kind to put it inside, or onto empty space in the list to bring it back to the top. Collapse any entry with children using its arrow.',
      'Drag an entry onto the top or bottom edge of another to place it above or below. The sort button sorts by name, date created or date edited; your own drag order stays saved until you choose Clear sort order.',
      'Give a character a photo by clicking the picture at the top of the page, or by dropping an image on it. Add aliases under the name, and Skaldry counts them as mentions too. Press Enter after each one, or type several with commas between them.',
      'A new character gets its first name as an alias once you have typed the name. Articles and titles such as The, Sir or Capt. are passed over, and a first name that another entry already goes by is left out. The alias follows when you rename the character. Click its \u00d7 to remove it, and it stays away.',
      'Mentions, under each entry\u2019s page and each event\u2019s notes, shows how it ties in with everything else. Mentioned by lists the entries, events and idea board notes whose text names it, Mentions lists the ones it names, and Scenes lists the scenes it appears in. Each row shows the first sentence with the name in it. Click a name to open that entry or scene. A link to a name no entry has comes with a Create button.',
      'You don\u2019t need an @ to be counted: a name or alias counts by itself. It has to be the whole name or a whole alias, so add nicknames as aliases. Characters and World Notes can have aliases. When one name sits inside a longer one, such as Bell inside Bell Harbor, only the longer one counts. For characters and locations, capitals have to match unless you choose Ignore capitalization under Settings > Story > Name matching. Names that are also everyday words can be counted too often.',
      'A scene is also listed under Mentions when it is linked to the entry, set there or told from that point of view, even if its text never names it. A line marks where the entry is absent for several scenes or chapters in a row, and Gaps sets how many or turns the lines off. A chapter counts only when the entry is in none of its scenes. Scenes with nothing in them yet don\u2019t count as absences. Unassigned scenes come last and never count toward a gap.',
      'Mind map, last under Memory in the rail, draws your whole Codex at once. Open in Mind Map, on every entry and event, goes there with that one selected. Every entry and event is a circle with its type\u2019s icon and color, and plots use the color you gave them. A solid line means one entry names the other, by name, alias or link. A dashed line means one is inside the other, such as a sub-plot. The more lines an entry has, the larger its circle. Entries with no lines sit in rows at the bottom.',
      'The map opens with everything in view. On a trackpad, pinch to zoom and scroll with two fingers to move around. With a mouse, the wheel scrolls, Shift and the wheel go sideways, and Ctrl and the wheel zoom. You can also use the + and \u2212 buttons and drag the map. Fit shows it all again. Every name is always there and none cover each other. They shrink with the map as you zoom out, so on a large one, zoom in to read them or point at a circle to see its name larger.',
      'The map arranges itself. To arrange it your way, click Edit layout and drag the entries, or move the selected one with Shift and the arrow keys. An entry dropped on top of another settles in the nearest clear spot. The layout is saved with your project as you go, and Ctrl+Z takes back a move. Click Done when you are finished, so nothing moves by accident. From then on every entry keeps its place, and new ones are fitted in around them. Reset, beside Done, puts everything back where the map would place it. Moving entries never changes the entries themselves.',
      'Click an entry on the map to see what it is connected to, with the sentences that do it. Click a name in that panel to go on to the next entry. Double-click a circle, or choose Details in the panel, to edit the entry without leaving the map: its name, text, category, keywords and custom fields. The lines catch up a moment after you stop typing. Open page has everything else. To add something, click New entry above the map and choose what it is. Show only its connections, under the name in the panel, leaves out everything else. The button then becomes Back to full map, which returns to the view you had. Show chooses the types on the map, and Deselect all in it clears them so you can tick only the ones you want. Lines can also connect entries that appear in the same scenes, with dotted lines. There, a plot or location counts only its own scenes and not those of the ones inside it.',
      'Character, plot and World Note pages chart where each one appears across your scenes. Click a bar to open that scene.',
      'Knowledge tracks what each character knows as of any scene.',
      'Edit > Templates sets the headings each new character, location, plot, World Note, fact or research item starts with. World Note categories can have headings of their own.',
      'Each project has its own templates. To start future projects with one of yours, open it in Edit > Templates and click Use in new projects. Skaldry keeps a copy on this computer, so later edits stay in this project until you click the button again. A category\u2019s template brings its category along, and pictures are left out. Used in new projects, at the foot of the page, lists the ones you have chosen and can remove them. Projects you already have keep their own templates.',
      'Research keeps your own documents, PDFs, images, audio, video and web links with your book. New document opens a blank page to name and write on, with nothing to upload first. Files and links have a page for notes too. A document also takes comments: they are listed under its details, which stay in view as you scroll. Open beside a scene shows any of them in the reference panel while you write.',
      'Tag scenes and entries with colored keywords, and save any search as a collection.'
    ]
  ],
  [
    'Search and tools',
    [
      'Find text on the open page with Ctrl+F. On the Board, Outline, Timeline, Tasks, Revisit, an idea board and the mind map it looks through everything on the screen, and in Help it opens the walkthrough a match is in. F3 and Shift+F3 step through the matches. To search the whole project, press Ctrl+K, and press Tab there to change what kinds of entries you search.',
      'Ctrl+H opens find and replace across every scene. Skaldry saves a version of each scene before replacing anything in it.',
      'Press F10 to use the menus with the arrow keys. On Windows and Linux you can also tap Alt to go to the menu bar, then press an underlined letter or the down arrow, or hold Alt and press the letter to open that menu at once. Esc or a second tap of Alt leaves the menu and puts the cursor back where you were writing. Closing Find puts it right after the match.',
      'The command palette, View > Command palette or Ctrl+Shift+K, takes you anywhere by name. Type part of a scene, chapter, character or any other entry, a screen, or a menu command such as Export, then press Enter to open or run the marked one. Aliases count, and so does a chapter with its scene, such as \u201clow tide harbor\u201d. Each command shows its menu and its shortcut, so you can learn the ones you use most. Everything in it is also in the menus, the rail and the lists.',
      'Before you type, the palette lists the pages you were on last. Ctrl+Shift+K and then Enter goes back and forth between two of them, with the cursor where you left it. The palette looks at names only. To look inside the text, use Ctrl+K, or choose Search the project at the end of the palette\u2019s list.',
      'While a window such as Settings or a task is open, shortcuts that make something or go somewhere wait until you close it. Press Esc or click its close button.',
      'The name generator suggests character names. Open it with the die above the list of characters, or from the Edit menu. Choose an origin, such as English, Celtic or Hebrew, or one culture within it, such as Anglo-Saxon, American, Irish, Old Norse, Persian or Sephardi. A first name and surname always come from the same culture, and More names skips names you saw in the last few batches. Invented gives new names for fantasy and science fiction.',
      'View > Writing statistics shows how much you write each day and in this session, your history by day, week or month, and how close each scene and chapter is to its word target.',
      'Group chapters into acts, or make the project a series of books, in Settings > Story. You can turn either on at any time without losing work.',
      'Add your own fields to any kind of entry in Settings > Organize.'
    ]
  ],
  [
    'Polishing',
    [
      'Edit > Polish (F7) goes through your finished scenes before you send the book out. It has five tabs, and you can check the whole book or one chapter. It only reads: nothing changes until you change it. Polish, at the right of the tabs above the page in Write, opens it on the chapter you are in.',
      'Repeated words lists words that come back soon after the last time, such as \u201cdoor\u201d twice in one paragraph. You choose how close together counts. Walk, walks and walking count as one word, and names and small words such as \u201cthe\u201d are left out.',
      'Overused phrases lists what you use most across the book, such as \u201cfor a moment\u201d or \u201cshook his head\u201d, along with filler words such as \u201cjust\u201d and filter words such as \u201csaw\u201d, \u201cfelt\u201d and \u201cheard\u201d. Click one to see every place it is used.',
      'Dialogue tags looks at the words around your dialogue: missing or wrong punctuation, actions used as tags (\u201cYes,\u201d he smiled), tags with an adverb, and verbs other than said and asked.',
      'Consistency lists what the book spells two ways: names one letter apart, such as Tomas and Thomas (compared with your Codex and with each other), spellings such as \u201cgray\u201d and \u201cgrey\u201d, and one word or two, such as \u201clamplight\u201d and \u201clamp-light\u201d. It compares across the whole book, even when you look at one chapter. If both names are right, give the other its own entry or make it an alias, and it is left alone.',
      'Loose ends is the last look before the book goes out: double quotation marks without a partner, straight and curly marks mixed together, extra spaces, notes to yourself (TK, TODO, XXX, ?? or anything in square brackets), empty scenes, and scenes and chapters with open comments or flags. A missing closing quote can slip by when the next paragraph also starts with one, since long speeches are written that way.',
      'Click anything Polish finds to go to it in its scene. A bar above the page goes on to the next one, and so does F3. Places you have fixed since are passed over. \u2039 Polish in that bar returns to the list.',
      'Ignore leaves out one place, and Ignore all leaves out that word everywhere. A phrase or a verb has its own Ignore beside its name. What you ignore is saved with the project and listed at the foot of each tab, where you can bring it back. If you rewrite an ignored sentence, it is checked again.',
      'The checks know English, and they will flag things you meant. Treat them as places to look at, since only you can hear whether a repeat works.',
      'Edit > Read aloud (Ctrl+Shift+L) reads the open scene to you and marks each sentence as it goes. It starts at the cursor and carries on into the next scene. With text selected, it reads only that. Hearing a sentence often shows up what the eye skips.',
      'The bar above the page pauses, goes back or ahead a sentence, and sets the speed and the voice. Typing pauses the reading. Press Ctrl+Shift+L to go on, and Esc to stop.',
      'The voices are the ones installed on your computer, and your text never leaves it. Voices that work over the internet are left out of the list for that reason. You can add voices in the settings of Windows or macOS. On Linux, reading aloud depends on your system and may not be available.'
    ]
  ],
  [
    'Finishing',
    [
      'Page view shows your book as printed pages or as a standard manuscript, ready to print. Open it with Ctrl+P, then click Print. The book has everything chosen under Formatting in Export: font, page size, chapter titles, ornaments and the rest. If the font isn\u2019t on your computer, a similar one stands in and a note above the pages says so. Word breaks lines in its own way, so its page count can differ a little. For a book, click Formatting above the pages to change any of it beside them and watch the pages follow.',
      'Export a standard manuscript in Word for agents and publishers, or a print interior and an EPUB ebook for self-publishing. Markdown is there too.',
      'File > Front and back matter (Alt+8) holds the pages before and after the story. They are listed in order, with a tick for the print book and another for the ebook. Click one to see it as it prints. Dedications, acknowledgments and other pages of yours are written right on the page. A page marked Empty is left out until you write on it.',
      'Book details, at the top of that list, is where the title, author, publisher and ISBNs are typed once. Skaldry fills in the half title, title and copyright pages from them. The copyright page starts with common wording for fiction. To change the words, set Wording to My own; the standard page is still there if you switch back.',
      'Beside each page you can choose its position, alignment and text style, and whether it starts on a right-hand page in print. Drag a page to move it, use Move up and Move down, or press Ctrl+\u2191 and Ctrl+\u2193 with it selected in the list. Add a page has more kinds, such as a foreword, an author\u2019s note or a glossary, and a blank one you name yourself. Pages you add can be deleted, and wait in the Trash like anything else.',
      'Tick Table of contents to put one in the print book, the ebook or both. It lists your chapters and the other pages with headings. In the ebook every line is a link. In the print book, Word fills in the page numbers when you open the file and may ask first: choose Yes. If they are missing, right-click the list in Word and choose Update Field.',
      'In print, the story starts at page 1 on a right-hand page. Pages before it have no number, except that a foreword, preface or introduction gets small roman numerals. The manuscript for agents leaves all of these pages out and keeps its own title page.',
      'To send part of the book, untick the chapters to leave out under Chapters to include. The title page still gives the word count of the whole book, which is what agents ask for. Tick Count only the chapters included if you want the smaller number. THE END is left off unless the last chapter is in.',
      'The header on each manuscript page uses the surname from your byline, so a pen name shows there. Your legal name stays with your contact details on the title page.',
      'Export an outline: every chapter with its scenes and their summaries, in Word or Markdown. Tick Purpose to add each scene\u2019s purpose.',
      'Formatting is in Export\u2019s Book tab and beside the pages in Page view, with the same choices in both. They apply to the print interior, the EPUB and Page view. Choose the font, size, line spacing and page size, and save the whole look as a preset to use again. Reset to default puts all of it back to how a new project starts, and Undo brings your choices back. Your book details, presets and own ornaments stay. Manuscripts for agents keep their standard format and take only the chapter headings.',
      'Chapter titles can be the name, a number or both, at the size you like, in regular, italic or small caps, at the left, center or right, and from the top of the page to halfway down. Chapters start on the next page or on a right-hand page, which leaves the page before it blank where needed. The headings of your front and back matter take the same size, style and alignment, and keep the position set on their own screen. A chapter\u2019s subtitle is always in italics, smaller than the title and lined up with it, with the ornament below it if you chose one. The table of contents lists the titles alone. If chapter titles are left out of an export, so are the subtitles.',
      'The print interior has your name at the top of left-hand pages and the title at the top of right-hand ones, as Page view shows. There is none on a page that opens a chapter or before the story starts. Both come from Book details, and Page headers turns them off.',
      'Under Between scenes, choose what separates your scenes in the book: text such as * * *, a blank line or an ornament. Ornament under the title puts one under every chapter title. Click the button to see them all, from plain lines and dots to a rose, a quill or crossed swords. Each one comes in two versions, Narrow and Wide; many of the wide ones are a smaller drawing in the middle of a line. Then pick a size. They also show in Write. The one for chapter titles is under the title of every chapter and scene you open, and the other parts the scenes on a chapter\u2019s page unless Settings > Writing > Scenes on chapter pages leaves dividers out. You can choose them in Settings > Writing too, under Ornaments. It is one choice for the project, so the book and the page you write on always match. Manuscripts for agents always have #.',
      'To use an ornament of your own, click the same button and choose Add a picture. An SVG prints sharpest; a PNG or JPEG should be at least 1,200 pixels wide. Skaldry makes it black, trims the empty edges and keeps a copy in the project\u2019s assets folder. It then has its own tile under Your own, so you can choose something else and come back to it later. A note tells you if it is too small to print well. Remove takes it off the list, and Undo brings it back.',
      'To open chapters or scenes with a large first letter in the book, choose Start of each chapter or Start of each scene under Drop caps in Formatting. It applies to the print interior, the EPUB and Page view, and to the same paragraph that gets one while you write. The letter is two lines tall. Manuscripts for agents never have drop caps. View > Drop caps is separate, and only changes the page you write on.',
      'To set the opening line of each chapter in bold or in small caps, use View > Bold opening lines or View > Small caps opening lines, or choose it in Formatting. It is one choice for the project: turn it on in any of them and it shows on the page you write on, in Page view, in the print interior and in the EPUB. It covers the first line of the chapter\u2019s first ordinary paragraph, or the first sentence if that is shorter, and follows along as you edit. Your text isn\u2019t changed, and manuscripts for agents and Markdown never have it.',
      'In an EPUB the line fits the reader\u2019s screen, in reading apps that can do that. In Word it is worked out from the font when you export and doesn\u2019t move if you change the text there. The Opening Line style changes the look of them all at once.',
      'Add footnotes with Edit > Insert footnote (Ctrl+Shift+F). The number goes in at the cursor, or right after the words you have selected. Click a footnote number to edit it. In Word they export as footnotes. In an EPUB they go on a Notes page at the end, and each number links to its note and back.'
    ]
  ],
  [
    'Look and layout',
    [
      'The rail on the left opens every view: the Manuscript (Write and Free write), Planning (Board, Outline, Timeline, Tasks and Idea boards), and Memory (Story concept, the Codex and its mind map), with Trash at the bottom. Beside it, a list shows what is on the open screen: chapters and scenes on Write, a Codex type’s entries, or your idea boards. The Timeline has none: click an event on the chart to open it, and use New event in its toolbar. The mind map has none either. Collapse at the foot of the rail, or Ctrl+[, shrinks it to icons; the same button, now an arrow pointing right, expands it again. The list stays beside the rail either way. Clicking an icon always shows that screen\u2019s list. Click the open screen\u2019s icon again to hide its list, and again to bring it back (or use View > Sidebar list). Write and Free write are tabs above the page, beside Revisit; Focus mode is in the View menu. Ctrl+1 to Ctrl+9 open Write, Board, Outline, Timeline and the first five Codex views. Alt+1 to Alt+7 open Free write, Tasks, Idea boards, Story concept, Research, Mind map and Revisit.',
      'The button with two arrows above the list on Write and the Codex screens folds everything in it at once: chapters, categories, folders and entries with others inside. Click it again to open them all, or press Ctrl+Shift+A. View > Collapse all in list does the same. With some open and some closed, the first click closes the rest.',
      'Keep only the views you use on the rail. Open View > Rail items and click a view to take it off or put it back; the list stays open until you are done. Write always stays. Nothing in a view is deleted or changed when you take it off, links to its entries still open it, and so do their shortcuts. The choice is for this computer and holds for every project.',
      'Drag the edge of either sidebar to resize it, and double-click the edge to reset it. A name too long for the list ends in \u2026; rest the pointer on it to read the whole name. Collapse the rail with Ctrl+[ or the arrow at its foot, and hide the right panel with Ctrl+], the panel button above the page in Write and Free write, or the arrow on its edge on other screens. In a window narrower than about 1,200 pixels the right panel steps aside on its own and comes back when the window is wider; showing or hiding it yourself always wins.',
      'Choose Match system, Light or Dark in Settings > Appearance. Match system switches between Light and Dark with your computer. For another look, use your own colors: pick a background and an accent, and Skaldry chooses readable text and the remaining colors.',
      'Everything you write sits on a writing sheet, a bordered page set apart from the title and fields around it. Scenes, Free write, events, Codex entries, tasks and the reference panel each have one, and a chapter is one sheet with its scene names dividing it. Free write opens as a full page, even with nothing on it, and grows as you write. In Write and Free write the formatting toolbar stays pinned above the page; elsewhere it sits at the top of the sheet. Focus mode keeps the sheet.',
      'A scene opens with a large first letter, on its first ordinary paragraph. It shows as you type or paste and moves if that paragraph does. Blank lines, headings, lists, centered lines and lines such as *** above it are passed over, and a chapter page has one at the top of its first scene. View > Drop caps turns it off and on, as does Settings > Writing. It is only how the page looks: your text and exports stay the same.',
      'First line indent sets in the first line of each paragraph in scenes, chapters and Free write, and a new paragraph is indented as soon as you press Enter. Turn it on and off with Format > First line indent or in Settings > Writing. As in a printed book, the first paragraph of a scene stays flush left, and so does the one after a heading, a centered line or a break such as ***. To indent those too, set Opening paragraphs to Indented in Settings > Writing. The line with the large first letter is never indented, nor is a second paragraph that starts beside the letter. A paragraph that starts with a tab or spaces keeps that indent in place of this one. It is only how the page looks: nothing is added to your text, and Page view and exports set their own indents.',
      'Work in as many windows as you like, on one screen or several. File > New window (Ctrl+Shift+O) opens another one at the same place. To open something else in it, right-click a rail icon, a tab, a scene, a card, an @ link or any other name that takes you somewhere, and choose Open in new window. Every window has the whole project and can do everything. Each is named after what is open in it, and has its own zoom and sidebars.',
      'Back, at the left of the header on every screen, returns to the page or screen you were on before, scrolled to the same place and with the cursor where you left it. Alt+\u2190 and View > Back do the same. Each press goes back one more, and pages you have since moved to the Trash are passed over. Rest the pointer on the button to see where it leads. Every window keeps its own way back until you close the project. With a window such as Settings open, close that first.',
      'Screens you open from the menus (Search, Polish, Templates, Front and back matter, Page view, Export, Writing statistics, Trash and Help) fill the window like the ones in the rail, and so does Revisit. Each has its name and tools in a bar at the top. Press Esc, or click Back in the header, to return to the same place in your work. While you are typing in a field, the first Esc only leaves the field.',
      'Settings (Ctrl+,) has four tabs: Appearance, Writing, Story and Organize.',
      'Zoom the whole window with Ctrl+= and Ctrl+-, and reset it with Ctrl+0.',
      'Selected text shows in gray, so it never looks like a comment (tan), a revisit flag (blue) or text made into a scene (red).',
      'Right-clicking text in a scene or in Free write opens a menu that starts with Cut, Copy, Paste and Select all, like other apps, with Skaldry\u2019s own choices below the line. The same four are in the Edit menu, and they work in titles and comments too. Cut and Copy are grayed out when nothing is selected. Titles, names, search and other short boxes have the same menu with just those four. On a misspelled word the menu starts with suggestions, Ignore, Ignore all and Add to dictionary.',
      'Ctrl+Z takes back what you typed about a sentence at a time, and Ctrl+Y puts it back. A pause, a new line or moving the cursor starts a new step. Each scene, entry and comment keeps its own undo history until you close the project, so opening Settings, adding a footnote or visiting another scene doesn\u2019t lose it. On a chapter page, undo goes back through all its scenes in the order you wrote.',
      'What you cut or copy in Skaldry keeps its formatting, @ links and footnotes when you paste it, in the same scene or in another. Ctrl+Shift+V pastes only the words. Text from other programs always comes in plain, and pictures stay out of scenes.',
      'Counts and other numbers in the interface use full-height figures, so a zero never reads as the letter o. Your own writing keeps its font\u2019s figures.',
      'Skaldry\u2019s own writing shortcuts (comment, revisit, footnote and the Free write scene keys) use Ctrl+Shift, so they work on keyboards where Ctrl+Alt types accented letters and symbols.',
      'On a Mac, menus, Help and the shortcuts list name the Mac keys: Command (\u2318) wherever Windows says Ctrl, Option (\u2325) for Alt and \u21e7 for Shift.'
    ]
  ],
  [
    'Your files and safety',
    [
      'Each project is a folder on your computer, with one Markdown file per scene, character and note, so your book stays readable without Skaldry. Help > Show project folder opens it.',
      'Skaldry saves on its own while you write. Each change reaches its Markdown file within about half a second, even if you never stop typing, and the foot of the window shows Saving, then Saved. There is nothing to press, though Ctrl+S still works if you like to use it.',
      'If a save fails, because the drive is full or unplugged for example, the foot of the window says so and Skaldry keeps trying until it works. Your writing stays in the open window in the meantime, so leave Skaldry open until it says Saved.',
      'With several windows open on one project, a change in one shows in the others a moment later, and the same scene can be open in two. If two windows ever change the same thing at the same instant, the later change stands and the other is kept in version history. This covers windows of one Skaldry on one computer: it does not make it safe to edit a project on two computers at once.',
      'Closing the window saves your last changes first, so you can close it straight after the last word. On a Mac, so does quitting with \u2318Q. If they can\u2019t be saved, Skaldry asks whether to try again, keep the window open or close anyway.',
      'Start a new project with File > New project, and switch between projects with File > Switch project (Ctrl+O).',
      'File > Import draft brings in a Word, Markdown or text file. Heading 1 lines start chapters, Heading 2 lines start scenes, and a line of *** or --- starts a new scene.',
      'Press Delete, or right-click and choose Delete, and confirm to move an item to the Trash. File > Trash restores items, and Delete forever or Empty trash removes them for good after a second click.',
      'Every scene and entry keeps its last 30 versions, saved as you work and before a large cut, a replace, a rename or a restore. Right-click any item and choose Version history, or use Edit > Version history (Ctrl+Shift+Y). A window lists them by date, each with the first words that changed since the version before it. Words taken out are struck through and new ones are shaded.',
      'If you change project files outside Skaldry, it picks up the changes when you come back to its window.',
      'Help > About Skaldry shows the version you are running.'
    ]
  ]
];
const HELP_WALKS = [
  [
    'Start a book',
    [
      'Choose File > New project and name it. Skaldry creates a folder for the book.',
      'In Write, click New chapter, then the + beside the chapter to add a scene.',
      'Click the scene title to name it, and start writing.',
      'Use the side panel on the right for the point of view, status and location. Synopsis is for a short summary, and Purpose for what the scene has to do.',
      'To set a word target, open the \u22ef menu above the scene and choose Word target.'
    ]
  ],
  [
    'Set down your story concept',
    [
      'Open Story concept, the first item under Memory in the rail.',
      'Click under Premise and write what the book is about in a sentence or two. It saves as you go.',
      'List the ideas you want to explore under Themes, and write what you would tell an agent or a reader under The pitch.',
      'Type @ to link a character, plot or location. Change the headings, or add more, to suit how you work.',
      'Click Open beside a scene and pick a scene in Write to check your draft against it. Click the book button above the page to put it away.'
    ]
  ],
  [
    'Track scenes through your drafts',
    [
      'Open a scene in Write and find Status in the side panel. A new scene starts as Not started.',
      'As you finish a pass on a scene, change its status there. To change a whole chapter, open the chapter and use Status in its side panel.',
      'Open the Outline as a table and choose Group > Status to see which scenes are still behind.',
      'When you start the next draft, click the button under Manuscript at the top of the Write list. Type the new version number, choose a status for every scene, and click Save.',
      'To work with stages of your own, click Edit statuses\u2026 in a scene\u2019s side panel. Click a name to change it, and use the arrows to put the list in order.'
    ]
  ],
  [
    'Write freely, then make scenes',
    [
      'Click Free write in the rail, or its tab above the page, and write. It saves like any scene.',
      'When a passage is ready, select it and press Ctrl+Shift+S, or right-click and choose Make scene from selection.',
      'For a long passage, put the cursor where the scene starts and press Ctrl+Shift+B, then where it ends and press Ctrl+Shift+E.',
      'Pick a chapter, or make a new one, and choose where the scene goes in it.',
      'The text is copied into the new scene. On the Free write page it turns red with a note naming the scene, and the side panel lists everything you have moved.'
    ]
  ],
  [
    'Get around with the keyboard',
    [
      'Press Ctrl+Shift+K, or choose View > Command palette.',
      'Type part of a name, such as a scene or a character. The best match is marked. The up and down arrows mark another, and Enter opens it.',
      'Press Ctrl+Shift+K and Enter to return to the page you came from, with the cursor where it was.',
      'Open the palette again and type a command, such as focus or export. Its shortcut, if it has one, is on the right. Press Enter to run it.',
      'To go back a page at any time, press Alt+\u2190. Help > Keyboard shortcuts lists every shortcut.'
    ]
  ],
  [
    'Work in two windows',
    [
      'Open the scene you are writing, then right-click Outline, or any other icon in the rail, and choose Open in new window.',
      'Put the windows side by side, or one on each screen. Hide what you don\u2019t need in each: Ctrl+[ shrinks the rail and Ctrl+] hides the right panel, in that window only.',
      'Write in one. The other keeps up on its own, new and renamed scenes included.',
      'To keep a character at hand as well, right-click the name in the list or an @ link in your text and choose Open in new window.',
      'Close either window when you are done. Skaldry keeps running until you close the last one, and your work is saved each time.'
    ]
  ],
  [
    'Flag things to revisit',
    [
      'Select a passage in a scene and press Ctrl+Shift+R, click Revisit on the small toolbar above the selection, or right-click and choose Flag for revisit.',
      'To flag a whole scene or chapter, open its \u22ef menu and choose Flag scene to revisit or Flag chapter to revisit.',
      'Type a note in the card that opens and choose Done or press Ctrl+Enter. Click shaded text later to change the note, or right-click it to resolve the flag.',
      'Revisit, at the right of the tabs above the page, lists every open flag in book order under its scene: the passage, your note, when you flagged it and a button that opens it in the scene. Click a flag to edit its note. Resolve puts it away, and the Resolved tab lists the ones you have finished.',
      'To turn a flag into a task, click the task icon beside it in Revisit, or right-click the shaded text.'
    ]
  ],
  [
    'Keep a task list',
    [
      'Open Tasks from the rail and click New task at the bottom of a column (above the list in the Table view), or press Ctrl+N.',
      'Type a title, then set the status, a priority and a due date if you want them.',
      'Write notes or steps below. Type @ to link a character, place or other entry.',
      'Close the window with Esc or the \u00d7. Drag the card to another column as the work moves along, or right-click it and choose Move to.',
      'To change the columns, open a column\u2019s \u22ef menu, or click Add column. Switch to Table to see every task in one list.'
    ]
  ],
  [
    'Work out ideas on an idea board',
    [
      'Open Idea boards, the last item under Planning in the rail. A project\u2019s first board is already there; click New idea board above the list for another. Double-click an empty spot, type a few words and press Esc.',
      'Press Ctrl+Enter for a second note connected to the first, or drag from a dot on the note\u2019s edge to wherever the next idea belongs.',
      'To bring in a character or a scene you already have, find it in the panel on the right and drag it onto the board. Tick several to add them together.',
      'Click a line to change how it looks. Choose Label to say what connects the two, such as \u201ccauses\u201d or \u201clies to\u201d.',
      'Select a few notes by dragging a box around them and pick a color. Name that color under Colors if it stands for something.',
      'Right-click the selected notes and choose Put in a titled area to keep them together.',
      'When an idea is ready, click the note, choose Turn into and pick what it should be. A scene also asks for its chapter. Click Open on its card to carry on there.'
    ]
  ],
  [
    'Plan on the Board',
    [
      'Open the Board and choose how to group the cards from Group, for example Chapters.',
      'Drag a card to another column to move the scene, or drop it above or below another card to change its place in the book.',
      'Hold Ctrl or Alt while dropping to add the scene to a second plot or character instead.',
      'Use New scene at the bottom of a column to add a scene there. Type its title, then click the line under it to add a summary.',
      'Check the balance of your plots in the legend above the columns: the bar shows each plot\u2019s share, and the numbers count its scenes.',
      'To delete a column, point at it and open the \u22ef in its corner.'
    ]
  ],
  [
    'Reorder scenes and chapters',
    [
      'In the Write sidebar or the Outline tree, drag a scene above or below another, or onto a chapter to move it there.',
      'Drag a chapter next to another chapter to move it. With acts turned on, a chapter dropped on an act heading goes to the end of that act.',
      'A line shows where the item will land, and a soft highlight shows when it will go inside.',
      'Skaldry renumbers the scenes in each chapter after every move.'
    ]
  ],
  [
    'Move a scene into or out of a chapter',
    [
      'Right-click the scene in the Write list, the Outline or the Board (or open a Board card\u2019s \u22ef menu) and choose Add to chapter.',
      'Type part of a chapter\u2019s name, or pick a point of view or plot to show only the chapters that have it. A chapter counts when it or any of its scenes has that point of view, and when any of its scenes has that plot.',
      'Click the chapter, or use the arrow keys and press Enter. The scene goes to the end of that chapter.',
      'To take a scene out of its chapter, choose Unassign scene from the same menus, or open it and press Ctrl+Shift+U. You can also drag it onto Unassigned at the foot of the Write list, or into the Unassigned column on the Board grouped by chapter.',
      'The scene keeps its text, notes and links. Skaldry saves a copy in its version history first, and Undo on the message puts it straight back.'
    ]
  ],
  [
    'Build your Codex',
    [
      'Open Characters and click the + button at the top of the sidebar, or press Ctrl+N. The name is selected, so type it and press Enter. Write in the page below the name, which starts from your character template.',
      'Choose a category from the Category field under Details, or New category in that field to make one for this entry. The New category button above the list makes an empty one.',
      'Pick a category, such as Government in World Notes, to start from that category\u2019s headings.',
      'Drag entries between categories and folders in the sidebar, drag a location onto another to put it inside, and double-click a name to rename it.',
      'To rename or delete a category, click the \u22ef on its heading. Folders have the same menu. Deleting either one asks whether to keep its entries, move them or send them to the Trash.'
    ]
  ],
  [
    'Use your templates in future projects',
    [
      'Open Edit > Templates and pick a kind of entry from Template for, and a category if you want one.',
      'Change the headings to suit you, then click Use in new projects. The line under the button tells you what new projects start with.',
      'Do the same for each template you want to keep. The ones you have chosen are listed at the foot of the page, each with Remove.',
      'Choose File > New project. The new project starts with those templates, and you can change them there without touching any other project.'
    ]
  ],
  [
    'Set up parallel timelines',
    [
      'Open the Timeline, choose Change calendar from the View menu on its toolbar, and pick plain counting, real dates or an invented calendar.',
      'Open the View menu again and choose Manage timelines. Add one for each thread of the story, and rename or reorder them.',
      'Open an event and tick the timelines it belongs to in its Timelines checklist. Add a time if several things happen on one day.',
      'In the View menu, choose Timelines under Lanes to see each one in a lane of its own, and click a timeline to show or hide it. Characters and Plots lay the same events out by cast or by plot.'
    ]
  ],
  [
    'Trace an entry through the Codex',
    [
      'Open an entry, such as a character or a location, and go down to Mentions, under its page.',
      'Mentioned by lists the entries that name it, each with the sentence that does. Mentions lists the entries this one names.',
      'Click a name to open that entry, and keep going from there.',
      'If an entry you expected is missing, look at how its text spells the name. A nickname counts once you add it as an alias on a character\u2019s or World Note\u2019s page.'
    ]
  ],
  [
    'See how your Codex connects',
    [
      'Open Mind map, the last item under Memory in the rail. It starts with your whole Codex in view. To start from one entry instead, click Open in Mind Map on its page, or right-click it in a list and choose the same.',
      'Click an entry. The lines to everything it is connected to stand out, and the panel shows the sentence behind each one.',
      'Click a name in the panel to move on to that entry, or Show only its connections to leave the rest out. The same button then reads Back to full map and returns to where you were.',
      'Pinch on a trackpad, hold Ctrl and turn the mouse wheel, or click + to zoom in. Fit shows it all again. To give an entry another place, click Edit layout, drag it there and click Done.',
      'Missing someone? Click New entry, choose Character and type the name in the panel. Mention another entry in the text and a line joins the two.',
      'To see who appears together in the manuscript, open Lines and choose Shared scenes.'
    ]
  ],
  [
    'Find characters who drop out',
    [
      'Open the character\u2019s page and go down to Scenes, the last list under Mentions.',
      'Look for a line that says how long they are absent, or read Longest gap beside the heading. Point at a line to see where the gap starts and ends.',
      'Open Gaps to look at whole chapters, or to pass over short absences.',
      'Click the scene before or after a gap to open it.'
    ]
  ],
  [
    'Grow a book into a series',
    [
      'Open Settings > Story and turn on This project is a series of books. Everything written so far goes into Book 1.',
      'Choose New book from the book picker at the top of Write to start the next one.',
      'Your characters, plots, locations, World Notes, knowledge and timeline are shared, so every book draws on the same Codex.',
      'Turn on acts in the same place to group each book\u2019s chapters into acts.'
    ]
  ],
  [
    'Check that every scene earns its place',
    [
      'Open a scene in Write and find Accomplishments in the side panel. Tick everything the scene does.',
      'To make the checklist your own, click Edit list\u2026 and rename, add, reorder or remove items. Every scene in the project shares the list.',
      'Open the Outline table and tick Accomplishments under Columns.',
      'Set Group to No grouping, then click the Accomplishments heading. Scenes with nothing ticked come first.'
    ]
  ],
  [
    'Add your own fields',
    [
      'Open Settings > Organize, and under Custom fields choose a kind of entry, such as Scenes.',
      'Click Add a field, name it (for example Goal), and choose text, a number, yes or no, or a list of choices.',
      'The field appears in a Fields section on every entry of that kind, ready to fill in. For scenes and chapters, that section is in the side panel in Write.',
      'To see scene or chapter fields side by side, open the Outline table and pick them under Columns. Drag the line at the right of a heading to size the column.'
    ]
  ],
  [
    'Track what characters know',
    [
      'Open Knowledge and click the + button at the top of the sidebar. Give the fact a name such as \u201cThe logbook was stolen\u201d.',
      'For each character, choose the scene where they learn it, or that they knew it before the story.',
      'While writing a scene, the side panel lists what its point-of-view character knows by the end of it.'
    ]
  ],
  [
    'Keep research notes with your book',
    [
      'Open Research from the rail and click New document at the top of the list, or press Ctrl+N. The name is selected, so type one, such as \u201cHow lighthouse lamps worked\u201d, and press Enter.',
      'Write or paste your notes in the page below the name. Type @ to link a character, location or other entry. It saves as you go.',
      'To file it, choose New category in the Category field under Details and give it a name, such as Setting. Once a document has a category, a Folder field appears under it for sorting further. You can also drag documents between categories and folders in the list.',
      'To leave yourself a note about a passage, select it and press Ctrl+Shift+M, or right-click it and choose Add comment. Type the note and click Done. Every comment on the document is listed under Details.',
      'Click a shaded passage to read or change its comment, and choose Resolve when it is dealt with.',
      'When you are ready to use your notes, click Open beside a scene under the document\u2019s name. They stay open next to the page in Write.'
    ]
  ],
  [
    'Use comments and the reference panel',
    [
      'Select a passage in a scene or a research document, right-click it and choose Add comment, or press Ctrl+Shift+M.',
      'Type your note in the box that opens beside the words, and click Done or press Ctrl+Enter. Type @ to link to an entry.',
      'Click the shaded passage whenever you want to read or change the comment, and choose Resolve when it is dealt with. The side panel lists them all; click a quoted passage there to jump to it.',
      'Choose View > Reference panel, or click the book button at the top right of the page in Write or Free write, and pick any record to keep it open beside your writing. Click the button again to put it away.'
    ]
  ],
  [
    'Polish a finished draft',
    [
      'Open a scene in the chapter you want to start with and click Polish at the right of the tabs above the page. F7 and Edit > Polish open the same screen, and the list in the bar changes the chapter. A chapter at a time is easier going than the whole book.',
      'On Repeated words, click the first one. The scene opens with the words marked and the cursor right after them. Fix it, or leave it, and press F3 for the next.',
      'Click \u2039 Polish to go back to the list. Choose Ignore for a repeat you want to keep.',
      'Switch to Overused phrases and choose Whole book. Click a phrase to see where it is used, and open the ones you want to change.',
      'On Dialogue tags, start with Punctuation, which is usually a slip. The other groups are a matter of taste.',
      'Go through Consistency for the whole book and pick one spelling for each word. When you think you are done, check Loose ends.',
      'Open the scene again, click at its start and press Ctrl+Shift+L to hear it. When something sounds wrong, just type: the reading pauses until you press Ctrl+Shift+L again.'
    ]
  ],
  [
    'Teach the spell check your names',
    [
      'Open a scene that has an invented name or place. Words Skaldry doesn\u2019t know are underlined in red.',
      'Right-click one and choose Add to dictionary. The line goes from every place the word is used, possessives such as Mira\u2019s included, in all your projects on this computer.',
      'For a word that belongs to this book only, choose Ignore all. To leave a single odd spelling alone, such as a slip in a letter a character wrote, choose Ignore.',
      'Changed your mind? Click Undo in the message, or open Edit > Dictionary later and click Remove beside the word.'
    ]
  ],
  [
    'Get back an earlier version',
    [
      'Right-click a scene or entry in a sidebar and choose Version history, or open it and press Ctrl+Shift+Y.',
      'Each version shows when it was saved, and the first words that changed since the one before it. Some also say why they were kept, for example Before a large cut.',
      'Click Preview to read a version, then Restore and click again to confirm.',
      'Skaldry saves the current text as a version before restoring, so you can always step back.',
      'Something deleted? Open File > Trash and click Restore.'
    ]
  ],
  [
    'Import an existing draft',
    [
      'Make a copy of the draft file first, just in case.',
      'In your word processor, mark chapter titles as Heading 1 and scene titles as Heading 2. A line of *** or --- also starts a new scene.',
      'Choose File > Import draft and pick the Word, Markdown or text file.',
      'Skaldry adds the chapters and scenes to the open project and tells you how many it made.'
    ]
  ],
  [
    'Make your own theme',
    [
      'Open Settings > Appearance and click New colors under Your own colors. It starts from the theme you are using.',
      'Pick a background color. Leave Match the background automatically on to get a matching accent, or turn it off and pick your own.',
      'Skaldry fills in readable text and the remaining colors. Click Save theme.'
    ]
  ],
  [
    'Set up the front and back matter',
    [
      'Choose File > Front and back matter, or press Alt+8.',
      'Fill in Book details: at least the title and the author. Your copyright page and title page are made from them.',
      'Click Dedication in the list and type on the page. Do the same with Acknowledgments and About the author, or leave them empty to keep them out.',
      'Untick Print or Ebook beside any page you don\u2019t want there. Tick Table of contents if you want one.',
      'To add a foreword, a glossary or a page of your own, click Add a page at the foot of the list. Drag it to where it belongs.',
      'Click Page view to see the pages around your story, then Export to download the book.'
    ]
  ],
  [
    'Style the finished book',
    [
      'Press Ctrl+P for Page view, choose the Book tab and click Formatting.',
      'Under Pages, set the font, type size and page size. The pages change as you choose.',
      'Scroll to where a chapter opens. Under Chapter titles, try a size, a style and a position, and click Ornament under the title to add one. For a subtitle, open the chapter in Write and choose Add subtitle in its \u22ef menu.',
      'Under Openings, add drop caps, and bold or small caps for the first line.',
      'Under Between scenes, click Scene break, choose Narrow or Wide and pick an ornament, or click Add a picture to use your own. It stays under Your own for the next time.',
      'Click Export settings, then Save as preset to keep the look for another time. Download the print interior or the EPUB from the same screen.'
    ]
  ],
  [
    'Export your manuscript',
    [
      'Choose File > Export manuscript.',
      'For agents and publishers, pick Manuscript, fill in your contact details, and download the Word file.',
      'To send only the opening chapters, untick the rest under Chapters to include.',
      'For self-publishing, pick Book, click Set up the pages to fill in the front and back matter, and download the print interior or the EPUB. To choose how the book looks, see Style the finished book.',
      'Preview in Page view first to check how chapters break across pages.'
    ]
  ]
];
function helpView(main) {
  const tab = uiState.helpTab || 'Features',
    page = h('div', {
      className: 'page help'
    });
  const tabs = barTabs(
    ['Features', 'Walkthroughs'].map(k => [k, k]),
    tab,
    k => {
      uiState.helpTab = k;
      render();
      $('main section').scrollTop = 0;
    }
  );
  drawScreen(main, screenBar(tabs), page);
  if (tab === 'Features')
    HELP_FEATURES.forEach(([hd, items]) =>
      page.append(
        h(
          'h3',
          {
            className: 'sec'
          },
          hd
        ),
        h(
          'ul',
          {
            className: 'hlist'
          },
          items.map(t => h('li', {}, t))
        )
      )
    );
  else
    HELP_WALKS.forEach(([hd, steps]) =>
      page.append(
        h(
          'details',
          {
            className: 'walk'
          },
          h('summary', {}, hd),
          h(
            'ol',
            {},
            steps.map(t => h('li', {}, t))
          )
        )
      )
    );
}
