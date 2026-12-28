// The pages before and after the story: half title, title, copyright, dedication, epigraph, contents,
// acknowledgments, about the author, also by, and any the author adds. This file knows what each page is, what is
// on it and how it is set. views/book-pages.js is the screen for them, and export.js and page-view.js draw them.
//
// Half title, title, copyright and contents pages are filled in by Skaldry, from the book details in the export
// options and from the chapters. The rest hold what the author writes. A page becomes a record of type "bookpage"
// the first time it is changed. The ones every book starts with have fixed ids, so two windows can't make one
// each. Which pages are in print and in the ebook, and in what order, is `pages` in the export options.
'use strict';

const BOOK_PAGES_VIEW = 'Book pages';
const PAGE_POSITIONS = [
    ['top', 'Top of the page'],
    ['third', 'A third of the way down'],
    ['middle', 'Middle of the page'],
    ['foot', 'Foot of the page']
  ],
  PAGE_ALIGNMENTS = [
    ['justify', 'Like the story'],
    ['left', 'Left'],
    ['center', 'Centered'],
    ['right', 'Right']
  ],
  PAGE_LOOKS = [
    ['regular', 'Regular'],
    ['italic', 'Italic'],
    ['small', 'Small']
  ];

// side: before or after the story. show: in print, in the ebook. recto: starts on a right-hand page.
// roman: numbered with small roman numerals when it comes before the story. epub: its name in an EPUB file.
const headed = { at: 'third', align: 'justify', look: 'regular' };
const PAGE_KINDS = {
  half: { name: 'Half title', side: 'front', show: [true, false], filled: true, recto: true, at: 'third', align: 'center' },
  title: {
    name: 'Title page',
    side: 'front',
    show: [true, true],
    filled: true,
    recto: true,
    at: 'third',
    align: 'center',
    epub: 'titlepage'
  },
  copyright: {
    name: 'Copyright',
    side: 'front',
    show: [true, true],
    filled: true,
    at: 'foot',
    align: 'left',
    look: 'small',
    epub: 'copyright-page',
    hint: 'Your copyright notice'
  },
  dedication: {
    name: 'Dedication',
    side: 'front',
    show: [true, true],
    recto: true,
    at: 'third',
    align: 'center',
    look: 'italic',
    epub: 'dedication',
    hint: 'For\u2026'
  },
  epigraph: {
    name: 'Epigraph',
    side: 'front',
    show: [true, true],
    at: 'third',
    align: 'center',
    look: 'italic',
    epub: 'epigraph',
    hint: 'The words you are quoting'
  },
  contents: {
    name: 'Table of contents',
    side: 'front',
    show: [false, false],
    filled: true,
    recto: true,
    at: 'third',
    align: 'left',
    heading: 'Contents'
  },
  ack: {
    ...headed,
    name: 'Acknowledgments',
    side: 'back',
    show: [true, true],
    recto: true,
    heading: 'Acknowledgments',
    epub: 'acknowledgments',
    hint: 'Who helped, and how'
  },
  about: {
    ...headed,
    name: 'About the author',
    side: 'back',
    show: [true, true],
    recto: true,
    heading: 'About the Author',
    epub: 'backmatter',
    hint: 'A short bio, in the third person'
  },
  alsoby: {
    ...headed,
    name: 'Also by',
    side: 'back',
    show: [true, true],
    align: 'center',
    heading: () => 'Also by ' + (exportOptions().author || 'the Author'),
    epub: 'backmatter',
    hint: 'One title on each line'
  },
  // The ones below are added by hand. `note` says what each is for, and `before` is the page it goes in front of.
  praise: {
    ...headed,
    name: 'Praise',
    side: 'front',
    before: 'page-half',
    recto: true,
    heading: () => 'Praise for ' + (exportOptions().title || 'the Book'),
    note: 'Quotes from reviews and other authors. Usually the first page.',
    hint: 'A quote on one line, who said it on the next'
  },
  foreword: {
    ...headed,
    name: 'Foreword',
    side: 'front',
    recto: true,
    roman: true,
    heading: 'Foreword',
    epub: 'foreword',
    note: 'Written by someone else, and signed by them.'
  },
  preface: {
    ...headed,
    name: 'Preface',
    side: 'front',
    recto: true,
    roman: true,
    heading: 'Preface',
    epub: 'preface',
    note: 'How or why you came to write the book.'
  },
  introduction: {
    ...headed,
    name: 'Introduction',
    side: 'front',
    recto: true,
    roman: true,
    heading: 'Introduction',
    epub: 'introduction',
    note: 'What to know before reading.'
  },
  authornote: {
    ...headed,
    name: 'Author\u2019s note',
    side: 'back',
    before: 'page-ack',
    recto: true,
    roman: true,
    heading: 'Author\u2019s Note',
    note: 'What is true, what you changed, or a content note. Some go before the story.'
  },
  afterword: {
    ...headed,
    name: 'Afterword',
    side: 'back',
    before: 'page-ack',
    recto: true,
    roman: true,
    heading: 'Afterword',
    epub: 'afterword',
    note: 'Looking back on the book once the story is over.'
  },
  glossary: {
    ...headed,
    name: 'Glossary',
    side: 'back',
    before: 'page-ack',
    align: 'left',
    heading: 'Glossary',
    note: 'Words, names and places, one to a line.'
  },
  questions: {
    ...headed,
    name: 'Discussion questions',
    side: 'back',
    align: 'left',
    heading: 'Discussion Questions',
    note: 'For book clubs.'
  },
  excerpt: {
    ...headed,
    name: 'Excerpt',
    side: 'back',
    recto: true,
    heading: 'Coming Next',
    note: 'The opening of your next book.'
  },
  other: { ...headed, name: 'New page', side: 'back', roman: true, heading: 'New Page', note: 'A blank page with a heading of your own.' }
};
const STARTING_PAGES = ['half', 'title', 'copyright', 'dedication', 'epigraph', 'contents', 'ack', 'about', 'alsoby'],
  startingPage = id => STARTING_PAGES.includes(id.slice(5)) && id.startsWith('page-');

