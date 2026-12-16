// Writing statistics. Each day's project word total is kept in the project settings; the words written
// on a day are that total minus the previous recorded day's. Shown in Writing statistics (View menu, or
// click the word count in the footer).
'use strict';

const dayKey = date => date.toLocaleDateString('en-CA');

// Records today's total. Called whenever the footer counts update; saving is debounced by saveRecord.
function recordWritingHistory() {
  if (!ready) return;
  const p = projectSettings(),
    today = dayKey(new Date()),
    words = total();
  p.history = p.history || {};
  if (p.history[today] === words) return;
  p.history[today] = words;
  saveRecord('project', true);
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
    if (!(key in history)) {
      out.push({ key, words: 0 });
      continue;
    }
    const before = dates.filter(x => x < key).pop();
    out.push({ key, words: Math.max(0, history[key] - (before ? history[before] : history[key])) });
  }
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

function statsView(main) {
  const month = wordsPerDay(30),
    week = month.slice(-7),
    sum = list => list.reduce((n, d) => n + d.words, 0),
    active = month.filter(d => d.words > 0),
    best = month.reduce((a, b) => (b.words > a.words ? b : a), { words: 0 }),
    tile = (label, value) =>
      h('div', { className: 'stat-tile' }, h('strong', {}, value), h('small', { className: 'muted' }, label));
  const max = Math.max(1, ...month.map(d => d.words)),
    width = 600,
    height = 140,
    bar = width / month.length,
    chart = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  chart.setAttribute('viewBox', '0 0 ' + width + ' ' + (height + 18));
  chart.setAttribute('class', 'stats-chart');
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', 'Words written each day for the last 30 days');
  month.forEach((d, i) => {
    const hgt = Math.round((d.words / max) * height),
      r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    Object.entries({
      x: i * bar + 2,
      y: height - hgt,
      width: bar - 4,
      height: Math.max(hgt, d.words ? 2 : 0),
      rx: 2
    }).forEach(([k, v]) => r.setAttribute(k, v));
    const tip = document.createElementNS('http://www.w3.org/2000/svg', 'title');
    tip.textContent = d.key + ': ' + formatNumber(d.words) + ' words';
    r.append(tip);
    chart.append(r);
  });
  [month[0], month[month.length - 1]].forEach((d, i) => {
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    Object.entries({ x: i ? width : 0, y: height + 14, 'text-anchor': i ? 'end' : 'start' }).forEach(
      ([k, v]) => t.setAttribute(k, v)
    );
    t.textContent = new Date(d.key + 'T12:00').toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric'
    });
    chart.append(t);
  });
  main.append(
    h(
      'section',
      {},
      h(
        'div',
        { className: 'page' },
        h(
          'div',
          { className: 'stat-tiles' },
          tile('words in the book', formatNumber(total())),
          tile('today', formatNumber(month[month.length - 1].words)),
          tile('the last 7 days', formatNumber(sum(week))),
          tile('the last 30 days', formatNumber(sum(month))),
          tile(
            'a day on average (days you wrote)',
            formatNumber(active.length ? Math.round(sum(active) / active.length) : 0)
          ),
          tile(writingStreak() === 1 ? 'day in a row' : 'days in a row', String(writingStreak()))
        ),
        h('h3', { className: 'sec' }, 'The last 30 days'),
        chart,
        best.words
          ? h(
              'p',
              { className: 'muted' },
              'Best day: ' +
                formatNumber(best.words) +
                ' words on ' +
                new Date(best.key + 'T12:00').toLocaleDateString(undefined, {
                  month: 'long',
                  day: 'numeric'
                }) +
                '.'
            )
          : null,
        h(
          'p',
          { className: 'muted' },
          'Counts start from the day you first opened this version of Skaldry, and are kept in the project, so they travel with it.'
        )
      )
    )
  );
}
