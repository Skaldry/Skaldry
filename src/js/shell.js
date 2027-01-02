// The frame around every view: rendering, navigation, header, menus, footer, and deleting.
'use strict';

const openRecord = id => {
  view = 'Write';
  uiState.Write = id;
  render();
};
function goToRecord(x) {
  if (x.type === 'scene' || x.type === 'chapter') return openRecord(x.id);
  // Acts and books have no page of their own; show them where they live.
  if (x.type === 'act' || x.type === 'book') {
    if (x.type === 'book') return setCurrentBook(x.id);
    view = 'Write';
    return render();
  }
  if (x.type === 'task') return openTask(x.id);
  if (x.type === 'concept') return goToScreen(CONCEPT_VIEW);
  if (x.type === 'bookpage') return openBookPages(x.id);
  if (x.type === 'idea') return openIdea(x.id);
  if (x.type === 'ideaboard') {
    view = IDEA_VIEW;
    uiState[view] = x.id;
    return render();
  }
  if (x.type === 'event') {
    view = 'Timeline';
    uiState.ev = x.id;
    return render();
  }
  view = VIEWS[x.type];
  uiState[view] = x.id;
  render();
}
// A new window's address says what it opens with: #<record> or #view=<screen>. See openInNewWindow.
function route() {
  const [what] = location.hash.slice(1).split('&'),
    screen = what.startsWith('view=') && decodeURIComponent(what.slice(5));
  if (screen) {
    if (RAIL_ICONS[screen] || MENU_SCREENS.has(screen)) goToScreen(screen);
    return;
  }
  const x = records[decodeURIComponent(what)];
  if (x && !x.trashed && LABEL[x.type]) goToRecord(x);
}
function goToScreen(v) {
  view = v;
  render();
}
let openMenu = null;
// Saving is automatic; this is for anyone who likes to press Ctrl+S. It says so only once it is true.
const saveNow = async () => {
  saveFailing = false;
  await writeAllRecords();
  if (!hasUnsaved()) setStatus('All changes saved');
};
function menubar() {
  const M = menus();
  return h(
    'div',
    {
      className: 'menubar',
      role: 'menubar'
    },
    Object.keys(M).map(n =>
      h(
        'div',
        {
          className: 'menu-item'
        },
        h(
          'button',
          {
            className: openMenu === n ? 'on' : '',
            'aria-haspopup': 'menu',
            'aria-expanded': String(openMenu === n),
            onmousedown: e => e.preventDefault(),
            onclick: () => {
              openMenu === n ? hideMenu() : showMenu(n);
            },
            onmouseenter: () => {
              if (openMenu && openMenu !== n) {
                showMenu(n);
              }
            }
          },
          menuName(n)
        ),
        openMenu === n
          ? h(
              'div',
              {
                className: 'menu-list',
                role: 'menu',
                onmousedown: e => {
                  if (e.target.closest('button')) e.preventDefault();
                },
                onmouseover: hoverMenu
              },
              M[n].filter(Boolean).map(record =>
                record === '-'
                  ? h('hr')
                  : record instanceof Node
                    ? record
                    : record.choices
                      ? submenuParent(record)
                      : h(
                        'button',
                        {
                          role: 'menuitem',
                          disabled: !!record[3],
                          title: record[3] === true ? 'Click into your writing first' : record[3] || '',
                          onclick: () => {
                            hideMenu();
                            record[2]();
                          }
                        },
                        h('span', {}, record[0]),
                        h('kbd', {}, record[1])
                      )
              )
            )
          : null
      )
    )
  );
}
let liveCountTimer = null;
// The right panel steps aside by itself in windows narrower than 1200px and comes back when the window
// is wider (#62). Your own choice wins: rhide is whether you hid it, and rnarrow says you asked for it
// in a narrow window too.
const NARROW_WINDOW = '(max-width: 1199px)';
const isNarrow = () => typeof matchMedia === 'function' && !!matchMedia(NARROW_WINDOW).matches;
const sideOpen = () => !prefs.rhide && (!isNarrow() || !!prefs.rnarrow);
function setSide(v) {
  if (isNarrow()) {
    setPref('rnarrow', !!v);
    if (v) setPref('rhide', false);
  } else setPref('rhide', !v);
  render();
}
{
  const mq = typeof matchMedia === 'function' && matchMedia(NARROW_WINDOW);
  if (mq && mq.addEventListener) mq.addEventListener('change', () => ready && render());
}
let lastView = null,
  backTo = null;
