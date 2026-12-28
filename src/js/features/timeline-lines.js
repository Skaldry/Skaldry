// Multiple timelines. The list of timelines lives in the Timeline settings (skaldry.json), as
// { id, name, hidden }. Each event lists the timelines it sits on in its `lines` field. An event with
// no `lines` yet (every event made before this feature) counts as being on the first timeline, so
// opening an older project changes no files.
'use strict';

const DEFAULT_LINES = [{ id: 'main', name: 'Main' }];

function timelineLines() {
  const l = timelineConfig().lines;
  return Array.isArray(l) && l.length ? l : DEFAULT_LINES;
}
function setTimelineLines(lines) {
  setTimelineConfig('lines', lines.map(l => ({ ...l })));
}
const visibleLines = () => timelineLines().filter(l => !l.hidden);

// The timelines an event is on: the ones it names that still exist, or the first timeline.
function eventLines(e) {
  const ids = timelineLines().map(l => l.id),
    own = (e.lines || []).filter(id => ids.includes(id));
  return own.length ? own : [ids[0]];
}
const eventOnVisibleLine = e => {
  const shown = visibleLines().map(l => l.id);
  return eventLines(e).some(id => shown.includes(id));
};

function addTimeline(name) {
  const id = 'tl' + randomId().slice(0, 10);
  setTimelineLines([...timelineLines(), { id, name: name || 'Timeline ' + (timelineLines().length + 1) }]);
  return id;
}
function renameTimeline(id, name) {
  setTimelineLines(timelineLines().map(l => (l.id === id ? { ...l, name } : l)));
}
function moveTimeline(id, d) {
  const l = [...timelineLines()],
    i = l.findIndex(x => x.id === id),
    j = i + d;
  if (i < 0 || j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j], l[i]];
  // Events that never chose a timeline follow the first one; pin them before the first one changes.
  if (i === 0 || j === 0) pinUnassignedEvents();
  setTimelineLines(l);
}
function toggleTimeline(id) {
  const l = timelineLines().map(x => (x.id === id ? { ...x, hidden: !x.hidden } : x));
  if (l.every(x => x.hidden)) return toast('At least one timeline stays visible');
  setTimelineLines(l);
}
// Give events that rely on "the first timeline" an explicit list, so reordering or deleting the first
// timeline never moves them.
function pinUnassignedEvents() {
  const ids = timelineLines().map(l => l.id);
  for (const e of recordsOf('event'))
    if (!(e.lines || []).some(id => ids.includes(id))) setField(e.id, 'lines', [ids[0]]);
}
// Removing a timeline never deletes an event. Events left on no timeline move to the first remaining one.
function deleteTimeline(id) {
  const l = timelineLines();
  if (l.length < 2) return false;
  const rest = l.filter(x => x.id !== id),
    fallback = rest[0].id;
  for (const e of recordsOf('event')) {
    const on = eventLines(e);
    if (!on.includes(id)) continue;
    const left = on.filter(x => x !== id);
    setField(e.id, 'lines', left.length ? left : [fallback]);
  }
  if (rest.every(x => x.hidden)) rest[0] = { ...rest[0], hidden: false };
  setTimelineLines(rest);
  return true;
}
function setEventOnLine(ev, id, on) {
  const cur = eventLines(records[ev.id]),
    next = on ? [...cur.filter(x => x !== id), id] : cur.filter(x => x !== id);
  if (!next.length) {
    toast('An event needs at least one timeline');
    return false;
  }
  const order = timelineLines().map(l => l.id);
  setField(ev.id, 'lines', next.sort((a, b) => order.indexOf(a) - order.indexOf(b)));
  return true;
}

// The "Timelines" checklist in the event editor.
function eventLinesField(ev) {
  return h(
    'div',
    { className: 'event-lines' },
    h('small', {}, 'Timelines'),
    timelineLines().map(l =>
      h(
        'label',
        { className: 'ck' },
        h('input', {
          type: 'checkbox',
          checked: eventLines(ev).includes(l.id),
          onchange: e => {
            if (!setEventOnLine(ev, l.id, e.target.checked)) e.target.checked = true;
            if (view !== 'Timeline') render();
          }
        }),
        l.name
      )
    )
  );
}

