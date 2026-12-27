// The checks behind the Polish screen: words repeated close together, phrases used too often, and dialogue tags.
// They only read the scenes. The word lists and endings are English, so other languages get little from them.
'use strict';

const wordSet = text => new Set(text.trim().split(/\s+/));

// Words nobody notices twice.
const PLAIN_WORDS = wordSet(`
  a an the this that these those and but or nor so yet if then than as because though although while until unless
  i me my mine myself you your yours yourself he him his himself she her hers herself it its itself we us our ours
  ourselves they them their theirs themselves who whom whose which what where when why how
  one ones two three some any no none not all both each every either neither other others another such same own few
  many much more most less least only very too also
  of to in on at by for from with without into onto upon out off over under up down through across along around about
  above below behind before after between against toward towards beside beyond near within inside outside back away
  am is are was were be been being do does did done doing have has had having will would shall should can could may
  might must ought
  i'm i'd i'll i've you're you'd you'll you've he's he'd he'll she's she'd she'll it's it'd it'll we're we'd we'll
  we've they're they'd they'll they've that's there's here's what's who's let's don't doesn't didn't won't wouldn't
  can't couldn't shouldn't isn't aren't wasn't weren't hasn't haven't hadn't ain't
  there here now again ever never yes oh mr mrs ms dr
  go goes going gone went come comes coming came get gets getting got make makes made making take takes taking took
  taken put puts say says said saying ask asks asked asking tell tells told know knows knew known think thinks thought
  see sees saw seen like let
`);
const PLACING_WORDS = wordSet(
  'of to in on at by for from with into onto upon out off over under up down through across along around about above ' +
    'below behind before after between against toward towards beside near within inside outside'
);
const ARTICLES = wordSet('the a an this that these those my your his her its our their');
// A phrase that stops or starts on one of these is a piece of something longer.
const NEVER_LAST = wordSet(
  'the a an of to and but or nor in on at for with from by as my your his their its our that than was were is are had ' +
    'has have be been would could should might must will so if into onto upon not i he she they we who which when while'
);
const NEVER_FIRST = wordSet('and but or nor of that than because so as if which who');

// Words that slip in while drafting, and filter words, which put the character between the reader and what happens
// ("she saw the boat turn" for "the boat turned"). These are counted even though they are plain.
const FILLERS = new Set(
  ('just really very suddenly somehow quite rather almost slightly simply actually basically literally ' +
    'saw heard felt noticed watched seemed realized realised wondered,sort of,kind of,' +
    'a bit,a little,a lot,began to,started to,seemed to,in the end,at the moment,at the same time,all of a sudden')
    .split(',')
    .flatMap((group, i) => (i ? [group] : group.split(' ')))
);

