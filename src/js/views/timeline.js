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
// Optional time of day on an event, saved as "HH:MM" (24-hour) in startTime and endTime. Events on the
// same day sort by it; an event with no time comes first, like an all-day entry.
const minutesOf = t => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
  return m ? +m[1] * 60 + +m[2] : null;
};
const eventMoment = e => e.start + ((minutesOf(e.startTime) ?? -1) + 1) / 1442;
function formatTimeOfDay(t) {
  const m = minutesOf(t);
  if (m == null) return '';
  try {
    return new Date(Date.UTC(2000, 0, 1, Math.floor(m / 60), m % 60)).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'UTC'
    });
  } catch (e) {
    return t;
  }
}
// "Day 3, 9:00 AM to Day 4, 6:30 PM", leaving out what isn't set.
function formatEventSpan(e) {
  const at = (d, t) => formatStoryDate(d) + (minutesOf(t) != null ? ', ' + formatTimeOfDay(t) : ''),
    a = at(e.start, e.startTime);
  if (e.end > e.start) return a + ' to ' + at(e.end, e.endTime);
  return minutesOf(e.endTime) != null && e.endTime !== e.startTime
    ? a + (minutesOf(e.startTime) != null ? ' to ' : ', until ') + formatTimeOfDay(e.endTime)
    : a;
}
// A bar's text: the name, then the start time when one is set.
const barLabel = e => e.name + (minutesOf(e.startTime) != null ? ' \u00b7 ' + formatTimeOfDay(e.startTime) : '');
function timeOfDayField(label, ev, key) {
  return h(
    'label',
    { className: 'time-of-day' },
    label,
    h('input', {
      type: 'time',
      value: minutesOf(ev[key]) != null ? ev[key] : '',
      onchange: e => {
        const v = e.target.value;
        if (v && minutesOf(v) == null) return;
        setField(ev.id, key, v);
        const x = records[ev.id];
        // On a one-day event, an end time before the start time moves up to meet it.
        if (x.end === x.start && minutesOf(x.startTime) != null && minutesOf(x.endTime) != null &&
            minutesOf(x.endTime) < minutesOf(x.startTime))
          setField(ev.id, key === 'startTime' ? 'endTime' : 'startTime', v);
        render();
      }
    })
  );
}
const storyTime = s => {
  const e = recordsOf('event')
    .filter(x => (x.scenes || []).includes(s.id))
    .sort((a, b) => eventMoment(a) - eventMoment(b))[0];
  return e ? formatStoryDate(e.start) : '';
};
const sceneEvents = scene => {
  const l = recordsOf('event').filter(e => (e.scenes || []).includes(scene.id));
  return l.length
    ? h(
        'div',
        {},
        h('small', {}, 'Story events'),
        l.map(e => opensRecord(e.id, makeButton(e.name, () => goToRecord(e))))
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
function createEvent(line) {
  const c = timelineConfig(),
    l = recordsOf('event'),
    t = l.length
      ? Math.max(...l.map(e => e.end)) + 1
      : c.mode === 'real'
        ? Math.floor(Date.now() / 864e5)
        : c.mode === 'custom'
          ? 0
          : 1;
  return createRecord('event', {
    start: t,
    end: t,
    cast: [],
    plots: [],
    scenes: [],
    lines: [line || (visibleLines()[0] || timelineLines()[0]).id],
    rich: 1
  });
}
function newEvent(line) {
  uiState.ev = createEvent(line);
  render();
}
// The chart and the event list show each event's name, so they catch up a moment after you
// stop typing a title (#47). The title keeps focus and the caret stays where it was.
let eventNameTimer = 0;
function redrawAfterNaming(id) {
  clearTimeout(eventNameTimer);
  eventNameTimer = setTimeout(() => {
    if (view !== 'Timeline' || uiState.ev !== id || mentionPicker) return;
    const sel = 'textarea.title[data-rid="' + id + '"]',
      el = document.activeElement,
      mine = !!(el && el.matches && el.matches(sel)),
      a = mine ? el.selectionStart : 0,
      z = mine ? el.selectionEnd : 0;
    render();
    const t = mine && document.querySelector(sel);
    if (t) {
      t.focus();
      t.setSelectionRange(a, z);
    }
  }, 400);
}
// Event notes use the same editor as Codex pages, so @ links work in them (#45). Notes from
// before then were plain text: they are shown escaped and only saved in the new form once
// edited, so event files nobody touches are never rewritten.
function eventNotes(ev) {
  const d = editor(ev.id, ev.rich ? ev.text : plainToStored(ev.text), 'Notes. Type @ to link an entry.', () => {
    if (records[ev.id]) records[ev.id].rich = 1;
  });
  d.classList.add('doc', 'event-notes');
  d.onkeydown = formatShortcuts;
  return h('div', { className: 'event-notes-field' }, h('small', {}, 'Notes'), writingSheet(formatToolbar(), d));
}
// Everything about an event but its name. The mind map's panel shows the same fields.
function eventFields(ev) {
  return [
    h(
      'p',
      {
        className: 'evsub'
      },
      formatEventSpan(ev)
    ),
    h('div', { className: 'event-when' }, timeField('Starts', ev, 'start'), timeOfDayField('Time', ev, 'startTime')),
    h('div', { className: 'event-when' }, timeField('Ends', ev, 'end'), timeOfDayField('Time', ev, 'endTime')),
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
    eventNotes(ev),
    customFieldsSection(ev)
  ];
}
function timelineView(main) {
  const c = timelineConfig(),
    ev = records[uiState.ev],
    f = uiState.tf || (uiState.tf = {}),
    all_ = recordsOf('event').sort((a, b) => eventMoment(a) - eventMoment(b) || a.order - b.order);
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
        barLabel(e),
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
        formatEventSpan(e) +
        (timelineLines().length > 1 ? ' \u00b7 ' + on.join(', ') : '');
      Object.assign(b.style, { left: left + 'px', width: w + 'px', top: 6 + row * BAR_ROW + 'px' });
      // A solid diamond marks an event that happens in a scene; a hollow one, an event not yet written.
      if ((e.scenes || []).some(id => records[id] && !records[id].trashed)) b.classList.add('in-scene');
      opensRecord(e.id, b);
      if (!barTooShort(barLabel(e), w)) return b;
      // A marker keeps exactly the width it was given, so it never runs over its own name or the next event.
      b.classList.add('mark');
      b.textContent = '';
      b.setAttribute('aria-label', barLabel(e));
      // The name beside a marker opens the event too: its box reaches back under the marker, so the whole
      // stretch from the marker to the end of the name is one target.
      const l = h('span', { className: 'blab', 'aria-hidden': 'true', onclick: () => b.click() }, barLabel(e));
      Object.assign(l.style, {
        left: left + 'px',
        paddingLeft: w + LABEL_GAP + 'px',
        top: 11 + row * BAR_ROW + 'px'
      });
      return [opensRecord(e.id, l), b];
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
          // With one timeline, New event in the toolbar already adds to it.
          lane.line && timelineLines().length > 1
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
        rid: ev.id,
        ariaLabel: 'Event name',
        oninput: e => {
          rename(ev.id, e.target.value);
          if (!e.isComposing) redrawAfterNaming(ev.id);
        }
      }),
      mapButton(ev),
      eventFields(ev),
      makeButton('Delete event\u2026', () => confirmDelete(ev))
    );
  if (ev) edit.lastChild.before(mentionsSection(ev, edit));
  // No list beside the rail here: events open from the chart, and New event is in the toolbar.
  main.append(h('section', {}, chart, edit));
  timelineToolbar(main);
}
