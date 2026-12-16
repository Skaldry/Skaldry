// Manuscript order or story order, for the plot grid and the Timeline. Story order places each scene
// at the earliest timeline event linked to it; a scene with no event stays right after the scene
// before it, so flashbacks move into place and nothing is lost.
'use strict';

function inStoryOrder(sceneList) {
  const events = recordsOf('event');
  let lastTime = -Infinity;
  return sceneList
    .map((scene, position) => {
      const first = events
        .filter(e => (e.scenes || []).includes(scene.id))
        .sort((a, b) => a.start - b.start)[0];
      if (first) lastTime = first.start;
      return { scene, position, time: lastTime };
    })
    .sort((a, b) => a.time - b.time || a.position - b.position)
    .map(x => x.scene);
}

// The Timeline in manuscript order: its events listed in the order their scenes appear in the book.
function manuscriptOrderEvents() {
  const order = scenes().map(s => s.id),
    firstPosition = e =>
      Math.min(...(e.scenes || []).map(id => order.indexOf(id)).filter(i => i >= 0), Infinity);
  const list = [...recordsOf('event')].sort(
    (a, b) => firstPosition(a) - firstPosition(b) || a.start - b.start
  );
  if (!list.length) return emptyState('No events yet', '', null, 'Add events to see them here.');
  return h(
    'ol',
    { className: 'event-list' },
    list.map(e => {
      const linked = (e.scenes || []).map(id => records[id]).filter(s => s && !s.trashed);
      return h(
        'li',
        {},
        h(
          'button',
          {
            className: 'outline-link',
            onclick: () => {
              uiState.ev = e.id;
              uiState.timelineOrder = 'story';
              render();
            }
          },
          e.name
        ),
        h(
          'small',
          { className: 'muted' },
          ' ' +
            formatStoryDate(e.start) +
            (linked.length
              ? ' \u00b7 ' + linked.map(s => s.name).join(', ')
              : ' \u00b7 not linked to a scene')
        )
      );
    })
  );
}

// The Timeline's toolbar: one quiet row, like the Board's. Order, a Filter menu (one character, plot
// and location at a time), Zoom and Calendar, plus a chip for each active filter.
function timelineToolbar(main) {
  const section = main.querySelector('section');
  if (!section) return;
  const f = uiState.tf || (uiState.tf = {}),
    manuscript = uiState.timelineOrder === 'manuscript',
    calendar = { count: 'plain counting', real: 'real dates', custom: 'invented calendar' }[
      timelineConfig().mode
    ],
    active = ['char', 'plot', 'loc'].filter(k => f[k]),
    column = (title, key, options) =>
      h(
        'div',
        { className: 'filter-group' },
        h('div', { className: 'filter-group-title' }, title),
        menuChoice('All', !f[key], () => (f[key] = '')),
        options.map(([id, name]) => menuChoice(name, f[key] === id, () => (f[key] = id)))
      );
  section.prepend(
    h(
      'div',
      { className: 'view-toolbar', role: 'toolbar', 'aria-label': 'Timeline' },
      toolbarMenu('timeline-order', 'Order: ' + (manuscript ? 'Manuscript' : 'Story time'), [
        menuChoice('Story time', !manuscript, () => (uiState.timelineOrder = 'story')),
        menuChoice('Manuscript order', manuscript, () => (uiState.timelineOrder = 'manuscript'))
      ]),
      toolbarMenu('timeline-filter', active.length ? 'Filter (' + active.length + ')' : 'Filter', [
        h(
          'div',
          { className: 'filter-groups' },
          column(
            'Characters',
            'char',
            recordsOf('char').map(x => [x.id, x.name])
          ),
          column(
            'Plots',
            'plot',
            treeOf('plot').map(([x, d]) => [x.id, '\u00a0\u00a0'.repeat(d) + x.name])
          ),
          column(
            'Locations',
            'loc',
            placeOpts().filter(([v]) => v)
          )
        )
      ]),
      manuscript
        ? null
        : toolbarMenu(
            'timeline-zoom',
            'Zoom: ' + { 1: 'Fit', 2: '2\u00d7', 4: '4\u00d7', 8: '8\u00d7' }[uiState.zoom || '1'],
            [
              ['1', 'Fit'],
              ['2', '2\u00d7'],
              ['4', '4\u00d7'],
              ['8', '8\u00d7']
            ].map(([z, label]) => menuChoice(label, (uiState.zoom || '1') === z, () => (uiState.zoom = z)))
          ),
      toolbarMenu('timeline-calendar', 'Calendar: ' + calendar, [
        h('small', { className: 'menu-note' }, 'Events are dated with ' + calendar + '.'),
        h(
          'button',
          {
            className: 'menu-choice',
            onclick: () => ((uiState.openToolbarMenu = null), openCalendarDialog())
          },
          h('span', { className: 'check' }),
          'Change calendar\u2026'
        )
      ]),
      active.map(key => {
        const x = records[f[key]];
        return x
          ? h(
              'span',
              { className: 'chip filter-chip' },
              x.name,
              h(
                'button',
                { 'aria-label': 'Remove filter ' + x.name, onclick: () => ((f[key] = ''), render()) },
                '\u00d7'
              )
            )
          : null;
      })
    )
  );
  // The Timeline is chronological by default; manuscript order lists events as the book reaches them.
  if (manuscript) {
    const track = section.querySelector('.tl');
    if (track) track.replaceWith(manuscriptOrderEvents());
  }
}
