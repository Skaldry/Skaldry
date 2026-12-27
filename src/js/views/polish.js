// Polish: checks for the last pass before a book goes out. Words repeated close together, phrases used too often and
// dialogue tags (polish-checks.js), names and words spelled two ways (spelling-checks.js), and loose ends
// (loose-ends.js). A click on one opens the scene there, with a bar to step on to
// the next. Nothing here changes a scene. What you choose to ignore is kept in the project.
'use strict';

const POLISH_TABS = [
    ['words', 'Repeated words'],
    ['phrases', 'Overused phrases'],
    ['tags', 'Dialogue tags'],
    ['spelling', 'Consistency'],
    ['loose', 'Loose ends']
  ],
  POLISH_WITHIN = [10, 20, 50, 100],
  POLISH_LEAST = [3, 5, 10, 20],
  POLISH_FIRST = 100;
const polishState = () => (uiState.polish = uiState.polish || { tab: 'words', chapter: '', shown: POLISH_FIRST, open: {}, at: null });
const polishWithin = () => (POLISH_WITHIN.includes(prefs.polw) ? prefs.polw : 20);
const polishLeast = () => (POLISH_LEAST.includes(prefs.polm) ? prefs.polm : 5);

function openPolish() {
  view = 'Polish';
  render();
}
// From the button above the page on Write: the chapter you are in, or the whole book when the scene has none.
function chapterToPolish() {
  const r = records[uiState.Write],
    id = r && (r.type === 'chapter' ? r.id : r.parent);
  return bookChapters().some(c => c.id === id) ? id : '';
}
function polishHere() {
  Object.assign(polishState(), { chapter: chapterToPolish(), shown: POLISH_FIRST });
  openPolish();
}
// The whole book, or one chapter of it.
const polishScenes = () =>
  records[polishState().chapter] && bookChapters().some(c => c.id === polishState().chapter)
    ? chapterScenes(polishState().chapter)
    : bookScenes();
const timesOver = n => (n === 1 ? 'once' : n === 2 ? 'twice' : formatNumber(n) + ' times');

// --- Ignored ---
// One place ({ sid, key }), or a word, phrase or tag everywhere ({ all, name }).
const polishIgnored = () => projectSettings().polishIgnored || [];
const sameIgnored = (a, b) => (a.all ? a.all === b.all : a.sid === b.sid && a.key === b.key);
function ignorePolish(item) {
  setProjectSetting('polishIgnored', [...polishIgnored().filter(x => !sameIgnored(x, item)), item]);
  toast(item.all ? 'Ignored everywhere' : 'Ignored', 'Undo', () => noticePolish(item));
}
function noticePolish(item) {
  setProjectSetting('polishIgnored', polishIgnored().filter(x => !sameIgnored(x, item)));
  render();
}

// What each tab finds, without what is ignored.
function polishFinds() {
  const list = polishScenes(),
    { tab } = polishState(),
    ignored = polishIgnored(),
    all = kind => new Set(ignored.filter(x => x.all && x.kind === kind).map(x => x.all)),
    once = new Set(ignored.filter(x => !x.all).map(x => x.sid + ' ' + x.key)),
    left = places => places.filter(p => !once.has(p.sid + ' ' + p.key));
  if (tab === 'words')
    return {
      places: left(repeatedWords(list, polishWithin(), all('words'))).map(p => ({
        ...p,
        note: p.word + ', ' + timesOver(p.times) + ' in ' + (p.over + 1) + ' words'
      }))
    };
  if (tab === 'phrases')
    return {
      groups: repeatedPhrases(list, polishLeast(), all('phrases'))
        .map(({ phrase, places }) => ({
          name: phrase,
          all: phrase,
          places: left(places).map(p => ({ ...p, note: phrase }))
        }))
        .filter(g => g.places.length >= polishLeast())
    };
  if (tab === 'spelling') {
    // Counted over the whole book, since that is where two spellings meet. A chapter shows its own.
    const here = new Set(list.map(s => s.id)),
      found = spelledTwoWays(bookScenes(), all('spelling')),
      mine = items =>
        items.map(x => ({ ...x, places: left(x.places).filter(p => here.has(p.sid)) })).filter(x => x.places.length);
    return { names: mine(found.names), words: mine(found.words), joined: mine(found.joined) };
  }
  if (tab === 'loose') {
    const found = looseEnds(bookScenes(), all('loose')),
      here = new Set(list.map(s => s.id)),
      mine = places => left(places).filter(p => here.has(p.sid)),
      groups = gs => gs.map(g => ({ ...g, places: mine(g.places) })).filter(g => g.places.length),
      chapters = bookChapters().filter(c => !polishState().chapter || c.id === polishState().chapter);
    return {
      quotes: mine(found.quotes),
      notes: mine(found.notes),
      mixed: groups(found.mixed),
      spaces: groups(found.spaces),
      empty: list.filter(s => !(s.text || '').trim()),
      open: chapters.flatMap(c => [c, ...chapterScenes(c.id)]).filter(stillOpen)
    };
  }
  const found = dialogueTags(list, all('tags')),
    verbs = new Map();
  for (const p of left(found.verb)) verbs.has(p.word) ? verbs.get(p.word).push(p) : verbs.set(p.word, [p]);
  return {
    tags: found.tags,
    plain: found.plain,
    join: left(found.join),
    action: left(found.action),
    adverb: left(found.adverb),
    groups: [...verbs]
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
      .map(([verb, places]) => ({ name: verb, all: 'verb ' + verb, places }))
  };
}

