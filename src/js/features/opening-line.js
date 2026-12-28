// The opening line of each chapter in bold or small caps, in the book and on the page you write on: the first line, or the first
// sentence where that is shorter. It is one choice for the project, build.openingLine, and only a look: the text of the
// scene is never changed.
'use strict';

const boldOpenings = () => exportOptions().openingLine === 'bold';
const capsOpenings = () => exportOptions().openingLine === 'caps';
function setOpeningLine(look) {
  setExportOption('openingLine', look);
  render();
}

// Who says a line, straight after it, belongs to its sentence even where it starts with a capital.
const SAID =
  /^(?:I|\p{Lu}[\p{L}'\u2019-]*(?: \p{Lu}[\p{L}'\u2019-]*)?) (?:said|say|says|asked|ask|asks|called|cried|yelled|shouted|screamed|whispered|muttered|murmured|replied|answered|snapped|added)\b/u;
// Where the first sentence of a paragraph ends. Its footnotes are given as closing quotation marks, which can
// follow a full stop.
function firstSentenceEnd(text) {
  const spots = sentenceSpots(text);
  let i = 0;
  while (spots[i + 1] && /["'\u201d\u2019]$/.test(text.slice(0, spots[i][1])) && SAID.test(text.slice(spots[i + 1][0]))) i++;
  return spots[i][1];
}
const asClosingQuotes = text => '\u201d'.repeat(text.length);

const sentenceEndOf = runs =>
  firstSentenceEnd(
    runs
      .map(r => r.t)
      .join('')
      .replace(FOOTNOTE_PLACEHOLDER, asClosingQuotes)
  );
// A paragraph as runs of formatted text, up to a place in it and past it. In Page view and an EPUB that is the end of
// the sentence, and the style sheet finds the end of the line.
function openingRuns(text, end) {
  const runs = parseInline(text),
    out = [];
  let left = end == null ? sentenceEndOf(runs) : end;
  for (const r of runs) {
    if (left > 0) out.push({ ...r, t: r.t.slice(0, left), opening: true });
    if (r.t.length > left) out.push({ ...r, t: r.t.slice(Math.max(0, left)), past: true });
    left -= r.t.length;
  }
  return out;
}
// Word can't style a first line, so where it ends is measured in the book's font.
function wordOpeningEnd(text, capped) {
  const o = exportOptions(),
    runs = parseInline(text),
    whole = runs.map(r => r.t).join(''),
    sentence = sentenceEndOf(runs),
    size = o.bookSize || 11.5,
    caps = capsOpenings(),
    pen = document.createElement('canvas').getContext('2d'),
    wide = (t, points, italic) => {
      if (!pen) return t.length * points * (caps ? 0.6 : 0.5);
      // Small caps in Word are capitals at four fifths of the size.
      const small = caps && t.split(/(\p{Ll}+)/u);
      if (small && small.length > 1)
        return small.reduce((n, x, i) => n + (x ? wide(x.toUpperCase(), i % 2 ? points * 0.8 : points, italic) : 0), 0);
      pen.font = (italic ? 'italic ' : '') + (caps ? '' : 'bold ') + points * 10 + 'px "' + (o.bookFont || 'Georgia') + '", serif';
      // Word leaves out kerning and joined letters unless asked for them.
      pen.textRendering = 'optimizeSpeed';
      return pen.measureText(t).width / 10;
    };
  // Programs draw small caps a little differently, so a line that is nearly full is taken to be full.
  let room = (bookTextSize().w / 20) * (caps ? 0.985 : 1),
    at = 0,
    start = 0;
  if (capped) {
    const { cap } = splitDropCap(text);
    start = whole.match(FIRST_LETTER)[0].length;
    room -= wide(cap.t, wordDropCap(cap.t).points, cap.i);
  }
  const upTo = end => {
    let from = 0,
      width = 0;
    for (const r of runs) {
      const t = r.t.slice(Math.max(0, start - from), Math.max(0, end - from));
      // A tab goes on to the next of Word's stops, which are half an inch apart.
      t.replace(FOOTNOTE_PLACEHOLDER, '')
        .split('\t')
        .forEach((part, i) => {
          if (i) width = (Math.floor(width / 36) + 1) * 36;
          if (part) width += wide(part, size, r.i);
        });
      from += r.t.length;
    }
    return width;
  };
  // A line can end at a space, or after a hyphen or a dash.
  for (const stop of whole.matchAll(/(?<=\S)(?=\s)|(?<=[-\u2013\u2014])(?=\S)|$/g)) {
    if (stop.index <= start) continue;
    if (at && upTo(stop.index) > room) break;
    at = stop.index;
    if (at >= sentence) return sentence;
  }
  return at;
}

// --- on the page you write on ---
// The scene whose text opens its chapter: the first with an ordinary paragraph in it.
function openingScene(chapter) {
  const scene = recordsOf('scene').find(
    s =>
      s.parent === chapter &&
      (s.text || '').split('\n').some(line => {
        const [style, words, al] = lineParts(line);
        return opensText(style, words, al);
      })
  );
  return scene && scene.id;
}
function openingLineRange(ed) {
  const opening = findOpening(ed);
  if (!opening) return null;
  const walk = document.createTreeWalker(opening.line, NodeFilter.SHOW_TEXT),
    spots = [];
  let text = '',
    n;
  while ((n = walk.nextNode())) {
    for (let i = 0; i < n.data.length; i++) spots.push([n, i]);
    text += n.parentElement.closest('.footnote-ref') ? asClosingQuotes(n.data) : n.data;
  }
  const range = rangeOver(spots.slice(0, firstSentenceEnd(text)));
  // The large first letter is bold already.
  if (opening.line.dataset.cap) range.setStart(opening.range.endContainer, opening.range.endOffset);
  return endWithLine(range, spots);
}
// Cuts a range off at the end of the line it starts on.
function endWithLine(range, spots) {
  if (!range.getClientRects) return range;
  const letter = document.createRange();
  let line = null;
  for (const [node, i] of spots) {
    if (range.comparePoint(node, i) < 0) continue;
    if (range.comparePoint(node, i) > 0) break;
    letter.setStart(node, i);
    letter.setEnd(node, i + 1);
    // The first letter of a line also has a place of no width at the end of the line before.
    const at = [...letter.getClientRects()].pop();
    if (!at) continue;
    if (line && at.top > line.bottom - 1) {
      range.setEnd(node, i);
      break;
    }
    line = line || at;
  }
  return range;
}
// A highlight can put a shadow on letters, which thickens them without moving any. Only the browser engine on Windows
// draws it, though. The one behind the Mac and Linux apps gets a thicker copy of the words, laid over the real ones.
const shadowsInHighlights = () => HIGHLIGHTS_SUPPORTED && !/Apple/.test(navigator.vendor);
function coverWithCopy(range, sheet, caps) {
  const box = sheet.getBoundingClientRect(),
    zoom = box.width / sheet.offsetWidth || 1,
    copy = h('div', { className: 'line-copy ' + (caps ? 'caps' : 'bold'), 'aria-hidden': 'true' }),
    walk = document.createTreeWalker(range.commonAncestorContainer, NodeFilter.SHOW_TEXT),
    piece = document.createRange();
  // With all of the line in one piece of text, the walker is already there.
  for (let n = walk.root.nodeType === 3 ? walk.root : walk.nextNode(); n; n = walk.nextNode()) {
    if (!range.intersectsNode(n)) continue;
    const from = n === range.startContainer ? range.startOffset : 0,
      to = n === range.endContainer ? range.endOffset : n.data.length,
      look = getComputedStyle(n.parentElement);
    // The words on each side of a tab are placed on their own. In small caps every word is, since they are as wide as
    // the ones under them only after they are squeezed a little.
    for (const part of n.data.slice(from, to).matchAll(caps ? /\S+/g : /[^\t]+/g)) {
      piece.setStart(n, from + part.index);
      piece.setEnd(n, from + part.index + part[0].length);
      const at = [...piece.getClientRects()].find(r => r.width);
      if (!at) continue;
      const words = h('span', {}, part[0].trimEnd());
      Object.assign(words.style, {
        font: look.font,
        ...(caps ? { fontVariantCaps: 'small-caps' } : {}),
        letterSpacing: look.letterSpacing,
        color: look.color,
        lineHeight: at.height / zoom + 'px',
        left: (at.left - box.left) / zoom - sheet.clientLeft + 'px',
        top: (at.top - box.top) / zoom - sheet.clientTop + 'px'
      });
      if (caps) words.dataset.wide = at.width / zoom;
      copy.append(words);
    }
  }
  sheet.append(copy);
  if (!caps) return;
  const own = [...copy.children].map(x => x.getBoundingClientRect().width / zoom);
  own.forEach((w, i) => w && (copy.children[i].style.transform = 'scaleX(' + copy.children[i].dataset.wide / w + ')'));
}
function drawOpeningLine() {
  if (HIGHLIGHTS_SUPPORTED) ['opening-line', 'opening-caps'].forEach(name => CSS.highlights.delete(name));
  document.querySelectorAll('.line-copy').forEach(x => x.remove());
  // Without highlights, the words under small caps couldn't be hidden.
  const caps = ready && capsOpenings() && HIGHLIGHTS_SUPPORTED,
    on = ready && (boldOpenings() || caps);
  let sheet = null;
  if (on)
    for (const ed of document.querySelectorAll(':is(.scene-sheet, .chapter-sheet) .prose[contenteditable]')) {
      const scene = records[ed.dataset.sid],
        chapter = scene && records[scene.parent];
      if (!chapter || chapter.type !== 'chapter' || openingScene(chapter.id) !== scene.id) continue;
      const range = openingLineRange(ed);
      if (!range) continue;
      if (caps) {
        CSS.highlights.set('opening-caps', new Highlight(range));
        coverWithCopy(range, ed.closest('.writing-sheet'), true);
      } else if (shadowsInHighlights()) CSS.highlights.set('opening-line', new Highlight(range));
      else if (range.getClientRects) coverWithCopy(range, ed.closest('.writing-sheet'));
      sheet = ed.closest('.writing-sheet');
    }
  watchSheet(sheet);
}
// The line ends somewhere else when the page changes width, and moves when the title above it grows.
const sheetSize = typeof ResizeObserver === 'function' && new ResizeObserver(() => drawOpeningLine());
let sheetWatched = null;
function watchSheet(sheet) {
  if (!sheetSize || sheet === sheetWatched) return;
  sheetSize.disconnect();
  if (sheet) sheetSize.observe(sheet);
  sheetWatched = sheet;
}
document.addEventListener('input', () => drawOpeningLine());
document.addEventListener('compositionend', () => drawOpeningLine());
if (document.fonts && document.fonts.addEventListener)
  document.fonts.addEventListener('loadingdone', () => drawOpeningLine());
