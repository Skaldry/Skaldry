// Consistency, for the Polish screen: a name or a word that the book spells two ways. Which one is right is the
// writer's call, so the one used less is listed. Reads the scenes and the names in the Codex, and changes nothing.
'use strict';

const withoutAccents = w => w.normalize('NFD').replace(/\p{M}/gu, '');
const withoutOwner = w => w.replace(/'s?$/, '');

// --- Names ---
// The same name but for one letter: added, missing, changed, or two of them swapped.
function oneLetterApart(a, b) {
  if (a.length < b.length) [a, b] = [b, a];
  if (a.length - b.length > 1) return false;
  let i = 0;
  while (i < b.length && a[i] === b[i]) i++;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
const SAME_START = new Set(['ck', 'gj', 'iy', 'sz']);
function likeNames(one, two) {
  if (Math.abs(one.length - two.length) > 1) return false;
  const [a, b] = [withoutAccents(one), withoutAccents(two)].sort((x, y) => x.length - y.length || (x < y ? -1 : 1));
  if (a === b) return true;
  // "Harkers" are the Harker family, and a Russian comes from Russia. Barry and Harry are two people.
  if (b === a + 's' || (b === a + 'n' && a.endsWith('a'))) return false;
  if (/m[ae]n$/.test(a) && a.replace(/men$/, 'man') === b.replace(/men$/, 'man')) return false;
  if (a[0] !== b[0] && !SAME_START.has([a[0], b[0]].sort().join(''))) return false;
  return oneLetterApart(a, b);
}

// --- Words ---
const AMERICAN = new Map(
  `gray/grey color/colour honor/honour favor/favour harbor/harbour neighbor/neighbour labor/labour rumor/rumour
   vapor/vapour odor/odour humor/humour parlor/parlour flavor/flavour savior/saviour savor/savour armor/armour
   behavior/behaviour splendor/splendour endeavor/endeavour clamor/clamour valor/valour vigor/vigour candor/candour
   fervor/fervour ardor/ardour tumor/tumour rancor/rancour demeanor/demeanour misdemeanor/misdemeanour arbor/arbour
   among/amongst amid/amidst while/whilst ok/okay leaped/leapt dreamed/dreamt kneeled/knelt leaned/leant mold/mould
   smolder/smoulder plow/plough pajama/pyjama skeptic/sceptic maneuver/manoeuvre mustache/moustache whiskey/whisky
   donut/doughnut adviser/advisor judgment/judgement acknowledgment/acknowledgement cozy/cosy cozi/cosi
   program/programme defense/defence offense/offence pretense/pretence aging/ageing woolen/woollen jewelry/jewellery
   fulfil/fulfill skillful/skilful willful/wilful enrol/enroll catalog/catalogue dialog/dialogue aluminum/aluminium
   airplane/aeroplane sulfur/sulphur yogurt/yoghurt artifact/artefact omelet/omelette jail/gaol`
    .trim()
    .split(/\s+/)
    .map(pair => pair.split('/').reverse())
);
const BRITISH_STARTS = [...AMERICAN.keys()].sort((a, b) => b.length - a.length);
// Different words once the accent is gone.
const ACCENT_MATTERS = wordSet('resume expose rose pate lame sake');
// What a word is under any of its spellings, so two that come out alike are one word.
function anySpelling(word) {
  const bare = withoutAccents(word),
    w = ACCENT_MATTERS.has(bare) ? word : bare,
    start = BRITISH_STARTS.find(s => w.startsWith(s));
  if (start) return AMERICAN.get(start) + w.slice(start.length);
  return w
    .replace(/^(cent|theat|fib|somb|spect|calib|lust|meag|sab|och|sepulch)re(d|s)?$/, (_, a, end) => a + 'er' + (end === 'd' ? 'ed' : end || ''))
    .replace(/^(?!prise|surprise)(.{3,})is(?=(?:e|ed|es|er|ers|ing|ation|ations)$)/, '$1iz')
    .replace(/lys(?=(?:e|ed|es|er|ing)$)/, 'lyz')
    .replace(/^(?!re|un)(.*[aeiouy][^aeiouy]+[aeiou]l)l(?=(?:ed|ing|er|ers)$)/, '$1')
    .replace(/^((?:to|back|for|after|up|down|in|out|on|home|north|south|east|west)ward)s$/, '$1');
}

// Everything spelled more than one way in these scenes, in three lists: `names`, `words` and `joined` (one word, two
// words or a hyphen). Each item: { all, name, right, codex, places, times, rightTimes }.
function spelledTwoWays(sceneList, ignored = new Set()) {
  const names = namesInUse(),
    seen = new Map(),
    of = low => {
      if (!seen.has(low)) seen.set(low, { low, small: 0, name: 0, uses: [], named: [] });
      return seen.get(low);
    },
    pairs = [],
    // "Any one" and "some times" are not "anyone" and "sometimes".
    couldJoin = w => w.low.length > 2 && !PLAIN_WORDS.has(w.low);
  for (const scene of sceneList) {
    const read = polishText(scene);
    read.words.forEach((w, i) => {
      const low = withoutOwner(w.low),
        word = of(low),
        small = w.raw[0] === w.raw[0].toLowerCase(),
        use = { scene, at: w.at, long: low.length };
      small ? word.small++ : word.named.push(use);
      if (isName(w, read, names)) return word.name++;
      word.uses.push(use);
      const next = read.words[i + 1];
      if (next && next.n === w.n && read.text.slice(w.at + w.raw.length, next.at) === ' ' && couldJoin(w) && couldJoin(next))
        pairs.push([w.low + next.low, w.low + ' ' + next.low, { scene, at: w.at, long: next.at + next.raw.length - w.at }]);
    });
  }
  const shownAs = ({ scene, at, long }) => polishText(scene).shown.slice(at, at + long),
    item = (kind, forms, right) => {
      // Every way but the one used most. With nothing between them, all of them.
      const even = !right && forms.every(f => f.uses.length === forms[0].uses.length),
        best = right || forms.reduce((a, b) => (b.uses.length > a.uses.length ? b : a)),
        others = forms.filter(f => f !== best),
        listed = even ? forms : others,
        order = new Map(sceneList.map((s, i) => [s.id, i])),
        label = f => f.label || shownAs(f.uses[0]),
        all = kind + ' ' + forms.map(f => f.low).sort().join('/');
      return ignored.has(all)
        ? null
        : {
            all,
            name: listed.map(label),
            right: even ? null : label(best),
            codex: !!best.codex,
            times: listed.map(f => f.uses.length),
            rightTimes: best.uses.length,
            places: listed
              .flatMap(f =>
                f.uses.map(u =>
                  polishPlace(u.scene, 'spelled ' + f.low, [[u.at, u.long]], {
                    note:
                      '\u201c' + shownAs(u) + '\u201d here, \u201c' + label(f === best ? others[0] : best) +
                      (best.codex ? '\u201d in the Codex' : '\u201d elsewhere')
                  })
                )
              )
              .sort((a, b) => order.get(a.sid) - order.get(b.sid) || a.from + a.marks[0][0] - b.from - b.marks[0][0])
          };
    },
    sorted = list => list.filter(Boolean).sort((a, b) => a.name[0].localeCompare(b.name[0]));

  // Names: what the Codex has, against every other name in the text; then those against each other.
  const codex = new Map();
  for (const x of [...entries(), ...recordsOf('event')])
    for (const n of namesOf(x))
      for (const m of n.matchAll(POLISH_WORD)) if (/^\p{Lu}/u.test(m[0])) codex.set(withoutOwner(m[0].toLowerCase()), withoutOwner(m[0]));
  const known = [...codex].filter(([low]) => low.length > 3).map(([low, label]) => ({ low, label, codex: true, uses: (seen.get(low) || { named: [] }).named })),
    // A word that is also written small is a word, and not a name.
    others = [...seen.values()]
      .filter(w => w.named.length && !w.small && w.low.length > 3 && !codex.has(w.low) && !names.has(w.low) && !/[\p{N}']/u.test(w.low))
      .map(w => ({ low: w.low, uses: w.named, sure: w.name }))
      .sort((a, b) => b.uses.length - a.uses.length),
    slips = new Map();
  others.forEach((w, i) => {
    // One that only ever starts a sentence may be any word, so it has to be close to a name in the Codex.
    const right =
      known.find(k => likeNames(k.low, w.low)) ||
      // Two names that both come up often are two people.
      others.slice(0, i).find(o => w.sure && o.sure && !slips.has(o) && likeNames(o.low, w.low) && (w.uses.length < 3 || w.uses.length * 3 <= o.uses.length));
    if (right) slips.set(w, right);
  });

  // Words with two spellings.
  const spellings = new Map(),
    plainWords = [...seen.values()].filter(w => w.uses.length && !/\p{N}/u.test(w.low));
  for (const w of plainWords) {
    const key = anySpelling(w.low);
    spellings.has(key) ? spellings.get(key).push(w) : spellings.set(key, [w]);
  }

  // "lamp-light" against "lamplight", and then "lamp light" against either. "Re-sign" and "resign" are two words.
  const one = s => s.replace(/s$/, ''),
    closed = new Map(),
    add = (key, form) => (closed.has(key) ? closed.get(key).push(form) : closed.set(key, [form]));
  for (const w of plainWords) if (!w.low.includes('-') && w.low.length > 4) add(one(w.low), w);
  for (const w of plainWords)
    if (w.low.includes('-') && !/^re-|^(?![etx]-).-|-.$/.test(w.low) && closed.has(one(w.low.replace(/-/g, '')))) add(one(w.low.replace(/-/g, '')), w);
  const apart = new Map();
  for (const [together, low, use] of pairs) {
    if (!closed.has(one(together))) continue;
    if (!apart.has(low)) {
      apart.set(low, { low, uses: [] });
      add(one(together), apart.get(low));
    }
    apart.get(low).uses.push(use);
  }
  // One form for each way of writing it, singular and plural together.
  const joined = [];
  for (const [key, forms] of closed) {
    const ways = new Map();
    for (const f of forms) {
      const way = /[- ]/.exec(f.low) || [''];
      ways.has(way[0]) ? ways.get(way[0]).uses.push(...f.uses) : ways.set(way[0], { low: key + way[0], uses: [...f.uses] });
    }
    if (ways.size > 1) joined.push(item('joined', [...ways.values()]));
  }
  return {
    names: sorted([...slips].map(([w, right]) => item('name', [right, w], right))),
    words: sorted([...spellings.values()].filter(f => f.length > 1).map(f => item('word', f))),
    joined: sorted(joined)
  };
}
