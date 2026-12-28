// The large first letter of a scene (#76). CSS has ::first-letter for this, but in the Mac and Linux apps it
// makes the browser lose count of the letters, and typing then overwrites some. So the large letter is drawn
// beside the text, and the real one stays in its place in the line, see-through.
'use strict';

const DROP_CAP_EDITORS =
  '.scene-sheet .prose[contenteditable], .chapter-sheet > .page-head + .sdiv + .prose[contenteditable]';
// The opening letter, with any quotation mark, bracket or dash in front of it. Pasted text can start with
// spaces or characters that don't show at all.
const FIRST_LETTER = /^[\s\p{Cf}]*([\p{Ps}\p{Pi}\p{Pf}\p{Po}\p{Pd}"']*[\p{L}\p{N}]\p{M}*)/u;
const dropCapsOn = () => prefs.cap !== false;

// Browsers leave the first line typed into an empty page outside any paragraph, and only put the later ones
// in one. This gives it its own.
function wrapFirstLine(ed) {
  const line = [];
  for (let n = ed.firstChild; n && !(n.nodeType === 1 && n.matches(LINE + ',ul,ol,.img')); n = n.nextSibling)
    line.push(n);
  if (!line.some(n => n.textContent)) return;
  const s = getSelection(),
    held = s.rangeCount && [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset],
    div = document.createElement('div');
  line[0].before(div);
  div.append(...line);
  if (!held || !ed.contains(held[0]) || !ed.contains(held[2])) return;
  // A cursor counted in the page's own pieces moves along with them.
  const moved = (node, at) =>
    node !== ed ? [node, at] : at <= line.length ? [div, at] : [ed, at - line.length + 1];
  s.setBaseAndExtent(...moved(held[0], held[1]), ...moved(held[2], held[3]));
}
// Finds the first ordinary paragraph that starts with a letter. Blank lines, headings, lists, centered lines
// and lines such as *** are passed over.
function findOpening(ed) {
  for (const line of ed.children) {
    if (!/^(DIV|P)$/.test(line.tagName) || line.querySelector(LINE)) continue;
    if (/^(center|right)$/i.test(line.style.textAlign || line.align)) continue;
    const opening = openingLetter(line);
    if (opening) return opening;
  }
  return null;
}
function openingLetter(line) {
  const letter = line.textContent.match(FIRST_LETTER);
  if (!letter) return null;
  const range = document.createRange(),
    walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  let left = letter[0].length,
    n = walk.nextNode();
  range.setStart(n, 0);
  for (; n; n = walk.nextNode()) {
    if (n.parentElement.closest('.footnote-ref')) return null;
    if (left <= n.data.length) break;
    left -= n.data.length;
  }
  range.setEnd(n, left);
  return { line, letter: letter[1], range };
}
let capNow = null;
// Draws the large letter, or moves it when the text above or in front of it changes.
function drawDropCap(ed = document.querySelector(DROP_CAP_EDITORS)) {
  if (!HIGHLIGHTS_SUPPORTED) return;
  const cap = ed && dropCapsOn() && findOpening(ed);
  if (ed)
    for (const x of ed.querySelectorAll('[data-cap]'))
      if (!cap || x !== cap.line) x.removeAttribute('data-cap');
  if (!cap) {
    capNow = null;
    CSS.highlights.delete('drop-cap');
    return;
  }
  const { line, letter, range } = cap,
    node = range.endContainer;
  if (line.dataset.cap !== letter) line.dataset.cap = letter;
  const hidden = new Highlight(range);
  hidden.priority = 9;
  CSS.highlights.set('drop-cap', hidden);
  // A tab in front of the letter takes no room. One further along the line does.
  ed.style.setProperty('--cap-tab', range.toString().includes('\t') ? '0' : '2.5em');
  // The see-through letter is tucked under the large one, so the rest of the word starts right beside it.
  const look = getComputedStyle(node.parentElement).font;
  if (capNow && capNow.node === node && capNow.letter === letter && capNow.look === look) return;
  capNow = { node, letter, look };
  ed.style.setProperty(
    '--cap-tuck',
    -range.getBoundingClientRect().width / parseFloat(getComputedStyle(line).fontSize) + 'em'
  );
}
function freshenOpening(ed) {
  if (!ed.matches(DROP_CAP_EDITORS)) return;
  wrapFirstLine(ed);
  drawDropCap(ed);
}
// Letters still being put together, as with accents or Japanese, are left alone until they are done.
document.addEventListener('input', e => {
  if (!e.isComposing && e.target.matches) freshenOpening(e.target);
});
document.addEventListener('compositionend', e => {
  if (e.target.matches) freshenOpening(e.target);
});
if (document.fonts && document.fonts.addEventListener)
  document.fonts.addEventListener('loadingdone', () => {
    capNow = null;
    drawDropCap();
  });
