// The Front and back matter screen: the pages before and after the story in order, the open one drawn as it
// prints, and how it is laid out. What the pages are and hold is in features/book-pages.js.
'use strict';

const BOOK_DETAILS = 'details';

function openBookPages(id) {
  if (id) uiState[BOOK_PAGES_VIEW] = id;
  goToScreen(BOOK_PAGES_VIEW);
}

function bookPagesView(main) {
  const lists = pageLists(),
    shown = [...lists.front, ...lists.back].filter(x => !x.gone);
  if (!shown.some(x => x.id === uiState[BOOK_PAGES_VIEW])) uiState[BOOK_PAGES_VIEW] = BOOK_DETAILS;
  const id = uiState[BOOK_PAGES_VIEW],
    details = id === BOOK_DETAILS,
    side = h('div', { className: 'bp-list' }),
    refreshList = () => {
      const at = side.scrollTop;
      side.replaceChildren(...pageRows(id));
      side.scrollTop = at;
    };
  refreshList();
  const sheet = details ? null : pageSheet(id, refreshList);
  drawScreen(
    main,
    screenBar(
      h('span', { className: 'strip-end' }),
      makeButton('Page view', () => {
        pvMode = 'book';
        openPageView();
      }, 'small-button'),
      makeButton('Export\u2026', () => {
        setExportOption('preset', 'book');
        goToScreen('Build');
      }, 'small-button')
    ),
    h(
      'div',
      { className: 'bp-screen' + (details ? ' details' : '') },
      side,
      ...(details ? [bookDetailsForm()] : [sheet.box, pageSettings(id, sheet.draw, refreshList)])
    )
  );
  if (sheet) sheet.ready();
}

