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
// Days and times count as they are typed, so the Timeline follows along. Elsewhere, such as the mind map's side
// panel, the page is drawn again once the box is left.
const asTyped = put => ({
  oninput: put,
  onchange: e => {
    put(e);
    if (view !== 'Timeline') render();
  }
});
// One end of an event can push the other along. While its box is in use, the field remembers where the other end
// was (`was`), so the 9 typed on the way to 12 doesn't leave a mark. `show` fills the field in from the event again.
function eventField(field, ev, other, show) {
  field.addEventListener('focusin', e => {
    if (!field.contains(e.relatedTarget)) field.was = records[ev.id][other];
  });
  field.show = () => {
    if (records[ev.id] && !field.contains(document.activeElement)) show(records[ev.id]);
  };
  return field;
}
function timeOfDayField(label, ev, key) {
  const other = key === 'startTime' ? 'endTime' : 'startTime',
    box = h('input', {
      type: 'time',
      value: minutesOf(ev[key]) != null ? ev[key] : '',
      ...asTyped(() => {
        const v = box.value;
        if (v && minutesOf(v) == null) return;
        setField(ev.id, key, v);
        if (field.was !== undefined) setField(ev.id, other, field.was);
        const x = records[ev.id];
        // On a one-day event, an end time before the start time moves up to meet it.
        if (x.end === x.start && minutesOf(x.startTime) != null && minutesOf(x.endTime) != null &&
            minutesOf(x.endTime) < minutesOf(x.startTime))
          setField(ev.id, other, v);
      })
    }),
    field = eventField(h('label', { className: 'time-of-day' }, label, box), ev, other, x => {
      box.value = minutesOf(x[key]) != null ? x[key] : '';
    });
  return field;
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
    put = v => {
      if (!isFinite(v)) return;
      const { start, end } = records[ev.id];
      if (key === 'end') return setField(ev.id, 'end', Math.max(v, start));
      setField(ev.id, 'start', v);
      setField(ev.id, 'end', Math.max(v, field.was ?? end));
    },
    // A box that is empty for a moment, while a number is typed over, changes nothing.
    numberBox = (value, set, props) =>
      h('input', { type: 'number', value, ...props, ...asTyped(e => e.target.value !== '' && set(+e.target.value)) });
  let field;
  if (c.mode === 'real') {
    const box = h('input', {
      type: 'date',
      value: formatStoryDate(ev[key]),
      ...asTyped(() => put(Math.round(Date.parse(box.value + 'T00:00:00Z') / 864e5)))
    });
    field = eventField(h('label', {}, label, box), ev, 'end', e => (box.value = formatStoryDate(e[key])));
  } else if (c.mode === 'custom' && monthsOf().length) {
    let { y, i, d, ms, yl } = parts(ev[key]);
    const off = ms.map((_, k) => ms.slice(0, k).reduce((sum, m) => sum + m.d, 0)),
      go = () => put(y * yl + off[i] + Math.min(Math.max(1, d), ms[i].d) - 1),
      day = numberBox(d, v => ((d = v), go()), { min: 1 }),
      month = h(
        'select',
        asTyped(() => ((i = +month.value), go())),
        ms.map((m, k) => h('option', { value: k, selected: k === i }, m.n))
      ),
      year = numberBox(y, v => ((y = v), go()));
    field = eventField(h('label', {}, label, h('div', { className: 'row' }, day, month, year)), ev, 'end', e => {
      ({ y, i, d } = parts(e[key]));
      Object.assign(day, { value: d });
      Object.assign(month, { value: i });
      Object.assign(year, { value: y });
    });
  } else {
    const box = numberBox(ev[key], put);
    field = eventField(h('label', {}, label + ' (' + (c.unit || 'Day') + ')', box), ev, 'end', e => (box.value = e[key]));
  }
  return field;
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
// It goes up to 8 times that, or as far as it takes for a day to be DAY_WIDE, where hours can be told apart.
const DAY_WIDE = 600,
  LONGEST_TRACK = 1e7; // well within the widest page a browser can lay out
const maxZoom = () => (timelineChart && timelineChart.max) || 8;
const timelineZoom = () => Math.min((timelineChart && timelineChart.max) || Infinity, Math.max(1, +prefs.tlz || 1));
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
  scroller.addEventListener('scroll', () => drawTicks(chart));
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
    room = Math.max(240, (scroller.clientWidth || 900) - LANE_LABEL);
  chart.width = scroller.clientWidth;
  measureLabels(chart, events.map(barLabel));
  const widthOf = e => chart.widths.get(barLabel(e)) + (morePlots(e) ? MORE_PLOTS : 0),
    fit = fitTimeline(events, min, span, room, widthOf);
  chart.max = Math.max(8, Math.min(DAY_WIDE, LONGEST_TRACK / span) / fit);
  const zoom = timelineZoom(),
    ppd = fit * zoom,
    placed = lanes.map(lane => stackLane(lane.events, min, ppd, widthOf)),
    trackW = Math.max(room, Math.floor(Math.max(span * ppd, ...placed.flatMap(l => l.placed.map(p => p.reach + LABEL_GAP)))));
  const axis = h('div', { className: 'tl-track', style: 'width:' + trackW + 'px;height:22px' });
  Object.assign(chart, { min, ppd, room, trackW, axis, drawn: null, step: tickStep(chart, min, ppd, span, zoom, trackW) });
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
    // A line under the event runs from its start to its end, whether or not the name is longer.
    // It is never narrower than the diamond, so a short event still shows when zoomed out.
    const days = h('i', { className: 'bar-days' + (b.classList.contains('on') ? ' on' : ''), 'aria-hidden': 'true' });
    Object.assign(days.style, { left: left + 'px', width: w + 'px', top: 30 + row * BAR_ROW + 'px' });
    // The name keeps to the left edge of the window while its bar runs past it.
    if (!short) {
      b.append(h('span', { className: 'bar-name' }, barLabel(e), more));
      return [b, days];
    }
    // A marker is only as wide as its diamond, however many days the event takes, so it never covers the name.
    b.classList.add('mark');
    b.style.width = MIN_BAR + 'px';
    b.setAttribute('aria-label', barLabel(e));
    // The name beside the diamond opens the event too: its box reaches back under the marker, so the whole
    // stretch from the marker to the end of the name is one target, and lights up as one.
    const l = h(
      'span',
      { className: 'blab', 'aria-hidden': 'true', title: b.title, onclick: () => b.click() },
      h('span', {}, barLabel(e)),
      more
    );
    Object.assign(l.style, {
      left: left - LABEL_EDGE + 'px',
      minWidth: w + LABEL_EDGE + 'px',
      paddingLeft: LABEL_EDGE + MIN_BAR + LABEL_GAP + 'px',
      top: 6 + row * BAR_ROW + 'px'
    });
    if (b.classList.contains('on')) l.classList.add('on');
    return [b, opensRecord(e.id, l), days];
  };
  const laneRow = (lane, i) =>
    h(
      'div',
      { className: 'tl-lane' + (lane.quiet ? ' quiet' : ''), 'data-lane': lane.id },
      h(
        'div',
        { className: 'tl-lane-label', title: lane.name },
        lane.color ? h('span', { className: 'plot-dot', style: 'background:' + lane.color, 'aria-hidden': 'true' }) : null,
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
        axis
      ),
      lanes.length
        ? lanes.map(laneRow)
        : h('p', { className: 'muted tl-empty' }, 'No events on the timelines shown.')
    )
  );
  drawTicks(chart);
  const menu = document.querySelector('.tl-zoom');
  if (menu && menu.dataset.zoom !== zoomLook()) menu.replaceWith(zoomMenu());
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
// Dates along the top, about eight to a window, further apart when they are long ones. Once a day is wide enough,
// hours stand between them. The answer is in days, so three hours is an eighth.
const TICK_GAP = 16;
const HOUR_STEPS = [1, 2, 3, 6, 12];
function tickStep(chart, min, ppd, span, zoom, trackW) {
  const widest = labels => {
      measureLabels(chart, labels);
      return Math.max(...labels.map(l => chart.widths.get(l))) + TICK_GAP;
    },
    first = Math.max(1, Math.ceil(span / (8 * zoom))),
    count = Math.ceil(trackW / ppd / first),
    // Enough dates from all along the story to know how wide they get.
    some = Math.ceil(count / 80),
    date = widest(Array.from({ length: Math.ceil(count / some) }, (_, i) => formatStoryDate(min + i * some * first))),
    step = Math.max(first, Math.ceil(date / ppd));
  if (step > 1) return step;
  const hour = Math.max(date, widest(['12:00', '22:00'].map(formatTimeOfDay)));
  return (HOUR_STEPS.find(n => (n / 24) * ppd >= hour) || 24) / 24;
}
const tickLabel = t => {
  const day = Math.floor(t + 1e-6),
    hour = Math.round((t - day) * 24);
  return hour ? formatTimeOfDay(hour + ':00') : formatStoryDate(day);
};
// Only the dates in the window and a window's width to each side are drawn, and more as it is scrolled. Zoomed in
// on the hours of a long story there would be tens of thousands.
function drawTicks(chart) {
  const { scroller, axis, min, ppd, room, trackW, step, drawn } = chart,
    at = scroller.scrollLeft;
  if (!axis || (drawn && at >= drawn.from && at + room <= drawn.to)) return;
  chart.drawn = { from: Math.max(0, at - room), to: Math.min(trackW, at + 2 * room) };
  // The window can be a pixel or so past the last of the track.
  if (at + room >= trackW) chart.drawn.to = Infinity;
  const first = Math.max(0, Math.floor(chart.drawn.from / ppd / step)),
    last = Math.min(Math.ceil(trackW / ppd / step), Math.ceil(chart.drawn.to / ppd / step)),
    ticks = Array.from({ length: Math.max(0, last - first) }, (_, i) => min + (first + i) * step);
  measureLabels(chart, ticks.map(tickLabel));
  axis.replaceChildren(
    ...ticks
      .filter(t => t === min || (t - min) * ppd + chart.widths.get(tickLabel(t)) + TICK_GAP <= trackW)
      .map(t => h('small', { className: 'tick', style: 'left:' + (t - min) * ppd + 'px' }, tickLabel(t)))
  );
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
    z = Math.min(maxZoom(), Math.max(1, to)),
    { scroller } = chart,
    room = scroller.clientWidth - LANE_LABEL,
    x = clientX == null ? room / 2 : Math.max(0, Math.min(room, clientX - scroller.getBoundingClientRect().left - LANE_LABEL)),
    at = (scroller.scrollLeft + x) / chart.ppd;
  if (z === timelineZoom()) return;
  prefs.tlz = z;
  drawChart(chart);
  scroller.scrollLeft = at * chart.ppd - x;
  drawTicks(chart);
  if (uiState.find) drawFind();
  clearTimeout(zoomTimer);
  zoomTimer = setTimeout(() => setPref('tlz', prefs.tlz), 300);
}
// Zooms in on the hours of the open event, or else of the one nearest the middle of the window. An hour is a sliver
// of most stories, so staying at the middle would mostly land where nothing happens.
function zoomToHours() {
  const chart = timelineChart,
    { scroller, min } = chart,
    middle = min + (scroller.scrollLeft + chart.room / 2) / chart.ppd,
    off = e => Math.abs(eventTimes(e).from - middle),
    e = chart.events.find(x => x.id === uiState.ev) || [...chart.events].sort((a, b) => off(a) - off(b))[0];
  zoomTimeline(maxZoom());
  scroller.scrollLeft = (eventTimes(e).from - min) * chart.ppd - chart.room / 4;
  drawTicks(chart);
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
    drawTicks(chart);
  }).observe(chart.scroller);
}
// The events the Timeline shows, in order, and the part of the page they are on.
let timelineArea = null;
const shownEvents = () =>
  recordsOf('event')
    .filter(e => eventMatchesFilter(e, uiState.tf || {}))
    .sort((a, b) => eventMoment(a) - eventMoment(b) || a.order - b.order);
