// Page view: book and manuscript pagination, and printing.
'use strict';

async function paginate(box, ms, run, info) {
  exportNotes = [];
  // A book has the pages before and after the story around it, as in the print export. Each block of those is
  // marked with the page it is on.
  const o = exportOptions(),
    around = side =>
      ms
        ? []
        : pagesIn('print', side).flatMap(page => pageBlocks(page).map((b, i) => ['Page', b.t, !i, b.al, false, page, b.cls])),
    before = around('front'),
    story = blocks(false, exportNotes),
    bl = [...before, ...story, ...around('back')],
    pages = [],
    headings = [];
  let p = null,
    t0 = performance.now();
  const np = (kind, page) => {
    const n = pages.length + 1,
      pg = h('div', {
        className: 'pg' + (n % 2 ? '' : ' l')
      }),
      tx = h('div', {
        className: 'tx'
      });
    pg.append(
      h('div', {
        className: 'hd'
      }),
      tx,
      h('div', {
        className: 'ft'
      })
    );
    box.append(pg);
    p = {
      pg,
      tx,
      kind: kind || '',
      page
    };
    pages.push(p);
  };
  const over = () => p.tx.scrollHeight > p.tx.clientHeight + 1;
  const pause = async () => {
    if (performance.now() - t0 > 30) {
      info.textContent = 'Laying out page ' + pages.length + '\u2026';
      await new Promise(r => setTimeout(r));
      t0 = performance.now();
    }
    if (run !== uiState.pvRun || !box.isConnected) throw 'stale';
  };
  if (ms) {
    np('title');
    p.tx.append(
      h(
        'div',
        {
          className: 'title-top'
        },
        h('div', {}, o.author || 'Author name'),
        h('div', {}, titlePageWords())
      ),
      h(
        'div',
        {
          className: 'tc'
        },
        h('div', {}, (o.title || 'Untitled').toUpperCase()),
        h('div', {}, 'by ' + (o.author || 'Author name'))
      )
    );
  }
  let next = true;
  for (let i = 0; i < bl.length; i++) {
    let [st, t, pb, al, opens, page, given] = bl[i];
    const fresh = pb || !p || p.kind === 'title' || (!page && !!p.page),
      // What a page that this one runs on to is.
      more = page && page.side === 'front' ? 'front' : '';
    if (fresh) {
      // Chapter One always starts on a right-hand page, as in the export. The other chapters do if ticked.
      const recto = page ? page.recto : !ms && (chaptersStartRight() || bl[i] === story[0]);
      if (recto && pages.length % 2 === 1) np('blank');
      np(more || 'open', page);
    }
    const sep = st === 'Break',
      sub = st === 'ChapterSubtitle',
      // The subtitle goes between a chapter's title and the ornament under it.
      subtitled = st === 'Heading1' && !!bl[i + 1] && bl[i + 1][0] === 'ChapterSubtitle',
      art = ms || subtitled ? null : ornamentFor(sep ? 'scene' : 'title');
    if (sep) t = ms ? '#' : breakText() || '\u00a0';
    const cap = opens && opens.cap && !ms ? splitDropCap(opens.line ? openingRuns(t) : t) : null,
      heading = st === 'Heading1' || (page && /^h1/.test(given)),
      entry = page && given === 'bp-entry',
      para = st === 'Body' || st === 'Synopsis' || st === 'List' || st === 'Sub' || (page && !entry),
      cls = page
        ? given
        : st === 'Sub'
          ? 'h2'
          : st === 'List'
            ? 'cont'
            : st === 'Heading1'
              ? 'h1' + (subtitled ? ' over' : '')
              : sub
                ? 'subtitle'
                : st === 'Heading2'
                  ? 'h2'
                  : sep
                    ? 'sep' + (art ? ' art' : ms || breakText() ? '' : ' blank')
                    : st === 'Synopsis'
                      ? 'syn'
                      : next || cap
                        ? 'first'
                        : '';
    next = st === 'Heading1' || sub || st === 'Heading2' || sep;
    const tk = para ? pageTokens(t, st !== 'Synopsis', cap ? cap.rest : opens && !ms ? openingRuns(t) : null) : null;
    if (cap)
      tk[0] =
        '<span class="cap">' + pageTokens('', true, [cap.cap])[0] + '</span>' + (/^\s/.test(cap.rest[0].t) ? '&nbsp;' : '') + tk[0];
    let el = h('p', {
      className: cls + (fresh && !page && st !== 'Heading1' ? ' drop' : '') + (opens && opens.line && !ms ? (o.openingLine === 'caps' ? ' opens caps' : ' opens') : '')
    });
    el.innerHTML = para ? tk.join(' ') : entry ? contentsEntryHtml(t) : sep && art ? ornamentHtml(art) : escapeHtml(t);
    if (art && (heading || sub) && !page) el.insertAdjacentHTML('beforeend', '<span class="under">' + ornamentHtml(art) + '</span>');
    if (heading && !(page && page.kind === 'contents')) headings.push(el);
    if (al) el.style.textAlign = al;
    p.tx.append(el);
    if (over()) {
      if (!para || tk.length < 2) {
        el.remove();
        np(more, page);
        el.classList.remove('drop', 'bp-sink');
        p.tx.append(el);
      } else {
        let rest = tk;
        while (over()) {
          let lo = 0,
            hi = rest.length;
          while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2);
            el.innerHTML = rest.slice(0, mid).join(' ');
            if (over()) hi = mid - 1;
            else lo = mid;
          }
          if (lo === 0 && p.tx.childNodes.length > 1) {
            el.remove();
            np(more, page);
            el.classList.remove('drop', 'bp-sink');
            el.innerHTML = rest.join(' ');
            p.tx.append(el);
            continue;
          }
          const L = ms ? 11 : 10;
          if (lo > 0 && lo < L && p.tx.childNodes.length > 1 && rest.length > L) {
            el.remove();
            np(more, page);
            el.classList.remove('drop', 'bp-sink');
            el.innerHTML = rest.join(' ');
            p.tx.append(el);
            continue;
          }
          // A few words left for the next page get a whole line from this one to go with them.
          if (lo >= L && rest.length - lo > 0 && rest.length - lo < L) {
            const high = n => ((el.innerHTML = rest.slice(0, n).join(' ')), el.clientHeight),
              less = high(lo) - parseFloat(getComputedStyle(el).lineHeight) / 2;
            let n = lo - 1;
            while (n > L && high(n) > less) n--;
            if (n > L) lo = n;
          }
          lo = Math.max(1, lo);
          el.innerHTML = rest.slice(0, lo).join(' ');
          el.classList.add('split');
          rest = rest.slice(lo);
          if (!rest.length) break;
          np(more, page);
          el = h('p', {
            className: 'cont' + (st === 'Synopsis' ? ' syn' : '') + (page && page.look !== 'regular' ? ' bp-' + page.look : '')
          });
          if (al) el.style.textAlign = al;
          el.innerHTML = rest.join(' ');
          p.tx.append(el);
        }
      }
    }
    // After an opening of one line, the next paragraph starts beside the drop cap and needs no indent.
    if (cap) next = el.clientHeight < 1.5 * parseFloat(getComputedStyle(el).lineHeight);
    await pause();
  }
  const title = o.title || 'Untitled',
    headers = pageHeaders(),
    sur = (o.author || 'Author').trim().split(/\s+/).pop();
  // The story starts at page 1. A foreword and the like before it have small roman numerals.
  const start = Math.max(0, pages.findIndex(x => x.kind !== 'front' && x.kind !== 'blank')),
    folio = k => (k < start ? roman(k + 1).toLowerCase() : k - start + 1);
  let bodyN = 0;
  pages.forEach((pg, k) => {
    const hd = pg.pg.querySelector('.hd'),
      ft = pg.pg.querySelector('.ft');
    if (ms) {
      if (pg.kind !== 'title')
        hd.textContent =
          sur + ' / ' + title.toUpperCase().split(/\s+/).slice(0, 3).join(' ') + ' / ' + ++bodyN;
    } else if (pg.kind === 'front') {
      if (pg.page.roman) ft.textContent = folio(k);
    } else if (pg.kind !== 'blank') {
      ft.textContent = folio(k);
      if (pg.kind !== 'open' && headers) hd.textContent = k % 2 ? headers.left : headers.right;
    }
    // Text at the middle or foot of a page, if the page holds all of it.
    if (pg.page && /middle|foot/.test(pg.page.at) && pages.filter(x => x.page === pg.page).length === 1)
      pg.tx.classList.add('bp-' + pg.page.at);
  });
  box.querySelectorAll('.bp-entry > :last-child').forEach((number, i) => {
    const k = headings[i] ? pages.findIndex(x => x.pg.contains(headings[i])) : -1;
    if (k >= 0) number.textContent = folio(k);
  });
  return pages;
}
function pageView(main) {
  const ms = pvMode === 'ms',
    info = h('small', {}, 'Laying out pages\u2026'),
    box = h('div', {
      className: 'pv ' + (ms ? 'ms' : 'bk')
    }),
    note = h('p', { className: 'muted pv-note' }),
    column = h('div', { className: 'pv-pages' }, note, box),
    bookTab = () => 'Book, ' + bookTrim().name.split(' (')[0];
  const tabs = barTabs(
    [
      ['book', bookTab()],
      ['ms', 'Standard manuscript']
    ],
    pvMode,
    k => {
      pvMode = k;
      try {
        localStorage.setItem('skaldry-pv', k);
      } catch (e) {}
      render();
    }
  );
  // The book's formatting opens beside the pages, which are laid out again after each choice.
  const look = ms ? null : h('aside', { className: 'pv-look', 'aria-label': 'Formatting' }),
    screen = h('div', { className: 'pv-screen' }, column, look),
    lookButton = makeButton('Formatting', () => showLook(!uiState.pageLook), 'small-button'),
    showLook = open => {
      uiState.pageLook = open;
      lookButton.setAttribute('aria-pressed', String(open));
      lookButton.classList.toggle('on', open);
      if (!look) return;
      screen.classList.toggle('with-look', open);
      look.replaceChildren(
        ...(open
          ? [
              bookLookControls(() => (clearTimeout(later), (later = setTimeout(layOut, 150)))),
              makeButton('Reset to default', () =>
                resetBookLook(() => {
                  showLook(true);
                  layOut();
                })
              )
            ]
          : [])
      );
    };
  let later = 0;
  drawScreen(
    main,
    screenBar(
      tabs,
      info,
      makeButton(
        'Export settings\u2026',
        () => {
          // Export opens on the tab for the pages being looked at.
          if ((exportOptions().preset || 'ms') !== pvMode) setExportOption('preset', pvMode);
          view = 'Build';
          render();
        },
        'small-button'
      ),
      ms ? null : lookButton,
      store.kind === 'folder' ? makeButton('Print\u2026', printPages, 'small-button') : null
    ),
    screen
  );
  showLook(!!uiState.pageLook);
  // Pages wider than the window are drawn smaller. The room left for them is known once the rail is in place.
  const fit = () => {
      if (column.clientWidth) box.style.zoom = Math.min(1, column.clientWidth / (ms ? 816 : bookTrim().w * 96)) || 1;
      // The formatting is as high as the window under the bar.
      if (look && column.isConnected) look.style.maxHeight = column.closest('.screen').clientHeight - 62 + 'px';
    },
    resized = typeof ResizeObserver === 'function' && new ResizeObserver(fit);
  if (resized) [column, column.closest('.screen')].forEach(x => resized.observe(x));
  const layOut = async () => {
    if (!box.isConnected && later) return;
    uiState.pvRun = (uiState.pvRun || 0) + 1;
    const run = uiState.pvRun,
      font = exportOptions().bookFont || 'Georgia';
    if (!ms) {
      dressAsBook(box);
      tabs.firstChild.textContent = bookTab();
    }
    note.textContent =
      ms || hasFont(font)
        ? ''
        : font + ' isn\u2019t on this computer, so a similar font stands in for it here. Lines and pages may break in other places in Word.';
    if (!bookScenes().length) {
      info.textContent = 'Add a scene to see pages.';
      return;
    }
    const f = ms ? '12pt "Courier Prime"' : '12pt ' + bookFontStack();
    try {
      await document.fonts.load(f);
      await document.fonts.load('italic ' + f);
    } catch (e) {}
    if (run !== uiState.pvRun) return;
    fit();
    // The place on screen is kept while the pages are made again.
    box.style.minHeight = box.offsetHeight + 'px';
    box.replaceChildren();
    try {
      const pages = await paginate(box, ms, run, info),
        body = pages.filter(x => !x.page && (x.kind === '' || x.kind === 'open')).length,
        w = blocks()
          .filter(b => b[0] === 'Body')
          .reduce((n, b) => n + words(b[1]), 0);
      box.style.minHeight = '';
      info.textContent =
        formatNumber(pages.length) +
        (pages.length === 1 ? ' page, about ' : ' pages, about ') +
        formatNumber(Math.round(w / Math.max(1, body))) +
        ' words per page';
    } catch (e) {
      if (e !== 'stale') info.textContent = 'Could not lay out the pages.';
    }
  };
  layOut();
}
function pageTokens(t, fmt, runs) {
  const out = [];
  let endSp = true;
  for (const r of runs || (fmt ? parseInline(t) : [{ t }])) {
    const wrap = w => {
      let x = footnoteSuperscripts(escapeHtml(w));
      if (r.s) x = '<s>' + x + '</s>';
      if (r.u) x = '<u>' + x + '</u>';
      if (r.i) x = '<em>' + x + '</em>';
      if (r.b) x = '<strong>' + x + '</strong>';
      if (r.past) x = '<span class="text">' + x + '</span>';
      return x;
    };
    r.t.split(/\s+/).forEach((w, j) => {
      if (!w) return;
      if (j === 0 && !endSp && out.length) out[out.length - 1] += wrap(w);
      else out.push(wrap(w));
    });
    endSp = /\s$/.test(r.t);
  }
  return out;
}
function printPages() {
  const st = document.createElement('style');
  st.textContent = '@page{size:' + (pvMode === 'ms' ? '8.5in 11in' : bookTrim().w + 'in ' + bookTrim().h + 'in') + ';margin:0}';
  document.head.append(st);
  document.body.classList.add('printing');
  setTimeout(() => {
    try {
      window.print();
    } finally {
      setTimeout(() => {
        document.body.classList.remove('printing');
        st.remove();
      }, 500);
    }
  }, 50);
}