// Text typed into the export options before pages had a screen of their own. It is read until a page is first
// changed, and stays in the project's settings after that.
const EARLIER_TEXT = {
  copyright: 'rights',
  dedication: 'dedication',
  epigraph: 'epigraph',
  ack: 'ack',
  about: 'about',
  alsoby: 'alsoBy'
};
const earlierText = kind => (EARLIER_TEXT[kind] ? legacyText(String(exportOptions()[EARLIER_TEXT[kind]] || '')) : '');

const pageKind = id =>
  startingPage(id) ? id.slice(5) : records[id] && PAGE_KINDS[records[id].kind] ? records[id].kind : 'other';
// A page as it stands: what its record says, or what its kind starts with.
function bookPage(id) {
  const kind = pageKind(id),
    k = PAGE_KINDS[kind],
    x = records[id] || { source: kind === 'epigraph' ? plainToStored(exportOptions().epiAttr) : '' },
    text = records[id] ? x.text || '' : earlierText(kind),
    given = typeof k.heading === 'function' ? k.heading() : k.heading || '',
    allowed = (list, v, usual) => (list.some(([key]) => key === v) ? v : usual);
  return {
    id,
    kind,
    text,
    source: x.source || '',
    heading: typeof x.heading === 'string' ? x.heading.trim() : given,
    given,
    at: allowed(PAGE_POSITIONS, x.at, k.at),
    align: allowed(PAGE_ALIGNMENTS, x.align, k.align),
    look: allowed(PAGE_LOOKS, x.look, k.look || 'regular'),
    recto: typeof x.recto === 'boolean' ? x.recto : !!k.recto,
    // A copyright page the author worded, instead of the one made from the book details.
    own: kind === 'copyright' && (records[id] ? !!x.own : !!text.trim())
  };
}
// The name in the list of pages: what kind it is, or its heading if the author gave it one.
function pageName(id) {
  const x = records[id];
  return (x && typeof x.heading === 'string' && x.heading.trim()) || (pageKind(id) === 'other' && x && x.name) || PAGE_KINDS[pageKind(id)].name;
}
// Makes the record of a page that has none yet, holding the page as it stands.
function ensureBookPage(id) {
  if (records[id]) {
    delete records[id].trashed;
    return records[id];
  }
  const { kind, text, source, own } = bookPage(id);
  records[id] = {
    id,
    type: 'bookpage',
    kind,
    created: Date.now(),
    name: PAGE_KINDS[kind].name,
    order: STARTING_PAGES.indexOf(kind) + 1,
    text,
    fmt2: 1,
    fmt3: 1,
    ...(source ? { source } : {}),
    ...(own ? { own } : {})
  };
  saveRecord(id);
  return records[id];
}
function setBookPage(id, key, value) {
  ensureBookPage(id);
  setField(id, key, value);
  // The file and the lists that name records go by the heading.
  if (key === 'heading') setField(id, 'name', pageName(id));
}

