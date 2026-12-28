// The panel beside an idea board. It lists every scene, chapter, Codex entry, event and task, to be dragged onto
// the board or ticked and added together. Each becomes a card for the entry itself, and nothing is copied.
'use strict';

const ENTRY_KINDS = { ...VIEWS, event: 'Events', scene: 'Scenes', chapter: 'Chapters', task: 'Tasks' };
// What the panel is showing, for this session: the words looked for, one kind or all, and the ticked entries.
const entriesShown = () => uiState.ideaEntries || (uiState.ideaEntries = { q: '', kind: '', picked: [] });
// The entries being dragged over the board.
let entriesInHand = null;

// Scenes are in reading order and chapters, events and tasks in their own. The Codex goes by name.
function entriesOfKind(type) {
  if (type === 'scene') return [...scenes(), ...unassignedScenes()];
  const list = recordsOf(type);
  return VIEWS[type]
    ? list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true }))
    : list;
}
const entryMatches = (x, q) =>
  !q || [x.name, ...(x.aliases || [])].some(name => (name || '').toLowerCase().includes(q));

function ideaEntriesPanel() {
  const shown = entriesShown(),
    list = h('div', { className: 'entries-list' }),
    add = makeButton('', () => addPicked(), 'small-button'),
    clear = makeButton(
      'Clear',
      () => {
        shown.picked = [];
        refresh(true);
      },
      'small-button'
    ),
    groups = () => {
      const q = shown.q.trim().toLowerCase();
      return BOARD_ENTRIES.filter(type => !shown.kind || type === shown.kind)
        .map(type => [type, entriesOfKind(type).filter(x => entryMatches(x, q))])
        .filter(([, found]) => found.length);
    },
    isPicked = x => shown.picked.includes(x.id),
    pick = (x, on) => {
      shown.picked = shown.picked.filter(id => id !== x.id);
      if (on) shown.picked.push(x.id);
      drawFoot();
    },
    // In the order of the list, whichever was ticked first.
    pickedEntries = () => BOARD_ENTRIES.flatMap(entriesOfKind).filter(isPicked),
    put = (entries, point) => {
      if (!entries.length) return;
      shown.picked = shown.picked.filter(id => !entries.some(x => x.id === id));
      addEntriesToBoard(entries, point);
    },
    addPicked = () => put(pickedEntries()),
    search = h('input', {
      type: 'search',
      value: shown.q,
      placeholder: 'Find an entry or scene',
      ariaLabel: 'Find an entry or scene',
      'data-nomention': '',
      oninput: () => {
        shown.q = search.value;
        refresh(true);
        list.scrollTop = 0;
      },
      onkeydown: e => {
        if (e.isComposing) return;
        if (e.key === 'ArrowDown') moveTo(0);
        else if (e.key === 'Escape' && search.value) {
          search.value = shown.q = '';
          refresh(true);
        } else if (e.key === 'Enter') {
          // The first match goes on the board, and the next name can be typed straight away.
          const found = shown.q.trim() && groups().flatMap(([, entries]) => entries);
          if (found && found.length) {
            put([found.find(x => !cardFor(x)) || found[0]]);
            search.focus();
            search.select();
          }
        } else return;
        e.preventDefault();
        e.stopPropagation();
      }
    }),
    kind = selectField(
      '',
      shown.kind,
      [['', 'All kinds'], ...BOARD_ENTRIES.map(type => [type, binderName(ENTRY_KINDS[type])])],
      v => {
        shown.kind = v;
        refresh(true);
        list.scrollTop = 0;
      }
    ),
    stops = () => [...list.querySelectorAll('input, button')],
    moveTo = i => {
      const at = stops()[i];
      if (at) at.focus();
    };
  kind.setAttribute('aria-label', 'Kind of entry');
  list.onkeydown = e => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key],
      i = stops().indexOf(e.target);
    if (step) i + step < 0 ? search.focus() : moveTo(i + step);
    else if (e.key === 'Enter' && e.target.type === 'checkbox')
      put(shown.picked.length ? pickedEntries() : [records[e.target.value]]);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  function row(x) {
    const card = cardFor(x),
      name = h('span', { className: 'item-name' }, x.name || 'Untitled'),
      number = x.type === 'scene' ? sceneNumber(x) : '';
    if (card)
      return h(
        'button',
        {
          className: 'board-entry there',
          'data-open': x.id,
          onclick: () => selectIdeas([card.id], true)
        },
        h('span', { className: 'entry-tick', 'aria-hidden': 'true' }, '\u2713'),
        name,
        h('small', {}, 'On this board')
      );
    const el = h(
      'label',
      { className: 'board-entry', 'data-open': x.id, draggable: true },
      h('input', {
        type: 'checkbox',
        value: x.id,
        checked: isPicked(x),
        onchange: e => pick(x, e.target.checked)
      }),
      name,
      number ? h('small', {}, number) : null
    );
    el.ondragstart = e => {
      // Dragging a ticked entry takes the others that are ticked along.
      entriesInHand = { list: isPicked(x) ? pickedEntries() : [x], put };
      e.dataTransfer.effectAllowed = 'copy';
      e.dataTransfer.setData('text/plain', entriesInHand.list.map(entry => entry.name).join('\n'));
      el.classList.add('dragging');
    };
    el.ondragend = () => {
      entriesInHand = null;
      el.classList.remove('dragging');
      clearEntryPlaces();
    };
    return el;
  }
  function drawFoot() {
    const n = shown.picked.length;
    add.textContent = n ? 'Add ' + formatNumber(n) + ' to the board' : 'Add to the board';
    add.disabled = !n;
    clear.hidden = !n;
  }
  // Every change to the board comes by here, so the list is only drawn again when something in it is different.
  let drawn = '';
  function refresh(always) {
    const now = groups(),
      cards = new Map(ideas().map(x => [x.ref, x.id])),
      key = JSON.stringify(now.map(([, l]) => l.map(x => [x.id, x.name, cards.get(x.id) || 0])));
    if (!always && key === drawn) return;
    drawn = key;
    shown.picked = shown.picked.filter(id => records[id] && !records[id].trashed && !cards.has(id));
    const scroll = list.scrollTop;
    list.replaceChildren(
      ...now.flatMap(([type, l]) => [
        shown.kind ? '' : h('h3', {}, binderName(ENTRY_KINDS[type])),
        h('div', { role: 'group', 'aria-label': binderName(ENTRY_KINDS[type]) }, l.map(row))
      ]),
      now.length ? '' : h('p', { className: 'muted' }, shown.q.trim() ? 'No matches' : 'Nothing here yet.')
    );
    list.scrollTop = scroll;
    drawFoot();
  }
  return {
    refresh,
    aside: h(
      'aside',
      { className: 'entries-panel', 'aria-label': 'Entries for the board' },
      h(
        'div',
        { className: 'entries-head' },
        h('h2', {}, 'Add to the board'),
        h('p', {}, 'Drag an entry onto the board, or tick several and add them together.'),
        search,
        kind
      ),
      list,
      h('div', { className: 'entries-foot' }, add, clear)
    )
  };
}

// --- dropping on the board ---
const clearEntryPlaces = () => document.querySelectorAll('.idea-frame.entry-place').forEach(el => el.remove());
// An outline shows where each card will go.
function dragEntriesOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'copy';
  const [x, y] = ideaPoint(e),
    fresh = entriesInHand.list.filter(entry => !cardFor(entry)),
    { places } = ideaCardRows(fresh);
  clearEntryPlaces();
  ideaBoard.over.append(
    ...places.map(p => {
      const el = h('div', { className: 'idea-frame entry-place' }),
        at = boxOnSheet({ ...p, x: x - places[0].w / 2 + p.x, y: y - places[0].h / 2 + p.y });
      Object.assign(el.style, { left: at.x + 'px', top: at.y + 'px', width: at.w + 'px', height: at.h + 'px' });
      return el;
    })
  );
}
function dropEntries(e) {
  e.preventDefault();
  const { list, put } = entriesInHand;
  entriesInHand = null;
  clearEntryPlaces();
  put(list, ideaPoint(e));
}
