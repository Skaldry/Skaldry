// The Timeline view and story time.
'use strict';

const timelineConfig = () =>
  records.timeline || {
    id: 'timeline',
    type: 'timeline',
    mode: 'count',
    unit: 'Day',
    months: '',
    era: ''
  };
function setTimelineConfig(k, v) {
  records.timeline = {
    ...timelineConfig(),
    [k]: v
  };
  saveRecord('timeline');
}
const monthsOf = () =>
  timelineConfig()
    .months.split('\n')
    .map(l => l.split(':'))
    .map(([n, d]) => ({
      n: (n || '').trim(),
      d: parseInt(d)
    }))
    .filter(main => main.n && main.d > 0);
function parts(t) {
  const ms = monthsOf(),
    yl = ms.reduce((a, main) => a + main.d, 0),
    y = Math.floor(t / yl);
  let r = t - y * yl,
    i = 0;
  while (r >= ms[i].d) r -= ms[i++].d;
  return {
    ms,
    yl,
    y,
    i,
    d: r + 1
  };
}
function formatStoryDate(t) {
  const c = timelineConfig();
  if (!isFinite(t)) return '';
  if (c.mode === 'real')
    try {
      return new Date(t * 864e5).toISOString().slice(0, 10);
    } catch (e) {
      return String(t);
    }
  if (c.mode === 'custom' && monthsOf().length) {
    const p = parts(t);
    return p.d + ' ' + p.ms[p.i].n + ' ' + p.y + (c.era ? ' ' + c.era : '');
  }
  return (c.unit || 'Day') + ' ' + t;
}
const storyTime = s => {
  const e = recordsOf('event')
    .filter(x => (x.scenes || []).includes(s.id))
    .sort((a, b) => a.start - b.start)[0];
  return e ? formatStoryDate(e.start) : '';
};
const sceneEvents = scene => {
  const l = recordsOf('event').filter(e => (e.scenes || []).includes(scene.id));
  return l.length
    ? h(
        'div',
        {},
        h('small', {}, 'Story events'),
        l.map(e => makeButton(e.name, () => goToRecord(e)))
      )
    : null;
};
function timeField(label, ev, key) {
  const c = timelineConfig(),
    t = ev[key],
    put = v => {
      if (!isFinite(v)) return;
      setField(ev.id, key, v);
      const e = records[ev.id];
      if (e.end < e.start) setField(ev.id, 'end', e.start);
      render();
    };
  if (c.mode === 'real')
    return h(
      'label',
      {},
      label,
      h('input', {
        type: 'date',
        value: formatStoryDate(t),
        onchange: e => put(Math.round(Date.parse(e.target.value + 'T00:00:00Z') / 864e5))
      })
    );
  if (c.mode === 'custom' && monthsOf().length) {
    const p = parts(t),
      off = p.ms.map((main, i) => p.ms.slice(0, i).reduce((a, x) => a + x.d, 0));
    let y = p.y,
      i = p.i,
      d = p.d;
    const go = () => put(y * p.yl + off[i] + Math.min(Math.max(1, d), p.ms[i].d) - 1);
    return h(
      'label',
      {},
      label,
      h(
        'div',
        {
          className: 'row'
        },
        h('input', {
          type: 'number',
          value: d,
          min: 1,
          onchange: e => {
            d = +e.target.value;
            go();
          }
        }),
        h(
          'select',
          {
            onchange: e => {
              i = +e.target.value;
              go();
            }
          },
          p.ms.map((main, k) =>
            h(
              'option',
              {
                value: k,
                selected: k === i
              },
              main.n
            )
          )
        ),
        h('input', {
          type: 'number',
          value: y,
          onchange: e => {
            y = +e.target.value;
            go();
          }
        })
      )
    );
  }
  return h(
    'label',
    {},
    label + ' (' + (c.unit || 'Day') + ')',
    h('input', {
      type: 'number',
      value: t,
      onchange: e => put(+e.target.value)
    })
  );
}
// Whether an event passes the Timeline's Filter menu (one character, plot and location at a time).
// Events on hidden timelines are left out too.
const eventMatchesFilter = (e, f) =>
  eventOnVisibleLine(e) &&
  (!f.char || sceneHas(e, 'char', f.char)) &&
  (!f.plot || sceneHas(e, 'plot', f.plot)) &&
  (!f.loc || [f.loc, ...childLocations(f.loc)].includes(e.loc));

