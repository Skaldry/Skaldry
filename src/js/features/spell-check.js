// The spell check for longer writing: scenes, chapters, Free write, entries, documents, notes and comments. Skaldry
// looks up each word itself, in the word lists in vendor/spelling-words.js, because a web page can neither ask the
// web view what it has underlined nor tell it to leave a word alone. It knows English only. On a computer set to
// another language the web view's own check stays on, and Settings > Writing offers the choice.
// The red lines are drawn over the page and are never part of the text. Words added to the dictionary are kept on this
// computer, for every project. Ignored words are kept in the project, under "spelling" in its settings.
// Names and titles are short boxes, which the web view still checks. So are summaries and purposes.
'use strict';

const SPELLED_TEXT = '.prose[contenteditable="true"], .comment-text[contenteditable="true"]';
const SPELL_CHOICES = [
  ['skaldry', 'Skaldry (English)'],
  ['system', 'Your computer'],
  ['off', 'Off']
];
// The dictionary's words, each with how common it is: 1 is the most common, and a 4 is never suggested.
let spellWords = null,
  spellState = '';
const systemLanguage = () => navigator.language || 'en';
const spellChoice = () => prefs.spell || (/^en\b/i.test(systemLanguage()) ? 'skaldry' : 'system');
const ownSpelling = () => spellChoice() === 'skaldry' && !!HIGHLIGHTS_SUPPORTED && spellState !== 'missing';
// Whether the web view should underline words in longer writing.
const systemSpelling = () => spellChoice() !== 'off' && !ownSpelling();

// Color or colour: American spellings unless the computer is set to another kind of English. Canada uses both.
function unpackWords(lists, language) {
  const out = new Map(),
    unused = /^en-CA/i.test(language) ? '' : /^en-(?!US)/i.test(language) ? 'american' : 'british',
    ranks = { common: 1, known: 2, rare: 3, never: 4 };
  for (const [name, packed] of Object.entries(lists)) {
    const [rank, region] = name.split(' ');
    if (region && region === unused) continue;
    let word = '';
    for (const part of packed.split(' ')) {
      word = word.slice(0, parseInt(part[0], 36)) + part.slice(1);
      out.set(word, ranks[rank]);
    }
  }
  return out;
}
function loadSpelling() {
  if (spellState) return;
  spellState = 'loading';
  const finish = state => {
    spellState = state;
    drawSpelling();
  };
  document.head.append(
    h('script', {
      src: 'vendor/spelling-words.js',
      onload: () => {
        spellWords = unpackWords(window.SPELLING_WORDS, systemLanguage());
        delete window.SPELLING_WORDS;
        finish('ready');
      },
      onerror: () => finish('missing')
    })
  );
}

// --- words of your own ---
const plainWord = w => w.normalize('NFC').replace(/[\u2018\u2019]/g, "'");
function myDictionary() {
  try {
    const list = JSON.parse(localStorage.getItem('skaldry-dictionary') || '[]');
    return Array.isArray(list) ? list.filter(w => typeof w === 'string') : [];
  } catch (err) {
    return [];
  }
}
function setMyDictionary(list) {
  try {
    localStorage.setItem('skaldry-dictionary', JSON.stringify([...new Set(list)]));
  } catch (err) {
    toast('Skaldry couldn\u2019t save your dictionary on this computer.');
  }
  forgetSpelling();
}
// { words: ignored all through the project, once: [{ in, word, before, after }] }
const ignoredSpelling = () => ({ words: [], once: [], ...(projectSettings().spelling || {}) });
function setIgnoredSpelling(change) {
  const next = { ...ignoredSpelling(), ...change };
  if (next.words.length || next.once.length) projectSettings().spelling = next;
  else delete projectSettings().spelling;
  saveRecord('project');
  forgetSpelling();
}

// --- is it a word? ---
let acceptedWords = null,
  judged = new Map();
