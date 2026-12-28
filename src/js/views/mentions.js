// The Mentions section on an entry's page: the entries that mention it, the ones it mentions, and its scenes,
// each with the sentence that does. A plain name counts, with no @ (name-matching.js). Nothing here changes a
// record, apart from Create on a link to an entry that doesn't exist.
'use strict';

// Rows shown before Show more.
const MENTIONS_FIRST = 5;
// How long an absence has to be before it is marked, in scenes or in whole chapters.
const MENTION_GAPS = { scene: [2, 3, 5, 10], chapter: [1, 2, 3, 5] };
const gapUnit = () => (prefs.mgapin === 'chapter' ? 'chapter' : 'scene');
// 0 turns the lines off.
const mentionGap = () => (prefs.mgap === 0 || MENTION_GAPS[gapUnit()].includes(prefs.mgap) ? prefs.mgap : 3);
const countOf = (n, one) => formatNumber(n) + ' ' + one + (n === 1 ? '' : 's');

// --- Sentences ---
// What an entry says, in the order of its page: its summary, its text and its own text fields.
const entryTexts = x => [
  x.synopsis,
  x.text,
  ...fieldsFor(x.type)
    .filter(f => f.kind === 'text')
    .map(f => (x.fields || {})[f.id])
];
// A text as it reads on the page. A link counts whatever its capitals, so it is written as the entry's name.
function readableLines(text, entry) {
  return String(text || '')
    .replace(/\[\[([^\]\n]+)\]\]/g, (_, n) =>
      n.trim().toLowerCase() === entry.name.toLowerCase() ? entry.name : n
    )
    .replace(FOOTNOTE_MARKER, '')
    .split('\n')
    .map(line => line.replace(ALIGNED_LINE, '$2').replace(/^(#{1,2}|-|\d+\.) /, ''))
    .filter(line => line.trim() && !line.startsWith('![]('))
    .map(line => plainText(line).normalize('NFC').trim());
}
// A full stop after a title or an initial doesn't end a sentence.
const NOT_AN_END = /(?:^|\s)(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|Prof|Capt|Col|Gen|Lt|Sgt|\p{Lu})\.$/u;
const SENTENCE_GAP = /(?<=[.!?\u2026]["'\u201d\u2019)]*)\s+(?=["'\u201c\u2018(]?[\p{Lu}\p{N}])/gu;
// Where each sentence of a line starts and ends.
function sentenceSpots(line) {
  const out = [];
  let from = 0;
  for (const gap of line.matchAll(SENTENCE_GAP)) {
    if (NOT_AN_END.test(line.slice(from, gap.index))) continue;
    out.push([from, gap.index]);
    from = gap.index + gap[0].length;
  }
  return [...out, [from, line.length]];
}
const sentencesOf = line => sentenceSpots(line).map(([a, z]) => line.slice(a, z));

// Where texts name an entry: how many times (m), and the first sentence that does with the name's place in it.
function namedIn(texts, entry, find) {
  let m = 0,
    first = null;
  for (const text of texts)
    for (const line of text ? readableLines(text, entry) : [])
      for (const sentence of sentencesOf(line)) {
        const hits = find(sentence);
        if (hits.length && !first) first = { sentence, at: hits[0][0], long: hits[0][1] };
        m += hits.length;
      }
  return { m, first };
}

// --- Entries ---
const MENTION_KINDS = [...Object.keys(VIEWS), 'event'];
const mentionEntries = () => MENTION_KINDS.flatMap(recordsOf);

function mentionedBy(record) {
  const find = nameFinder(record);
  if (!find) return [];
  return [...mentionEntries(), ...recordsOf('concept')]
    .filter(x => x.id !== record.id)
    .map(x => ({ x, ...namedIn(entryTexts(x), record, find) }))
    .filter(r => r.m);
}
// Notes on the idea boards that name an entry. Cards are left out, since they stand for a record of their own.
function notesNaming(record) {
  const find = nameFinder(record);
  if (!find) return [];
  return allIdeas()
    .filter(x => !ideaEntry(x))
    .map(x => ({ x, ...namedIn([ideaTitle(x), x.text].map(plainToStored), record, find) }))
    .filter(r => r.m);
}
// Working out a name's pattern takes longer than ruling out a name that isn't there, so texts are first looked
// through in this form.
const looseText = s => evenText(s).toLowerCase().replace(/\s+/g, ' ');
// The mind map goes through every entry and passes a finder that remembers the patterns.
function mentionsIn(record, finderFor = nameFinder) {
  const texts = entryTexts(record).filter(Boolean),
    all = looseText(texts.map(plainText).join('\n')),
    maybe = x => namesOf(x).some(n => all.includes(looseText(n)));
  return mentionEntries()
    .filter(x => x.id !== record.id && maybe(x))
    .map(x => {
      const find = finderFor(x);
      return { x, ...(find ? namedIn(texts, x, find) : { m: 0 }) };
    })
    .filter(r => r.m);
}
// Links to a name no entry has.
function missingLinks(record) {
  const names = new Set(mentionEntries().map(x => x.name.toLowerCase()));
  return [...new Set(linksIn(record))].filter(n => !names.has(n.toLowerCase()));
}

// --- Scenes ---
// Whether a scene belongs to an entry without naming it. Plots and locations count the scenes of the ones
// inside them, as the top of their pages does; a fact counts the scenes where someone learns it.
function linkedTo(entry) {
  const { id, type } = entry;
  if (type === 'char') return s => sceneHas(s, 'char', id);
  if (type === 'plot') {
    const ids = [id, ...descOf(id)];
    return s => ids.some(x => sceneHas(s, 'plot', x));
  }
  if (type === 'place') {
    const ids = [id, ...childLocations(id)];
    return s => ids.includes(s.loc);
  }
  const ids = type === 'fact' ? Object.values(entry.known || {}) : type === 'event' ? entry.scenes || [] : [];
  return s => ids.includes(s.id);
}
// The chapters missed in a run of missed scenes. One where the entry shows up before or after the run isn't.
function missedChapters(missed, ...beside) {
  const kept = beside.filter(Boolean).map(s => s.parent);
  return [...new Set(missed.map(s => s.parent))].filter(id => !kept.includes(id)).map(id => records[id]);
}
// An entry's scenes, with the scenes or chapters missed before each one and after the last. Scenes before the
// first don't count as missed, and neither does a scene with nothing in it yet. Unassigned scenes have no
// place in the book, so they are listed apart (loose) and never part of a gap.
function sceneMentions(entry) {
  const linked = linkedTo(entry),
    found = [],
    last = () => (found.length ? found[found.length - 1].s : null),
    inUnit = (run, next) => (gapUnit() === 'chapter' ? missedChapters(run, last(), next) : run);
  let missed = [];
  for (const x of mentionsByScene(entry, scenes())) {
    const { s } = x;
    if (x.on || linked(s)) {
      found.push({ ...x, missed: found.length ? inUnit(missed, s) : [] });
      missed = [];
    } else if ((s.text || '').trim() || (s.cast || []).length || (s.plots || []).length) missed.push(s);
  }
  const after = found.length ? inUnit(missed) : [];
  return {
    found,
    after,
    loose: mentionsByScene(entry, unassignedScenes()).filter(x => x.on || linked(x.s)),
    longest: Math.max(after.length, ...found.map(x => x.missed.length))
  };
}

// --- The page ---
// The sentence with the name marked. A very long one is cut to the part around the name.
function quoteOf({ sentence, at, long }) {
  const from = at > 120 ? sentence.lastIndexOf(' ', at - 80) + 1 : 0,
    end = at + long,
    to = sentence.length > end + 160 ? sentence.indexOf(' ', end + 120) : -1;
  return h(
    'div',
    { className: 'mention-quote' },
    (from ? '\u2026 ' : '') + sentence.slice(from, at),
    h('strong', {}, sentence.slice(at, end)),
    sentence.slice(end, to < 0 ? sentence.length : to) + (to < 0 ? '' : ' \u2026')
  );
}
const mentionRow = (x, notes, quote, title = 'Open ' + nameOf(x), open = () => goToRecord(x)) =>
  h(
    'li',
    { className: 'mention-row' },
    h(
      'div',
      {},
      h('button', { className: 'mention-name', title, 'data-open': x.id, onclick: open }, nameOf(x)),
      h('small', {}, notes.filter(Boolean).join(' \u00b7 '))
    ),
    quote
  );
const entryRow = ({ x, m, first }) =>
  mentionRow(x, [LABEL[x.type], m > 1 ? countOf(m, 'mention') : ''], quoteOf(first));

const sceneTitle = x => (x.type === 'scene' ? [sceneNumber(x), x.name].filter(Boolean).join(' ') : x.name);
function gapLine(missed, last) {
  const gap = mentionGap(),
    unit = gapUnit();
  if (!gap || missed.length < gap) return null;
  const from = missed[0],
    to = missed[missed.length - 1];
  return h(
    'li',
    {
      className: 'mention-gap',
      title: from === to ? sceneTitle(from) : 'From ' + sceneTitle(from) + ' to ' + sceneTitle(to)
    },
    h(
      'span',
      {},
      'Absent for ' +
        (last ? 'the last ' : '') +
        (last && missed.length === 1 ? unit : countOf(missed.length, unit))
    )
  );
}
function gapMenu() {
  const gap = mentionGap(),
    unit = gapUnit();
  const menu = toolbarMenu(
    'mention-gap',
    gap ? 'Gaps: ' + gap + '+ ' + unit + (gap === 1 ? '' : 's') : 'Gaps: Off',
    [
      Object.keys(MENTION_GAPS).map(u => [
        h('div', { className: 'filter-group-title' }, u === 'scene' ? 'In scenes' : 'In chapters'),
        MENTION_GAPS[u].map(n =>
          menuChoice(countOf(n, u) + ' or more', gap === n && unit === u, () => {
            setPref('mgapin', u);
            setPref('mgap', n);
          })
        )
      ]),
      h('hr'),
      menuChoice('Off', !gap, () => setPref('mgap', 0)),
      h(
        'small',
        { className: 'menu-note' },
        'How many scenes or whole chapters in a row an entry can miss before the gap is marked.'
      )
    ]
  );
  // Near the foot of the window the page moves up, so the whole menu shows.
  menu.addEventListener('toggle', () => {
    const panel = menu.lastChild;
    if (menu.open && panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest' });
  });
  return menu;
}

// The Scenes list. A scene can be there without naming the entry, and then says why.
function sceneRows(record) {
  const { found, after, loose, longest } = sceneMentions(record),
    find = nameFinder(record),
    setHere = record.type === 'place' ? linkedTo(record) : () => false,
    row = ({ s, m, pov }) => {
      const role = pov ? 'Point of view' : setHere(s) ? 'Set here' : m ? '' : 'Linked',
        first = m ? namedIn([s.text], record, find).first : null;
      return mentionRow(
        s,
        [inChapter(s) ? sceneNumber(s) || chapterNameOf(s) : '', role, m > 1 ? countOf(m, 'mention') : ''],
        first ? quoteOf(first) : h('div', { className: 'mention-quote' }, 'Not named in the text.')
      );
    };
  return {
    count: found.length + loose.length,
    longest: found.length ? longest : 0,
    rows: [
      ...found.map((x, i) => () => [
        gapLine(x.missed),
        row(x),
        i === found.length - 1 ? gapLine(after, true) : null
      ]),
      ...loose.map((x, i) => () => [
        i ? null : h('li', { className: 'mention-gap' }, h('span', {}, 'Unassigned')),
        row(x)
      ])
    ]
  };
}

// The section. It catches up with the page a moment after the typing stops.
function mentionsSection(record, page) {
  const box = h('div', { className: 'mentions' }),
    open = uiState.mentionsOpen || (uiState.mentionsOpen = {}),
    group = (title, count, rows, extra) => {
      const key = record.id + title,
        shown = open[key] ? rows : rows.slice(0, MENTIONS_FIRST);
      if (!rows.length) return null;
      return h(
        'div',
        { className: 'mention-group', role: 'group', 'aria-label': title },
        h(
          'div',
          { className: 'mention-group-head' },
          h('h4', {}, title),
          h('small', {}, formatNumber(count)),
          extra
        ),
        h(
          'ul',
          {},
          shown.map(row => row())
        ),
        rows.length > MENTIONS_FIRST
          ? makeButton(
              open[key] ? 'Show fewer' : 'Show ' + formatNumber(rows.length - MENTIONS_FIRST) + ' more',
              () => {
                open[key] = !open[key];
                draw();
                const again = box.querySelector('[aria-label="' + title + '"] > .small-button');
                if (again) again.focus({ preventScroll: true });
              },
              'small-button'
            )
          : null
      );
    },
    draw = () => {
      const x = records[record.id];
      if (!x) return;
      const by = [...mentionedBy(x), ...notesNaming(x)],
        to = mentionsIn(x),
        missing = missingLinks(x),
        inScenes = sceneRows(x),
        gap = mentionGap(),
        groups = [
          group(
            'Mentioned by',
            by.length,
            by.map(r => () => entryRow(r))
          ),
          group('Mentions', to.length + missing.length, [
            ...to.map(r => () => entryRow(r)),
            ...missing.map(
              n => () =>
                h(
                  'li',
                  { className: 'mention-row' },
                  h('div', {}, h('span', {}, n), h('small', {}, 'No entry with this name')),
                  h(
                    'div',
                    {},
                    makeButton('Create ' + n, () => goToRecord(records[createRecord('note', { name: n })]))
                  )
                )
            )
          ]),
          group('Scenes', inScenes.count, inScenes.rows, [
            gap && inScenes.longest >= gap
              ? h('small', {}, 'Longest gap: ' + countOf(inScenes.longest, gapUnit()))
              : null,
            gapMenu()
          ])
        ].filter(Boolean);
      box.replaceChildren(
        h('h3', { className: 'sec' }, 'Mentions'),
        ...(groups.length
          ? groups
          : [
              h(
                'p',
                { className: 'muted' },
                'Nothing mentions this yet. Its name in another entry or a scene is enough, with or without an @.'
              )
            ])
      );
    };
  let timer = 0;
  const catchUp = e => {
    if (box.contains(e.target)) return;
    clearTimeout(timer);
    timer = setTimeout(() => box.isConnected && draw(), 400);
  };
  page.addEventListener('input', catchUp);
  page.addEventListener('aliases', catchUp);
  draw();
  return box;
}