// A new event goes after the last one, on the timeline given (or the first one shown).
function newEvent(line) {
  const c = timelineConfig(),
    l = recordsOf('event'),
    t = l.length
      ? Math.max(...l.map(e => e.end)) + 1
      : c.mode === 'real'
        ? Math.floor(Date.now() / 864e5)
        : c.mode === 'custom'
          ? 0
          : 1;
  uiState.ev = createRecord('event', {
    start: t,
    end: t,
    cast: [],
    plots: [],
    scenes: [],
    lines: [line || (visibleLines()[0] || timelineLines()[0]).id]
  });
  render();
}
function timelineView(main) {
  const c = timelineConfig(),
    ev = records[uiState.ev],
    f = uiState.tf || (uiState.tf = {}),
    all_ = recordsOf('event').sort((a, b) => a.start - b.start || a.order - b.order);
  const nav = h(
    'nav',
    {},
    makeButton('New event', () => newEvent()),
    all_.map(e =>
      navItem(e, '', ev && ev.id === e.id, () => {
        uiState.ev = e.id;
        render();
      })
    )
  );
  const vis = all_.filter(e => eventMatchesFilter(e, f));
  let chart = h('p', {}, all_.length ? 'No events match these filters.' : 'No events yet. Add one to begin.');
  if (vis.length) {
    // One lane per timeline (or per character) on a shared time axis. A short story span is drawn at
    // least 10 units wide, so one-day events don't fill the whole chart.
    const min = Math.min(...vis.map(e => e.start)),
      max = Math.max(Math.max(...vis.map(e => e.end)) + 1, min + 10),
      span = max - min,
      ppd = ((900 - LANE_LABEL) / span) * (+uiState.zoom || 1),
      trackW = Math.max(span * ppd, 300),
      lanes = timelineLanes(vis);
    const bar = (e, row, left, w) => {
      const b = makeButton(
        e.name,
        () => {
          uiState.ev = ev && ev.id === e.id ? null : e.id;
          render();
        },
        'bar' + (ev && ev.id === e.id ? ' on' : '')
      );
      const on = eventLines(e).map(id => (timelineLines().find(l => l.id === id) || {}).name);
      b.title =
        e.name +
        ': ' +
        formatStoryDate(e.start) +
        (e.end > e.start ? ' to ' + formatStoryDate(e.end) : '') +
        (timelineLines().length > 1 ? ' \u00b7 ' + on.join(', ') : '');
      Object.assign(b.style, { left: left + 'px', width: w + 'px', top: 6 + row * BAR_ROW + 'px' });
      if (!barTooShort(e.name, w)) return b;
      b.textContent = '';
      b.setAttribute('aria-label', e.name);
      const l = h('span', { className: 'blab' }, e.name);
      Object.assign(l.style, { left: left + w + LABEL_GAP + 'px', top: 11 + row * BAR_ROW + 'px' });
      return [b, l];
    };
    const laneRow = lane => {
      const { placed, rows } = stackLane(lane.events, min, ppd);
      return h(
        'div',
        { className: 'tl-lane' + (lane.quiet ? ' quiet' : ''), 'data-lane': lane.id },
        h(
          'div',
          { className: 'tl-lane-label', title: lane.name },
          h('span', { className: 'tl-lane-name' }, lane.name),
          lane.line
            ? h(
                'button',
                {
                  className: 'tl-lane-add',
                  title: 'New event on ' + lane.name,
                  'aria-label': 'New event on ' + lane.name,
                  onclick: () => newEvent(lane.id)
                },
                '+'
              )
            : null
        ),
        h(
          'div',
          { className: 'tl-track', style: 'width:' + trackW + 'px;height:' + (12 + rows * BAR_ROW) + 'px' },
          placed.map(p => bar(p.e, p.row, p.left, p.w))
        )
      );
    };
    const step = Math.max(1, Math.ceil(span / 8));
    const ticks = Array.from({ length: Math.ceil(span / step) }, (_, k) => {
      const t = min + k * step,
        l = h('small', { className: 'tick' }, formatStoryDate(t));
      l.style.left = (t - min) * ppd + 'px';
      return l;
    });
    chart = h(
      'div',
      { className: 'wide' },
      h(
        'div',
        { className: 'tl tl-lanes' },
        h(
          'div',
          { className: 'tl-lane tl-axis' },
          h('div', { className: 'tl-lane-label' }),
          h('div', { className: 'tl-track', style: 'width:' + trackW + 'px;height:22px' }, ticks)
        ),
        lanes.length
          ? lanes.map(laneRow)
          : h('p', { className: 'muted tl-empty' }, 'No events on the timelines shown.')
      )
    );
  }
  // With no event open, the Timeline has the whole view; a quiet hint says how to open one.
  let edit = all_.length
    ? h('small', { className: 'muted timeline-hint' }, 'Click an event to edit it.')
    : null;
  if (ev)
    edit = h(
      'div',
      {
        className: 'page timeline-event'
      },
      h(
        'button',
        {
          className: 'event-close',
          title: 'Close this event',
          'aria-label': 'Close this event',
          onclick: () => {
            uiState.ev = null;
            render();
          }
        },
        '\u00d7'
      ),
      h(
        'small',
        {
          className: 'kind',
          style: 'text-align:center;display:block'
        },
        'Event'
      ),
      titleField({
        className: 'title',
        value: ev.name,
        ariaLabel: 'Event name',
        oninput: e => rename(ev.id, e.target.value)
      }),
      h(
        'p',
        {
          className: 'evsub'
        },
        formatStoryDate(ev.start) + (ev.end > ev.start ? ' to ' + formatStoryDate(ev.end) : '')
      ),
      timeField('Starts', ev, 'start'),
      timeField('Ends', ev, 'end'),
      eventLinesField(ev),
      selectField('Location', ev.loc, placeOpts(), v => setField(ev.id, 'loc', v)),
      checklistItems('Characters', 'char', ev),
      checklistItems('Plots', 'plot', ev),
      h(
        'div',
        {},
        h('small', {}, 'Scenes that show this event'),
        scenes().map(s =>
          h(
            'label',
            {
              className: 'ck'
            },
            h('input', {
              type: 'checkbox',
              checked: (ev.scenes || []).includes(s.id),
              onchange: e => {
                const rest = (records[ev.id].scenes || []).filter(x => x !== s.id);
                setField(ev.id, 'scenes', e.target.checked ? [...rest, s.id] : rest);
              }
            }),
            records[s.parent].name + ': ' + s.name
          )
        )
      ),
      field(ev, 'text', 'Notes', 'textarea', {
        rows: 5
      }),
      customFieldsSection(ev),
      makeButton('Delete event\u2026', () => confirmDelete(ev))
    );
  main.append(nav, h('section', {}, chart, edit));
  timelineToolbar(main);
}