// Words of your own count from the next look on.
function forgetSpelling() {
  acceptedWords = null;
  judged = new Map();
  drawSpelling();
}
const capitalized = w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
// "Paris" is right and "paris" is not, while "The" and "THE" are both "the".
function inWords(list, w) {
  if (list.has(w)) return true;
  const low = w.toLowerCase();
  if (w === low) return false;
  if (w === w.toUpperCase()) return list.has(low) || list.has(capitalized(w)) || (list === acceptedWords && [...list].some(x => x.toUpperCase() === w));
  return w === capitalized(w) && list.has(low);
}
function isWord(word) {
  const known = judged.get(word);
  if (known !== undefined) return known;
  acceptedWords = acceptedWords || new Set([...myDictionary(), ...ignoredSpelling().words]);
  const good = w => inWords(acceptedWords, w) || inWords(spellWords, w),
    bare = word.replace(/'s$/i, ''),
    right = good(word) || good(bare) || good(withoutAccents(bare));
  judged.set(word, right);
  return right;
}

// --- reading the page ---
const SPELLED_WORD = /[\p{L}\p{M}]+(?:['\u2018\u2019][\p{L}\p{M}]+)*/gu,
  // Web and mail addresses.
  ADDRESS = /\S*(?:@|:\/\/|\bwww\.)\S*/g,
  // The first half of "re-enter" or "intra-office" is not a word, and doesn't have to be.
  WORD_START = wordSet('anti bi co de demi di ex extra hyper inter intra mega meta micro mid mini mis multi neo non over para poly post pre pro proto pseudo quasi re retro semi sub super trans tri ultra un uni');
// The editor's text, a line at a time, with the text nodes it came from. Links and footnote numbers are not writing.
function spelledLines(ed) {
  const lines = [],
    walk = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let line = null,
    n = walk.nextNode();
  while (n) {
    if (n.nodeType === 3) {
      if (!line) lines.push((line = { text: '', parts: [] }));
      line.parts.push([line.text.length, n]);
      line.text += n.data;
    } else if (n.matches('[contenteditable="false"]')) {
      // Keeps the words on either side of it apart.
      if (line) line.text += '\ufffc';
      // Steps over what is inside.
      let next = n.nextSibling,
        up = n;
      while (!next && up.parentNode !== ed) next = (up = up.parentNode).nextSibling;
      if (next && up !== n && next.nodeType === 1 && next.matches(LINE)) line = null;
      if (!next) break;
      walk.currentNode = next;
      n = next;
      continue;
    } else if (n.tagName === 'BR' || n.matches(LINE)) line = null;
    n = walk.nextNode();
  }
  return lines;
}
function rangeInLine(line, from, to) {
  const r = document.createRange(),
    at = (spot, end) => {
      let i = line.parts.length - 1;
      while (i && (end ? line.parts[i][0] >= spot : line.parts[i][0] > spot)) i--;
      return [line.parts[i][1], spot - line.parts[i][0]];
    };
  r.setStart(...at(from, false));
  r.setEnd(...at(to, true));
  return r;
}
// Every word in the editor that is spelled wrong, as { range, word, before, after }.
function misspellings(ed) {
  const out = [],
    ignored = ignoredSpelling().once.filter(x => x.in === ed.historyKey);
  for (const line of spelledLines(ed)) {
    const addresses = line.text.includes('@') || /:\/\/|www\./.test(line.text) ? [...line.text.matchAll(ADDRESS)] : [],
      found = [...line.text.matchAll(SPELLED_WORD)],
      // Two words on either side, to know the place again.
      near = (i, j) =>
        found
          .slice(Math.max(0, i), Math.max(0, j))
          .map(m => plainWord(m[0]).toLowerCase())
          .join(' ');
    found.forEach((m, i) => {
      const word = plainWord(m[0]),
        from = m.index,
        to = from + m[0].length,
        next = line.text[to] || '',
        last = line.text[from - 1] || '';
      if (word.length < 2 || /[\d_]/.test(next + last) || isWord(word)) return;
      // Goin' and nothin', and the first half of a word with a hyphen.
      if (/['\u2018\u2019]/.test(next) && /in$/i.test(word) && isWord(word + 'g')) return;
      if (next === '-' && WORD_START.has(word.toLowerCase())) return;
      if (addresses.some(a => from >= a.index && to <= a.index + a[0].length)) return;
      const flag = { word, before: near(i - 2, i), after: near(i + 1, i + 3) };
      if (ignored.some(x => samePlaceInText(x, flag))) return;
      out.push({ ...flag, range: rangeInLine(line, from, to) });
    });
  }
  return out;
}
// The words on one side can change as you go on writing. A word with nothing on either side stands alone.
const samePlaceInText = (a, b) =>
  a.word === b.word &&
  ((!!a.before && a.before === b.before) || (!!a.after && a.after === b.after) || (a.before === b.before && a.after === b.after));

// --- the red lines ---
let spellFlags = new Map(),
  // The editor with a word still being typed at its cursor, which isn't marked until the cursor moves on.
  spellHeld = null,
  spellTimer = null;
function checkSpelling(ed, typing) {
  let flags = misspellings(ed);
  if (typing) {
    const s = getSelection(),
      unfinished = f => s.isCollapsed && f.range.endContainer === s.anchorNode && f.range.endOffset === s.anchorOffset;
    spellHeld = flags.some(unfinished) ? ed : null;
    flags = flags.filter(f => !unfinished(f));
  }
  spellFlags.set(ed, flags);
  return flags;
}
function paintSpelling() {
  for (const ed of spellFlags.keys()) if (!ed.isConnected) spellFlags.delete(ed);
  setHL('spelling', [...spellFlags.values()].flatMap(flags => flags.map(f => f.range)));
}
function drawSpelling() {
  const own = ownSpelling(),
    texts = [...document.querySelectorAll(SPELLED_TEXT)];
  document.body.spellcheck = spellChoice() !== 'off';
  for (const ed of texts) if (ed.spellcheck !== systemSpelling()) ed.spellcheck = systemSpelling();
  spellFlags = new Map();
  spellHeld = null;
  if (own && texts.length && !spellWords) loadSpelling();
  if (own && spellWords) for (const ed of texts) checkSpelling(ed, ed === document.activeElement);
  paintSpelling();
}
function respell(ed) {
  if (!ownSpelling()) return;
  if (!spellWords) return loadSpelling();
  if (!ed.isConnected) return;
  checkSpelling(ed, ed === document.activeElement);
  paintSpelling();
}
document.addEventListener('input', e => {
  const ed = e.target.closest && e.target.closest(SPELLED_TEXT);
  if (!ed || e.isComposing) return;
  clearTimeout(spellTimer);
  spellTimer = setTimeout(() => respell(ed), 300);
});
// Comments open in a box of their own, without the page being drawn again.
document.addEventListener('focusin', e => {
  const ed = e.target.closest && e.target.closest(SPELLED_TEXT);
  if (ed && !spellFlags.has(ed)) respell(ed);
});
document.addEventListener('selectionchange', () => {
  if (!spellHeld) return;
  const ed = spellHeld;
  clearTimeout(spellTimer);
  spellTimer = setTimeout(() => respell(ed), 300);
});
addEventListener('storage', e => e.key === 'skaldry-dictionary' && forgetSpelling());

// --- suggestions ---
const VOWELS = new Set('aeiouy');
// Which letters a word has, as a bit for each, so that most of the dictionary can be passed over at a glance.
const lettersIn = w => {
  let bits = 0;
  for (let i = 0; i < w.length; i++) bits |= 1 << (w.charCodeAt(i) & 31);
  return bits;
};
const APOSTROPHE = lettersIn("'");
const howMany = bits => {
  let n = 0;
  for (; bits; bits &= bits - 1) n++;
  return n;
};
// How far apart two words are. Letters swapped, doubled or a wrong vowel are the likeliest slips, and an apostrophe
// left out is likelier still, so they count less.
function spellingDistance(a, b, most) {
  let two = [],
    one = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      const x = a[i - 1],
        y = b[j - 1];
      let cost = Math.min(
        one[j] + (x === a[i - 2] ? 0.5 : 1),
        row[j - 1] + (y === "'" ? 0.2 : y === b[j - 2] ? 0.5 : 1),
        one[j - 1] + (x === y ? 0 : VOWELS.has(x) && VOWELS.has(y) ? 0.7 : 1)
      );
      if (i > 1 && j > 1 && x === b[j - 2] && a[i - 2] === y && x !== y) cost = Math.min(cost, two[j - 2] + 0.6);
      row.push(cost);
      if (cost < least) least = cost;
    }
    if (least > most + 0.6) return Infinity;
    two = one;
    one = row;
  }
  return one[b.length];
}
// What a word sounds like, roughly. One that sounds the same is suggested ahead of one that only looks close.
const soundOf = w =>
  w
    .replace(/'/g, '')
    .replace(/ph/g, 'f')
    .replace(/^(?:kn|gn|pn)/, 'n')
    .replace(/^wr/, 'r')
    .replace(/(?:ck|q)/g, 'k')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c(?!h)/g, 'k')
    .replace(/z/g, 's')
    .replace(/gh/g, '')
    .replace(/(.)\1+/g, '$1')
    .replace(/(?!^)[aeiouy]+/g, '');
function spellingSuggestions(word, most = 5) {
  const low = word.toLowerCase(),
    bare = low.replace(/'s$/, ''),
    owner = word.slice(bare.length),
    sound = soundOf(bare),
    reach = bare.length < 5 ? 1.6 : 2.3,
    letters = lettersIn(bare),
    found = [],
    look = (w, rank) => {
      if (rank > 3 || Math.abs(w.length - bare.length) > 2) return;
      const lw = w.toLowerCase(),
        has = lettersIn(lw);
      // Each letter that only one of them has takes a change of its own, and none counts less than 0.7.
      if (howMany(letters & ~has) * 0.7 > reach || howMany(has & ~letters & ~APOSTROPHE) * 0.7 > reach) return;
      const far = spellingDistance(bare, lw, reach);
      if (far > reach) return;
      found.push([
        w,
        (far ? far + rank * 0.35 : 0) + (lw[0] === bare[0] ? 0 : 0.5) + (soundOf(lw) === sound ? -0.6 : 0) + (w !== lw && word === low && far ? 0.4 : 0)
      ]);
    };
  for (const [w, rank] of spellWords) look(w, rank);
  for (const w of new Set([...myDictionary(), ...ignoredSpelling().words])) if (w !== word) look(w, 1);
  // Two words run together.
  for (let i = 1; i < bare.length; i++) {
    const a = bare.slice(0, i),
      b = bare.slice(i),
      whole = w => (w.length > 1 ? spellWords.get(w) === 1 : w === 'a');
    if (whole(a) && whole(b)) found.push([a + ' ' + b, 1.1]);
  }
  const shaped = w =>
      word === word.toUpperCase() ? w.toUpperCase() : word[0] !== low[0] ? w.charAt(0).toUpperCase() + w.slice(1) : w;
  found.sort((a, b) => a[1] - b[1]);
  // A close match leaves no room for far-fetched ones.
  const close = found.filter(f => f[1] <= found[0][1] + 1.5);
  return [...new Set(close.map(f => shaped(f[0] + (/'s$/.test(f[0]) ? '' : owner))))].slice(0, most);
}

// --- the right-click menu ---
let menuByKey = false;
addEventListener('keydown', e => (menuByKey = e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)), true);
addEventListener('pointerdown', () => (menuByKey = false), true);
// The misspelled word under the pointer, or at the cursor when the menu was opened from the keyboard. With more than
// that word selected, the menu is about the selection.
function misspellingAt(ed, x, y) {
  const s = getSelection(),
    picked = s.isCollapsed ? '' : plainWord(s.toString().trim());
  return misspellings(ed).find(
    f =>
      (!picked || picked === f.word) &&
      (menuByKey
        ? s.rangeCount && f.range.isPointInRange(s.focusNode, s.focusOffset)
        : [...f.range.getClientRects()].some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom))
  );
}
function putWord(ed, flag, text) {
  if (!ed.isConnected || plainWord(flag.range.toString()) !== flag.word) return;
  const curly = /\u2019/.test(flag.range.toString());
  ed.focus({ preventScroll: true });
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(flag.range);
  editStarts(ed);
  document.execCommand('insertText', false, curly ? text.replace(/'/g, '\u2019') : text);
}
function ignoreOnce(ed, { word, before, after }) {
  const mark = { in: ed.historyKey, word, before, after };
  setIgnoredSpelling({ once: [...ignoredSpelling().once, mark] });
  toast('\u201c' + word + '\u201d is ignored here.', 'Undo', () =>
    setIgnoredSpelling({ once: ignoredSpelling().once.filter(x => !(x.in === mark.in && samePlaceInText(x, mark))) })
  );
}
function ignoreAll(word) {
  setIgnoredSpelling({ words: [...new Set([...ignoredSpelling().words, word])] });
  toast('\u201c' + word + '\u201d is ignored in this project.', 'Undo', () => stopIgnoring(word));
}
const stopIgnoring = word => setIgnoredSpelling({ words: ignoredSpelling().words.filter(w => w !== word) });
function addToDictionary(word) {
  setMyDictionary([...myDictionary(), word]);
  toast('\u201c' + word + '\u201d is in your dictionary.', 'Undo', () => removeFromDictionary(word));
}
const removeFromDictionary = word => setMyDictionary(myDictionary().filter(w => w !== word));
// What goes at the top of a text menu opened on a misspelled word. Nothing anywhere else.
function spellingMenu(e) {
  const ed = e.target && e.target.closest && e.target.closest(SPELLED_TEXT);
  if (!ed || !ownSpelling() || !spellWords) return [];
  const flag = misspellingAt(ed, e.clientX, e.clientY);
  if (!flag) return [];
  const suggested = spellingSuggestions(flag.word),
    // The dictionary takes the name itself, not "Mira's".
    word = flag.word.replace(/'s$/i, '');
  return [
    ...(suggested.length ? suggested.map(w => [w, () => putWord(ed, flag, w)]) : [['No suggestions', null, '', true]]),
    '-',
    ['Ignore', () => ignoreOnce(ed, flag)],
    ['Ignore all', () => ignoreAll(word)],
    ['Add to dictionary', () => addToDictionary(word)],
    '-'
  ];
}

// --- the list of your words ---
function openDictionary(back) {
  const body = h('div', { className: 'dictionary' }),
    lines = (list, remove) =>
      h(
        'ul',
        { className: 'word-list' },
        [...list]
          .sort((a, b) => a.localeCompare(b))
          .map(w =>
            h(
              'li',
              {},
              h('span', {}, w),
              h('button', { className: 'small-button', 'aria-label': 'Remove ' + w, onclick: () => (remove(w), draw()) }, 'Remove')
            )
          )
      ),
    draw = () => {
      const mine = myDictionary(),
        { words: all, once } = ignoredSpelling();
      body.replaceChildren(
        h('h4', {}, 'Your dictionary'),
        mine.length
          ? lines(mine, removeFromDictionary)
          : h('p', { className: 'muted' }, 'Right-click a word underlined in red and choose Add to dictionary.'),
        h('small', {}, 'Kept on this computer, for every project.'),
        h('h4', {}, 'Ignored in this project'),
        all.length ? lines(all, stopIgnoring) : h('p', { className: 'muted' }, 'No words yet.'),
        ...(once.length
          ? [
              h(
                'p',
                {},
                once.length === 1 ? '1 word is ignored in one place. ' : once.length + ' words are ignored in one place each. ',
                h('button', { className: 'small-button', onclick: () => (setIgnoredSpelling({ once: [] }), draw()) }, 'Check again')
              )
            ]
          : [])
      );
    };
  draw();
  openDialog('Dictionary', [
    body,
    h('div', { className: 'dact' }, makeButton('Done', () => (closeDialog(), back ? back() : render()), 'on'))
  ]);
}
// For Settings > Writing.
function spellingSettings(paint) {
  return [
    h('h3', { className: 'sec' }, 'Spelling'),
    selectField('Spell check', spellChoice(), SPELL_CHOICES, v => {
      setPref('spell', v);
      drawSpelling();
      paint();
    }),
    h(
      'small',
      {},
      spellChoice() === 'skaldry'
        ? 'Right-click an underlined word for suggestions, Ignore, Ignore all and Add to dictionary. Titles, summaries and other small boxes use your computer\u2019s spell check.'
        : 'Ignore, Ignore all and Add to dictionary come with Skaldry\u2019s own spell check, which knows English.'
    ),
    h('button', { className: 'small-button', onclick: () => openDictionary(() => openSettings('Writing')) }, 'Dictionary\u2026')
  ];
}
