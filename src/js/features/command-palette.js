// The command palette (Ctrl+Shift+K): one box that goes to any screen or record by name and runs any menu command.
// It looks at names only. Search (Ctrl+K) looks inside the text, and the palette's last row hands over to it.
'use strict';

const PALETTE_ROWS = 50,
  PALETTE_RECENT = 6;

// Names are compared without capitals, accents, curly apostrophes or the dots of "Settings…".
const paletteText = s =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\u2026/g, '')
    .toLowerCase()
    .trim();

// A row is { name, detail, group, keys, off, why, run }, where off means it can't be used now and why says the
// reason, if there is one to give. `also` holds other names it answers to.
function paletteCommands() {
  const rows = [];
  for (const [menu, items] of Object.entries(menus()))
    for (const item of items) {
      const group = menu + ' menu';
      if (Array.isArray(item)) {
        const [name, keys, run, off] = item;
        if (run === openCommandPalette) continue;
        const why = typeof off === 'string' ? off : off && menu === 'Format' ? 'Click into your writing first' : '';
        rows.push({ name, keys, run, off: !!off, why, group, detail: group });
      } else if (item && item.choices)
        for (const c of item.choices())
          if (c !== '-')
            rows.push({
              name: item.name + ': ' + c.name,
              keys: c.on ? '\u2713' : '',
              run: () => c.choose(!c.on),
              off: !!c.fixed,
              why: c.fixed || '',
              group,
              detail: group
            });
    }
  return rows;
}
function paletteScreen(v) {
  return {
    name: screenName(v),
    keys: screenKeys(v),
    group: 'Screens',
    detail: 'Screen',
    run: () => {
      if (prefs.lhide) setPref('lhide', false);
      goToScreen(v);
    }
  };
}
// The Trash is in the File menu already.
const paletteScreens = () => [...RAIL_GROUPS.flatMap(([, views]) => views), 'Revisit'].map(paletteScreen);

function paletteRecord(x) {
  const chapter = x.type === 'scene' && inChapter(x) && records[x.parent],
    first = x.type === 'act' && bookChapters().find(c => c.act === x.id);
  return {
    name: nameOf(x) || 'Untitled',
    also: x.aliases || [],
    detail: LABEL[x.type] + (chapter ? ' \u00b7 ' + chapter.name : ''),
    // An act has no page, so it opens at its first chapter.
    run: () => goToRecord(first || x)
  };
}
// Acts and books only count while the project uses them, and the story concept is listed as a screen.
const inPalette = x =>
  LABEL[x.type] &&
  !x.trashed &&
  isSearchable(x) &&
  x.type !== 'concept' &&
  (x.type !== 'act' || actsOn()) &&
  (x.type !== 'book' || seriesOn());

// Where you were lately, newest first, so Ctrl+Shift+K and Enter swaps between two pages.
function paletteRecent() {
  const seen = [];
  for (const place of [...placesBefore].reverse())
    if (canReturnTo(place) && !seen.some(p => samePlace(p, place))) seen.push(place);
  return seen
    .slice(0, PALETTE_RECENT)
    .map(p => ({
      ...(p.id ? paletteRecord(records[p.id]) : paletteScreen(p.view)),
      group: 'Recent',
      run: () => returnTo(p)
    }));
}