// --- the list ---
let pageDrag = null;
function pageRows(open) {
  const lists = pageLists(),
    choose = id => {
      uiState[BOOK_PAGES_VIEW] = id;
      render();
    },
    row = x => {
      const name = pageName(x.id),
        page = bookPage(x.id),
        empty = page.kind === 'contents' ? !contentsHeadings('print').length : isEmptyPage(page),
        tick = (format, words) =>
          h('input', {
            type: 'checkbox',
            checked: x[format],
            ariaLabel: name + ' in the ' + words,
            title: name + ' in the ' + words,
            onchange: e => showPageIn(x.id, format, e.target.checked)
          });
      return h(
        'div',
        {
          className: 'bp-row' + (x.id === open ? ' on' : ''),
          'data-page': x.id,
          draggable: true,
          ondragstart: e => {
            pageDrag = x.id;
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', name);
          },
          ondragend: () => {
            pageDrag = null;
            clearDropMarks();
          }
        },
        h(
          'button',
          {
            className: 'bp-name',
            ...(x.id === open ? { 'aria-current': 'page' } : {}),
            onclick: () => choose(x.id),
            onkeydown: e => {
              const dir = { ArrowUp: -1, ArrowDown: 1 }[e.key];
              if (!dir) return;
              e.preventDefault();
              if (modKey(e)) {
                if (movePage(x.id, dir)) redrawOn(x.id);
              } else {
                const all = [...document.querySelectorAll('.bp-list .bp-name')];
                (all[all.indexOf(e.currentTarget) + dir] || e.currentTarget).focus();
              }
            }
          },
          h('span', {}, name),
          empty ? h('small', {}, 'Empty') : null
        ),
        tick('print', 'print book'),
        tick('ebook', 'ebook')
      );
    },
    group = (key, title, first) =>
      h(
        'div',
        {
          className: 'bp-group',
          role: 'group',
          'aria-label': title,
          ondragover: e => {
            if (!pageDrag) return;
            e.preventDefault();
            const over = e.target.closest('.bp-row');
            if (over && over.dataset.page !== pageDrag) markDrop(over, dropHalf(e, over));
            else clearDropMarks();
          },
          ondragleave: e => !e.currentTarget.contains(e.relatedTarget) && clearDropMarks(),
          ondrop: e => {
            if (!pageDrag) return;
            e.preventDefault();
            const over = e.target.closest('.bp-row'),
              after = over ? dropHalf(e, over) === 'after' : !e.target.closest('.bp-heads'),
              moved = pageDrag;
            clearDropMarks();
            pageDrag = null;
            if (over && over.dataset.page === moved) return;
            placePage(moved, key, over ? over.dataset.page : null, after);
            render();
          }
        },
        h(
          'div',
          { className: 'bp-heads' },
          h('h2', {}, title),
          first ? [h('span', {}, 'Print'), h('span', {}, 'Ebook')] : null
        ),
        lists[key].filter(x => !x.gone).map(row)
      ),
    chapters = bookChapters().length;
  return [
    h(
      'div',
      { className: 'bp-row' + (open === BOOK_DETAILS ? ' on' : '') },
      h(
        'button',
        {
          className: 'bp-name',
          ...(open === BOOK_DETAILS ? { 'aria-current': 'page' } : {}),
          onclick: () => choose(BOOK_DETAILS)
        },
        h('span', {}, 'Book details')
      )
    ),
    group('front', 'Before the story', true),
    h('div', { className: 'bp-story' }, 'The story', h('small', {}, countOf(chapters, 'chapter'))),
    group('back', 'After the story'),
    makeButton('Add a page\u2026', chooseNewPage, 'small-button bp-add')
  ];
}
// Draws the screen again with the keyboard on the row it was on.
function redrawOn(id) {
  render();
  const b = document.querySelector('.bp-row[data-page="' + id + '"] .bp-name');
  if (b) b.focus();
}
function chooseNewPage() {
  const group = (side, title) => [
    h('h4', {}, title),
    ...Object.entries(PAGE_KINDS)
      .filter(([, k]) => k.note && k.side === side)
      .map(([kind, k]) =>
        h(
          'button',
          {
            className: 'bp-choice',
            onclick: () => {
              closeDialog();
              openBookPages(addBookPage(kind));
              // A page of your own is named first. The others are ready to write on.
              const heading = kind === 'other' && document.querySelector('.bp-settings input'),
                to = heading || document.querySelector('.bp-sheet .prose');
              if (to) to.focus();
              if (heading) heading.select();
            }
          },
          h('strong', {}, k.name),
          h('span', {}, k.note)
        )
      )
  ];
  openDialog('Add a page', [
    ...group('front', 'Before the story'),
    ...group('back', 'After the story'),
    h('div', { className: 'dact' }, makeButton('Cancel', closeDialog))
  ]);
}

// --- book details ---
function bookDetailsForm() {
  const o = exportOptions(),
    box = (key, label, ph, tag = 'input') =>
      h(
        'label',
        {},
        label,
        h(tag, {
          value: o[key] || '',
          placeholder: ph || '',
          ...(tag === 'textarea' ? { rows: 3 } : {}),
          oninput: e => {
            setExportOption(key, e.target.value);
            if (key === 'author') holder.placeholder = e.target.value;
          }
        })
      ),
    holderBox = box('holder', 'Copyright holder', o.author),
    holder = holderBox.querySelector('input');
  return h(
    'div',
    { className: 'bp-form' },
    h(
      'p',
      { className: 'muted' },
      'Type these once. Skaldry fills in the half title, title and copyright pages from them, the title and author in the ebook file, and the heading of Also by. Boxes left blank are left out, or use what is shown in gray.'
    ),
    h('h3', { className: 'sec' }, 'The book'),
    box('title', 'Title', 'Untitled'),
    box('subtitle', 'Subtitle'),
    box('author', 'Author, as it appears on the cover'),
    h('div', { className: 'bp-pair wide-first' }, box('series', 'Series'), box('seriesNumber', 'Number in the series')),
    h('h3', { className: 'sec' }, 'Copyright page'),
    h('div', { className: 'bp-pair wide-first' }, holderBox, box('year', 'Copyright year', String(new Date().getFullYear()))),
    h('div', { className: 'bp-pair' }, box('publisher', 'Publisher or imprint'), box('edition', 'Edition', 'First edition')),
    h('div', { className: 'bp-pair' }, box('isbnPrint', 'ISBN of the print book'), box('isbnEbook', 'ISBN of the ebook')),
    box('credits', 'Credits, one to a line', 'Cover design by\u2026\nEdited by\u2026', 'textarea')
  );
}