// What a lane is. The Timeline opens with one per character, or per timeline while no event has a character.
const laneKind = () =>
  uiState.tlLanes || (recordsOf('event').some(e => eventCast(e).length) ? 'char' : 'lines');
const eventCast = e => (e.cast || []).map(id => records[id]).filter(c => c && !c.trashed);
// The lanes the chart draws: one per character, plot or visible timeline. An event with two characters or plots is
// in both lanes, and those with none share a last one. Plot lanes go by the same plots as the colors.
function timelineLanes(events) {
  const kind = laneKind();
  if (kind !== 'lines') {
    const plots = kind === 'plot',
      having = plots ? e => eventPlots(e).plots : eventCast,
      lanes = (plots ? treeOf('plot').map(([p]) => p) : recordsOf('char'))
        .map(x => ({
          id: x.id,
          name: x.name,
          color: plots ? plotColor(x) : '',
          events: events.filter(e => having(e).includes(x))
        }))
        .filter(l => l.events.length),
      none = events.filter(e => !having(e).length);
    if (none.length) lanes.push({ id: '', name: plots ? 'No plot' : 'No characters', events: none, quiet: true });
    return lanes;
  }
  return visibleLines().map(l => ({
    id: l.id,
    name: l.name,
    line: true,
    events: events.filter(e => eventLines(e).includes(l.id))
  }));
}

// Stack a lane's events into rows so nothing overlaps, counting the label drawn beside a short bar.
const BAR_ROW = 30,
  MIN_BAR = 14, // the shortest marker, as wide as its diamond, with the name beside it (#46)
  LABEL_GAP = 8,
  LABEL_EDGE = 6, // how far the highlight reaches past the diamond
  MORE_PLOTS = 26, // room for "+2" after the name of an event with many plots
  LANE_LABEL = 144; // the pinned lane name column, as wide as in app.css
// A guess at a name's width, for when it can't be measured (measureLabels in views/timeline.js).
const labelWidth = name => Math.min(260, String(name || '').length * 7.5 + 8);
// A bar too short to show its diamond and whole name gets the name beside it instead of cut off.
const barTooShort = (label, w) => w < label + 40;
// When an event starts and ends, in days, with the time of day as a part of one. With no times it takes its days
// whole. A start time alone on a single day is a moment, since there is no telling how long it lasts.
function eventTimes(e) {
  const from = e.start + (minutesOf(e.startTime) || 0) / 1440,
    until = minutesOf(e.endTime),
    to = until != null ? e.end + until / 1440 : e.end === e.start && minutesOf(e.startTime) != null ? from : e.end + 1;
  return { from, to: Math.max(from, to) };
}
function stackLane(events, x0, ppd, widthOf = e => labelWidth(barLabel(e))) {
  const ends = [],
    placed = [];
  for (const e of events) {
    const { from, to } = eventTimes(e),
      left = (from - x0) * ppd,
      w = Math.max(MIN_BAR, (to - from) * ppd),
      short = barTooShort(widthOf(e), w),
      reach = left + (short ? Math.max(w, MIN_BAR + LABEL_GAP + widthOf(e)) : w);
    let row = ends.findIndex(end => end + 4 <= left);
    if (row < 0) row = ends.length;
    ends[row] = reach;
    placed.push({ e, row, left, w, short, reach });
  }
  return { placed, rows: Math.max(1, ends.length) };
}

// Pixels to a day at which every event fits the room there is, with the name beside a short one.
function fitTimeline(events, x0, span, room, widthOf) {
  let fit = room / span,
    before;
  // Giving one name its place can make another bar too short for its own, so this goes round until none is.
  do {
    before = fit;
    for (const e of events) {
      const { from, to } = eventTimes(e);
      if (from > x0 && barTooShort(widthOf(e), Math.max(MIN_BAR, (to - from) * fit)))
        fit = Math.min(fit, (room - MIN_BAR - 2 * LABEL_GAP - widthOf(e)) / (from - x0));
    }
  } while (fit < before);
  // In a very narrow window the names may run past the edge rather than squeeze the story into nothing.
  return Math.max(fit, room / span / 2);
}

