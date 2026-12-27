// Read aloud: the computer reads the scene to you, with its place marked in the text, and goes on into the next
// scene until you stop it. It speaks with the voices installed on the computer. Voices that work over the internet
// are left out, because they would send the text away.
'use strict';

// Not every web view on Linux can speak.
const speech = (window.SpeechSynthesisUtterance && window.speechSynthesis) || null,
  READ_SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
// { sid, from, to, sentences, i, playing, cursor }. from and to are set when only selected text is read, counted in
// characters from the start of the scene.
let reading = null;

// --- Voices ---
const readVoices = () => (speech ? speech.getVoices() : []).filter(v => v.localService && v.name && v.lang);
// The list can arrive a moment after it is first asked for.
const voicesReady = () =>
  new Promise(done => {
    if (!speech || readVoices().length) return done();
    const late = setTimeout(done, 3000);
    speech.addEventListener &&
      speech.addEventListener('voiceschanged', () => (clearTimeout(late), done()), { once: true });
  });
const languageOf = tag => tag.toLowerCase().split(/[-_]/)[0];
function readVoice() {
  const list = readVoices(),
    { name, lang } = prefs.rav || {},
    mine = languageOf(navigator.language || 'en');
  return (
    list.find(v => v.name === name && v.lang === lang) ||
    list.find(v => v.default && languageOf(v.lang) === mine) ||
    list.find(v => languageOf(v.lang) === mine) ||
    list.find(v => v.default) ||
    list[0]
  );
}
const voiceKey = v => v.name + '|' + v.lang;
// Your own language first. "Microsoft David - English (United States)" already names its language; "Samantha" doesn't.
function voiceChoices() {
  const mine = languageOf(navigator.language || 'en'),
    seen = new Set();
  return readVoices()
    .filter(v => !seen.has(voiceKey(v)) && seen.add(voiceKey(v)))
    .sort((a, b) => (languageOf(b.lang) === mine) - (languageOf(a.lang) === mine) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name))
    .map(v => [voiceKey(v), v.name.replace(/^Microsoft /, '') + (/ - /.test(v.name) ? '' : ' (' + v.lang.replace('_', '-') + ')')]);
}
const readSpeed = () => (READ_SPEEDS.includes(prefs.rar) ? prefs.rar : 1);
function noVoice() {
  if (!speech) return 'Read aloud isn\u2019t available on this system';
  if (isMac()) return 'No voice found. Add one in System Settings, under Accessibility.';
  return /Win/i.test(navigator.platform || '')
    ? 'No voice found. Add one in Windows Settings, under Time & language > Speech.'
    : 'No voice found. Install one for your system, such as espeak-ng.';
}

// --- What to read ---
const readerSpots = ed => editorLines(ed).flatMap(l => l.spots);
function readingSentences(ed, from = 0, to = Infinity) {
  const out = [];
  let at = 0;
  for (const line of editorLines(ed)) {
    for (const [a, z] of sentenceSpots(line.text)) {
      const start = Math.max(a, from - at),
        end = Math.min(z, to - at),
        text = line.text.slice(start, end);
      // Nothing to say for a scene break.
      if (start < end && /[\p{L}\p{N}]/u.test(text)) out.push({ text, at: at + start, spots: line.spots.slice(start, end) });
    }
    at += line.text.length;
  }
  return out;
}
// The cursor or the selection in a scene, as characters from its start.
function readerCursor() {
  const s = getSelection(),
    at = s.rangeCount && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement),
    ed = at && at.closest('.prose[data-sid]');
  if (!ed || !sceneEditors().includes(ed) || !ed.contains(s.focusNode)) return null;
  const range = s.getRangeAt(0),
    spots = readerSpots(ed),
    // How many characters come before its start (0) or its end (1).
    before = side => {
      let low = 0,
        high = spots.length;
      while (low < high) {
        const mid = (low + high) >> 1;
        range.comparePoint(spots[mid][0], spots[mid][1] + side) < side ? (low = mid + 1) : (high = mid);
      }
      return low;
    };
  const from = before(0),
    to = range.collapsed ? from : before(1);
  return { ed, sid: ed.dataset.sid, from, to };
}
const sameCursor = (a, b) => (a && b ? a.sid === b.sid && a.from === b.from && a.to === b.to : !a && !b);

// --- Reading ---
async function readAloud() {
  if (reading) return reading.playing ? pauseReading() : playReading();
  if (view !== 'Write' || !sceneEditors().length) return toast('Open a scene to read it aloud');
  await voicesReady();
  if (!readVoices().length) return toast(noVoice());
  if (reading || view !== 'Write') return;
  startReading(readerCursor());
}
// From the right-click menu: the selected text, whatever is being read already.
function readSelection() {
  stopReading();
  readAloud();
}
// From the cursor, or only the selected text.
function startReading(cursor) {
  const ed = (cursor && cursor.ed) || sceneEditors()[0];
  if (!ed) return;
  const only = cursor && cursor.to > cursor.from ? [cursor.from, cursor.to] : [],
    sentences = readingSentences(ed, ...only),
    here = cursor && !only.length ? sentences.findIndex(s => s.at + s.text.length > cursor.from) : 0;
  reading = {
    sid: ed.dataset.sid,
    from: only[0],
    to: only[1],
    sentences,
    // With the cursor after the last word, where writing leaves it, the scene is read from the top.
    i: Math.max(0, here),
    playing: true,
    cursor
  };
  drawReadBar();
  sayNext();
}
function playReading() {
  const cursor = readerCursor();
  // You have clicked somewhere else since, or typed: go on from there.
  if (cursor && !sameCursor(cursor, reading.cursor)) return startReading(cursor);
  if (!reading.sentences[reading.i]) reading.i = 0;
  reading.playing = true;
  drawReadBar();
  sayNext();
}
function pauseReading() {
  if (!reading) return;
  reading.playing = false;
  hush();
  drawReadBar();
}
function stopReading() {
  if (!reading) return;
  reading = null;
  hush();
  setHL('reading');
  setHL('reading-word');
  drawWriteBar('read-bar');
}
let saying = null,
  sayTimer = null;