// --- which pages, and in what order ---
// The two lists, before the story and after it: { id, print, ebook } each. Pages in the Trash keep their place and
// are marked `gone`. A page the saved lists don't have, such as one restored after they changed, goes to the end.
function pageLists() {
  const saved = exportOptions().pages || {},
    lists = { front: [], back: [] },
    seen = new Set(),
    known = id => startingPage(id) || (records[id] && records[id].type === 'bookpage'),
    add = (side, x) => {
      if (!x || typeof x.id !== 'string' || seen.has(x.id) || !known(x.id)) return;
      seen.add(x.id);
      lists[side].push({
        id: x.id,
        print: !!x.print,
        ebook: !!x.ebook,
        gone: !startingPage(x.id) && !!records[x.id].trashed
      });
    };
  for (const side of ['front', 'back']) if (Array.isArray(saved[side])) saved[side].forEach(x => add(side, x));
  for (const id of [...STARTING_PAGES.map(kind => 'page-' + kind), ...recordsOf('bookpage').map(x => x.id)]) {
    const { side, show = [true, true] } = PAGE_KINDS[pageKind(id)];
    add(side, { id, print: show[0], ebook: show[1] });
  }
  return lists;
}
function savePageLists(lists) {
  const kept = list => list.map(({ id, print, ebook }) => ({ id, print, ebook }));
  setExportOption('pages', { front: kept(lists.front), back: kept(lists.back) });
}
function showPageIn(id, format, on) {
  const lists = pageLists();
  for (const x of [...lists.front, ...lists.back]) if (x.id === id) x[format] = on;
  savePageLists(lists);
}
// Takes a page out of its list and puts it before or after another one, or at the end or start of a side.
function placePage(id, side, target, after) {
  const lists = pageLists(),
    x = [...lists.front, ...lists.back].find(p => p.id === id);
  if (!x || target === id) return;
  lists.front = lists.front.filter(p => p.id !== id);
  lists.back = lists.back.filter(p => p.id !== id);
  const at = lists[side].findIndex(p => p.id === target);
  lists[side].splice(at < 0 ? (after ? lists[side].length : 0) : at + (after ? 1 : 0), 0, x);
  savePageLists(lists);
}
// One step up or down. The step past the end of the first list crosses the story.
function pageStep(id, dir) {
  const lists = pageLists(),
    side = lists.front.some(x => x.id === id) ? 'front' : 'back',
    list = lists[side].filter(x => !x.gone),
    next = list[list.findIndex(x => x.id === id) + dir];
  if (next) return [side, next.id, dir > 0];
  return side === 'front' && dir > 0 ? ['back', null, false] : side === 'back' && dir < 0 ? ['front', null, true] : null;
}
function movePage(id, dir) {
  const step = pageStep(id, dir);
  if (step) placePage(id, ...step);
  return !!step;
}
function addBookPage(kind) {
  const { name, side, before } = PAGE_KINDS[kind],
    lists = pageLists(),
    id = createRecord('bookpage', { kind, name, text: '' });
  // createRecord made it part of the lists; this gives it the place it usually has.
  const target = before && lists[side].some(x => x.id === before) ? before : null;
  placePage(id, side, target, !target);
  return id;
}

