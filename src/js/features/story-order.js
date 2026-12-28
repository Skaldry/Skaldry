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
        .sort((a, b) => eventMoment(a) - eventMoment(b))[0];
      if (first) lastTime = eventMoment(first);
      return { scene, position, time: lastTime };
    })
    .sort((a, b) => a.time - b.time || a.position - b.position)
    .map(x => x.scene);
}

// The Timeline in manuscript order: events grouped under the chapter and scene where the book first
// reaches them, in reading order. Events not linked to any scene are listed last, under their own
// heading, since the manuscript gives them no place.
function manuscriptOrderEvents(events) {
  const book = scenes(),
    order = book.map(s => s.id),
    firstScene = e => {
      const i = Math.min(...(e.scenes || []).map(id => order.indexOf(id)).filter(i => i >= 0), Infinity);
      return i === Infinity ? null : book[i];
    },
    list = events
      .map(e => ({ e, s: firstScene(e) }))
      .sort(
        (a, b) =>
          (a.s ? order.indexOf(a.s.id) : Infinity) - (b.s ? order.indexOf(b.s.id) : Infinity) ||
          eventMoment(a.e) - eventMoment(b.e)
      );
  if (!list.length) return emptyState('No events yet', '', null, 'Add events to see them here.');
  const chosen = uiState.ev,
    item = ({ e }) => {
      const others = (e.scenes || [])
        .map(id => records[id])
        .filter(s => s && !s.trashed)
        .slice(1);
      return h(
        'li',
        { className: e.id === chosen ? 'on' : '' },
        h(
          'button',
          {
            className: 'outline-link',
            'data-open': e.id,
            onclick: () => {
              uiState.ev = uiState.ev === e.id ? null : e.id;
              render();
            }
          },
          e.name
        ),
        h(
          'small',
          { className: 'muted' },
          ' ' + formatEventSpan(e) + (others.length ? ' \u00b7 also in ' + others.map(s => s.name).join(', ') : '')
        )
      );
    },
    groups = [];
  for (const x of list) {
    const ch = x.s && records[x.s.parent],
      heading = x.s
        ? (chapterKind(ch) === 'chapter' ? 'Chapter ' + chapterNumber(ch) + ': ' + ch.name : ch.name) + ' \u203a ' + x.s.name
        : 'Not linked to a scene';
    const last = groups[groups.length - 1];
    if (last && last.heading === heading) last.items.push(x);
    else groups.push({ heading, items: [x] });
  }
  return h(
    'div',
    { className: 'manuscript-events' },
    groups.map(g =>
      h(
        'div',
        { className: 'manuscript-event-group' },
        h('h4', {}, g.heading),
        h('ul', { className: 'event-list' }, g.items.map(item))
      )
    )
  );
}

// The Timeline's View menu: the order of events, what a lane is, which timelines show, and the calendar.
function timelineViewMenu() {
  const manuscript = uiState.timelineOrder === 'manuscript',
    calendar = { count: 'plain counting', real: 'real dates', custom: 'an invented calendar' }[
      timelineConfig().mode
    ],
    group = (title, ...choices) =>
      h(
        'div',
        { className: 'filter-group', role: 'group', 'aria-label': title },
        h('div', { className: 'filter-group-title' }, title),
        choices
      ),
    line = () => h('hr', { className: 'menu-sep' });
  return toolbarMenu('timeline-view', 'View', [
    group(
      'Order',
      menuChoice('Story time', !manuscript, () => (uiState.timelineOrder = 'story')),
      menuChoice('Manuscript order', manuscript, () => (uiState.timelineOrder = 'manuscript'))
    ),
    line(),
    manuscript ? null : [group('Lanes', laneChoices()), line()],
    group('Timelines', timelineChoices()),
    line(),
    group(
      'Calendar',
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
    )
  ]);
}
// What the Zoom menu shows, to tell when it is out of date.
const zoomLook = () => Math.round(timelineZoom() * 10) / 10 + ' of ' + Math.round(maxZoom() * 10) / 10;
function zoomMenu() {
  const round = z => Math.round(z * 10) / 10,
    now = round(timelineZoom()),
    hours = maxZoom() > 8 ? maxZoom() : 0,
    label = z => (z === 1 ? 'Fit' : hours && z === round(hours) ? 'Hours' : z + '\u00d7'),
    menu = toolbarMenu(
      'timeline-zoom',
      'Zoom: ' + label(now),
      [1, 2, 4, 8, ...(hours ? [hours] : [])].map(z =>
        menuChoice(label(round(z)), now === round(z), () => timelineChart && (z > 8 ? zoomToHours() : zoomTimeline(z)))
      )
    );
  menu.classList.add('tl-zoom');
  menu.dataset.zoom = zoomLook();
  return menu;
}

// The Timeline's toolbar: View, a Filter menu (one character, plot and location at a time) and Zoom, plus a
// chip for each active filter.
function timelineToolbar(main) {
  const section = main.querySelector('section');
  if (!section) return;
  const f = uiState.tf || (uiState.tf = {}),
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
      { className: 'view-toolbar timeline-bar', role: 'toolbar', 'aria-label': 'Timeline' },
      timelineViewMenu(),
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
      uiState.timelineOrder === 'manuscript' ? null : zoomMenu(),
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
      }),
      makeButton('New event', () => newEvent(), 'small-button toolbar-new')
    )
  );
}
