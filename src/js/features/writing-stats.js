// Writing statistics. Each day's project word total is kept in the project settings (`history`, by date);
// the words written on a day are that total minus the previous recorded day's. Nothing else is saved:
// the session figures live in memory and start again each time the project opens. Shown in Writing
// statistics (View menu, or click the word count in the footer).
'use strict';

const dayKey = date => date.toLocaleDateString('en-CA');
const SVG_NS = 'http://www.w3.org/2000/svg';

// This session: the book's total when the project opened, and time spent typing in an editor.
// A pause of two minutes or more is not counted as writing time.
let writingSession = null;
const SESSION_IDLE = 120000;
document.addEventListener(
  'input',
  e => {
    if (!writingSession || !e.target || !e.target.isContentEditable) return;
    const now = Date.now();
    if (writingSession.last && now - writingSession.last < SESSION_IDLE)
      writingSession.active += now - writingSession.last;
    writingSession.last = now;
  },
  true
);

// Records today's total. Called whenever the footer counts update; saving is debounced by saveRecord.
function recordWritingHistory() {
  if (!ready) return;
  const p = projectSettings(),
    today = dayKey(new Date()),
    words = total();
  if (!writingSession) writingSession = { start: words, at: Date.now(), active: 0, last: 0 };
  p.history = p.history || {};
  if (p.history[today] === words) return;
  // The first time a project is counted, keep yesterday's total as the starting point, so today
  // counts only what is written from now on and not the whole book.
  if (!Object.keys(p.history).some(k => k <= today)) {
    const y = new Date();
    y.setDate(y.getDate() - 1);
    p.history[dayKey(y)] = words;
  }
  p.history[today] = words;
  saveRecord('project', true);
}

// Words written on one day: that day's total minus the total on the last recorded day before it.
function writtenOn(key, history = projectSettings().history || {}, dates = Object.keys(history).sort()) {
  if (!(key in history)) return 0;
  let before = null;
  for (const d of dates) {
    if (d >= key) break;
    before = d;
  }
  return before ? Math.max(0, history[key] - history[before]) : 0;
}

// Words written on each of the last `days` days, oldest first.
function wordsPerDay(days) {
  const history = projectSettings().history || {},
    dates = Object.keys(history).sort(),
    out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    out.push({ key, words: writtenOn(key, history, dates) });
  }
  return out;
}

// Words written in each of the last `count` weeks (starting Monday) or months, oldest first.
function wordsPerPeriod(unit, count) {
  const history = projectSettings().history || {},
    dates = Object.keys(history).sort(),
    now = new Date(),
    out = [];
  let from = new Date(now.getFullYear(), now.getMonth(), unit === 'month' ? 1 : now.getDate(), 12);
  if (unit === 'week') from.setDate(from.getDate() - ((from.getDay() + 6) % 7));
  for (let i = 0; i < count; i++) {
    const to = new Date(from);
    if (unit === 'month') to.setMonth(to.getMonth() + 1);
    else to.setDate(to.getDate() + 7);
    out.unshift({ key: dayKey(from), end: dayKey(to), words: 0 });
    from = new Date(from);
    if (unit === 'month') from.setMonth(from.getMonth() - 1);
    else from.setDate(from.getDate() - 7);
  }
  dates.forEach(k => {
    const slot = out.find(p => k >= p.key && k < p.end);
    if (slot) slot.words += writtenOn(k, history, dates);
  });
  return out;
}

function writingStreak() {
  const days = wordsPerDay(365).reverse();
  let streak = 0;
  for (let i = 0; i < days.length; i++) {
    if (days[i].words > 0) streak++;
    else if (i > 0) break; // today may still be empty; the streak counts through yesterday
  }
  return streak;
}

const wordsToday = () => writtenOn(dayKey(new Date()));
const sessionWords = () => (writingSession ? Math.max(0, total() - writingSession.start) : 0);

function formatDuration(ms) {
  const m = Math.round(ms / 60000);
  if (m < 60) return m + ' min';
  return (Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : '')).trim();
}

const statsDate = (key, opts) => new Date(key + 'T12:00').toLocaleDateString(undefined, opts);

function statsChart(list, label, unitLabel, goal) {
  const max = Math.max(1, goal || 0, ...list.map(d => d.words)),
    width = 600,
    height = 140,
    bar = width / list.length,
    chart = document.createElementNS(SVG_NS, 'svg'),
    el = (tag, attrs, text) => {
      const e = document.createElementNS(SVG_NS, tag);
      Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
      if (text != null) e.textContent = text;
      chart.append(e);
      return e;
    };
  chart.setAttribute('viewBox', '0 0 ' + width + ' ' + (height + 18));
  chart.setAttribute('class', 'stats-chart');
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', label);
  el('line', { x1: 0, x2: width, y1: height + 0.5, y2: height + 0.5, class: 'stats-axis' });
  list.forEach((d, i) => {
    const hgt = Math.round((d.words / max) * height),
      r = el('rect', {
        x: i * bar + 2,
        y: height - hgt,
        width: Math.max(1, bar - 4),
        height: Math.max(hgt, d.words ? 2 : 0),
        rx: 2
      }),
      tip = document.createElementNS(SVG_NS, 'title');
    tip.textContent = unitLabel(d) + ': ' + formatNumber(d.words) + ' words';
    r.append(tip);
  });
  if (goal) {
    const y = height - Math.round((goal / max) * height) + 0.5;
    el('line', { x1: 0, x2: width, y1: y, y2: y, class: 'stats-goal' });
  }
  [list[0], list[list.length - 1]].forEach((d, i) =>
    el('text', { x: i ? width : 0, y: height + 14, 'text-anchor': i ? 'end' : 'start' }, unitLabel(d, true))
  );
  return chart;
}