function hush() {
  saying = null;
  clearTimeout(sayTimer);
  if (speech) speech.cancel();
}
function stepReading(step) {
  const to = reading.i + step;
  if (to >= reading.sentences.length) return sceneRead();
  reading.i = Math.max(0, to);
  markReading();
  if (!reading.playing) return;
  hush();
  // Some systems lose a sentence that follows too soon after one is cut off.
  sayTimer = setTimeout(sayNext, 80);
}
function sayNext() {
  if (!reading || !reading.playing) return;
  const sentence = reading.sentences[reading.i];
  if (!sentence) return sceneRead();
  const u = (saying = new SpeechSynthesisUtterance(sentence.text)),
    voice = readVoice();
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  u.rate = readSpeed();
  u.onboundary = e => {
    if (saying !== u || e.name !== 'word') return;
    const word = /^[\p{L}\p{N}][\p{L}\p{N}'\u2019-]*/u.exec(sentence.text.slice(e.charIndex));
    if (word) setHL('reading-word', [rangeOver(sentence.spots.slice(e.charIndex, e.charIndex + word[0].length))]);
  };
  u.onend = () => {
    if (saying !== u) return;
    reading.i++;
    sayNext();
  };
  u.onerror = e => {
    if (saying !== u || e.error === 'canceled' || e.error === 'interrupted') return;
    pauseReading();
    toast('This voice could not read the text. Try another one.');
  };
  markReading();
  speech.speak(u);
}
// The end of the scene, or of the selected text. The next scene follows by itself.
function sceneRead() {
  const list = bookScenes(),
    at = list.findIndex(s => s.id === reading.sid),
    next = reading.to == null && at >= 0 && list.slice(at + 1).find(s => /[\p{L}\p{N}]/u.test(s.text || ''));
  if (!next) {
    const whole = reading.to == null;
    reading.i = whole ? reading.sentences.length : 0;
    pauseReading();
    if (whole && at >= 0) toast('That was the last scene');
    return;
  }
  const { playing } = reading;
  hush();
  reading = { sid: next.id, sentences: [], i: 0, playing, cursor: null };
  if (editorFor(next.id)) drawReadBar();
  else openRecord(next.id);
  reading.cursor = readerCursor();
  if (playing) sayTimer = setTimeout(sayNext, 600);
}
function markReading() {
  const now = reading.sentences[reading.i];
  setHL('reading-word');
  if (!now || !now.spots[0][0].isConnected) return setHL('reading');
  const range = rangeOver(now.spots);
  setHL('reading', [range]);
  bringIntoView(range);
}

// --- The bar ---
const READ_ICONS = {
  play: '<path d="M7 4.5v11l9-5.5z"/>',
  pause: '<path d="M7.5 5v10M12.5 5v10"/>',
  before: '<path d="M14.5 5v10L8 10zM5.5 5v10"/>',
  after: '<path d="M5.5 5v10l6.5-5zM14.5 5v10"/>'
};
const readButton = (icon, label, fn) => {
  const b = iconText('', label, fn);
  b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true">' + READ_ICONS[icon] + '</svg>';
  return b;
};
// Runs after every redraw of the page as well, since that replaces the text the marks were in.
function drawReadBar() {
  if (!reading) return;
  const ed = view === 'Write' && editorFor(reading.sid);
  if (!ed) return stopReading();
  const was = reading.sentences[reading.i];
  reading.sentences = readingSentences(ed, reading.from, reading.to);
  // The text changed under it, through undo or another window: wait there.
  if (was && was.text !== (reading.sentences[reading.i] || {}).text) {
    reading.playing = false;
    hush();
    reading.i = Math.max(0, reading.sentences.findIndex(s => s.at + s.text.length > was.at));
  }
  const pick = (label, value, options, choose) => {
      const s = selectField('', value, options, v => {
        choose(v);
        // The new voice or speed starts the sentence again.
        if (!reading || !reading.playing) return;
        hush();
        sayTimer = setTimeout(sayNext, 80);
      });
      s.setAttribute('aria-label', label);
      s.title = label;
      return s;
    },
    voice = readVoice();
  drawWriteBar(
    'read-bar',
    h('span', { className: 'write-bar-name' }, 'Read aloud'),
    readButton('before', 'Previous sentence', () => stepReading(-1)),
    readButton(reading.playing ? 'pause' : 'play', reading.playing ? 'Pause' : 'Play', readAloud),
    readButton('after', 'Next sentence', () => stepReading(1)),
    pick('Speed', String(readSpeed()), READ_SPEEDS.map(n => [String(n), n + '\u00d7']), v => setPref('rar', +v)),
    pick('Voice', voice ? voiceKey(voice) : '', voiceChoices(), v => {
      const to = readVoices().find(x => voiceKey(x) === v);
      if (to) setPref('rav', { name: to.name, lang: to.lang });
    }),
    iconText('\u00d7', 'Stop reading', stopReading)
  );
  markReading();
}
// Typing takes over from the voice.
document.addEventListener(
  'input',
  e => {
    if (reading && reading.playing && e.target.closest && e.target.closest('.prose[data-sid]')) pauseReading();
  },
  true
);
document.addEventListener(
  'keydown',
  e => {
    if (appKey(e, 'l') && ready) {
      e.preventDefault();
      if (!e.repeat) readAloud();
    }
  },
  true
);
addEventListener('pagehide', hush);