// --- The screen ---
// The sentences with what was found in bold. Long stretches between two finds are cut, and so is a long run of them.
function polishQuote({ passage, marks }) {
  const ROOM = 70,
    MOST = 5,
    out = [];
  let from = 0;
  const between = (text, first, last) => {
    const keep = (first ? 0 : ROOM) + (last ? 0 : ROOM);
    if (text.length <= keep + 30) return text;
    const head = first ? '' : text.slice(0, ROOM).replace(/\s+\S*$/, ''),
      tail = last ? '' : text.slice(-ROOM).replace(/^\S*\s+/, '');
    return head + (head ? ' ' : '') + '\u2026' + (tail ? ' ' : '') + tail;
  };
  marks.slice(0, MOST).forEach(([at, long], i) => {
    out.push(between(passage.slice(from, at), !i, false), h('strong', {}, passage.slice(at, at + long)));
    from = at + long;
  });
  out.push(between(passage.slice(from), false, true));
  return out;
}
const sceneWhere = s => {
  const c = records[s.parent];
  return c ? chapterShortLabel(c) + (chapterKind(c) === 'chapter' ? ' \u00b7 ' + chapterLabel(c) : '') : '';
};
// One find. `list` is what the bar in the scene steps through.
function polishRow(place, list, { note, where, all }) {
  const s = records[place.sid],
    kind = polishState().tab,
    drop = item => {
      ignorePolish({ kind, ...item });
      render();
    };
  return h(
    'div',
    { className: 'polish-row' },
    h(
      'button',
      {
        className: 'polish-place',
        'data-open': s.id,
        title: 'Open in the scene',
        onclick: () => stepPolish(list, list.indexOf(place))
      },
      h('span', { className: 'polish-quote' }, polishQuote(place)),
      note || where
        ? h('span', { className: 'polish-note' }, [note, where && (s.name || 'Untitled scene')].filter(Boolean).join(' \u00b7 '))
        : null
    ),
    h(
      'span',
      { className: 'polish-actions' },
      makeButton('Ignore', () => drop({ sid: place.sid, key: place.key, name: clip(place.passage, 80) }), 'small-button'),
      all ? makeButton('Ignore all', () => drop(all), 'small-button') : null
    )
  );
}
function polishFold(id, heading, count, body, button) {
  const { open } = polishState(),
    fold = h(
      'details',
      { className: 'polish-fold', open: !!open[id] },
      h('summary', {}, heading, count == null ? null : h('span', { className: 'polish-count num' }, count), button)
    ),
    // A long list is only drawn once it is opened.
    fill = () => fold.open && fold.children.length === 1 && fold.append(...body());
  fold.addEventListener('toggle', () => {
    open[id] = fold.open;
    fill();
  });
  fill();
  return fold;
}
// A phrase or a tag with everywhere it is used.
const polishGroup = (g, quoted) =>
  polishFold(
    polishState().tab + ' ' + g.name,
    h('span', { className: 'polish-name' }, quoted ? '\u201c' + g.name + '\u201d' : g.name),
    g.count || timesOver(g.places.length),
    () => firstRows(g.places.map(p => polishRow(p, g.places, { where: true }))),
    makeButton(
      'Ignore',
      e => {
        e.preventDefault();
        ignorePolish({ kind: polishState().tab, all: g.all, name: g.name });
        render();
      },
      'small-button'
    )
  );
