// Project structure: optional acts and series. Both are project settings that can be switched on at
// any time; switching on wraps the existing chapters (in "Act 1", in "Book 1") so nothing is lost,
// and switching off only hides the grouping, so switching on again restores it.
'use strict';

function projectSettings() {
  if (!records.project)
    records.project = {
      id: 'project',
      type: 'project',
      fields: {}
    };
  return records.project;
}
const seriesOn = () => !!projectSettings().series;
const actsOn = () => !!projectSettings().acts;
function setProjectSetting(key, value) {
  projectSettings()[key] = value;
  saveRecord('project');
}

// --- books ---
const books = () => recordsOf('book');
function currentBook() {
  const id = projectSettings().book,
    list = books();
  return list.find(b => b.id === id) || list[0] || null;
}
function setCurrentBook(id) {
  setProjectSetting('book', id);
  render();
}

// Chapters in reading order: by book, then by act when acts are on, then by their own order.
function allChapters() {
  const chapters = recordsOf('chapter');
  if (!seriesOn() && !actsOn()) return chapters;
  const bookRank = Object.fromEntries(books().map((b, i) => [b.id, i])),
    actRank = Object.fromEntries(recordsOf('act').map((a, i) => [a.id, i])),
    rank = (map, id) => (id in map ? map[id] : 1e9);
  return [...chapters].sort(
    (a, b) =>
      (seriesOn() ? rank(bookRank, a.book) - rank(bookRank, b.book) : 0) ||
      (actsOn() ? rank(actRank, a.act) - rank(actRank, b.act) : 0) ||
      a.order - b.order
  );
}
// The chapters of the book on screen; every chapter when the project is not a series.
function bookChapters() {
  const book = currentBook();
  return seriesOn() && book ? allChapters().filter(c => c.book === book.id) : allChapters();
}
function enableSeries() {
  const p = projectSettings();
  p.series = true;
  if (!books().length) {
    const first = createRecord('book', {
      name: (store.title && store.title()) || 'Book 1',
      order: 1
    });
    recordsOf('chapter').forEach(c => setField(c.id, 'book', first));
    recordsOf('act').forEach(a => setField(a.id, 'book', first));
    p.book = first;
  } else
    // Chapters written while the series was off go into the current book.
    recordsOf('chapter')
      .filter(c => !records[c.book] || records[c.book].trashed)
      .forEach(c => setField(c.id, 'book', currentBook().id));
  saveRecord('project');
  render();
}
function disableSeries() {
  setProjectSetting('series', false);
  render();
}
function addBook() {
  const n = books().length + 1,
    id = createRecord('book', {
      name: 'Book ' + n,
      order: Date.now()
    });
  setCurrentBook(id);
  if (actsOn())
    createRecord('act', {
      name: 'Act 1',
      book: id,
      order: 1
    });
  return id;
}

// --- acts ---
const bookActs = () => {
  const book = currentBook();
  return recordsOf('act').filter(a => !seriesOn() || !book || a.book === book.id);
};
const actOf = chapter => {
  const a = records[chapter.act];
  return actsOn() && a && !a.trashed ? a : null;
};
function enableActs() {
  const p = projectSettings();
  p.acts = true;
  saveRecord('project');
  if (!bookActs().length) {
    const first = createRecord('act', {
      name: 'Act 1',
      order: 1,
      ...(seriesOn() && currentBook()
        ? {
            book: currentBook().id
          }
        : {})
    });
    bookChapters().forEach(c => setField(c.id, 'act', first));
  }
  render();
}
function disableActs() {
  setProjectSetting('acts', false);
  render();
}
function addAct() {
  const n = bookActs().length + 1;
  return createRecord('act', {
    name: 'Act ' + n,
    order: Date.now(),
    ...(seriesOn() && currentBook()
      ? {
          book: currentBook().id
        }
      : {})
  });
}

// --- pickers shown on screens that work one book at a time ---
function bookPicker() {
  if (!seriesOn()) return null;
  const sel = h(
    'select',
    {
      className: 'book-select',
      ariaLabel: 'Book',
      onchange: e => (e.target.value === '\u0000new' ? addBook() : setCurrentBook(e.target.value))
    },
    books().map(b =>
      h(
        'option',
        {
          value: b.id
        },
        b.name
      )
    ),
    h(
      'option',
      {
        value: '\u0000new'
      },
      'New book\u2026'
    )
  );
  sel.value = currentBook() ? currentBook().id : '';
  return h(
    'div',
    {
      className: 'book-bar'
    },
    sel
  );
}

