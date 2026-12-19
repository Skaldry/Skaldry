// Help: a list of features and step-by-step walkthroughs.
'use strict';

const HELP_FEATURES = [
  [
    'Writing',
    [
      'Write one scene at a time. Chapters gather scenes, and a chapter page shows the whole chapter as one continuous text you can edit.',
      'Format with bold, italic, underline, strikethrough, headings, alignment and lists from the Format menu, or from the small toolbar that appears when you select text.',
      'Give each scene a status (Draft, Revised or Final) and set word targets for scenes and chapters from their \u22ef menu.',
      'Select text and right-click to add a comment. Comments stay out of every export.',
      'Free write, second in the rail, is one long page for writing without a scene or chapter. To turn part of it into a scene, select the text and right-click (or press Ctrl+Alt+S), or mark where the scene starts and ends by right-clicking or with Ctrl+Alt+B and Ctrl+Alt+E. Pick a chapter (or make a new one) and where the scene goes. The text is copied, and stays on the page shaded red with a note saying where it went.',
      'Find text in the open page with Ctrl+F, and search the whole project with Ctrl+K.',
      'Show a second record beside the scene you are writing with split view.',
      'Every scene and record keeps its last 30 versions, and deleted items wait in the Trash. Right-click any item and choose Version history, or use Edit > Version history.'
    ]
  ],
  [
    'Planning',
    [
      'The Board shows scenes as cards grouped by chapter, plot, character or location. Drag cards to move them.',
      'The Outline shows chapters and scenes as a tree, with a panel for editing the selected item.',
      'The Timeline places events on your story\u2019s own calendar, and links them to scenes. Add more timelines from the Timelines menu, for parallel or overlapping stories, and put any event on as many as you need. Switch Lanes to Characters to see each character\u2019s own line. Switch Order to Manuscript to list events by where the book reaches them.',
      'Plots can have sub-plots, and the Board shows each sub-plot as its own column.',
      'Each plot has a color, shown on board cards, in the Outline and in the plot grid. Change it on the plot\u2019s page.',
      'The Board\u2019s Plot grid layout shows plots as rows and scenes as columns. Click a cell to add or remove a plot from a scene.',
      'Filter the Board by characters, plots and locations to see who is doing what, and where.',
      'Tag scenes and records with colored keywords, and save any search as a collection in Search.',
      'Research keeps PDFs, images, audio, video and web links with your book. Show one, or an outline of the book, beside a scene in split view.',
      'Edit > Name generator suggests character names, and View > Writing statistics shows how much you write each day and in this session, your history by day, week or month, and how close each scene and chapter is to its word target.',
      'Group chapters into acts, or make the project a series of books, in Settings > Story. You can turn either on at any time without losing work.'
    ]
  ],
  [
    'The Codex',
    [
      'The Codex holds your characters, plots, locations, World Notes and knowledge. Each has its own page and document, and the Codex section of the rail opens them.',
      'File any Codex entry into categories with the button at the top of its sidebar, add folders inside a category, and drag an entry onto a category or folder to move it there.',
      'Locations, plots and World Notes nest: drag one onto the middle of another of the same kind to put it inside, or onto empty space in the list to bring it back to the top. Collapse any record with children using its arrow.',
      'Drag a record onto the top or bottom edge of another to place it above or below. The sort button above each list sorts by name, date created or date edited; your own drag order stays saved until you choose Clear sort order.',
      'Type @ in any document to link to another entry, and see which pages link back.',
      'Knowledge tracks what each character knows as of any scene.',
      'Character and world note pages show how often each is mentioned across your scenes.'
    ]
  ],
  [
    'Finishing',
    [
      'Page view shows your book as 6 \u00d7 9 inch pages or as a standard manuscript.',
      'Export a standard manuscript in Word for agents and publishers, or a print interior and an EPUB ebook for self-publishing.',
      'Export an outline: every chapter with its scenes and their summaries, in Word or Markdown.',
      'Choose chapter heading styles and, for the book interior, a font, size, line spacing and page size. Save them as presets.',
      'Add footnotes with Format > Insert footnote (Ctrl+Alt+F). Click a footnote number to edit it.'
    ]
  ],
  [
    'Look and layout',
    [
      'Drag the edge of either sidebar to resize it, and double-click the edge to reset it. Hide the left sidebar with Ctrl+[ and the right panel with Ctrl+], or use the arrow on the edge.',
      'The rail on the left opens every view. Show its labels with the button at the bottom, or press Ctrl+1 to Ctrl+9.',
      'Choose a theme in Settings > Appearance, or make your own: pick a background and an accent, and Skaldry picks readable text and the remaining colors.',
      'Zoom the whole window with Ctrl+= and Ctrl+-, and reset it with Ctrl+0.'
    ]
  ],
  [
    'Your files',
    [
      'Each project is a folder on your computer, with one Markdown file per scene, character and note, so your book stays readable without Skaldry.',
      'Switch between projects with File > Switch project (Ctrl+O).'
    ]
  ]
];
const HELP_WALKS = [
  [
    'Start a book',
    [
      'Choose File > New project and name it. Skaldry creates a folder for the book.',
      'In Write, click New chapter, then the + beside the chapter to add a scene.',
      'Click the scene title to name it, add a one-line summary under it, and start writing.',
      'Use the side panel on the right for the point of view, status, location and word target.'
    ]
  ],
  [
    'Plan on the Board',
    [
      'Open the Board and choose how to group the cards, for example by Chapters.',
      'Drag a card to another column to move the scene. Hold Ctrl or Alt while dropping to add it to a second plot or character instead.',
      'Use New scene at the bottom of a column to add a scene there, and the \u22ef in a column\u2019s corner to delete it.'
    ]
  ],
  [
    'Build your Codex',
    [
      'Open Characters and click New character. Write in the page below the name, which starts from your character template.',
      'Choose a category from the Category field, or New category to make one.',
      'Pick a category, such as Government in World Notes, to start from that category\u2019s headings.',
      'Drag entries between categories and folders in the sidebar, drag a location onto another to put it inside, and double-click a name to rename it.'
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
    'Add your own fields',
    [
      'Open Settings > Organize, and under Custom fields choose a kind of record, such as Scenes.',
      'Click Add a field, name it (for example Goal), and choose text, a number, yes or no, or a list of choices.',
      'The field appears in a Fields section on every record of that kind, ready to fill in. For scenes and chapters, that section is in the side panel in Write.',
      'To see scene or chapter fields side by side, open the Outline table and pick them under Columns.'
    ]
  ],
  [
    'Track what characters know',
    [
      'Open Knowledge and click New fact. Give it a name such as \u201cThe logbook was stolen\u201d.',
      'For each character, choose the scene where they learn it, or that they knew it before the story.',
      'While writing a scene, the side panel lists what its point-of-view character knows by the end of it.'
    ]
  ],
  [
    'Use comments and split view',
    [
      'Select a passage in a scene, right-click it and choose Add comment.',
      'Type your note in the side panel. Click the quoted passage to jump back to it, and Resolve when it is done.',
      'Click the split view button above a scene and choose any record to keep it open beside your writing.'
    ]
  ],
  [
    'Export your manuscript',
    [
      'Choose File > Export manuscript.',
      'For agents and publishers, pick Manuscript, fill in your contact details, and download the Word file.',
      'For self-publishing, pick Book, fill in the front and back matter, and download the print interior or the EPUB.',
      'Preview in Page view first to check how chapters break across pages.'
    ]
  ]
];
function helpView(main) {
  const tab = uiState.helpTab || 'Features',
    page = h('div', {
      className: 'page help'
    });
  main.append(h('section', {}, page));
  page.append(
    h(
      'div',
      {
        className: 'record-header compact'
      },
      h('h3', {}, 'Help')
    ),
    h(
      'div',
      {
        className: 'view-toolbar'
      },
      h(
        'div',
        {
          className: 'seg compact'
        },
        ['Features', 'Walkthroughs'].map(k =>
          makeButton(
            k,
            () => {
              uiState.helpTab = k;
              render();
            },
            tab === k ? 'on' : ''
          )
        )
      )
    )
  );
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