function polishSection(name, hint, count, ...body) {
  return h(
    'div',
    { className: 'polish-section' },
    h('h2', {}, name, ' ', h('span', { className: 'polish-count num' }, formatNumber(count))),
    h('p', { className: 'muted' }, hint),
    body
  );
}
// Rows up to the number shown, and a button for more.
function firstRows(rows) {
  const state = polishState();
  return rows.length <= state.shown
    ? rows
    : [
        ...rows.slice(0, state.shown),
        makeButton(
          'Show more (' + formatNumber(rows.length - state.shown) + ' left)',
          () => {
            state.shown += POLISH_FIRST;
            render();
          },
          'small-button polish-more'
        )
      ];
}
const polishSheet = (...kids) => h('div', { className: 'polish-sheet' }, kids);
const nothingFound = text => h('p', { className: 'muted polish-empty' }, text);

function repeatedWordsPage({ places }) {
  if (!places.length) return nothingFound('No word comes back within ' + polishWithin() + ' words of itself.');
  const { shown } = polishState(),
    out = [];
  let last = null;
  for (const p of places.slice(0, shown)) {
    const s = records[p.sid];
    if (s !== last)
      out.push(
        h(
          'h2',
          { className: 'polish-scene' },
          s.name || 'Untitled scene',
          h('span', { className: 'polish-where' }, sceneWhere(s))
        )
      );
    last = s;
    out.push(polishRow(p, places, { note: p.note, all: { all: p.what, name: p.word } }));
  }
  return polishSheet(out, places.length > shown ? firstRows(places).pop() : null);
}
function phrasesPage({ groups }) {
  return groups.length
    ? polishSheet(firstRows(groups.map(g => polishGroup(g, true))))
    : nothingFound('No phrase is used ' + polishLeast() + ' times or more.');
}
function tagsPage({ tags, join, action, adverb, groups }) {
  if (!tags && !join.length && !action.length)
    return nothingFound('No dialogue tags found. Skaldry looks for a line in quotation marks with words such as \u201cshe said\u201d beside it.');
  const list = places => places.map(p => polishRow(p, places, { note: p.note, where: true })),
    section = (name, hint, places) => (places.length ? polishSection(name, hint, places.length, firstRows(list(places))) : null),
    others = groups.reduce((n, g) => n + g.places.length, 0);
  return join.length + action.length + adverb.length + others
    ? polishSheet(
        section('Punctuation', 'Where a line of dialogue meets its tag: \u201cI know,\u201d she said.', join),
        section('Actions as tags', 'You can\u2019t smile a line. End it with a period, or give it a tag.', action),
        section('With an adverb', 'The line itself may already say it.', adverb),
        others
          ? polishSection(
              'Other than said and asked',
              'Readers hardly see \u201csaid\u201d and \u201casked\u201d. These stand out more.',
              others,
              groups.map(g => polishGroup(g))
            )
          : null
      )
    : nothingFound('Nothing to look at. Every tag is a plain \u201csaid\u201d or \u201casked\u201d.');
}
function spellingPage({ names, words: spelled, joined }) {
  const quoted = w => '\u201c' + w + '\u201d',
    section = (name, hint, items) =>
      items.length
        ? polishSection(
            name,
            hint,
            items.length,
            firstRows(
              items.map(x =>
                polishGroup({
                  ...x,
                  name: x.name.map(quoted).join(', '),
                  count: x.right
                    ? x.times.map(timesOver).join(', ') + ' \u00b7 ' + quoted(x.right) + (x.codex ? ' is in the Codex' : ' ' + timesOver(x.rightTimes))
                    : timesOver(x.rightTimes) + ' each'
                })
              )
            )
          )
        : null;
  return names.length + spelled.length + joined.length
    ? polishSheet(
        section('Names', 'One letter apart. If both are right, add the other as an alias or its own entry in the Codex, or ignore it.', names),
        section('Spellings', 'The same word spelled two ways. Either is fine, if the book keeps to it.', spelled),
        section('One word or two', 'The same word with a hyphen or a space in some places.', joined)
      )
    : nothingFound('Nothing is spelled two ways.');
}
function loosePage({ quotes, notes, mixed, spaces, empty, open }) {
  const section = (name, hint, count, ...body) => (count ? polishSection(name, hint, count, ...body) : null),
    list = places => firstRows(places.map(p => polishRow(p, places, { note: p.note, where: true }))),
    all = groups => groups.reduce((n, g) => n + g.places.length, 0),
    // A scene or chapter as a whole, with nothing in the text to step to.
    whole = (x, note) =>
      h(
        'div',
        { className: 'polish-row' },
        h(
          'button',
          { className: 'polish-place', 'data-open': x.id, onclick: () => openRecord(x.id) },
          h('span', { className: 'polish-quote' }, x.name || (x.type === 'scene' ? 'Untitled scene' : chapterShortLabel(x))),
          note ? h('span', { className: 'polish-note' }, note) : null
        )
      );
  return looseCount({ quotes, notes, mixed, spaces, empty, open })
    ? polishSheet(
        section('Quotation marks without a partner', 'Speech that runs on into the next paragraph is left out.', quotes.length, list(quotes)),
        section('Notes to yourself', 'TK, TODO, XXX, ?? and anything in square brackets.', notes.length, list(notes)),
        section('Two kinds of marks', 'Curly in some places and straight in others.', all(mixed), mixed.map(g => polishGroup(g))),
        section('Extra spaces', 'More than one space in a row.', all(spaces), spaces.map(g => polishGroup(g))),
        section('Empty scenes', 'These have no text yet.', empty.length, firstRows(empty.map(s => whole(s, sceneWhere(s))))),
        section('Still open', 'Comments and revisit flags. They stay out of every export.', open.length, firstRows(open.map(x => whole(x, stillOpen(x)))))
      )
    : nothingFound('No loose ends.');
}
const looseCount = f =>
  f.quotes.length + f.notes.length + f.empty.length + f.open.length + [...f.mixed, ...f.spaces].reduce((n, g) => n + g.places.length, 0);