function drawTimelineArea(events) {
  timelineChart = null;
  // The Timeline is chronological by default; manuscript order lists events as the book reaches them.
  if (!events.length)
    return (timelineArea = h(
      'p',
      {},
      recordsOf('event').length ? 'No events match these filters.' : 'No events yet. Add one to begin.'
    ));
  if (uiState.timelineOrder === 'manuscript')
    return (timelineArea = h('div', { className: 'wide' }, manuscriptOrderEvents(events)));
  timelineChart = timelineSheet(events);
  return (timelineArea = timelineChart.sheet);
}
// What the Timeline shows of an event, or goes by to place it.
const eventLook = e =>
  JSON.stringify([e.name, e.start, e.end, e.startTime, e.endTime, e.lines, e.cast, e.plots, e.scenes, e.loc]);
// Shows the open event as it now is, with every change made to it. Only the events are drawn again, so the box
// being typed in keeps the cursor. With nothing new they stay as they are: leaving a box by clicking another event
// comes through here in the middle of that click, which would be lost if the event were replaced.
function followEvent(edit, id) {
  const e = records[id],
    old = timelineArea;
  if (!e || !edit.isConnected || !old) return;
  edit.querySelectorAll('.event-when > label').forEach(field => field.show());
  if (edit.look === eventLook(e)) return;
  edit.look = eventLook(e);
  const events = shownEvents();
  edit.querySelector('.evsub').textContent = formatEventSpan(e);
  edit.querySelector('.scene-plots').textContent = scenePlotsNote(e);
  if (timelineChart && events.length) {
    timelineChart.events = events;
    return drawTimeline();
  }
  old.replaceWith(drawTimelineArea(events));
  drawTimeline();
  if (timelineChart) followWidth(timelineChart);
}
function timelineView(main) {
  if (!uiState.tf) uiState.tf = {};
  const ev = records[uiState.ev],
    events = drawTimelineArea(shownEvents()),
    chart = timelineChart,
    all_ = recordsOf('event');
  // With no event open, the Timeline has the whole view; a quiet hint says how to open one.
  let edit = all_.length
    ? h(
        'small',
        { className: 'muted timeline-hint' },
        'Click an event to edit it.' +
          (chart
            ? ' A filled diamond is in a scene and takes the colors of its plots, or stays plain if it has none. A hollow one isn\u2019t in a scene yet. The line under an event shows how long it lasts.'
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
        oninput: e => rename(ev.id, e.target.value)
      }),
      mapButton(ev),
      eventFields(ev),
      makeButton('Delete event\u2026', () => confirmDelete(ev))
    );
  if (ev) {
    edit.lastChild.before(mentionsSection(ev, edit));
    edit.look = eventLook(ev);
    // Every change shows on the Timeline as it is made. The notes aren't on it, so typing them draws nothing.
    for (const type of ['input', 'change', 'focusout'])
      edit.addEventListener(type, e => {
        if (e.target.matches('input, select, textarea')) followEvent(edit, ev.id);
      });
  }
  // No list beside the rail here: events open from the chart, and New event is in the toolbar.
  main.append(h('section', {}, events, edit));
  timelineToolbar(main);
  if (chart) followWidth(chart);
}
