// The Board's toolbar: one quiet row. A Columns / Plot grid toggle, a Group menu (columns) or an Order
// menu (grid), a Filter menu, and small chips for active filters that can be removed one at a time.
'use strict';

const BOARD_VIEWS = [
  ['Chapters', 'Chapters'],
  ['Plots', 'Plots'],
  ['Characters', 'Characters'],
  ['Locations', 'Locations']
];

// A text button that opens a menu. The menu stays open across redraws while you use it.
function toolbarMenu(id, label, content) {
  const menu = h(
    'details',
    { className: 'pop toolbar-menu', open: uiState.openToolbarMenu === id },
    h(
      'summary',
      { className: 'toolbar-button' },
      label,
      h('span', { className: 'chev', 'aria-hidden': 'true' }, '\u25be')
    ),
    h('div', { className: 'toolbar-panel' }, content)
  );
  menu.addEventListener('toggle', () => {
    if (menu.open) uiState.openToolbarMenu = id;
    else if (uiState.openToolbarMenu === id) uiState.openToolbarMenu = null;
  });
  return menu;
}

function menuChoice(label, chosen, choose) {
  return h(
    'button',
    {
      className: 'menu-choice' + (chosen ? ' chosen' : ''),
      role: 'menuitemradio',
      'aria-checked': String(chosen),
      onclick: () => {
        uiState.openToolbarMenu = null;
        choose();
        render();
      }
    },
    h('span', { className: 'check', 'aria-hidden': 'true' }, chosen ? '\u2713' : ''),
    label
  );
}

// Columns or plot grid, always visible on the Board.
function boardLayoutToggle() {
  const grid = uiState.boardLayout === 'grid';
  return h(
    'div',
    { className: 'seg compact', role: 'group', 'aria-label': 'Board layout' },
    makeButton(
      'Columns',
      () => {
        uiState.boardLayout = 'columns';
        render();
      },
      grid ? '' : 'on'
    ),
    makeButton(
      'Plot grid',
      () => {
        uiState.boardLayout = 'grid';
        render();
      },
      grid ? 'on' : ''
    )
  );
}

// How the columns are grouped; shown only in the Columns layout.
function boardGroupMenu() {
  return toolbarMenu('group', 'Group: ' + group, [
    BOARD_VIEWS.map(([g, label]) => menuChoice(label, group === g, () => (group = g))),
    h(
      'small',
      { className: 'menu-note' },
      'Tip: in plot or character columns, hold Ctrl or Alt while dropping a card to associate it with another column too.'
    )
  ]);
}

function gridOrderMenu() {
  const story = uiState.gridOrder === 'story';
  return toolbarMenu('order', 'Order: ' + (story ? 'Story' : 'Manuscript'), [
    menuChoice('Manuscript order', !story, () => (uiState.gridOrder = 'manuscript')),
    menuChoice('Story order', story, () => (uiState.gridOrder = 'story'))
  ]);
}

function boardFilterMenu() {
  const f = boardFilters(),
    count = f.char.length + f.plot.length + f.place.length + f.tag.length,
    indent = list => list.map(([x, d]) => [x.id, '\u00a0\u00a0'.repeat(d) + x.name]),
    group = (title, key, options) =>
      h(
        'div',
        { className: 'filter-group' },
        h('div', { className: 'filter-group-title' }, title),
        options.length
          ? options.map(([id, name]) =>
              h(
                'label',
                { className: 'ck' },
                h('input', {
                  type: 'checkbox',
                  checked: f[key].includes(id),
                  onchange: e => {
                    f[key] = e.target.checked ? [...f[key], id] : f[key].filter(x => x !== id);
                    render();
                  }
                }),
                name
              )
            )
          : h('small', { className: 'muted' }, 'None yet')
      );
  return toolbarMenu('filter', count ? 'Filter (' + count + ')' : 'Filter', [
    h(
      'div',
      { className: 'filter-groups' },
      group(
        'Characters',
        'char',
        recordsOf('char').map(c => [c.id, c.name])
      ),
      group('Plots', 'plot', indent(treeOf('plot'))),
      group('Locations', 'place', indent(treeOf('place'))),
      group(
        'Keywords',
        'tag',
        allKeywords().map(k => [k, k])
      )
    ),
    count
      ? makeButton(
          'Clear filters',
          () => {
            uiState.boardFilters = { char: [], plot: [], place: [], tag: [] };
            render();
          },
          'small-button'
        )
      : null
  ]);
}

// One chip per active filter, each removable on its own.
function activeFilterChips() {
  const f = boardFilters(),
    chip = (key, value, label) =>
      h(
        'span',
        { className: 'chip filter-chip' },
        label,
        h(
          'button',
          {
            'aria-label': 'Remove filter ' + label,
            onclick: () => {
              f[key] = f[key].filter(v => v !== value);
              render();
            }
          },
          '\u00d7'
        )
      );
  // Keywords are stored by name; the other filters by record id.
  return Object.entries(f).flatMap(([key, values]) =>
    key === 'tag'
      ? values.map(name => chip(key, name, name))
      : values
          .map(id => records[id])
          .filter(Boolean)
          .map(x => chip(key, x.id, x.name))
  );
}

function boardToolbar() {
  return h(
    'div',
    { className: 'view-toolbar', role: 'toolbar', 'aria-label': 'Board' },
    bookPicker(),
    boardLayoutToggle(),
    uiState.boardLayout === 'grid' ? gridOrderMenu() : boardGroupMenu(),
    boardFilterMenu(),
    activeFilterChips()
  );
}