// The foot of a tab lists what it leaves out.
function ignoredList() {
  const { tab } = polishState(),
    list = polishIgnored().filter(x => x.kind === tab);
  return list.length
    ? polishFold('ignored', h('span', { className: 'polish-name' }, 'Ignored'), formatNumber(list.length), () =>
        list.map(x =>
          h(
            'div',
            { className: 'polish-row' },
            h('span', { className: 'polish-quote' }, x.name, x.all ? h('span', { className: 'polish-note' }, 'Everywhere') : null),
            makeButton('Stop ignoring', () => noticePolish(x), 'small-button')
          )
        )
      )
    : null;
}
function polishView(main) {
  const state = polishState(),
    { tab } = state,
    again = change => {
      change();
      state.shown = POLISH_FIRST;
      render();
    },
    pick = (label, value, options, choose) => {
      const s = selectField('', String(value), options.map(([v, name]) => [String(v), name]), v => again(() => choose(v)));
      s.setAttribute('aria-label', label);
      return s;
    },
    chapters = bookChapters();
  if (!chapters.some(c => c.id === state.chapter)) state.chapter = '';
  uiState.polishStep = null;
  const found = polishFinds(),
    tools = [
      barTabs(POLISH_TABS, tab, k => again(() => (state.tab = k))),
      pick('Which part of the book', state.chapter, [['', 'Whole book'], ...chapters.map(c => [c.id, c.name || chapterShortLabel(c)])], v => (state.chapter = v)),
      tab === 'words'
        ? pick('How close together', polishWithin(), POLISH_WITHIN.map(n => [n, 'Within ' + n + ' words']), v => setPref('polw', +v))
        : tab === 'phrases'
          ? pick('How often', polishLeast(), POLISH_LEAST.map(n => [n, 'Used ' + n + ' times or more']), v => setPref('polm', +v))
          : null
    ],
    count =
      tab === 'words'
        ? countOf(found.places.length, 'repeat')
        : tab === 'phrases'
          ? countOf(found.groups.length, 'phrase')
          : tab === 'spelling'
            ? countOf(found.names.length + found.words.length + found.joined.length, 'word') + ' to check'
            : tab === 'loose'
              ? countOf(looseCount(found), 'loose end')
              : countOf(found.tags, 'tag') + ', ' + formatNumber(found.plain) + ' with said or asked',
    pages = { words: repeatedWordsPage, phrases: phrasesPage, tags: tagsPage, spelling: spellingPage, loose: loosePage };
  drawScreen(
    main,
    screenBar(tools, h('small', { className: 'num strip-end' }, count)),
    h(
      'div',
      { className: 'page polish-page' },
      !bookScenes().some(s => (s.text || '').trim())
        ? nothingFound('Nothing to check yet. Write a scene first.')
        : pages[tab](found),
      ignoredList()
    )
  );
}
// Up and Down go through the finds, and Enter opens one.
document.addEventListener('keydown', e => {
  if (view !== 'Polish' || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key],
    el = document.activeElement;
  if (!step || (el.closest('main') && !el.matches('.polish-place, .polish-fold > summary'))) return;
  e.preventDefault();
  if (el.matches('.polish-place, .polish-fold > summary')) moveBetween(el, '.polish-place, .polish-fold > summary', step);
  else {
    const first = document.querySelector('.polish-place, .polish-fold > summary');
    if (first) first.focus();
  }
});

