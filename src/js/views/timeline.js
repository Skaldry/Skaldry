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
  (!f.plot || eventPlots(e).plots.some(p => p.id === f.plot)) &&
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
    h('small', { className: 'muted scene-plots' }, scenePlotsNote(ev)),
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
// The zoom, in multiples of Fit, which shows the whole story across the window. It is kept for next time.
const MAX_ZOOM = 8;
const timelineZoom = () => Math.min(MAX_ZOOM, Math.max(1, +prefs.tlz || 1));
let timelineChart = null,
  zoomTimer = 0;

// The chart on its sheet: one lane per timeline (or per character) on a shared time axis, and a scrollbar
// that stays in sight at the foot of the window while the lanes run past it.
function timelineSheet(events) {
  const scroller = h('div', { className: 'wide' }),
    strip = h('div', { className: 'tl-scroll', 'aria-hidden': 'true', tabIndex: -1 }, h('div')),
    sheet = h('div', { className: 'tl-sheet' }, scroller, strip),
    chart = { sheet, scroller, strip, events, widths: new Map() };
  scrollTogether(scroller, strip);
  scrollTogether(strip, scroller);
  // The wheel and two fingers scroll as they do anywhere else. Ctrl and the wheel zoom, which is also how Windows
  // and Linux report a pinch, and Shift turns the wheel sideways where the system hasn't already.
  sheet.addEventListener(
    'wheel',
    e => {
      const unit = e.deltaMode === 1 ? 30 : 1;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const by = Math.max(-25, Math.min(25, e.deltaY * unit));
        zoomTimeline(timelineZoom() * Math.exp(-by * 0.01), e.clientX);
      } else if (e.shiftKey && !e.deltaX) {
        e.preventDefault();
        scroller.scrollLeft += e.deltaY * unit;
      }
    },
    { passive: false }
  );
  // The Mac reports a pinch as a gesture, with the zoom since it began.
  let pinchFrom = 1;
  sheet.addEventListener('gesturestart', e => {
    e.preventDefault();
    pinchFrom = timelineZoom();
  });
  sheet.addEventListener('gesturechange', e => {
    e.preventDefault();
    zoomTimeline(pinchFrom * e.scale, e.clientX);
  });
  return chart;
}
// Moves one box sideways with another. The move sends a scroll event of its own, which goes no further: by the
// time it arrives the hand may be past that place, and answering it would pull the chart back.
function scrollTogether(from, to) {
  from.addEventListener('scroll', () => {
    const answer = from.movedTo === from.scrollLeft;
    from.movedTo = null;
    if (answer || Math.abs(to.scrollLeft - from.scrollLeft) < 1) return;
    to.scrollLeft = from.scrollLeft;
    to.movedTo = to.scrollLeft;
  });
}
// Draws the chart to the width it has: once the rail and everything else beside it is in place (decorateView), and
// again when that width changes.
function drawTimeline() {
  if (timelineChart && timelineChart.scroller.isConnected) drawChart(timelineChart);
}
function drawChart(chart) {
  const { sheet, scroller, strip, events } = chart,
    open = records[uiState.ev],
    lanes = timelineLanes(events),
    focused = scroller.contains(document.activeElement) && document.activeElement.dataset.open,
    // A short story span is drawn at least 10 units wide, so one-day events don't fill the whole chart.
    min = Math.min(...events.map(e => e.start)),
    max = Math.max(Math.max(...events.map(e => e.end)) + 1, min + 10),
    span = max - min,
    room = Math.max(240, (scroller.clientWidth || 900) - LANE_LABEL),
    zoom = timelineZoom();
  chart.width = scroller.clientWidth;
  measureLabels(chart, events.map(barLabel));
  const widthOf = e => chart.widths.get(barLabel(e)) + (morePlots(e) ? MORE_PLOTS : 0),
    ppd = fitTimeline(events, min, span, room, widthOf) * zoom,
    placed = lanes.map(lane => stackLane(lane.events, min, ppd, widthOf)),
    trackW = Math.max(room, Math.floor(Math.max(span * ppd, ...placed.flatMap(l => l.placed.map(p => p.reach + LABEL_GAP)))));
  Object.assign(chart, { min, ppd });
  const bar = ({ e, row, left, w, short }) => {
    const b = makeButton(
      '',
      () => {
        uiState.ev = open && open.id === e.id ? null : e.id;
        render();
      },
      'bar' + (open && open.id === e.id ? ' on' : '')
    );
    const on = eventLines(e).map(id => (timelineLines().find(l => l.id === id) || {}).name);
    const { inScene, plots } = eventPlots(e);
    b.title =
      e.name +
      ': ' +
      formatEventSpan(e) +
      (timelineLines().length > 1 ? ' \u00b7 ' + on.join(', ') : '') +
      '\n' +
      diamondMeaning(inScene, plots);
    Object.assign(b.style, { left: left + 'px', width: w + 'px', top: 6 + row * BAR_ROW + 'px' });
    // A filled diamond marks an event that happens in a scene; a hollow one, an event not yet written.
    if (inScene) b.classList.add('in-scene');
    if (plots.length) {
      b.classList.add('in-plot');
      b.style.setProperty('--plots', plotPieces(plots));
    }
    opensRecord(e.id, b);
    // Pointing at the number names the plots the diamond has no room for.
    const rest = plots.slice(MAX_PIECES).map(p => p.name),
      more = rest.length ? h('small', { className: 'more-plots', title: 'Also: ' + rest.join(', ') }, '+' + rest.length) : null;
    // The name keeps to the left edge of the window while its bar runs past it.
    if (!short) {
      b.append(h('span', { className: 'bar-name' }, barLabel(e), more));
      return b;
    }
    // A marker keeps exactly the width it was given, so it never runs over the next event.
    b.classList.add('mark');
    b.setAttribute('aria-label', barLabel(e));
    // The name beside the diamond opens the event too: its box reaches back under the marker, so the whole
    // stretch from the marker to the end of the name is one target.
    const l = h(
      'span',
      { className: 'blab', 'aria-hidden': 'true', title: b.title, onclick: () => b.click() },
      h('span', {}, barLabel(e)),
      more
    );
    Object.assign(l.style, {
      left: left + 'px',
      minWidth: w + 'px',
      paddingLeft: MIN_BAR + LABEL_GAP + 'px',
      top: 11 + row * BAR_ROW + 'px'
    });
    return [opensRecord(e.id, l), b];
  };
  const laneRow = (lane, i) =>
    h(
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
        { className: 'tl-track', style: 'width:' + trackW + 'px;height:' + (12 + placed[i].rows * BAR_ROW) + 'px' },
        placed[i].placed.map(bar)
      )
    );
  scroller.replaceChildren(
    h(
      'div',
      { className: 'tl tl-lanes' },
      h(
        'div',
        { className: 'tl-lane tl-axis' },
        h('div', { className: 'tl-lane-label' }),
        h('div', { className: 'tl-track', style: 'width:' + trackW + 'px;height:22px' }, timelineTicks(chart, span, zoom, trackW))
      ),
      lanes.length
        ? lanes.map(laneRow)
        : h('p', { className: 'muted tl-empty' }, 'No events on the timelines shown.')
    )
  );
  strip.firstChild.style.width = scroller.scrollWidth + 'px';
  // Widths are whole pixels here and fractions on screen, so a pixel over is nothing to scroll to.
  sheet.classList.toggle('scrolls', scroller.scrollWidth > scroller.clientWidth + 1);
  const again = focused && [...scroller.querySelectorAll('.bar')].find(b => b.dataset.open === focused);
  if (again) again.focus({ preventScroll: true });
}
const liveScenes = e => (e.scenes || []).map(id => records[id]).filter(s => s && !s.trashed);
// The plots of the scenes an event happens in, then any others ticked on the event itself.
function eventPlots(e) {
  const inScenes = liveScenes(e);
  return { inScene: inScenes.length > 0, plots: [...new Set([...inScenes, e].flatMap(scenePlots))] };
}
// Under the Plots boxes of an open event: the plots it has through its scenes, which are changed there.
function scenePlotsNote(e) {
  const names = [...new Set(liveScenes(e).flatMap(scenePlots))].map(p => p.name);
  return names.length ? 'From its scenes: ' + names.join(', ') : '';
}
// A diamond's colors, cut like a pie: halves side by side, thirds, or four small diamonds, the first at the top.
// Angles are 45deg short of what they look like, since the diamond is a turned square. Past four the pieces are too
// small to tell apart, so the event's name is followed by how many more there are.
const MAX_PIECES = 4;
function plotPieces(plots) {
  const colors = plots.slice(0, MAX_PIECES).map(plotColor),
    turn = 360 / colors.length,
    from = { 2: 135, 3: 315, 4: 270 }[colors.length] || 0;
  return `conic-gradient(from ${from}deg, ${colors.map((c, i) => `${c} ${i * turn}deg ${(i + 1) * turn}deg`).join(', ')})`;
}
const morePlots = e => Math.max(0, eventPlots(e).plots.length - MAX_PIECES);
function diamondMeaning(inScene, plots) {
  const names = (plots.length > 1 ? 'Plots: ' : 'Plot: ') + plots.map(p => p.name).join(', ');
  if (inScene) return plots.length ? names : 'In a scene with no plot';
  return 'Not in a scene yet' + (plots.length ? '\n' + names : '');
}
// Dates along the top, about eight to a window, further apart when they are long ones.
function timelineTicks(chart, span, zoom, trackW) {
  const { min, ppd } = chart,
    GAP = 16,
    date = t => formatStoryDate(t),
    days = step => Array.from({ length: Math.ceil(trackW / ppd / step) }, (_, i) => min + i * step),
    first = Math.max(1, Math.ceil(span / (8 * zoom)));
  measureLabels(chart, days(first).map(date));
  const widest = Math.max(...days(first).map(t => chart.widths.get(date(t)))) + GAP,
    step = Math.max(first, Math.ceil(widest / ppd));
  measureLabels(chart, days(step).map(date));
  return days(step)
    .filter(t => t === min || (t - min) * ppd + chart.widths.get(date(t)) + GAP <= trackW)
    .map(t => h('small', { className: 'tick', style: 'left:' + (t - min) * ppd + 'px' }, date(t)));
}
// How wide each label is drawn, measured together so the page is laid out once.
function measureLabels(chart, labels) {
  const fresh = [...new Set(labels)].filter(l => !chart.widths.has(l));
  if (!fresh.length) return;
  const spans = fresh.map(l => h('span', { className: 'blab' }, l)),
    box = h('div', { className: 'tl-measure' }, spans);
  chart.sheet.append(box);
  // offsetWidth rounds, and a name a fraction too wide would make the chart scroll at Fit.
  fresh.forEach((l, i) => chart.widths.set(l, spans[i].offsetWidth ? spans[i].offsetWidth + 1 : labelWidth(l)));
  box.remove();
}
// Zooms around a place in the window, which stays where it is: the pointer, or else the middle of the chart.
function zoomTimeline(to, clientX) {
  const chart = timelineChart,
    z = Math.min(MAX_ZOOM, Math.max(1, to)),
    { scroller } = chart,
    room = scroller.clientWidth - LANE_LABEL,
    x = clientX == null ? room / 2 : Math.max(0, Math.min(room, clientX - scroller.getBoundingClientRect().left - LANE_LABEL)),
    at = (scroller.scrollLeft + x) / chart.ppd;
  if (z === timelineZoom()) return;
  prefs.tlz = z;
  drawChart(chart);
  scroller.scrollLeft = at * chart.ppd - x;
  const menu = document.querySelector('.tl-zoom');
  if (menu) menu.replaceWith(zoomMenu());
  if (uiState.find) drawFind();
  clearTimeout(zoomTimer);
  zoomTimer = setTimeout(() => setPref('tlz', prefs.tlz), 300);
}
// The sheet follows the window: the same days stay at its left edge while it is resized.
function followWidth(chart) {
  // Names measured before their font was in are measured again.
  if (document.fonts && document.fonts.status === 'loading')
    document.fonts.ready.then(() => {
      if (timelineChart !== chart || !chart.scroller.isConnected) return;
      chart.widths.clear();
      drawChart(chart);
    });
  if (typeof ResizeObserver !== 'function') return;
  new ResizeObserver(() => {
    const { scroller } = chart;
    if (timelineChart !== chart || !scroller.isConnected || scroller.clientWidth === chart.width) return;
    const at = scroller.scrollLeft / chart.ppd;
    drawChart(chart);
    scroller.scrollLeft = at * chart.ppd;
  }).observe(chart.scroller);
}
function timelineView(main) {
  const ev = records[uiState.ev],
    f = uiState.tf || (uiState.tf = {}),
    manuscript = uiState.timelineOrder === 'manuscript',
    all_ = recordsOf('event').sort((a, b) => eventMoment(a) - eventMoment(b) || a.order - b.order),
    vis = all_.filter(e => eventMatchesFilter(e, f)),
    chart = vis.length && !manuscript ? timelineSheet(vis) : null;
  let events = h('p', {}, all_.length ? 'No events match these filters.' : 'No events yet. Add one to begin.');
  // The Timeline is chronological by default; manuscript order lists events as the book reaches them.
  if (chart) events = chart.sheet;
  else if (vis.length) events = h('div', { className: 'wide' }, manuscriptOrderEvents(vis));
  // With no event open, the Timeline has the whole view; a quiet hint says how to open one.
  let edit = all_.length
    ? h(
        'small',
        { className: 'muted timeline-hint' },
        'Click an event to edit it.' +
          (chart
            ? ' A filled diamond is in a scene and takes the colors of its plots, or stays plain if it has none. A hollow one isn\u2019t in a scene yet.'
            : '')
      )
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
  if (ev) {
    edit.lastChild.before(mentionsSection(ev, edit));
    // Ticking a scene or a plot shows in the event's diamond at once.
    edit.addEventListener('change', () => {
      const note = edit.querySelector('.scene-plots');
      if (note) note.textContent = scenePlotsNote(records[ev.id]);
      drawTimeline();
    });
  }
  // No list beside the rail here: events open from the chart, and New event is in the toolbar.
  main.append(h('section', {}, events, edit));
  timelineToolbar(main);
  timelineChart = chart;
  if (chart) followWidth(chart);
}