let renderedKey = '';
// The parts of a screen that scroll on their own. In a narrow window the page as a whole scrolls too.
const SCROLLERS = 'nav,section,aside,.entry-details,.task-board,.wide,.entries-list';
// How far screens were scrolled when a menu screen such as Help took their place, for the way back.
let placesLeft = {};
function render() {
  if (view !== lastView) {
    if (!MENU_SCREENS.has(view)) uiState.templateFromSettings = false;
    if (MENU_SCREENS.has(view) && !MENU_SCREENS.has(lastView)) backTo = lastView;
    // The mind map always opens for looking, with nothing to drag by accident.
    if (lastView === MAP_VIEW) mapState().editing = false;
    if (lastView === IDEA_VIEW) finishIdea();
    lastView = view;
  }
  searchInput.value = uiState.q || '';
  if (ready && !uiState.routed) {
    uiState.routed = 1;
    route();
  }
  if (ready) settleEntry();
  const hd = $('header'),
    main = $('main');
  // Keep the sidebar's scroll while the view stays the same, and the page's scroll while the record does.
  const here = view + '|' + (view === 'Write' ? uiState.Write : uiState[view] || ''),
    sameView = view === renderedKey.split('|')[0],
    sameRecord = here === renderedKey,
    places = [main, ...main.querySelectorAll(SCROLLERS)].map(e => [e.scrollTop, e.scrollLeft, e.tagName]),
    onWork = !MENU_SCREENS.has(view);
  if (!sameRecord && !onWork) placesLeft[renderedKey] = places;
  const back = !sameRecord && ((returning && returning.scroll) || (onWork && placesLeft[here])),
    scroll = back || places.map(p => ((p[2] === 'NAV' ? sameView : sameRecord) ? p : null));
  if (onWork) placesLeft = {};
  // A shortcut can leave the page while a name is being typed. This finishes the name, as a click elsewhere would.
  const naming = main.querySelector('textarea.title:focus');
  holdCursor();
  if (ready) notePlaces(places);
  if (naming && !sameRecord) naming.blur();
  renderedKey = here;
  drawHeader();
  main.replaceChildren();
  main.className = '';
  nameWindow();
  if (!ready) return;
  const SCREENS = {
    Write: writeView,
    Board: boardView,
    Outline: outlineView,
    Build: buildView,
    Search: searchView,
    Timeline: timelineView,
    'Mind map': mindMapView,
    'Idea board': ideaBoardView,
    Trash: trashView,
    Pages: pageView,
    Templates: templatesView,
    Help: helpView,
    Stats: statsView,
    'Free write': freeWriteView,
    [CONCEPT_VIEW]: storyConceptView,
    [BOOK_PAGES_VIEW]: bookPagesView,
    Tasks: tasksView,
    Revisit: revisitView,
    Polish: polishView
  };
  // An open task is drawn over the page by tasksView.
  document.querySelectorAll('.sheet-scrim').forEach(el => el.remove());
  (SCREENS[view] || recordView)(main);
  animateView();
  decorateView();
  [main, ...main.querySelectorAll(SCROLLERS)].forEach((e, i) => {
    if (scroll[i]) [e.scrollTop, e.scrollLeft] = scroll[i];
  });
  focusNewName();
  returnCursor();
}
// A record made with New opens with its name selected, so typing replaces "New character".
function focusNewName() {
  const id = namingId;
  namingId = null;
  const el = id && document.querySelector('textarea.title[data-rid="' + id + '"]');
  if (!el) return;
  el.focus();
  el.select();
}
function drawFooter() {
  recordWritingHistory();
  const scene = records[uiState.Write],
    p = [
      h(
        'span',
        {
          id: 'st',
          role: 'status'
        },
        status
      )
    ];
  if (ready) {
    if (view === 'Write' && scene && !scene.trashed && countsOn()) {
      if (scene.type === 'scene')
        p.push(
          h('span', {}, 'Scene ', h('strong', {}, formatNumber(words(scene.text)))),
          h('span', {}, 'Chapter ', h('strong', {}, formatNumber(chapterWords(scene.parent))))
        );
      else p.push(h('span', {}, 'Chapter ', h('strong', {}, formatNumber(chapterWords(scene.id)))));
    }
    const t = total();
    p.push(
      countsOn()
        ? h(
            'button',
            {
              className: 'fgoal',
              title: 'Writing statistics',
              'data-view': 'Stats',
              onclick: () => ((view = 'Stats'), render())
            },
            'Novel ',
            h('strong', {}, formatNumber(t))
          )
        : null,
      goalOn()
        ? h(
            'button',
            {
              className: 'fgoal',
              title: 'Set your daily word goal',
              onclick: openGoal
            },
            'Today ',
            h('strong', {}, formatNumber(wordsToday())),
            prefs.goal ? ' of ' + formatNumber(prefs.goal) : ', set a goal'
          )
        : null
    );
  }
  footer.replaceChildren(
    ...[
      ...p,
      h('span', {
        className: 'fsp'
      })
    ].filter(Boolean)
  );
}
function liveCounts() {
  clearTimeout(liveCountTimer);
  liveCountTimer = setTimeout(() => {
    document.querySelectorAll('nav [data-id]').forEach(b => {
      const x = records[b.dataset.id],
        w = b.querySelector('.item-count');
      if (x && w) w.textContent = formatNumber(x.type === 'chapter' ? chapterWords(x.id) : words(x.text));
    });
    const t = $('#novelwc');
    if (t) t.textContent = formatNumber(seriesOn() ? bookWords() : total());
    drawFooter();
  }, 250);
}
function refToggle() {
  if (records[uiState.ref]) {
    uiState.ref = '';
    render();
  } else
    pickEntry(
      'Show in the reference panel',
      x => {
        uiState.ref = x.id;
        // Free write keeps its page; anywhere else the panel opens beside the scene in Write.
        if (view !== 'Free write') view = 'Write';
        render();
      },
      [...recordsOf('concept'), ...entries()]
    );
}
function openPageView() {
  view = 'Pages';
  render();
}
function openHelp() {
  uiState.helpTab = 'Features';
  goToScreen('Help');
}
function showKeys() {
  const K = [
    [
      'General',
      [
        ['Ctrl+S', 'Save now'],
        ['Ctrl+Z, Ctrl+Y', 'Undo, redo'],
        ['Ctrl+X, Ctrl+C, Ctrl+V', 'Cut, copy, paste, with formatting, links and footnotes'],
        ['Ctrl+Shift+V', 'Paste only the words'],
        ['Ctrl+A', 'Select all of the text you are in'],
        ['Ctrl+P', 'Page view, for printing'],
        ['Ctrl+O', 'Switch project'],
        ['Ctrl+,', 'Settings'],
        ['F1', 'Help'],
        ['Ctrl+/', 'This list of shortcuts'],
        ['F11', 'Focus mode, and back'],
        ['F10', 'Open the File menu, then use the arrow keys'],
        ...(isMac()
          ? []
          : [
              ['Alt', 'Go to the menu bar, then use the arrow keys or an underlined letter'],
              ['Alt+F, Alt+E, Alt+V, Alt+O, Alt+H', 'Open the File, Edit, View, Format or Help menu']
            ]),
        ['Esc', 'Close a menu or window, leave focus mode, or go back from a screen such as Help'],
        ['Delete', 'Move the selected item to the Trash, or delete the selected category or folder']
      ]
    ],
    [
      'Getting around',
      [
        ['Ctrl+Shift+K', 'Command palette: go to any page or run any command by name'],
        ['Alt+\u2190', 'Back to the page or screen you were on before'],
        ['Ctrl+1 to Ctrl+9', 'Go to Write, Board, Outline, Timeline, then Characters to Knowledge'],
        ['Alt+1 to Alt+8', 'Go to Free write, Tasks, Idea boards, Story concept, Research, Mind map, Revisit, Front and back matter'],
        ['Ctrl+[', 'Collapse or expand the rail'],
        ['Ctrl+]', 'Hide or show the right panel'],
        ['Ctrl+Shift+A', 'Collapse or expand everything in the list, on Write and the Codex screens'],
        ['Ctrl+Shift+D', 'Open or close the reference panel'],
        ['Ctrl+Shift+O', 'New window'],
        ['\u2191 \u2193, Home, End', 'Move through sidebars and the Outline'],
        ['Shift+\u2190 \u2192', 'Narrow or widen a column from its heading in the Outline table'],
        ['F2', 'Rename the selected item, category or folder'],
        ['Enter', 'Finish editing a title or name'],
        ['Tab', 'Next column or card title on the Board'],
        ['Ctrl+\u2191 \u2193', 'Move a task up or down in its column'],
        ['Ctrl+\u2190 \u2192', 'Move a task to the next column'],
        ['Ctrl+\u2191 \u2193', 'Move a page of the front or back matter up or down in its list'],
        ['\u2191 \u2193', 'Move between scenes at the edge of a scene on a chapter page'],
        ['\u2190 \u2191 \u2192 \u2193', 'Go to the nearest entry on the mind map'],
        ['Enter', 'Edit the selected entry on the mind map'],
        ['Shift+\u2190 \u2191 \u2192 \u2193', 'Move the selected entry while editing the map\u2019s layout'],
        ['+, - and 0', 'Zoom the mind map in or out, or fit it all in'],
        ['Ctrl+mouse wheel', 'Zoom the mind map, an idea board or the Timeline (or pinch on a trackpad)'],
        ['Shift+mouse wheel', 'Scroll the mind map, an idea board or the Timeline sideways'],
        ['Ctrl+= and Ctrl+-', 'Zoom in or out'],
        ['Ctrl+0', 'Actual size']
      ]
    ],
    [
      'Writing',
      [
        [
          'Ctrl+N',
          'New scene, or a new entry, event or task on those screens (a note on an idea board, a menu on the mind map)'
        ],
        ['Ctrl+Shift+N', 'New chapter'],
        ['Ctrl+Shift+U', 'Unassign the scene from its chapter'],
        ['@', 'Link to an entry, or fill in a name in a title'],
        ['Ctrl+Shift+M', 'Add a comment, or open the one at the cursor'],
        ['Ctrl+Shift+R', 'Flag the selected text to revisit'],
        ['Tab, Shift+Tab', 'Indent the paragraph or the selected ones, or take the indent off'],
        ['F6, Shift+F6', 'Leave the text for the next or previous button or box'],
        ['Ctrl+Enter', 'Save and close a comment or a revisit note'],
        ['Ctrl+Shift+F', 'Insert a footnote'],
        ['Ctrl+Shift+Y', 'Version history of the open page'],
        ['Ctrl+Shift+P', 'Send the selected text to an idea board']
      ]
    ],
    [
      'Idea boards',
      [
        ['Double-click', 'Add a note, or write in one'],
        ['\u2190 \u2191 \u2192 \u2193', 'Go to the nearest note'],
        ['Enter', 'Write in the selected note, or open an entry\u2019s card'],
        ['Ctrl+Enter', 'Make a new note connected to this one'],
        ['Ctrl+\u2190 \u2191 \u2192 \u2193', 'Move the selected notes'],
        ['L', 'Select the selected note\u2019s lines, one after another'],
        ['Shift+click, or drag a box', 'Select several notes'],
        ['Ctrl+A', 'Select everything on the board'],
        ['Delete', 'Delete the selected notes or line'],
        ['Space and drag', 'Move around the board'],
        ['Enter, in the panel\u2019s search box', 'Add the first match to the board'],
        ['+, - and 0', 'Zoom in or out, or fit it all in']
      ]
    ],
    [
      'Formatting',
      [
        ['Ctrl+B, Ctrl+I, Ctrl+U', 'Bold, italic, underline'],
        ['Ctrl+Shift+X', 'Strikethrough'],
        ['Ctrl+L, Ctrl+E, Ctrl+R', 'Align left, center, right'],
        ['Ctrl+J', 'Justify'],
        ['Ctrl+Shift+8, Ctrl+Shift+7', 'Bulleted list, numbered list'],
        ['Ctrl+\\', 'Clear formatting'],
        ['# or ## and a space', 'Heading 1 or Heading 2, at the start of a line'],
        ['- or 1. and a space', 'Bulleted or numbered list, at the start of a line'],
        ['*words*, **words**, ~~words~~', 'Italic, bold, strikethrough']
      ]
    ],
    [
      'Free write',
      [
        ['Ctrl+Shift+S', 'Make a scene from the selected text'],
        ['Ctrl+Shift+B, Ctrl+Shift+E', 'Mark where a scene begins and ends']
      ]
    ],
    [
      'Finding',
      [
        ['Ctrl+F', 'Find in this page'],
        ['F3 or Ctrl+G', 'Next match'],
        ['Shift+F3 or Ctrl+Shift+G', 'Previous match'],
        ['Ctrl+K', 'Search the whole project'],
        ['Tab', 'Change the filter while searching'],
        ['Ctrl+H', 'Find and replace']
      ]
    ],
    [
      'Polishing',
      [
        ['F7', 'Polish: repeated words, overused phrases and dialogue tags'],
        ['\u2191 \u2193, Enter', 'Move through what Polish found, and open one in its scene'],
        ['F3, Shift+F3', 'Next or previous find while the Polish bar is open'],
        ['Ctrl+Shift+L', 'Read aloud from the cursor, or pause'],
        ['Esc', 'Stop reading, or close the Polish bar']
      ]
    ]
  ];
  openDialog(
    'Keyboard shortcuts',
    [
      ...K.flatMap(([group, rows]) => [
        h('h3', { className: 'keys-group' }, group),
        ...rows.map(([k, d]) => h('div', { className: 'krow' }, h('span', {}, d), h('kbd', {}, k)))
      ]),
      h('p', { className: 'muted keys-note' }, 'On a Mac, use Cmd in place of Ctrl.'),
      doneBtn()
    ],
    true
  );
}
function showAbout() {
  openDialog('About Skaldry', [
    h('img', {
      className: 'aboutlogo',
      src: 'img/logo.png',
      alt: ''
    }),
    h(
      'p',
      {},
      'Skaldry is a writing app for novelists. It keeps your draft and your planning in one place: scenes and chapters, a board and an outline, a timeline, and a Codex of your characters, plots, locations, World Notes and what each character knows.'
    ),
    h(
      'p',
      {},
      'Your book lives in a folder on your computer as plain Markdown files, one per scene, character and note. You can open them in any text editor, keep them in a synced folder, or track them with Git.'
    ),
    h(
      'p',
      {},
      'The name comes from the skalds, the poets of the Viking Age who composed and kept their people\u2019s stories.'
    ),
    h(
      'p',
      {
        className: 'muted about-version'
      },
      'Free and open source under the MIT License.'
    ),
    doneBtn()
  ]);
  // The version comes from the app itself (tauri.conf.json), so it can't fall out of step with a release.
  const app = window.__TAURI__ && window.__TAURI__.app;
  if (app && app.getVersion)
    app
      .getVersion()
      .then(v => {
        const p = document.querySelector('.about-version');
        if (p && v) p.textContent = 'Version ' + v + '. ' + p.textContent;
      })
      .catch(() => {});
}
let altArm = false,
  altHeld = false;