// --- Stepping through a scene ---
// Whether what was found is still there. One you have fixed is passed over.
const stillThere = p => {
  const s = records[p.sid];
  return s && !s.trashed && squash(polishText(s).text).includes(squash(evenText(p.passage)));
};
function stepPolish(list, i) {
  const { sid } = list[i];
  if (view === 'Polish') polishState().at = polishScroll().map(el => el.scrollTop);
  uiState.polishStep = { list, i, fresh: true };
  view === 'Write' && uiState.Write === sid && editorFor(sid) ? drawPolishBar() : openRecord(sid);
}
// What scrolls on the screen: the page itself, or in a narrow window all of it.
const polishScroll = () => [$('main'), $('main section')];
function backToPolish() {
  const { at } = polishState();
  openPolish();
  if (at) polishScroll().forEach((el, i) => (el.scrollTop = at[i]));
}
// Ignores the find on show and goes on to the next one.
function ignoreHere() {
  const { list, i } = uiState.polishStep,
    place = list[i],
    rest = list.filter(p => p !== place);
  ignorePolish({ kind: polishState().tab, sid: place.sid, key: place.key, name: clip(place.passage, 80) });
  const next = [...rest.keys()].slice(i).concat([...rest.keys()].slice(0, i).reverse()).find(k => stillThere(rest[k]));
  next == null ? closePolishBar() : stepPolish(rest, next);
}
function nextPolish(step) {
  const { list, i } = uiState.polishStep;
  for (let k = i + step; k >= 0 && k < list.length; k += step) if (stillThere(list[k])) return stepPolish(list, k);
  toast(step > 0 ? 'That was the last one' : 'That was the first one');
}
function closePolishBar() {
  uiState.polishStep = null;
  drawPolishBar();
}
// The places of the marks in the open editor. The passage is looked for near where it was.
function polishRanges(ed, { passage, marks, from, sid }) {
  const letters = [];
  for (const spot of editorLines(ed).flatMap(l => l.spots)) {
    const c = spot[0].data[spot[1]];
    // An accent can be a character of its own, after its letter.
    if (/\p{M}/u.test(c) && letters.length) {
      const last = letters[letters.length - 1];
      last.c = (last.c + c).normalize('NFC');
      last.to = spot;
    } else if (/\S/.test(c)) letters.push({ c, from: spot, to: spot });
  }
  const page = evenText(letters.map(l => l.c).join('')),
    look = squash(evenText(passage)),
    near = squash(polishText(records[sid]).text.slice(0, from)).length;
  let at = -1;
  for (let k = page.indexOf(look); k >= 0; k = page.indexOf(look, k + 1))
    if (at < 0 || Math.abs(k - near) < Math.abs(at - near)) at = k;
  if (at < 0) return [];
  return marks.map(([a, long]) => {
    const start = at + squash(passage.slice(0, a)).length,
      end = start + squash(passage.slice(a, a + long)).length;
    return rangeOver([letters[start].from, letters[end - 1].to]);
  });
}
function drawPolishBar() {
  const step = view === 'Write' && uiState.polishStep,
    place = step && step.list[step.i],
    ed = place && editorFor(place.sid),
    ranges = ed ? polishRanges(ed, place) : [];
  setHL('polish', ranges);
  if (!step) return drawWriteBar('polish-bar');
  drawWriteBar(
    'polish-bar',
    makeButton('\u2039 Polish', backToPolish, 'small-button'),
    h('span', { className: 'write-bar-text' }, place.note),
    h('small', { className: 'num' }, formatNumber(step.i + 1) + ' of ' + formatNumber(step.list.length)),
    iconText('\u2191', 'Previous', () => nextPolish(-1)),
    iconText('\u2193', 'Next', () => nextPolish(1)),
    makeButton('Ignore', ignoreHere, 'small-button'),
    iconText('\u00d7', 'Close', closePolishBar)
  );
  if (!step.fresh) return;
  step.fresh = false;
  if (!ranges.length) return;
  const last = ranges[ranges.length - 1];
  // The cursor goes after the words and leaves them unselected, so the next letter typed can't replace them.
  ed.focus({ preventScroll: true });
  HIGHLIGHTS_SUPPORTED
    ? getSelection().collapse(last.endContainer, last.endOffset)
    : selectRange(last.startContainer, last.startOffset, last.endContainer, last.endOffset);
  // A redraw puts the page back where it was, so this waits until it has.
  requestAnimationFrame(() => bringIntoView(ranges[0]));
}
