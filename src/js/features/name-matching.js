// Finding an entry's name in a text, for the Mentions section and the counts on Codex pages.
// No @ is needed: a plain name or alias counts the same as a link. It has to be the whole of it, so a first name
// counts once it is an alias.
'use strict';

// Accents and apostrophes can be typed in more than one way; this makes them alike.
const evenText = s => s.normalize('NFC').replace(/[\u2018\u2019\u02bc]/g, "'");

// Every whole name an entry goes by. An alias with commas in it is several.
const namesOf = x =>
  [x.name || '', ...(x.aliases || []).flatMap(a => a.split(','))]
    .map(n => evenText(n).trim())
    .filter(Boolean);

const anyCase = s =>
  [...s]
    .map(c =>
      c.toLowerCase() === c.toUpperCase() ? escapeRegex(c) : '[' + c.toLowerCase() + c.toUpperCase() + ']'
    )
    .join('');
// One name as a pattern. Characters and locations follow Settings > Story > Name matching. Other entries are
// titles, so their capitals mean nothing in a sentence, and neither do those of a name written without any.
function nameSource(name, follows) {
  const loose = [...name].length > 1 && (prefs.mci || !follows || name === name.toLowerCase()),
    article = /^(?:the|an?) (?=\S)/i.exec(name),
    lead = article ? article[0] : '',
    exact = anyCase(lead) + escapeRegex(name.slice(lead.length)),
    // Capitals throughout count too, for shouting.
    source = loose ? anyCase(name) : exact + '|' + escapeRegex(name.toUpperCase());
  return source.replace(/\s+/g, '\\s+');
}
// Part of a longer word is no match, and neither is part of one with a hyphen, such as "light" in "light-headed".
const wholeWords = sources =>
  '(?<![\\p{L}\\p{N}_]|[\\p{L}\\p{N}]-)(?:' + sources.join('|') + ')(?![\\p{L}\\p{N}_]|-[\\p{L}\\p{N}])';
const namedAsPeople = x => x.type === 'char' || x.type === 'place';
// Plots, facts and events are often named after what happens in them, such as "Nora Bell leaves".
const TOLD_IN_TITLES = ['plot', 'fact', 'event'];

// Where a text names the entry, as a function of the text that gives each place and length; null when the entry
// has no name.
// The longest name wins: "Bell Harbor" is the harbor and never counts for Bell. A character or location in the
// title of a plot, fact or event still counts, because it is the same one.
function nameFinder(entry) {
  const names = [...new Set(namesOf(entry))].sort((a, b) => b.length - a.length);
  if (!names.length) return null;
  const mine = wholeWords(names.map(n => nameSource(n, namedAsPeople(entry)))),
    within = new RegExp(wholeWords(names.map(n => nameSource(n, false))), 'u'),
    longer = [...Object.keys(VIEWS), 'event']
      .filter(t => !namedAsPeople(entry) || !TOLD_IN_TITLES.includes(t))
      .flatMap(recordsOf)
      .filter(x => x.id !== entry.id)
      .flatMap(x => namesOf(x).map(n => ({ n, source: nameSource(n, namedAsPeople(x)) })))
      .filter(({ n }) => within.test(n) && n.replace(within, '').trim())
      .sort((a, b) => b.n.length - a.n.length)
      .map(x => x.source),
    rx = new RegExp((longer.length ? '(' + wholeWords(longer) + ')|' : '()') + mine, 'gu');
  return text => [...evenText(text).matchAll(rx)].filter(m => !m[1]).map(m => [m.index, m[0].length]);
}

// A scene's words without the marks for bold and the like, which can fall inside a name. Kept until the text changes.
const matchTexts = new Map();
function matchText(scene) {
  const text = scene.text || '',
    kept = matchTexts.get(scene.id);
  if (kept && kept.text === text) return kept.plain;
  const plain = evenText(plainText(text));
  matchTexts.set(scene.id, { text, plain });
  return plain;
}

// Which scenes an entry shows up in, and how often each one names it (m). Unassigned scenes come last.
function mentionsByScene(entry, sceneList = [...scenes(), ...unassignedScenes()]) {
  const find = nameFinder(entry);
  return sceneList.map(s => {
    const m = find ? find(matchText(s)).length : 0,
      pov = s.pov === entry.id;
    return { s, m, pov, on: m > 0 || pov || sceneHas(s, 'char', entry.id) };
  });
}