function focusItem(n) {
  const its = menuCommands();
  if (its.length) its[((n % its.length) + its.length) % its.length].focus();
}
function openInNewWindow(x) {
  if (store.openWindow('#' + encodeURIComponent(x.id))) return;
  goToRecord(x);
}
function openScreenInNewWindow(v) {
  if (store.openWindow('#view=' + encodeURIComponent(v))) return;
  goToScreen(v);
}
// The record a screen has open as its page. The Board, the Outline and the like show many and have none.
const pageRecord = () => {
  const x = (view === 'Write' || view === IDEA_VIEW || Object.values(VIEWS).includes(view)) && records[uiState[view]];
  return x && !x.trashed ? x : null;
};
// File > New window: the same project, open at the same place.
function newWindow() {
  const x = pageRecord();
  x ? openInNewWindow(x) : openScreenInNewWindow(view);
}
// Each window is named after what is open in it, to tell them apart in the taskbar and when switching.
let windowName = '';
function nameWindow() {
  const x = pageRecord(),
    name = !ready ? 'Skaldry' : [x ? x.name : screenName(view), store.title(), 'Skaldry'].join(' \u00b7 ');
  if (name === windowName) return;
  windowName = document.title = name;
  if (tauri && tauri.window) tauri.window.getCurrentWindow().setTitle(name).catch(() => {});
}
function drawHeader() {
  $('header').replaceChildren(
    h(
      'div',
      {
        className: 'hrow'
      },
      h('button', {
        className: 'brand',
        title: 'About Skaldry',
        'aria-label': 'About Skaldry',
        onclick: () => showAbout()
      }),
      goBackButton(),
      menubar(),
      h(
        'div',
        {
          className: 'ptitle',
          title: ready && store.where ? store.where() : ''
        },
        ready ? store.title() : 'Skaldry'
      ),
      h(
        'div',
        {
          className: 'end' + (view === 'Search' ? ' covered' : '')
        },
        searchBox
      )
    )
  );
  drawFooter();
}
function menus() {
  const off = !canFormat(),
    P2 = store.projects !== false;
  return {
    File: [
      [newHere()[0], 'Ctrl+N', newHere()[1]],
      ['New chapter', 'Ctrl+Shift+N', () => openRecord(createRecord('chapter'))],
      ['New window', 'Ctrl+Shift+O', newWindow, !ready && 'Open a project first'],
      '-',
      ...(P2
        ? [['New project\u2026', '', newProject], ['Switch project\u2026', 'Ctrl+O', switchProject], '-']
        : []),
      ['Save', 'Ctrl+S', saveNow],
      '-',
      ['Manuscript version and status\u2026', '', openManuscriptDetails, !ready],
      ['Import draft\u2026', '', () => $('#imp').click()],
      ['Front and back matter', screenKeys(BOOK_PAGES_VIEW), () => openBookPages()],
      [
        'Export manuscript\u2026',
        '',
        () => {
          view = 'Build';
          render();
        }
      ],
      '-',
      [
        'Trash',
        '',
        () => {
          view = 'Trash';
          render();
        }
      ],
      '-',
      ['Settings\u2026', 'Ctrl+,', () => openSettings()]
    ],
    Edit: [
      ['Undo', 'Ctrl+Z', () => undoRedo('undo')],
      ['Redo', 'Ctrl+Y', () => undoRedo('redo')],
      '-',
      ...editCommands(),
      '-',
      ['Find in this page', 'Ctrl+F', openFind],
      ['Search project', 'Ctrl+K', goToSearchBox],
      [
        'Find and replace',
        'Ctrl+H',
        () => {
          view = 'Search';
          render();
        }
      ],
      ['Polish', 'F7', openPolish],
      [
        reading && reading.playing ? 'Pause reading' : 'Read aloud',
        'Ctrl+Shift+L',
        readAloud,
        !(view === 'Write' && sceneEditors().length) && 'Open a scene first'
      ],
      '-',
      ['Name generator\u2026', '', openNameGenerator],
      ['Templates\u2026', '', () => ((view = 'Templates'), render())],
      ['Dictionary\u2026', '', () => openDictionary(), !ready && 'Open a project first'],
      ['Version history\u2026', 'Ctrl+Shift+Y', () => openHistoryFor(historyTarget()), !historyTarget()],
      '-',
      ['Link to entry\u2026', '@', insertLink, off],
      ['Insert image\u2026', '', insertImageMenu, !canInsertImage()],
      ['Send to idea board', 'Ctrl+Shift+P', sendToIdeas, !canSendToIdeas()],
      '-',
      [
        'Add comment',
        'Ctrl+Shift+M',
        () => commentHere(),
        !(takesComments(commentPage()) || (commentPage() && commentPage().type === 'chapter' && !commentPage().trashed))
      ],
      [
        'Flag for revisit',
        'Ctrl+Shift+R',
        flagSelection,
        !(view === 'Write' && records[uiState.Write] && !records[uiState.Write].trashed)
      ],
      [
        'Insert footnote',
        'Ctrl+Shift+F',
        () => {
          const editorEl = document.querySelector('.prose[data-sid]');
          if (editorEl) insertFootnote(editorEl);
        },
        !(view === 'Write' && records[uiState.Write] && records[uiState.Write].type === 'scene')
      ],
      '-',
      [
        'Unassign scene',
        'Ctrl+Shift+U',
        () => {
          const x = sceneToUnassign();
          if (x) unassignScene(x.id);
        },
        !sceneToUnassign()
      ]
    ],
    View: [
      ['Back', 'Alt+\u2190', goBack, !canGoBack()],
      ['Command palette\u2026', 'Ctrl+Shift+K', openCommandPalette, !ready && 'Open a project first'],
      '-',
      ['Writing statistics', '', () => ((view = 'Stats'), render())],
      ['Formatting toolbar', prefs.tb ? '\u2713' : '', () => (setPref('tb', !prefs.tb), render())],
      ['Word counts', countsOn() ? '\u2713' : '', () => showWordCounts(!countsOn())],
      ['Daily goal', goalOn() ? '\u2713' : '', () => showDailyGoal(!goalOn()), !countsOn()],
      '-',
      ['Page view', 'Ctrl+P', openPageView],
      ['Focus mode', 'F11', enterFocus],
      '-',
      [prefs.rcol ? 'Expand rail' : 'Collapse rail', 'Ctrl+[', toggleRail],
      { name: 'Rail items', choices: railChoices },
      ['Sidebar list', prefs.lhide ? '' : '\u2713', () => togglePane('l')],
      [foldsInList().length && !anyOpenIn(foldsInList()) ? 'Expand all in list' : 'Collapse all in list', 'Ctrl+Shift+A', foldAll, !foldsInList().length && 'Nothing in this list to collapse'],
      ['Right panel', 'Ctrl+]', () => togglePane('r')],
      ['Reference panel', (records[uiState.ref] ? '\u2713 ' : '') + 'Ctrl+Shift+D', refToggle],
      ['Drop caps', dropCapsOn() ? '\u2713' : '', () => setPref('cap', !dropCapsOn()), !HIGHLIGHTS_SUPPORTED],
      ['Bold opening lines', ready && boldOpenings() ? '\u2713' : '', () => setOpeningLine(boldOpenings() ? '' : 'bold'), !ready && 'Open a project first'],
      ['Small caps opening lines', ready && capsOpenings() ? '\u2713' : '', () => setOpeningLine(capsOpenings() ? '' : 'caps'), !ready && 'Open a project first'],
      '-',
      ['Zoom in', 'Ctrl+=', () => uiZoom(1)],
      ['Zoom out', 'Ctrl+-', () => uiZoom(-1)],
      ['Actual size', 'Ctrl+0', () => uiZoom(0)]
    ],
    Format: [
      ['Bold', 'Ctrl+B', () => applyFormat('bold'), off],
      ['Italic', 'Ctrl+I', () => applyFormat('italic'), off],
      ['Underline', 'Ctrl+U', () => applyFormat('underline'), off],
      ['Strikethrough', 'Ctrl+Shift+X', () => applyFormat('strikeThrough'), off],
      '-',
      // Headings can be typed: # or ## and a space at the start of a line.
      ...LINE_STYLES.map(([name, , fn], i) => [name, ['#', '##'][i] || '', fn, off]),
      '-',
      ['Align left', 'Ctrl+L', () => applyFormat('justifyLeft'), off],
      ['Align center', 'Ctrl+E', () => applyFormat('justifyCenter'), off],
      ['Align right', 'Ctrl+R', () => applyFormat('justifyRight'), off],
      ['Justify', 'Ctrl+J', () => applyFormat('justifyFull'), off],
      '-',
      ['Bulleted list', 'Ctrl+Shift+8', () => applyFormat('insertUnorderedList'), off],
      ['Numbered list', 'Ctrl+Shift+7', () => applyFormat('insertOrderedList'), off],
      '-',
      ['First line indent', indentOn() ? '\u2713' : '', () => setPref('ind', !indentOn())],
      '-',
      ['Clear formatting', 'Ctrl+\\', clearFormatting, off]
    ],
    Help: [
      [
        'Features',
        'F1',
        openHelp
      ],
      [
        'Walkthroughs',
        '',
        () => {
          uiState.helpTab = 'Walkthroughs';
          view = 'Help';
          render();
        }
      ],
      ['Keyboard shortcuts', 'Ctrl+/', showKeys],
      '-',
      ...(store.kind === 'folder' ? [['Show project folder', '', () => store.reveal()]] : []),
      ['About Skaldry', '', showAbout]
    ]
  };
}
let animKey = '';
function animateView() {
  const key = view + '|' + (view === 'Write' ? uiState.Write : uiState[view] || '');
  if (key === animKey) return;
  const vchg = animKey.split('|')[0] !== view;
  animKey = key;
  document.querySelectorAll(vchg ? 'main>*' : 'main>section, main>.text-pane>section').forEach(el => {
    el.classList.remove('enter');
    void el.offsetWidth;
    el.classList.add('enter');
  });
}
function recordFrom(el) {
  if (!el || !el.closest) return null;
  if (el.closest('input,textarea,select,[contenteditable="true"]')) return null;
  const ok = x => (x && !x.trashed && LABEL[x.type] ? x : null);
  const c = el.closest('.card');
  if (c) {
    const i = c.querySelector('[data-sid]');
    return ok(i && records[i.dataset.sid]);
  }
  const d = el.closest('[data-id]');
  return ok(d && records[d.dataset.id]);
}
// The right-click menu of a button, a link in the text or a rail icon, all of which lead somewhere. Anything that
// names a record carries its id in data-open, and anything that opens a screen has the screen's name in data-view.
function linkMenu(el) {
  const at = el && el.closest && el.closest('[data-open],[data-view],.wl');
  if (!at) return null;
  const { view: screen, open, link } = at.dataset,
    menu = (here, apart) => [
      ['Open', here],
      ['Open in new window', apart]
    ];
  if (screen) return menu(() => goToScreen(screen), () => openScreenInNewWindow(screen));
  const x = open ? records[open] : entries().find(v => v.name.toLowerCase() === (link || '').toLowerCase());
  return x && !x.trashed ? menu(() => goToRecord(x), () => openInNewWindow(x)) : null;
}
function currentRecord() {
  const p = id => (records[id] && !records[id].trashed && LABEL[records[id].type] ? records[id] : null);
  if (view === 'Write') return p(uiState.Write);
  if (view === 'Outline') return p(uiState.osel);
  if (view === 'Timeline') return p(uiState.ev);
  if (['Characters', 'Plots', 'Locations', 'World Notes', 'Knowledge', 'Mind map'].includes(view))
    return p(uiState[view]);
  return null;
}
function deleteRecord(x) {
  if (x.type === 'place') {
    recordsOf('place')
      .filter(p => p.parent === x.id)
      .forEach(p => setField(p.id, 'parent', x.parent || ''));
    scenes()
      .filter(s => s.loc === x.id)
      .forEach(s => setField(s.id, 'loc', x.parent || ''));
  }
  for (const k of Object.keys(uiState)) if (uiState[k] === x.id) uiState[k] = null;
  trashRecord(x.id);
  render();
}