// --- what is on a page ---
const copyrightHolder = o => (o.holder || o.author || '').trim();
// The standard wording. A common starting point for fiction, and not legal advice. Each book gives its own ISBN;
// without a format, both are listed.
function copyrightText(format) {
  const o = exportOptions(),
    isbn = [
      [o.isbnPrint, 'print'],
      [o.isbnEbook, 'ebook']
    ].filter(([n, f]) => (n || '').trim() && (!format || f === format)),
    groups = [
      [
        ['Copyright \u00a9', (o.year || '').trim() || new Date().getFullYear(), copyrightHolder(o)].filter(Boolean).join(' '),
        'All rights reserved.'
      ],
      [
        'This is a work of fiction. Names, characters, places and incidents are products of the author\u2019s imagination or are used fictitiously. Any resemblance to actual persons, living or dead, or to events or locales is coincidental.'
      ],
      [
        'No part of this book may be reproduced in any form without written permission from the author, except for brief quotations in a review.'
      ],
      lines(o.credits),
      isbn.map(([n, f]) => 'ISBN ' + n.trim() + (format ? '' : ' (' + f + ')')),
      [(o.edition || '').trim() || 'First edition', (o.publisher || '').trim() && 'Published by ' + o.publisher.trim()].filter(Boolean)
    ];
  return plainToStored(
    groups
      .filter(g => g.length)
      .map(g => g.join('\n'))
      .join('\n\n')
  );
}
const seriesLine = o => {
  const name = (o.series || '').trim(),
    n = (o.seriesNumber || '').trim();
  return name && n ? name + (/^\d/.test(n) ? ', Book ' : ', ') + n : name;
};
// What the contents page lists: every heading in the file, in order.
function contentsHeadings(format) {
  const o = exportOptions(),
    heads = side =>
      pagesIn(format, side, true)
        .filter(p => p.heading && p.kind !== 'contents')
        .map(p => p.heading),
    story = o.chapters
      ? bookChapters()
          .filter(c => !(o.skip || []).includes(c.id))
          .map(c => chapterHeading(c, chapterNumber(c)))
      : [];
  return [...heads('front'), ...story, ...heads('back')].filter(t => String(t || '').trim());
}
// The lines of a page, each { role, st, t, al, gap }. role names the parts of a title page and an epigraph's
// source, st is Body, List or Sub as in the story, al is the line's own alignment, and gap is a blank line above.
function pageLines(page, format) {
  const o = exportOptions(),
    line = (role, text) => (String(text || '').trim() ? [{ role, st: 'Body', t: plainToStored(text.trim()) }] : []);
  if (page.kind === 'half') return line('half', o.title || 'Untitled');
  if (page.kind === 'title')
    return [
      ...line('title', o.title || 'Untitled'),
      ...line('subtitle', o.subtitle),
      ...line('author', o.author),
      ...line('series', seriesLine(o)),
      ...line('publisher', o.publisher)
    ];
  if (page.kind === 'contents') return contentsHeadings(format).map(t => ({ role: 'entry', st: 'Body', t: plainToStored(t) }));
  const text = page.kind === 'copyright' && !page.own ? copyrightText(format === 'text' ? '' : format) : page.text,
    out = [];
  let gap = false;
  for (const l of numberFootnotes(text.replace(/\[\[([^\]\n]+)\]\]/g, '$1'), records[page.id]).split('\n')) {
    if (/^!\[\]\(asset:/.test(l)) continue;
    const [st, t, al] = lineParts(l);
    if (!t) gap = !!out.length;
    else {
      out.push({ st, t, al, gap });
      gap = false;
    }
  }
  if (out.length && page.source.trim()) out.push({ role: 'source', st: 'Body', t: page.source.trim() });
  return out;
}
// The pages an export has on one side of the story, in order, with their lines. format is print, ebook or text.
// Pages with nothing on them are left out. `bare` leaves the lines off, for listing the headings.
function pagesIn(format, side, bare) {
  const out = [];
  for (const x of pageLists()[side]) {
    if (x.gone || !(format === 'text' ? x.print || x.ebook : x[format])) continue;
    const page = bookPage(x.id);
    if (format === 'text' && (page.kind === 'half' || page.kind === 'contents')) continue;
    if (page.kind === 'contents' ? !bare && !contentsHeadings(format).length : isEmptyPage(page)) continue;
    // The first page after the story starts on a right-hand page unless the author said otherwise.
    const record = records[x.id];
    if (side === 'back' && !out.length && !(record && typeof record.recto === 'boolean')) page.recto = true;
    out.push({ ...page, side, roman: side === 'front' && !!PAGE_KINDS[page.kind].roman, lines: bare ? [] : pageLines(page, format) });
  }
  return out;
}
// A page where it stands in the print book, for the screen: whether it starts on a right-hand page can depend on that.
function pageInPlace(id) {
  const side = pageLists().front.some(x => x.id === id) ? 'front' : 'back';
  return { ...(pagesIn('print', side, true).find(p => p.id === id) || bookPage(id)), side };
}
const isEmptyPage = page =>
  !PAGE_KINDS[page.kind].filled || page.own ? !plainText(page.text).replace(/!\[\]\(asset:\w+\)/g, '').trim() : false;

// --- drawing a page on screen, for Page view and the screen ---
// One block of a page as { cls, t, al, top }. Page view flows them like the story's.
function pageBlocks(page) {
  const sink = page.at === 'third',
    out = page.heading ? [{ cls: 'h1' + (sink ? ' at-third' : ' at-top'), t: plainToStored(page.heading) }] : [];
  let prose = false;
  for (const l of page.lines) {
    const flows = page.align === 'justify' && !l.role && l.st === 'Body';
    out.push({
      cls: [
        l.role ? 'bp-' + l.role : l.st === 'Sub' ? 'h2' : flows && prose ? '' : 'cont',
        page.look !== 'regular' && !l.role ? 'bp-' + page.look : '',
        l.gap && !flows ? 'bp-gap' : '',
        !out.length && sink ? 'bp-sink' : ''
      ]
        .filter(Boolean)
        .join(' '),
      t: l.t,
      al: l.al || (l.role === 'entry' ? '' : page.align)
    });
    prose = flows;
  }
  return out;
}
// A line of the contents page: the heading, a row of dots and the page number, which Page view fills in.
const contentsEntryHtml = t => '<span>' + escapeHtml(plainText(t)) + '</span><i></i><b></b>';
