// Page view: book and manuscript pagination, and printing.
'use strict';

async function paginate(box, ms, run, info) {
  const o = exportOptions(),
    bl = blocks(),
    pages = [];
  let p = null,
    t0 = performance.now();
  const np = kind => {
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
      kind: kind || ''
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
  let i = 0;
  while (i < bl.length && (bl[i][0] === 'Title' || bl[i][0] === 'Center')) i++;
  const front = bl.slice(0, i);
  if (ms) {
    const wc = bl.filter(b => b[0] === 'Body').reduce((n, b) => n + words(b[1]), 0),
      r = wc >= 1e4 ? 1000 : 100;
    np('title');
    p.tx.append(
      h(
        'div',
        {
          className: 'title-top'
        },
        h('div', {}, o.author || 'Author name'),
        h('div', {}, 'about ' + formatNumber(Math.max(r, Math.round(wc / r) * r)) + ' words')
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
  } else
    for (const [st, t, pb] of front) {
      if (!p || pb) np('front');
      const el = h('p', {
        className: st === 'Title' ? 'tt' : 'fm' + (p.tx.childNodes.length ? '' : ' top')
      });
      el.textContent = t;
      p.tx.append(el);
    }
  let next = true;
  for (; i < bl.length; i++) {
    let [st, t, pb, al] = bl[i];
    const fresh = pb || !p || p.kind === 'title' || p.kind === 'front';
    if (fresh) {
      if (!ms && prefs.recto && pages.length % 2 === 1) np('blank');
      np('open');
    }
    const sep = st === 'Center' && t === o.sep;
    if (sep && ms) t = '#';
    const para = st === 'Body' || st === 'Synopsis' || st === 'List' || st === 'Sub',
      cls =
        st === 'Sub'
          ? 'h2'
          : st === 'List'
            ? 'cont'
            : st === 'Heading1'
              ? 'h1'
              : st === 'Heading2'
                ? 'h2'
                : sep
                  ? 'sep'
                  : st === 'Center'
                    ? 'c'
                    : st === 'Synopsis'
                      ? 'syn'
                      : next
                        ? 'first'
                        : '';
    next = st === 'Heading1' || st === 'Heading2' || sep;
    const tk = para ? pageTokens(t, st !== 'Synopsis') : null;
    let el = h('p', {
      className: cls + (fresh && st !== 'Heading1' ? ' drop' : '')
    });
    el.innerHTML = para ? tk.join(' ') : escapeHtml(t);
    if (al) el.style.textAlign = al;
    p.tx.append(el);
    if (over()) {
      if (!para || tk.length < 2) {
        el.remove();
        np('');
        el.classList.remove('drop');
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
            np('');
            el.classList.remove('drop');
            el.innerHTML = rest.join(' ');
            p.tx.append(el);
            continue;
          }
          const L = ms ? 11 : 10;
          if (lo > 0 && lo < L && p.tx.childNodes.length > 1 && rest.length > L) {
            el.remove();
            np('');
            el.classList.remove('drop');
            el.innerHTML = rest.join(' ');
            p.tx.append(el);
            continue;
          }
          if (lo >= L && rest.length - lo > 0 && rest.length - lo < L)
            lo = Math.max(L, lo - (L - (rest.length - lo)));
          lo = Math.max(1, lo);
          el.innerHTML = rest.slice(0, lo).join(' ');
          el.classList.add('split');
          rest = rest.slice(lo);
          if (!rest.length) break;
          np('');
          el = h('p', {
            className: 'cont' + (st === 'Synopsis' ? ' syn' : '')
          });
          el.innerHTML = rest.join(' ');
          p.tx.append(el);
        }
      }
    }
    await pause();
  }
  const title = o.title || 'Untitled',
    sur = (o.author || 'Author').trim().split(/\s+/).pop();
  let bodyN = 0;
  pages.forEach((pg, k) => {
    const n = k + 1,
      hd = pg.pg.querySelector('.hd'),
      ft = pg.pg.querySelector('.ft');
    if (ms) {
      if (pg.kind !== 'title')
        hd.textContent =
          sur + ' / ' + title.toUpperCase().split(/\s+/).slice(0, 3).join(' ') + ' / ' + ++bodyN;
    } else if (pg.kind !== 'front' && pg.kind !== 'blank') {
      ft.textContent = n;
      if (pg.kind !== 'open') hd.textContent = n % 2 ? title : o.author || 'Author';
    }
  });
  return pages;
}
function pageView(main) {
  uiState.pvRun = (uiState.pvRun || 0) + 1;
  const run = uiState.pvRun,
    ms = pvMode === 'ms',
    info = h('small', {}, 'Laying out pages\u2026'),
    box = h('div', {
      className: 'pv ' + (ms ? 'ms' : 'bk')
    });
  const tabs = barTabs(
    [
      ['book', 'Book, 6 \u00d7 9 in'],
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
  drawScreen(
    main,
    screenBar(
      tabs,
      info,
      makeButton(
        'Export settings\u2026',
        () => {
          view = 'Build';
          render();
        },
        'toolbar-text'
      ),
      pvMode !== 'ms'
        ? h(
            'label',
            {
              className: 'ck'
            },
            h('input', {
              type: 'checkbox',
              checked: !!prefs.recto,
              onchange: e => {
                setPref('recto', e.target.checked);
                render();
              }
            }),
            'Chapters on right-hand pages'
          )
        : null,
      store.kind === 'folder' ? makeButton('Print\u2026', printPages, 'toolbar-text') : null
    ),
    box
  );
  if (!bookScenes().length) {
    info.textContent = 'Add a scene to see pages.';
    return;
  }
  // Pages wider than the window are drawn smaller. The room left for them is known once the rail is in place.
  const fit = () => {
      const room = box.parentElement && getComputedStyle(box.parentElement);
      if (!room) return;
      const width = box.parentElement.clientWidth - parseFloat(room.paddingLeft) - parseFloat(room.paddingRight);
      box.style.zoom = Math.min(1, width / (ms ? 816 : 576)) || 1;
    },
    resized = typeof ResizeObserver === 'function' && new ResizeObserver(fit);
  if (resized) resized.observe(box.parentElement);
  (async () => {
    const f = ms ? '12pt "Courier Prime"' : '11.5pt "EB Garamond"';
    try {
      await document.fonts.load(f);
      await document.fonts.load('italic ' + f);
    } catch (e) {}
    fit();
    try {
      const pages = await paginate(box, ms, run, info),
        body = pages.filter(x => x.kind === '' || x.kind === 'open').length,
        w = blocks()
          .filter(b => b[0] === 'Body')
          .reduce((n, b) => n + words(b[1]), 0);
      info.textContent =
        formatNumber(pages.length) +
        (pages.length === 1 ? ' page, about ' : ' pages, about ') +
        formatNumber(Math.round(w / Math.max(1, body))) +
        ' words per page';
    } catch (e) {
      if (e !== 'stale') info.textContent = 'Could not lay out the pages.';
    }
  })();
}
function pageTokens(t, fmt) {
  const out = [];
  let endSp = true;
  for (const r of fmt
    ? parseInline(t)
    : [
        {
          t
        }
      ]) {
    const wrap = w => {
      let x = escapeHtml(w);
      if (r.s) x = '<s>' + x + '</s>';
      if (r.u) x = '<u>' + x + '</u>';
      if (r.i) x = '<em>' + x + '</em>';
      if (r.b) x = '<strong>' + x + '</strong>';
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
  st.textContent = '@page{size:' + (pvMode === 'ms' ? '8.5in 11in' : '6in 9in') + ';margin:0}';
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