// How well a name fits what was typed, lowest first: the whole name, its start, the start of its words, anywhere.
function nameRank(name, q, terms) {
  if (name === q) return 0;
  if (name.startsWith(q)) return 1;
  const words = ' ' + name.replace(/[^\p{L}\p{N}']+/gu, ' ');
  if (terms.every(t => words.includes(' ' + t))) return 2;
  return terms.every(t => name.includes(t)) ? 3 : Infinity;
}
// An alias counts a little less than a name. After those come words shared between the name and the detail, as in
// "format bold" or a scene with its chapter.
function rowRank(row, q, terms) {
  const { name, also, all } = row.find;
  return Math.min(
    nameRank(name, q, terms),
    ...also.map(a => nameRank(a, q, terms) + 0.5),
    terms.every(t => all.includes(t)) ? 4 : Infinity
  );
}
function matchingRows(rows, typed) {
  const q = paletteText(typed),
    terms = q.split(/\s+/);
  return rows
    .map(row => ({ row, rank: rowRank(row, q, terms) }))
    .filter(m => m.rank < Infinity)
    .sort(
      (a, b) =>
        !!a.row.off - !!b.row.off ||
        a.rank - b.rank ||
        a.row.name.length - b.row.name.length ||
        a.row.name.localeCompare(b.row.name)
    )
    .map(m => m.row);
}

function openCommandPalette() {
  if (!ready || windowOpen()) return;
  // Commands such as Bold and Copy depend on where the cursor is, so they are read before the box takes it.
  menuCursor = cursorNow();
  const commands = paletteCommands(),
    recent = paletteRecent(),
    screens = paletteScreens();
  menuCursor = null;
  const everything = [...screens, ...commands, ...Object.values(records).filter(inPalette).map(paletteRecord)];
  for (const row of everything) {
    const name = paletteText(row.name);
    row.find = { name, also: (row.also || []).map(paletteText), all: name + ' ' + paletteText(row.detail) };
  }

  let shown = [],
    at = -1;
  const list = h('div', { className: 'palette-list', id: 'palette-list', role: 'listbox', 'aria-label': 'Results' }),
    box = h('input', {
      type: 'search',
      className: 'palette-box',
      placeholder: 'Type a name or a command',
      autocomplete: 'off',
      spellcheck: false,
      role: 'combobox',
      'aria-label': 'Go to a page or run a command',
      'aria-expanded': 'true',
      'aria-controls': 'palette-list',
      oninput: () => paint(),
      onkeydown: e => {
        if (e.isComposing) return;
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (!step && e.key !== 'Enter') return;
        // Choosing puts the cursor back in the page, where this same Enter would start a new line.
        e.preventDefault();
        step ? move(step) : choose(shown[at]);
      }
    });
  const choose = row => {
    if (!row || row.off) return;
    closeDialog();
    row.run();
  };
  function mark(i, scroll) {
    at = i;
    const options = [...list.querySelectorAll('[role="option"]')];
    options.forEach((b, n) => {
      b.classList.toggle('on', n === at);
      b.setAttribute('aria-selected', String(n === at));
    });
    const b = options[at];
    if (b) box.setAttribute('aria-activedescendant', b.id);
    else box.removeAttribute('aria-activedescendant');
    // The first row brings its heading into view with it.
    if (scroll && at === 0) list.scrollTop = 0;
    else if (scroll && b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
  }
  function move(step) {
    if (!shown.some(row => !row.off)) return;
    let i = at < 0 && step < 0 ? 0 : at;
    do i = (i + step + shown.length) % shown.length;
    while (shown[i].off);
    mark(i, true);
  }
  // Under a heading a row doesn't have to say what it is.
  function option(row, i, headed) {
    const about = [headed && row.group !== 'Recent' ? '' : row.detail, row.why].filter(Boolean).join(' \u00b7 ');
    return h(
      'button',
      {
        type: 'button',
        id: 'palette-' + i,
        role: 'option',
        tabIndex: -1,
        disabled: !!row.off,
        onclick: () => choose(row),
        onmousemove: () => at !== i && mark(i)
      },
      h('span', { className: 'palette-name' }, row.name),
      h('small', {}, about),
      row.keys ? h('kbd', {}, row.keys) : null
    );
  }
  function paint() {
    const typed = box.value.trim(),
      found = typed ? matchingRows(everything, typed) : [...recent, ...screens, ...commands],
      extra = typed ? found.length - PALETTE_ROWS : 0;
    shown = extra > 0 ? found.slice(0, PALETTE_ROWS) : [...found];
    const first = shown.findIndex(row => !row.off),
      searchRow = {
        name: 'Search the project for \u201c' + typed + '\u201d',
        detail: 'Looks inside the text too',
        run: () => {
          uiState.q = typed;
          uiState.kinds = [];
          goToScreen('Search');
        }
      };
    if (typed) shown.push(searchRow);
    list.replaceChildren(
      ...shown.flatMap((row, i) => [
        !typed && row.group !== (shown[i - 1] || {}).group ? h('p', { className: 'palette-group' }, row.group) : null,
        row === searchRow && extra > 0
          ? h('p', { className: 'palette-more' }, formatNumber(extra) + ' more. Keep typing to narrow the list.')
          : null,
        option(row, i, !typed)
      ]).filter(Boolean)
    );
    // With only grayed out matches nothing is marked, so Enter doesn't do something else instead.
    mark(first >= 0 ? first : found.length ? -1 : 0);
    list.scrollTop = 0;
  }
  // A press on a row leaves the cursor in the box.
  list.onmousedown = e => e.preventDefault();
  openDialog(
    'Command palette',
    [
      box,
      list,
      h(
        'div',
        { className: 'dact' },
        h('small', { className: 'palette-hint' }, '\u2191 \u2193 to move, Enter to choose'),
        makeButton('Close', closeDialog)
      )
    ],
    true
  ).classList.add('palette');
  paint();
  box.focus();
}

document.addEventListener(
  'keydown',
  e => {
    if (!appKey(e, 'k')) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat || !ready) return;
    if (openMenu || onMenuBar()) hideMenu();
    closeContextMenu();
    if (mentionPicker) closeMentionPicker();
    openCommandPalette();
  },
  true
);