// A chapter that still has scenes: choose where its scenes go, then delete.
function confirmChapterDelete(x) {
  const ss = recordsOf('scene').filter(s => s.parent === x.id),
    others = bookChapters().filter(c => c.id !== x.id);
  const where = h(
    'select',
    {
      ariaLabel: 'What happens to its scenes'
    },
    h('option', { value: NOT_ASSIGNED }, 'Keep them as Unassigned scenes'),
    others.map(c =>
      h(
        'option',
        {
          value: c.id
        },
        'Move them to \u201c' + c.name + '\u201d'
      )
    ),
    h(
      'option',
      {
        value: ''
      },
      'Move them to the Trash with the chapter'
    )
  );
  openDialog('Delete \u201c' + x.name + '\u201d?', [
    h('p', {}, 'This chapter has ' + ss.length + (ss.length === 1 ? ' scene.' : ' scenes.')),
    h('label', {}, 'Its scenes', where),
    h(
      'div',
      {
        className: 'dact'
      },
      makeButton('Cancel', () => {
        closeDialog();
        render();
      }),
      ' ',
      h(
        'button',
        {
          className: 'danger-btn',
          onclick: () => {
            const to = where.value;
            closeDialog();
            if (to === NOT_ASSIGNED) {
              ss.forEach(s => placeScene(s.id, ''));
              deleteRecord(x);
              return;
            }
            if (to) {
              const last = recordsOf('scene')
                .filter(s => s.parent === to)
                .pop();
              let o = last ? last.order + 1 : Date.now();
              ss.forEach(s => {
                setField(s.id, 'parent', to);
                setField(s.id, 'order', o++);
              });
              deleteRecord(x);
              return;
            }
            // Chapter and scenes go to the Trash together, with one Undo.
            const ids = [...ss.map(s => s.id), x.id];
            ids.forEach(id => {
              records[id].trashed = Date.now();
              saveRecord(id);
            });
            for (const k of Object.keys(uiState)) if (ids.includes(uiState[k])) uiState[k] = null;
            toast(
              x.name + ' and ' + ss.length + (ss.length === 1 ? ' scene' : ' scenes') + ' moved to Trash',
              'Undo',
              () => ids.forEach(id => records[id] && restore(records[id]))
            );
            render();
          }
        },
        'Delete'
      )
    )
  ]);
  const b = document.querySelector('.dialog .danger-btn');
  if (b) b.focus();
}
function confirmDelete(x) {
  if (!x) return;
  if (x.type === 'chapter' && recordsOf('scene').some(s => s.parent === x.id)) return confirmChapterDelete(x);
  if (x.type === 'bookpage' && startingPage(x.id))
    return toast('Every book has this page. To leave it out, untick Print and Ebook in Front and back matter.');
  if (x.type === 'book' && recordsOf('chapter').some(c => c.book === x.id))
    return toast('Move or delete the chapters in \u201c' + x.name + '\u201d first');
  openDialog('Delete \u201c' + x.name + '\u201d?', [
    h(
      'p',
      {},
      x.type === 'ideaboard' && ideasOn(x.id).length
        ? 'This idea board moves to the Trash with ' +
            countOf(ideasOn(x.id).length, 'item') +
            ' on it. You can restore all of it from File > Trash. Entries that have a card on the board are not affected.'
        : 'This ' +
            (LABEL[x.type] || 'item').toLowerCase() +
            ' moves to the Trash, where you can restore it from File > Trash.'
    ),
    h(
      'div',
      {
        className: 'dact'
      },
      makeButton('Cancel', () => {
        closeDialog();
        render();
      }),
      ' ',
      h(
        'button',
        {
          className: 'danger-btn',
          onclick: () => {
            closeDialog();
            deleteRecord(x);
          }
        },
        'Delete'
      )
    )
  ]);
  const b = document.querySelector('.dialog .danger-btn');
  if (b) b.focus();
}
let contextMenu = null;
const closeContextMenu = () => {
  if (contextMenu) {
    contextMenu.remove();
    contextMenu = null;
  }
};
function decorateView() {
  const m = $('main');
  drawBinder();
  drawRail();
  decorateNav();
  decoratePanes();
  liftPaneHeaders(m);
  paintPlotColors();
  paintKeywordDots();
  m.querySelectorAll('nav [data-id]').forEach(b => {
    const x = records[b.dataset.id];
    const dot = x && x.type === 'scene' && !b.querySelector('.status-dot') && statusDot(x);
    if (dot) b.prepend(dot);
  });
  m.querySelectorAll('.outline-row[data-id]').forEach(r => {
    const x = records[r.dataset.id];
    if (!x) return;
    if (x.target && !r.querySelector('.progress')) r.append(progress(x, true));
  });
  drawTabStrip();
  titlePlanningPages();
  drawTimeline();
  paintCommentHL();
  keepCommentCard();
  paintMovedHL();
  drawDropCap();
  drawOpeningLine();
  drawIndents();
  decorateRevisit();
  drawPolishBar();
  drawReadBar();
  drawSpelling();
  if (uiState.find) drawFind();
}
