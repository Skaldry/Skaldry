// Loose ends, for the Polish screen: what is easy to leave behind in a finished book. Quotation marks that never
// close, two kinds of quotation marks, extra spaces, notes to yourself, empty scenes, and comments and flags still
// open. Reads the scenes and changes nothing.
'use strict';

const NOTE_TO_SELF = /\b(?:TK)+\b|\b(?:TODO|FIXME|TBD|TBC|X{3,})\b|(?<!\S)\?{2,}(?!\S)|\[(?!sic\])[^\]\n]+\]|\b[Ll]orem ipsum\b/g;
const OPENS_QUOTE = /^["\u201c]/;

// The double quotation marks in a line that have no partner: [place, whether it opens].
function loneQuotes(line, next) {
  const out = [];
  let open = -1;
  for (const { 0: q, index: i } of line.matchAll(/["\u201c\u201d]/g)) {
    const before = line[i - 1] || ' ',
      after = line[i + 1] || ' ';
    // 6'2" is a height.
    if (q === '"' && /['\u2019]\d+$/.test(line.slice(0, i))) continue;
    const opens =
      q === '\u201c' ||
      (q === '"' &&
        ((/[\s(\[\u2014-]/.test(before) && /\S/.test(after)) ||
          // With letters or a dash on both sides it could be either.
          (open < 0 && !(/\S/.test(before) && /[\s.,!?;:)]/.test(after)))));
    if (opens) {
      if (open >= 0) out.push([open, true]);
      open = i;
    } else {
      if (open < 0) out.push([i, false]);
      open = -1;
    }
  }
  // Speech that runs on into the next paragraph closes there, and that paragraph opens with a quote of its own.
  if (open >= 0 && !OPENS_QUOTE.test(next || '')) out.push([open, true]);
  return out;
}

// `quotes`, `notes`, `mixed` (the kind of mark used less) and `spaces`, each a list of places or of
// { name, all, places }.
function looseEnds(sceneList, ignored = new Set()) {
  const quotes = [],
    notes = [],
    marks = { straightQuotes: [], curlyQuotes: [], straightApostrophes: [], curlyApostrophes: [] },
    spaces = { between: [], after: [] };
  for (const scene of sceneList) {
    const { lines, shown, sentences } = polishText(scene);
    let from = 0;
    lines.forEach((line, i) => {
      for (const [at, opens] of loneQuotes(line, lines[i + 1])) {
        // With the word beside it, since a mark alone is hard to see.
        const word = opens ? /^.\S*/.exec(line.slice(at))[0].length : 1,
          back = opens ? 0 : /\S*$/.exec(line.slice(0, at))[0].length;
        quotes.push(polishPlace(scene, 'quote', [[from + at - back, word + back]], { note: opens ? 'This quote never closes' : 'This quote never opens' }));
      }
      from += line.length + 1;
    });
    for (const m of shown.matchAll(NOTE_TO_SELF))
      notes.push(polishPlace(scene, 'note', [[m.index, m[0].length]], { note: m[0].length > 40 ? 'In square brackets' : m[0] }));
    for (const m of shown.matchAll(/(?<=(\S+))([ \u00a0]{2,})(?=(\S+))/g)) {
      const at = m.index - m[1].length;
      spaces[/[.!?\u2026]["'\u201d\u2019)]*$/.test(m[1]) ? 'after' : 'between'].push(
        polishPlace(scene, 'space', [[at, m[1].length + m[2].length + m[3].length]], { note: m[2].length === 2 ? 'Two spaces' : formatNumber(m[2].length) + ' spaces' })
      );
    }
    const each = (kind, look) => {
      const found = new Map();
      let n = 0;
      for (const m of shown.matchAll(look)) {
        while (sentences[n][1] <= m.index) n++;
        found.has(n) ? found.get(n).push([m.index, 1]) : found.set(n, [[m.index, 1]]);
      }
      for (const list of found.values()) marks[kind].push(polishPlace(scene, kind, list));
    };
    each('straightQuotes', /"/g);
    each('curlyQuotes', /[\u201c\u201d]/g);
    each('straightApostrophes', /'/g);
    each('curlyApostrophes', /[\u2018\u2019]/g);
  }
  const less = (a, b) => (marks[a].length && marks[b].length ? (marks[a].length <= marks[b].length ? a : b) : null),
    groups = list => list.filter(g => g.places.length && !ignored.has(g.all)),
    named = {
      straightQuotes: 'Straight quotes, where most are curly',
      curlyQuotes: 'Curly quotes, where most are straight',
      straightApostrophes: 'Straight apostrophes, where most are curly',
      curlyApostrophes: 'Curly apostrophes, where most are straight'
    };
  return {
    quotes,
    notes,
    mixed: groups(
      [less('straightQuotes', 'curlyQuotes'), less('straightApostrophes', 'curlyApostrophes')]
        .filter(Boolean)
        .map(kind => ({ name: named[kind], all: kind, places: marks[kind].map(p => ({ ...p, note: named[kind].split(',')[0] })) }))
    ),
    spaces: groups([
      { name: 'Between words', all: 'spaces between', places: spaces.between },
      { name: 'After a sentence', all: 'spaces after', places: spaces.after }
    ])
  };
}

// What a scene or chapter still has open: "2 comments, 1 flag to revisit".
const stillOpen = x =>
  [
    [openComments(x).length, 'comment'],
    [openFlags(x).length, 'flag']
  ]
    .filter(([n]) => n)
    .map(([n, what]) => countOf(n, what))
    .join(', ');