// --- the page ---
// The page at the size it prints, made smaller where there is less room. `draw` puts it up again after its layout
// has changed. The author's text is written on the page itself.
function pageSheet(id, changed) {
  const o = exportOptions(),
    trim = bookTrim(),
    box = h('div', { className: 'bp-sheet bk' }),
    draw = () => {
      const p = pageInPlace(id),
        written = !PAGE_KINDS[p.kind].filled || p.own,
        body = h('div', { className: 'tx bp-' + p.at }),
        // Skaldry's own pages are drawn as they are, with the print book's lines even when they are only in the ebook.
        blocks = pageBlocks(written ? { ...p, lines: [] } : { ...p, lines: pageLines(p, 'print') });
      for (const b of blocks) {
        const el = h('p', { className: b.cls });
        el.innerHTML = /bp-entry/.test(b.cls) ? contentsEntryHtml(b.t) : pageTokens(b.t, true).join(' ');
        if (b.al) el.style.textAlign = b.al;
        body.append(el);
      }
      if (written) {
        const ed = editor(id, p.text, PAGE_KINDS[p.kind].hint || 'Start writing'),
          save = ed.oninput;
        ed.classList.add('bp-text', 'al-' + p.align, 'bp-' + p.look);
        if (!blocks.length && p.at === 'third') ed.classList.add('bp-sink');
        ed.setAttribute('aria-label', pageName(id));
        let empty = isEmptyPage(p);
        ed.oninput = () => {
          // The page is saved from its first change. Until then it is only shown.
          ensureBookPage(id);
          // Text the author sets to the left of a centered page would come out centered, so it is shown that way.
          for (const el of ed.querySelectorAll('[style*="text-align: left"]')) el.style.textAlign = '';
          markPageIndents(ed);
          save();
          if (isEmptyPage(bookPage(id)) !== empty) {
            empty = !empty;
            changed();
          }
        };
        markPageIndents(ed);
        body.append(ed);
        if (p.kind === 'epigraph') {
          const source = h('p', { className: 'bp-source' });
          source.innerHTML = pageTokens(p.source, true).join(' ');
          source.style.textAlign = p.align === 'justify' ? '' : p.align;
          body.append(source);
        }
        const bar = formatToolbar();
        // The page has its own alignment, beside it, and the book's font and size.
        bar.querySelectorAll('.align-select, .ffont, .size-select').forEach(el => el.remove());
        tools.replaceChildren(bar);
      }
      sheet.replaceChildren(body);
      sheet.className = 'pg' + (p.recto || p.side === 'back' ? '' : ' l');
    },
    sheet = h('div', { className: 'pg' }),
    tools = h('div', { className: 'bp-tools' });
  box.style.setProperty('--trim-w', trim.w + 'in');
  box.style.setProperty('--trim-h', trim.h + 'in');
  box.style.setProperty('--book-font', "'" + (o.bookFont || 'Georgia') + "', Georgia, 'EB Garamond', serif");
  box.style.setProperty('--book-size', (o.bookSize || 11.5) + 'pt');
  box.style.setProperty('--book-leading', o.bookSpacing || 1.35);
  draw();
  box.append(tools, sheet);
  const fit = () => {
    const width = box.clientWidth - 2;
    if (width > 0) sheet.style.zoom = Math.min(1, width / (trim.w * 96)) || 1;
  };
  return {
    box,
    draw,
    ready() {
      fit();
      if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(box);
    }
  };
}

// Marks the paragraphs that print with an indent: the ones that follow another paragraph.
function markPageIndents(ed) {
  let prose = false;
  for (const line of ed.childNodes) {
    if (!line.textContent.trim()) continue;
    const words = line.nodeType === 3 || /^(DIV|P|B|I|U|S|EM|STRONG|SPAN)$/.test(line.tagName);
    if (line.nodeType === 1) line.classList.toggle('bp-indented', words && prose);
    prose = words;
  }
}