// The View menu's Timelines: show or hide each timeline, and manage the list. The menu stays open meanwhile.
function timelineChoices() {
  return [
    timelineLines().map(l =>
      h(
        'button',
        {
          className: 'menu-choice' + (l.hidden ? '' : ' chosen'),
          role: 'menuitemcheckbox',
          'aria-checked': String(!l.hidden),
          onclick: () => {
            toggleTimeline(l.id);
            render();
          }
        },
        h('span', { className: 'check', 'aria-hidden': 'true' }, l.hidden ? '' : '\u2713'),
        l.name
      )
    ),
    h(
      'button',
      {
        className: 'menu-choice',
        onclick: () => ((uiState.openToolbarMenu = null), openTimelinesDialog())
      },
      h('span', { className: 'check' }),
      'Manage timelines\u2026'
    )
  ];
}
function laneChoices() {
  const now = laneKind();
  return [
    ['char', 'Characters'],
    ['plot', 'Plots'],
    ['lines', 'Timelines']
  ].map(([kind, name]) => menuChoice(name, now === kind, () => (uiState.tlLanes = kind)));
}

// Add, rename, reorder and delete timelines.
function openTimelinesDialog(focusId) {
  const again = id => {
      openTimelinesDialog(id);
      render();
    },
    lines = timelineLines(),
    count = id => recordsOf('event').filter(e => eventLines(e).includes(id)).length;
  openDialog(
    'Timelines',
    [
      h(
        'p',
        { className: 'muted' },
        'Each timeline is a lane on the Timeline. An event can sit on as many as you like.'
      ),
      h(
        'ul',
        { className: 'timeline-list' },
        lines.map((l, i) =>
          h(
            'li',
            { 'data-line': l.id },
            h('input', {
              value: l.name,
              'aria-label': 'Timeline name',
              oninput: e => renameTimeline(l.id, e.target.value)
            }),
            h('small', { className: 'muted' }, count(l.id) + (count(l.id) === 1 ? ' event' : ' events')),
            h(
              'button',
              {
                className: 'icon-btn',
                title: 'Move up',
                'aria-label': 'Move ' + l.name + ' up',
                disabled: i === 0,
                onclick: () => (moveTimeline(l.id, -1), again(l.id))
              },
              '\u2191'
            ),
            h(
              'button',
              {
                className: 'icon-btn',
                title: 'Move down',
                'aria-label': 'Move ' + l.name + ' down',
                disabled: i === lines.length - 1,
                onclick: () => (moveTimeline(l.id, 1), again(l.id))
              },
              '\u2193'
            ),
            h(
              'button',
              {
                className: 'icon-btn',
                title: lines.length < 2 ? 'The last timeline can\u2019t be deleted' : 'Delete timeline',
                'aria-label': 'Delete ' + l.name,
                disabled: lines.length < 2,
                onclick: () => confirmTimelineDelete(l)
              },
              '\u00d7'
            )
          )
        )
      ),
      h(
        'div',
        { className: 'dact' },
        makeButton('Add timeline', () => again(addTimeline())),
        ' ',
        makeButton('Done', () => (closeDialog(), render()), 'on')
      )
    ],
    false
  );
  const f = focusId && document.querySelector('.timeline-list li[data-line="' + focusId + '"] input');
  if (f) f.focus();
}
function confirmTimelineDelete(l) {
  const lines = timelineLines(),
    fallback = lines.find(x => x.id !== l.id),
    only = recordsOf('event').filter(e => {
      const on = eventLines(e);
      return on.length === 1 && on[0] === l.id;
    }).length;
  openDialog('Delete \u201c' + l.name + '\u201d?', [
    h(
      'p',
      {},
      'No events are deleted. ' +
        (only
          ? only + (only === 1 ? ' event is' : ' events are') + ' only on this timeline and will move to \u201c' + fallback.name + '\u201d.'
          : 'Events on other timelines stay where they are.')
    ),
    h(
      'div',
      { className: 'dact' },
      makeButton('Cancel', () => openTimelinesDialog()),
      ' ',
      h(
        'button',
        {
          className: 'danger-btn',
          onclick: () => {
            deleteTimeline(l.id);
            openTimelinesDialog();
            render();
          }
        },
        'Delete timeline'
      )
    )
  ]);
}