const POLISH_WORD = /[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu;

// --- A scene's words ---
// The scene as it reads, without headings, with each word's place, its number in the scene and the sentence it is
// in. Kept until the text changes.
const polishTexts = new Map();
function polishText(scene) {
  const source = scene.text || '',
    kept = polishTexts.get(scene.id);
  if (kept && kept.source === source) return kept;
  const lines = readableLines(source.replace(/^#{1,2} .*$/gm, '').normalize('NFC'), { name: '' }),
    shown = lines.join('\n'),
    // Same length, with every apostrophe alike.
    text = evenText(shown),
    sentences = [],
    words = [];
  let from = 0;
  for (const line of lines) {
    for (const [a, z] of sentenceSpots(line)) {
      const n = sentences.push([from + a, from + z]) - 1;
      for (const m of text.slice(from + a, from + z).matchAll(POLISH_WORD))
        words.push({ at: from + a + m.index, raw: m[0], low: m[0].toLowerCase(), n });
    }
    from += line.length + 1;
  }
  const made = { source, lines, shown, text, sentences, words };
  polishTexts.set(scene.id, made);
  return made;
}
// Something found: its marks in the text, and the sentences around them. `key` is what Ignore remembers it by, so
// it comes back once the passage has changed.
function polishPlace(scene, what, marks, more) {
  const { shown, text, sentences } = polishText(scene),
    first = marks[0][0],
    last = marks[marks.length - 1],
    from = sentences.find(([, z]) => z > first)[0],
    to = sentences.find(([, z]) => z >= last[0] + last[1])[1],
    around = squash(text.slice(from, to));
  return {
    sid: scene.id,
    what,
    from,
    passage: shown.slice(from, to),
    marks: marks.map(([at, long]) => [at - from, long]),
    key: [what, marks.length, first - from, around.length, around.slice(0, 60)].join('|'),
    ...more
  };
}

// --- Names ---
// Characters, places and the rest repeat because the story is about them.
function namesInUse() {
  const names = new Set();
  for (const x of [...entries(), ...recordsOf('event')])
    for (const n of namesOf(x)) for (const m of n.matchAll(POLISH_WORD)) names.add(m[0].toLowerCase());
  return names;
}
// A capital inside a sentence makes a name. The first word of a sentence, or of what someone says, has one anyway,
// so that counts only for the names of your entries.
function isName(word, { text, sentences }, names) {
  if (word.raw[0] === word.raw[0].toLowerCase()) return false;
  const opens = word.at === sentences[word.n][0] || /["\u201c\u2018\u00ab'(\u2014-]\s*$/.test(text.slice(0, word.at).slice(-2));
  return !opens || names.has(word.low.replace(/'s$/, ''));
}

// --- Repeated words ---
// "walk", "walks", "walked" and "walking" are one word here. Rough, but both sides go through it alike.
function wordRoot(word) {
  let w = word.replace(/'s?$|'s$/, '');
  if (w.length > 4 && /(?:[sxz]|ch|sh)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 4 && /ies$/.test(w)) w = w.slice(0, -3) + 'y';
  else if (w.length > 3 && /[^suis']s$/.test(w)) w = w.slice(0, -1);
  if (w.length > 4 && /ied$/.test(w)) w = w.slice(0, -3) + 'y';
  else {
    const m = /^(.*[aeiouy].*)(?:ed|ing)$/.exec(w);
    if (m && m[1].length > 2) {
      w = m[1];
      if (/([bdgmnprt])\1$/.test(w)) w = w.slice(0, -1);
      // "staring" comes from "stare" and "dancing" from "dance", where "looking" has no e to give back.
      else if (/^[^aeiouy]*[aeiouy][^aeiouywx]$/.test(w) || /(?:[cvz]|dg|[lnr]s)$/.test(w)) w += 'e';
    }
  }
  return w.length > 5 && w.endsWith('e') ? w.slice(0, -1) : w;
}
// Words that come back within `within` words of the last time. A word used four times in a row is one find.
function repeatedWords(sceneList, within, ignored = new Set()) {
  const names = namesInUse(),
    found = [];
  for (const scene of sceneList) {
    const read = polishText(scene),
      runs = new Map(),
      close = run => {
        if (run.length < 2) return;
        const word = run[0].low.replace(/'s$/, ''),
          marks = run.map(w => [w.at, w.raw.length]);
        found.push(polishPlace(scene, wordRoot(run[0].low), marks, { word, times: run.length, over: run[run.length - 1].i - run[0].i }));
      };
    read.words.forEach((w, i) => {
      if (w.low.length < 3 || PLAIN_WORDS.has(w.low) || /\p{N}/u.test(w.low) || isName(w, read, names)) return;
      const root = wordRoot(w.low),
        run = runs.get(root),
        here = { ...w, i };
      if (ignored.has(root)) return;
      if (run && i - run[run.length - 1].i <= within) return run.push(here);
      if (run) close(run);
      runs.set(root, [here]);
    });
    runs.forEach(close);
  }
  // In the order of the book; within a scene by where each begins.
  const order = new Map(sceneList.map((s, i) => [s.id, i]));
  return found.sort((a, b) => order.get(a.sid) - order.get(b.sid) || a.from + a.marks[0][0] - b.from - b.marks[0][0]);
}

// --- Phrases ---
const MAX_PHRASE = 8;
// Groups of words that turn up at least `least` times. Longer ones are only looked for where shorter ones already
// repeat, which keeps a whole novel quick.
function repeatedPhrases(sceneList, least, ignored = new Set()) {
  const names = namesInUse(),
    texts = sceneList.map(scene => {
      const read = polishText(scene);
      return { scene, read, named: read.words.map(w => isName(w, read, names)) };
    });
  let shorter = null;
  const repeats = [];
  for (let n = 1; n <= MAX_PHRASE; n++) {
    const seen = new Map();
    texts.forEach(({ read: { words }, named }, t) => {
      for (let i = 0; i + n <= words.length; i++) {
        if (words[i].n !== words[i + n - 1].n || named[i] || named[i + n - 1]) continue;
        let phrase = words[i].low;
        for (let k = 1; k < n; k++) phrase += ' ' + words[i + k].low;
        if (shorter && !(shorter.has(phrase.slice(phrase.indexOf(' ') + 1)) && shorter.has(phrase.slice(0, phrase.lastIndexOf(' '))))) continue;
        const spots = seen.get(phrase);
        spots ? spots.push([t, i]) : seen.set(phrase, [[t, i]]);
      }
    });
    shorter = new Map([...seen].filter(([, spots]) => spots.length >= least));
    if (!shorter.size) break;
    repeats.push(...shorter);
  }
  const kept = [],
    // The words already told by a longer phrase don't count again for the shorter one inside it.
    told = texts.map(() => new Map());
  for (const [phrase, spots] of repeats.reverse()) {
    const parts = phrase.split(' '),
      n = parts.length;
    if (!(FILLERS.has(phrase) || worthTelling(parts)) || ignored.has(phrase)) continue;
    // A single word is counted wherever it is.
    const own = n === 1 ? spots : spots.filter(([t, i]) => !(told[t].get(i) >= i + n) && !covered(told[t], i, n));
    if (own.length < least) continue;
    own.forEach(([t, i]) => told[t].set(i, i + n));
    kept.push({
      phrase,
      places: own.map(([t, i]) => {
        const { scene, read } = texts[t],
          last = read.words[i + n - 1],
          at = read.words[i].at;
        return polishPlace(scene, phrase, [[at, last.at + last.raw.length - at]]);
      })
    });
  }
  return kept.sort((a, b) => b.places.length - a.places.length || b.phrase.length - a.phrase.length);
}
// Whether a longer phrase that starts a little earlier already takes in these words.
function covered(told, i, n) {
  for (let back = 1; back < MAX_PHRASE; back++) if (told.get(i - back) >= i + n) return true;
  return false;
}
function worthTelling(parts) {
  const n = parts.length,
    meant = parts.filter(w => !PLAIN_WORDS.has(w) && !/\p{N}/u.test(w)).length;
  if (n === 1 || new Set(parts).size < n - 1 || (n === 2 && parts[0] === parts[1])) return false;
  if (NEVER_FIRST.has(parts[0]) || NEVER_LAST.has(parts[n - 1]) || (n === 2 && parts[1] === 'her')) return false;
  // "in the room" and "to her door" only say where something is. "For a moment" and "with a sigh" are habits.
  if (n === 3 && ARTICLES.has(parts[1]) && meant < 2 && !(PLACING_WORDS.has(parts[0]) && /^an?$/.test(parts[1]))) return false;
  if (n === 3 && ARTICLES.has(parts[0]) && meant < 2) return false;
  return meant >= (n === 2 ? 2 : 1);
}

// --- Dialogue tags ---
const verbForms = (list, forms) => list.trim().split(/\s+/).flatMap(forms);
const regularForms = v =>
  /[^aeiou]y$/.test(v)
    ? [v.slice(0, -1) + 'ied', v.slice(0, -1) + 'ies']
    : [v + (v.endsWith('e') ? 'd' : 'ed'), v + (/(?:s|x|ch|sh)$/.test(v) ? 'es' : 's')];
const PLAIN_TAGS = wordSet('said says say asked asks ask');
const SPEECH_VERBS = new Set([
  ...PLAIN_TAGS,
  ...verbForms(
    `whisper murmur mutter mumble shout yell scream cry call exclaim reply answer respond add continue explain insist
     agree admit announce argue assure bark bellow boast breathe chime claim command comment complain confess correct
     croak declare demand drawl echo finish groan growl grumble grunt hiss holler howl inquire enquire interject
     interrupt joke lie moan note object observe offer order plead point pray proclaim promise prompt propose protest
     purr query question rasp reassure recall remark remind repeat retort roar scoff scold screech shriek snap snarl
     stammer state stutter suggest tease urge venture volunteer vow wail warn whimper whine wonder yelp gasp pant quip
     muse concede counter croon intone lament mock ponder snipe sob squeal squeak start try begrudge`,
    regularForms
  ),
  ...'began begins sang sings told tells went goes put puts swore swears spat spits thought thinks begged begs quipped shot shoots'.split(' ')
]);
// Too common as ordinary verbs to be listed on their own account.
const HALF_TAGS = wordSet('went goes put puts thought thinks started starts tried tries pointed points shot shoots began begins');
// What a face or a body does. None of it says a line.
const ACTION_VERBS = new Set([
  ...verbForms(
    `smile laugh sigh frown giggle chuckle smirk sneer wince cough sniff snort scowl blush glare stare gaze blink look
     gesture turn lean step reach pause swallow nudge glower beam gulp huff`,
    regularForms
  ),
  ...'nodded nods shrugged shrugs grinned grins stood stands sat sits shook shakes'.split(' ')
]);
const SPEAKERS = wordSet('i he she they we you it who someone somebody everyone everybody nobody one');
const NOT_SPEAKERS = wordSet(
  'and but or as when while that if to had has was were is are who which then than because so until after before with ' +
    'not never of in on at from'
);
// Words after "said" that make it an ordinary sentence: "She said nothing."
const THINGS_SAID = wordSet(
  'nothing something anything everything it that this these those a an the his no goodbye goodnight hello yes what how ' +
    'why if whether so more little much only one'
);
const LY_WORDS = wordSet(
  'only early family reply lovely lonely friendly ugly silly holy july italy belly bully ally likely ghastly elderly ' +
    'daily weekly costly deadly lively fly rely supply apply jelly lily assembly'
);
const isAdverb = w => !!w && /^\p{Ll}{2,}ly$/u.test(w.raw) && !LY_WORDS.has(w.raw);
const TITLE_STOPS = /\b(Mr|Mrs|Ms|Dr|St|Jr|Sr|Prof|Capt|Col|Gen|Lt|Sgt)\./g;

// Who speaks, at the start of `words`: how many words it takes, or 0. "she", "Nora Bell", "the old man".
function speakerIn(words) {
  if (!words.length) return 0;
  if (SPEAKERS.has(words[0].low)) return 1;
  const capital = w => /^\p{Lu}/u.test(w.raw);
  if (ARTICLES.has(words[0].low)) {
    let n = 1;
    while (n < words.length && n < 4 && !NOT_SPEAKERS.has(words[n].low) && !isAdverb(words[n])) n++;
    return n > 1 ? n : 0;
  }
  let n = 0;
  while (n < words.length && n < 4 && capital(words[n])) n++;
  return n;
}
// The tag at the start of what follows a closing quote: { verb, adverb, turned, more }, or null.
function tagIn(words) {
  const isVerb = w => SPEECH_VERBS.has(w.low) || ACTION_VERBS.has(w.low);
  if (words.length > 1 && isVerb(words[0]) && words[0].raw === words[0].low) {
    // "said Nora softly", "said softly" is no tag, "smiled Nora".
    const n = speakerIn(words.slice(1, 5));
    if (!n) return null;
    const after = words.slice(1 + n);
    return { verb: words[0], adverb: isAdverb(after[0]) ? after[0] : null, more: after };
  }
  for (let v = 1; v < Math.min(words.length, 6); v++) {
    if (!isVerb(words[v]) || words[v].raw !== words[v].low) continue;
    const before = isAdverb(words[v - 1]) ? words[v - 1] : null,
      who = words.slice(0, before ? v - 1 : v);
    if (!who.length || speakerIn(who) !== who.length) return null;
    const after = words.slice(v + 1);
    return { verb: words[v], adverb: before || (isAdverb(after[0]) ? after[0] : null), more: after };
  }
  return null;
}
const CLAUSE = /^[^.!?,;:\u2014\u2026"\u201c\u201d\u00ab\u00bb\n]*/;
// Every dialogue tag in the scenes, with what is worth a second look: `join` (the mark between the line and its tag),
// `action`, `adverb`, and `verb` for anything but said and asked.
function dialogueTags(sceneList, ignored = new Set()) {
  const found = { join: [], action: [], adverb: [], verb: [] };
  let tags = 0,
    plain = 0;
  for (const scene of sceneList) {
    const { lines } = polishText(scene);
    let from = 0;
    for (const line of lines) {
      const at = from,
        // Same length, so places still fit: the stop in "Mr." ends nothing.
        flat = evenText(line).replace(TITLE_STOPS, '$1\u00b7'),
        clauseAt = i => {
          const text = CLAUSE.exec(flat.slice(i))[0];
          return { text, words: [...text.matchAll(POLISH_WORD)].map(m => ({ at: i + m.index, raw: m[0], low: m[0].toLowerCase() })) };
        },
        add = (kind, a, z, note, more) => {
          const place = polishPlace(scene, kind, [[at + a, z - a]], { note, ...more });
          if (!ignored.has(kind + ' ' + (more ? more.word : ''))) found[kind].push(place);
        },
        end = w => w.at + w.raw.length,
        tell = (tag, isTag) => {
          if (!isTag) return;
          tags++;
          if (PLAIN_TAGS.has(tag.verb.low)) plain++;
          else if (!HALF_TAGS.has(tag.verb.low)) add('verb', tag.verb.at, end(tag.verb), tag.verb.low, { word: tag.verb.low });
          if (!tag.adverb) return;
          const [a, z] = [tag.verb, tag.adverb].sort((x, y) => x.at - y.at);
          add('adverb', a.at, end(z), flat.slice(a.at, end(z)));
        };
      // After a line of speech. evenText() has made every single quote straight, so one of those closes speech only
      // after a punctuation mark; elsewhere it is an apostrophe.
      for (const m of flat.matchAll(/([^\s"\u201c])(["\u201d\u00bb]|(?<=[,.!?\u2026\u2014-])')\s+(?=\S)/gu)) {
        const mark = m[1],
          start = m.index + m[0].length,
          clause = clauseAt(start),
          tag = tagIn(clause.words);
        if (!tag) continue;
        const { verb, more } = tag,
          first = clause.words[0],
          speech = SPEECH_VERBS.has(verb.low),
          small = first.raw[0] === first.raw[0].toLowerCase(),
          stops = flat[start + clause.text.length],
          rest = more.filter(w => w !== tag.adverb),
          // Nothing after the verb but the adverb, so this can only be a tag.
          bare = !rest.length && (!stops || /[.,]/.test(stops)) && PLAIN_TAGS.has(verb.low),
          said = speech && !(rest.length && THINGS_SAID.has(rest[0].low)),
          wrong = (note, a = m.index) => add('join', a, end(verb), note);
        if (!speech) {
          if (mark === ',') add('action', verb.at, end(verb), verb.low, { word: verb.low });
          continue;
        }
        if (mark === '.' && said && (small || bare)) {
          wrong('This needs a comma in place of the period');
          tell(tag, true);
        } else if (/[,!?\u2026\u2014-]/.test(mark)) {
          if (said && !small && SPEAKERS.has(first.low) && first.low !== 'i' && (mark === ',' || bare))
            wrong('\u201c' + first.raw + '\u201d needs a lowercase letter here');
          // After ? or !, "She called the harbor" can be a sentence of its own.
          tell(tag, said && (small || mark === ',' || bare || !SPEAKERS.has(first.low)));
        } else if (/[\p{L}\p{N}]/u.test(mark) && m[2] !== "'" && said && (small || bare) && startsSpeech(flat, m.index)) {
          wrong('A comma is missing before the closing quote', m.index + mark.length);
          tell(tag, true);
        }
      }
      // Before one: Nora said softly, "Go home."
      for (const m of flat.matchAll(/(^|[.!?\u2026]["\u201d']?\s+)([^.!?,;:"\u201c\u201d\n]+)[,:]\s+["\u201c\u00ab]/gu)) {
        const tag = tagIn(clauseAt(m.index + m[1].length).words);
        if (tag && SPEECH_VERBS.has(tag.verb.low) && !HALF_TAGS.has(tag.verb.low)) tell(tag, true);
      }
      from += line.length + 1;
    }
  }
  return { ...found, tags, plain };
}
// Whether the quote closing at `z` holds speech, which starts with a capital. A quoted word seldom does.
function startsSpeech(line, z) {
  const open = Math.max(line.lastIndexOf('\u201c', z), line.lastIndexOf('\u00ab', z), line.lastIndexOf('"', z));
  return open >= 0 && /^\p{Lu}/u.test(line.slice(open + 1, open + 2));
}
