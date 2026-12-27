// Searching: the header search, the Search page and the type filter.
'use strict';

function replaceAll(paint) {
  const q = uiState.q || '';
  if (!q) return;
  const src = q
      .split('')
      .map(c => ('.*+?^${}()|[]\\'.includes(c) ? '\\' + c : c))
      .join(''),
    f = uiState.cs ? '' : 'i';
  let n = 0;
  for (const s of scenes())
    if (new RegExp(src, f).test(s.text)) {
      saveVersion(s.id, s.text, 'Before replace');
      setField(
        s.id,
        'text',
        s.text.replace(new RegExp(src, f + 'g'), () => uiState.rep || '')
      );
      n++;
    }
  setStatus(n + ' scenes changed');
  paint();
}
const SEARCH_TYPES = [
  ['', 'All'],
  ['scene', 'Scenes'],
  ['chapter', 'Chapters'],
  ['char', 'Characters'],
  ['plot', 'Plots'],
  ['place', 'Locations'],
  ['note', 'Notes'],
  ['fact', 'Facts'],
  ['event', 'Events'],
  ['research', 'Research'],
  ['idea', 'Idea notes']
];
const searchableText = x =>
  plainText(
    [x.synopsis, x.purpose, x.text, (x.tags || []).join(' ')]
      .filter(Boolean)
      .join('\n')
      .replace(/!\[\]\(asset:[0-9a-f]{32}\)/g, '')
  )
    .replace(/(^|\n)#{1,2} /g, '$1')
    .replace(/\[\[([^\]\n]+)\]\]/g, '$1')
    .replace(/\s+/g, ' ');