// Scenes and chapters with a word target, in manuscript order, for the book on screen. A chapter
// without a target is listed only as a heading for its scenes.
function targetProgress() {
  const rows = [];
  bookChapters().forEach(c => {
    const sc = recordsOf('scene')
      .filter(s => s.parent === c.id && +s.target > 0)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    if (+c.target > 0 || sc.length) rows.push({ x: c, chapter: true });
    sc.forEach(s => rows.push({ x: s }));
  });
  return rows;
}

function statsView(main) {
  const range = uiState.statsRange || 'day',
    month = wordsPerDay(30),
    week = month.slice(-7),
    sum = list => list.reduce((n, d) => n + d.words, 0),
    active = month.filter(d => d.words > 0),
    best = month.reduce((a, b) => (b.words > a.words ? b : a), { words: 0 }),
    goal = +prefs.goal || 0,
    streak = writingStreak(),
    tile = (label, value, note) =>
      h(
        'div',
        { className: 'stat-tile' },
        h('strong', {}, value),
        h('small', { className: 'muted' }, label),
        note ? h('small', { className: 'stat-note' }, note) : null
      );

  let chart;
  if (range === 'week')
    chart = statsChart(
      wordsPerPeriod('week', 12),
      'Words written each week for the last 12 weeks',
      (d, short) => (short ? '' : 'Week of ') + statsDate(d.key, { month: 'short', day: 'numeric' })
    );
  else if (range === 'month')
    chart = statsChart(
      wordsPerPeriod('month', 12),
      'Words written each month for the last 12 months',
      (d, short) => statsDate(d.key, { month: short ? 'short' : 'long', year: 'numeric' })
    );
  else
    chart = statsChart(
      month,
      'Words written each day for the last 30 days',
      d => statsDate(d.key, { month: 'short', day: 'numeric' }),
      goal
    );

  const history = projectSettings().history || {},
    dates = Object.keys(history).sort(),
    written = dates.map(k => writtenOn(k, history, dates)),
    allTime = written.reduce((n, w) => n + w, 0),
    daysWritten = written.filter(w => w > 0).length,
    goalDays = goal ? month.filter(d => d.words >= goal).length : 0,
    targets = targetProgress(),
    withTarget = targets.filter(r => +r.x.target > 0),
    reached = withTarget.filter(r => wordsOf(r.x) >= +r.x.target).length,
    notes = [];
  if (range === 'day' && goal)
    notes.push(
      'You reached your daily goal on ' + goalDays + (goalDays === 1 ? ' day' : ' days') + ' of the last 30.'
    );
  if (daysWritten)
    notes.push(
      'Since ' +
        statsDate(dates[0], { month: 'long', day: 'numeric', year: 'numeric' }) +
        ': ' +
        formatNumber(allTime) +
        ' words written on ' +
        daysWritten +
        (daysWritten === 1 ? ' day.' : ' days.')
    );

  main.append(
    h(
      'section',
      {},
      h(
        'div',
        { className: 'page stats-page' },
        h(
          'div',
          { className: 'stat-tiles' },
          tile('words in the book', formatNumber(total())),
          tile('today', formatNumber(wordsToday()), goal ? 'of ' + formatNumber(goal) + ' goal' : null),
          tile(
            'this session',
            formatNumber(sessionWords()),
            writingSession && writingSession.active >= 60000
              ? formatDuration(writingSession.active) + ' writing'
              : null
          ),
          tile('the last 7 days', formatNumber(sum(week))),
          tile('the last 30 days', formatNumber(sum(month))),
          tile(
            'a day on average (days you wrote)',
            formatNumber(active.length ? Math.round(sum(active) / active.length) : 0)
          ),
          tile(streak === 1 ? 'day in a row' : 'days in a row', String(streak)),
          tile(
            'best day, the last 30 days',
            formatNumber(best.words),
            best.words ? statsDate(best.key, { month: 'long', day: 'numeric' }) : null
          )
        ),
        h('h3', { className: 'sec' }, 'History'),
        h(
          'div',
          { className: 'stats-range' },
          h(
            'div',
            { className: 'seg compact' },
            [
              ['day', 'Days'],
              ['week', 'Weeks'],
              ['month', 'Months']
            ].map(([k, n]) =>
              makeButton(
                n,
                () => {
                  uiState.statsRange = k;
                  render();
                },
                range === k ? 'on' : ''
              )
            )
          )
        ),
        chart,
        notes.length
          ? h('div', { className: 'stats-notes' }, ...notes.map(t => h('p', { className: 'muted' }, t)))
          : null,
        h('h3', { className: 'sec' }, 'Targets'),
        targets.length
          ? h(
              'div',
              { className: 'stats-targets' },
              h('p', { className: 'muted' }, reached + ' of ' + withTarget.length + ' targets reached.'),
              ...targets.map(r =>
                h(
                  'div',
                  { className: 'stats-target' + (r.chapter ? ' chapter' : '') },
                  h(
                    'button',
                    { className: 'stats-target-name', title: 'Open', onclick: () => openRecord(r.x.id) },
                    r.x.name || 'Untitled'
                  ),
                  +r.x.target > 0
                    ? progress(r.x)
                    : h('small', { className: 'muted' }, formatNumber(wordsOf(r.x)) + ' words')
                )
              )
            )
          : h(
              'p',
              { className: 'muted' },
              'Set a word target on a scene or chapter from its \u22ef menu to follow it here.'
            ),
        h(
          'p',
          { className: 'muted stats-foot' },
          'Each day counts how much the book\u2019s total grew, so a day spent cutting shows as zero, and imported text counts as written. Daily totals are kept in the project, so they travel with it. Session figures start again each time the project opens.'
        )
      )
    )
  );
}