// Book and act fields for a chapter's page and the Outline panel.
function chapterPlacement(chapter) {
  return h(
    'div',
    {
      className: 'chapter-placement'
    },
    seriesOn()
      ? selectField(
          'Book',
          chapter.book || '',
          books().map(b => [b.id, b.name]),
          v => {
            setField(chapter.id, 'book', v);
            const a = records[chapter.act];
            if (a && a.book !== v) setField(chapter.id, 'act', '');
            render();
          }
        )
      : null,
    actsOn()
      ? selectField(
          'Act',
          actOf(chapter) ? chapter.act : '',
          [['', 'No act'], ...bookActs().map(a => [a.id, a.name])],
          v => {
            setField(chapter.id, 'act', v);
            render();
          }
        )
      : null
  );
}

// Settings > Story: acts and series
function projectTab(paint) {
  const p = projectSettings();
  return [
    h(
      'h3',
      {
        className: 'sec'
      },
      'Acts'
    ),
    h(
      'label',
      {
        className: 'ck'
      },
      h('input', {
        type: 'checkbox',
        checked: actsOn(),
        onchange: e => {
          e.target.checked ? enableActs() : disableActs();
          paint();
        }
      }),
      'Group chapters into acts'
    ),
    h(
      'small',
      {},
      'Turning this on puts your existing chapters in Act 1. Turning it off hides acts but keeps them, so you can turn it back on later.'
    ),
    h(
      'h3',
      {
        className: 'sec'
      },
      'Series'
    ),
    h(
      'label',
      {
        className: 'ck'
      },
      h('input', {
        type: 'checkbox',
        checked: seriesOn(),
        onchange: e => {
          e.target.checked ? enableSeries() : disableSeries();
          paint();
        }
      }),
      'This project is a series of books'
    ),
    h(
      'small',
      {},
      'Your characters, plots, locations, World Notes, knowledge and timeline are shared by every book. Turning this on puts everything written so far in Book 1; nothing moves or is lost.'
    ),
    seriesOn()
      ? h(
          'div',
          {
            className: 'book-list'
          },
          books().map(b =>
            h(
              'div',
              {
                className: 'book-line'
              },
              h('input', {
                value: b.name,
                ariaLabel: 'Book name',
                onchange: e => setField(b.id, 'name', e.target.value.trim() || b.name)
              }),
              h(
                'small',
                {
                  className: 'muted'
                },
                recordsOf('chapter').filter(c => c.book === b.id).length + ' chapters'
              )
            )
          ),
          makeButton('Add a book', () => {
            addBook();
            paint();
          })
        )
      : null
  ];
}

// A heading row in a sidebar or outline wherever a new act begins in a chapter list.
function actHeading(list, i, kind) {
  if (!actsOn()) return null;
  const a = actOf(list[i]);
  if (i && a === actOf(list[i - 1])) return null;
  return actRow(a, kind);
}
function actRow(a, kind) {
  const name = a ? a.name : 'No act';
  if (kind === 'outline')
    return h(
      'div',
      {
        className: 'outline-act'
      },
      name
    );
  return h(
    'div',
    {
      className: 'act-heading'
    },
    a
      ? navItem(a, '', false, () => {})
      : h(
          'span',
          {
            className: 'act-none'
          },
          name
        ),
    a
      ? h(
          'button',
          {
            className: 'group-add',
            title: 'New chapter in ' + name,
            'aria-label': 'New chapter in ' + name,
            onclick: () =>
              openRecord(
                createRecord('chapter', {
                  act: a.id
                })
              )
          },
          '+'
        )
      : null
  );
}
// Acts that have no chapters yet, so they still show in the sidebar.
const emptyActs = () => (actsOn() ? bookActs().filter(a => !bookChapters().some(c => c.act === a.id)) : []);
const bookWords = () => bookScenes().reduce((n, s) => n + words(s.text), 0);