// --- Aliases ---
// Titles before a name, in full and shortened, with or without the full stop.
const NAME_TITLES = new Set(
  (
    'mr mister mrs ms miss mx master mistress madam madame sir dame lord lady king queen prince princess duke duchess ' +
    'earl count countess viscount baron baroness emperor empress dr doctor prof professor captain capt cpt commander ' +
    'cmdr admiral adm colonel col general gen major maj sergeant sgt lieutenant lt corporal cpl private pvt inspector ' +
    'insp detective det constable officer judge saint st father fr mother brother br sister reverend rev aunt auntie ' +
    'uncle honorable honourable hon'
  ).split(' ')
);
const NICKNAME_WORDS = new Set(['old', 'young', 'big', 'little']);

// What a character is called for short: "Nora" for Captain Nora Bell and "Keeper" for The Keeper. After an article
// the words belong together, so The Red Lady is "Red Lady" and not "Red". Empty when there is nothing shorter, or
// only a title.
function shortName(name) {
  const words = name.split(',')[0].trim().split(/\s+/),
    article = /^(?:the|an?)$/i.test(words[0]),
    bare = w => w.toLowerCase().replace(/\.$/, '');
  let from = article ? 1 : 0;
  while (from < words.length && NAME_TITLES.has(bare(words[from]))) from++;
  const titled = from > (article ? 1 : 0);
  if (!article && from < words.length - 1 && NICKNAME_WORDS.has(bare(words[from]))) from++;
  const short = article && !titled ? words.slice(1).join(' ') : words[from] || '';
  return short === name.trim() || /^(?:\p{L}\.?|of|and|in)$/iu.test(short) ? '' : short;
}
// Gives a character its first name as an alias once it has been named. firstAlias remembers which alias that is, so
// a new name can replace it. A character without the field has none to follow: it was made before this, or the
// alias was removed by hand.
function followName(id) {
  const x = records[id];
  if (!x || x.type !== 'char' || x.firstAlias == null) return;
  const old = x.firstAlias,
    list = x.aliases || [];
  if (old && !list.includes(old)) {
    delete x.firstAlias;
    saveRecord(id);
    return;
  }
  const same = (a, b) => evenText(a).toLowerCase() === evenText(b).toLowerCase(),
    short = /^New character$/i.test(x.name.trim()) ? '' : shortName(x.name),
    taken = entries().some(
      e =>
        e.id !== id &&
        (namesOf(e).some(n => same(n, short)) || (e.type === 'char' && same(shortName(e.name), short)))
    ),
    fresh = short && !taken && !list.some(a => a !== old && same(a, short)) ? short : '';
  if (old === fresh) return;
  x.firstAlias = fresh;
  setField(id, 'aliases', [...(fresh ? [fresh] : []), ...list.filter(a => a !== old)]);
  // The chips change in place. A redraw would swallow the click that left the name.
  const box = document.querySelector('input.chip.add[data-rid="' + id + '"]');
  if (!box) return;
  box.parentElement.querySelectorAll('span.chip').forEach(c => c.remove());
  box.before(...x.aliases.map(a => aliasChip(id, a)));
  box.dispatchEvent(new Event('aliases', { bubbles: true }));
}
function aliasChip(id, alias) {
  return h(
    'span',
    { className: 'chip' },
    alias,
    h(
      'button',
      {
        ariaLabel: 'Remove ' + alias,
        onclick: () => {
          if (records[id].firstAlias === alias) delete records[id].firstAlias;
          setField(
            id,
            'aliases',
            records[id].aliases.filter(x => x !== alias)
          );
          render();
        }
      },
      '\u00d7'
    )
  );
}
// The aliases under a name, as chips, and the box that adds one. Enter, a comma or leaving the box saves it.
function aliasChips(record) {
  const list = () => records[record.id].aliases || [],
    // The chips go in without a redraw, which would swallow the click that left the box.
    save = () => {
      const fresh = [...new Set(box.value.split(',').map(x => x.trim()))].filter(
        x => x && !list().includes(x)
      );
      box.value = '';
      if (!fresh.length) return;
      setField(record.id, 'aliases', [...list(), ...fresh]);
      if (!box.isConnected) return;
      box.before(...fresh.map(a => aliasChip(record.id, a)));
      box.dispatchEvent(new Event('aliases', { bubbles: true }));
    },
    box = h('input', {
      className: 'chip add',
      placeholder: '+ Alias',
      ariaLabel: 'Add an alias',
      onblur: save,
      onkeydown: e => {
        if (e.isComposing || !box.value.trim() || (e.key !== 'Enter' && e.key !== ',')) return;
        e.preventDefault();
        save();
        uiState.aliasFocus = 1;
        render();
      }
    });
  requestAnimationFrame(() => {
    if (!uiState.aliasFocus) return;
    uiState.aliasFocus = 0;
    const i = document.querySelector('input.chip.add');
    if (i) i.focus();
  });
  box.dataset.rid = record.id;
  return [...list().map(a => aliasChip(record.id, a)), box];
}