let searchHighlight = -1;
const searchResultButtons = () => [...searchDropdown.querySelectorAll(':scope>button')];
function highlightSearchResult() {
  searchResultButtons().forEach((b, i) => b.classList.toggle('hl', i === searchHighlight));
  const b = searchResultButtons()[searchHighlight];
  if (b && b.scrollIntoView)
    b.scrollIntoView({
      block: 'nearest'
    });
}
function typeFilter(get, setSel, keepFocus, after) {
  const wrap = h('span', {
      className: 'filter'
    }),
    keep = e => {
      if (keepFocus) e.preventDefault();
    };
  const b = h('button', {
    className: 'filter-button',
    'aria-haspopup': 'true',
    'aria-expanded': 'false',
    onmousedown: keep,
    onclick: e => {
      e.stopPropagation();
      pop ? close() : openPop();
    }
  });
  let pop = null;
  const label = () => {
    const s = get();
    b.classList.toggle('on', !!s.length);
    b.replaceChildren(
      h('span', {}, s.length ? 'Filter: ' + s.map(k => SEARCH_TYPE_NAMES[k]).join(', ') : 'Filter'),
      h(
        'span',
        {
          className: 'chev',
          'aria-hidden': 'true'
        },
        '\u25be'
      )
    );
  };
  const close = () => {
    if (pop) {
      pop.remove();
      pop = null;
      b.setAttribute('aria-expanded', 'false');
    }
  };
  const changed = v => {
    setSel(v);
    label();
    if (after) after();
  };
  const openPop = () => {
    pop = h(
      'div',
      {
        className: 'filter-menu',
        role: 'group',
        'aria-label': 'Filter by type',
        onmousedown: keep
      },
      SEARCH_TYPES.filter(([k]) => k).map(([k, n]) =>
        h(
          'label',
          {
            className: 'ck'
          },
          h('input', {
            type: 'checkbox',
            checked: get().includes(k),
            onchange: e => {
              const s = new Set(get());
              e.target.checked ? s.add(k) : s.delete(k);
              changed([...s]);
            }
          }),
          n
        )
      ),
      h(
        'div',
        {
          className: 'fact'
        },
        h(
          'button',
          {
            onmousedown: keep,
            onclick: () => {
              changed([]);
              close();
            }
          },
          'Clear'
        ),
        h(
          'button',
          {
            className: 'on',
            onmousedown: keep,
            onclick: close
          },
          'Done'
        )
      )
    );
    wrap.append(pop);
    b.setAttribute('aria-expanded', 'true');
  };
  wrap._close = close;
  wrap.append(b);
  label();
  return wrap;
}
const matchesTypeFilter = (ks, x) => !ks || !ks.length || ks.includes(x.type);
function quickSearch(q) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const hits = Object.values(records).filter(
      x =>
        LABEL[x.type] &&
        !x.trashed &&
        isSearchable(x) &&
        matchesTypeFilter(uiState.qks, x) &&
        terms.every(t => (nameOf(x) + ' ' + searchableText(x)).toLowerCase().includes(t))
    ),
    r = x => (terms.some(t => nameOf(x).toLowerCase().includes(t)) ? 0 : 1);
  return hits
    .sort((a, b) => r(a) - r(b) || nameOf(a).localeCompare(nameOf(b)))
    .map(x => {
      const b = searchableText(x),
        i = Math.max(0, b.toLowerCase().indexOf(terms[0]) - 30);
      return {
        x,
        s: LABEL[x.type] + (b ? ', ' + b.slice(i, i + 70) : '')
      };
    });
}
function paintSearchDropdown() {
  const hs = quickSearch(searchInput.value),
    row = h(
      'div',
      {
        className: 'dropdown-header'
      },
      h('small', {}, hs.length + (hs.length === 1 ? ' result' : ' results')),
      typeFilter(
        () => uiState.qks || [],
        v => {
          uiState.qks = v;
        },
        true,
        paintSearchDropdown
      )
    );
  searchDropdown.replaceChildren(
    ...[
      row,
      ...(hs.length
        ? hs.slice(0, 8).flatMap(({ x, s }) => [
            makeButton(nameOf(x), () => {
              searchInput.blur();
              openInNewWindow(x);
            }),
            h('small', {}, s)
          ])
        : [h('small', {}, 'No matches')]),
      hs.length
        ? makeButton('See all ' + hs.length + ' results and replace', () => {
            searchInput.blur();
            uiState.kinds = [...(uiState.qks || [])];
            view = 'Search';
            render();
          })
        : null
    ].filter(Boolean)
  );
  searchDropdown.className = 'dd' + (searchInput.value.trim() ? ' on' : '');
}
function searchView(main) {
  const results = h('div'),
    page = h('div', {
      className: 'page'
    });
  const paint = () => {
    const terms = (uiState.q || '').toLowerCase().split(/\s+/).filter(Boolean);
    const hits = Object.values(records).filter(
      x =>
        LABEL[x.type] &&
        !x.trashed &&
        isSearchable(x) &&
        matchesTypeFilter(uiState.kinds, x) &&
        terms.every(t => (nameOf(x) + ' ' + searchableText(x)).toLowerCase().includes(t))
    );
    const rank = x => (terms.some(t => nameOf(x).toLowerCase().includes(t)) ? 0 : 1);
    hits.sort((a, b) => rank(a) - rank(b) || nameOf(a).localeCompare(nameOf(b)));
    results.replaceChildren(
      h('small', {}, hits.length + ' results'),
      ...hits.map(x => {
        // The excerpt leaves out headings, so an entry still holding its template's empty headings
        // doesn't show them run together as if they were text.
        const b = searchableText({ ...x, text: (x.text || '').replace(/(^|\n)#{1,6} [^\n]*/g, '$1') }).trim(),
          i = Math.max(0, b.toLowerCase().indexOf(terms[0] || '') - 40);
        return h(
          'div',
          {
            className: 'row search-hit'
          },
          makeButton(nameOf(x), () => openInNewWindow(x)),
          h('small', {}, b.slice(i, i + 110)),
          h('small', {}, LABEL[x.type])
        );
      })
    );
  };
  const input = h('input', {
    type: 'search',
    value: uiState.q || '',
    placeholder: 'Search your whole project',
    ariaLabel: 'Search',
    oninput: e => {
      uiState.q = e.target.value;
      paint();
    },
    onkeydown: e => {
      const bs = results.querySelectorAll('.row>button');
      if (e.key === 'ArrowDown' && bs.length) {
        e.preventDefault();
        bs[0].focus();
      }
      if (e.key === 'Enter' && bs.length) {
        e.preventDefault();
        bs[0].click();
      }
    }
  });
  results.onkeydown = e => {
    const bs = [...results.querySelectorAll('.row>button')],
      i = bs.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      (bs[i + 1] || bs[bs.length - 1]).focus();
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (i <= 0) input.focus();
      else bs[i - 1].focus();
    }
  };
  page.append(
    h(
      'div',
      {
        className: 'record-header compact'
      },
      h(
        'small',
        {
          className: 'kind'
        },
        'Search'
      )
    ),
    h(
      'div',
      {
        className: 'search-row'
      },
      input
    ),
    searchToolbar(paint),
    h(
      'details',
      {
        className: 'repl'
      },
      h('summary', {}, 'Replace'),
      h(
        'div',
        {
          className: 'row'
        },
        h('input', {
          placeholder: 'Replace with',
          value: uiState.rep || '',
          oninput: e => {
            uiState.rep = e.target.value;
          }
        }),
        h(
          'label',
          {
            className: 'ck'
          },
          h('input', {
            type: 'checkbox',
            checked: !!uiState.cs,
            onchange: e => {
              uiState.cs = e.target.checked;
            }
          }),
          'Match case'
        ),
        danger('Replace in all scenes', () => replaceAll(paint))
      )
    ),
    results
  );
  main.append(h('section', {}, page));
  paint();
  requestAnimationFrame(() => input.focus());
}

// The Search screen's toolbar: a Type menu (checkboxes, results update as you tick) and Collections.
function searchToolbar(paint) {
  const kinds = uiState.kinds || [],
    typeMenu = toolbarMenu('search-type', kinds.length ? 'Type (' + kinds.length + ')' : 'Type: All', [
      SEARCH_TYPES.filter(([k]) => k).map(([k, label]) =>
        h(
          'label',
          { className: 'ck menu-check' },
          h('input', {
            type: 'checkbox',
            checked: kinds.includes(k),
            onchange: e => {
              uiState.kinds = e.target.checked
                ? [...(uiState.kinds || []), k]
                : (uiState.kinds || []).filter(x => x !== k);
              const summary = typeMenu.querySelector('summary');
              summary.firstChild.textContent = uiState.kinds.length
                ? 'Type (' + uiState.kinds.length + ')'
                : 'Type: All';
              paint();
            }
          }),
          label
        )
      )
    ]);
  return h(
    'div',
    { className: 'view-toolbar', role: 'toolbar', 'aria-label': 'Search' },
    typeMenu,
    collectionsMenu()
  );
}