// --- how it is laid out ---
const PAGE_LAYOUT = ['at', 'align', 'look', 'recto'];
function pageSettings(id, draw, refreshList) {
  const box = h('div', { className: 'bp-settings' }),
    set = (key, value) => {
      setBookPage(id, key, value);
      draw();
      refreshList();
    },
    step = dir =>
      h(
        'button',
        { className: 'small-button', disabled: !pageStep(id, dir), onclick: () => movePage(id, dir) && render() },
        dir < 0 ? 'Move up' : 'Move down'
      ),
    fill = () => {
      const p = pageInPlace(id),
        k = PAGE_KINDS[p.kind],
        x = records[id] || {},
        written = !k.filled || p.own,
        choose = (label, key, options) =>
          selectField(label, p[key], options, v => {
            set(key, v);
            fill();
          });
      box.replaceChildren(
        ...[
          h('h2', {}, pageName(id)),
          k.filled && !p.own
            ? h(
                'p',
                { className: 'muted' },
                p.kind === 'contents'
                  ? 'Filled in from your chapters and the headings of the other pages. In print, Word adds the page numbers when you open the file. In the ebook, each line is a link.'
                  : 'Filled in from Book details, at the top of the list.'
              )
            : null,
          p.kind === 'copyright'
            ? selectField(
                'Wording',
                p.own ? 'own' : '',
                [
                  ['', 'Standard, from Book details'],
                  ['own', 'My own']
                ],
                v => {
                  // Your own wording starts from the standard one, and is kept if you go back.
                  const rec = ensureBookPage(id);
                  if (v && !rec.text.trim()) setField(id, 'text', copyrightText());
                  set('own', !!v);
                  fill();
                }
              )
            : null,
          p.kind === 'copyright'
            ? h(
                'p',
                { className: 'muted' },
                p.own
                  ? 'The same words go in print and in the ebook. Book details no longer change this page.'
                  : 'Common wording for fiction, and not legal advice. Check that it suits your book.'
              )
            : null,
          'heading' in k
            ? h(
                'label',
                {},
                'Heading',
                h('input', {
                  value: typeof x.heading === 'string' ? x.heading : p.given,
                  placeholder: 'No heading',
                  oninput: e => set('heading', e.target.value)
                })
              )
            : null,
          p.kind === 'epigraph'
            ? h(
                'label',
                {},
                'Source',
                h('input', {
                  value: plainText(p.source),
                  placeholder: 'Who said it, and where',
                  oninput: e => set('source', plainToStored(e.target.value))
                })
              )
            : null,
          h('h3', { className: 'sec' }, 'Layout'),
          choose('Position', 'at', PAGE_POSITIONS),
          p.kind === 'contents'
            ? null
            : choose('Alignment', 'align', written ? PAGE_ALIGNMENTS : PAGE_ALIGNMENTS.filter(([key]) => key !== 'justify')),
          written || p.kind === 'copyright' ? choose('Text', 'look', PAGE_LOOKS) : null,
          selectField(
            'In print, starts on',
            p.recto ? 'right' : '',
            [
              ['right', 'A right-hand page'],
              ['', 'The next page']
            ],
            v => {
              set('recto', !!v);
              fill();
            }
          ),
          PAGE_LAYOUT.some(key => key in x)
            ? makeButton(
                'Use the usual layout',
                () => {
                  for (const key of PAGE_LAYOUT) delete records[id][key];
                  saveRecord(id);
                  draw();
                  fill();
                },
                'small-button'
              )
            : null,
          h('h3', { className: 'sec' }, 'Order'),
          h('div', { className: 'bp-steps' }, step(-1), step(1)),
          startingPage(id)
            ? null
            : h(
                'div',
                { className: 'bp-steps' },
                makeButton('Delete page\u2026', () => confirmDelete(ensureBookPage(id)), 'small-button')
              )
        ].filter(Boolean)
      );
    };
  fill();
  return box;
}
