// Tab in the writing editors. It sets a paragraph in, or moves the words after the cursor along, with a tab
// character in the text itself. Shift+Tab takes the indent off again. Titles, comments and other short boxes
// still use Tab to go to the next one, and F6 leaves an editor the way Tab does elsewhere.
'use strict';

// Spaces in front of a paragraph, often from pasted text, come off in one go.
const LEADING_INDENT = /^(\t|[ \u00a0]{2,})/;
const CAN_TAKE_CURSOR =
  'a[href],button,input,select,textarea,summary,[tabindex],[contenteditable="true"]';

// The paragraphs a range touches. Pictures have a line to themselves and stay where they are.
const linesAcross = (ed, range) =>
  linesIn(ed).filter(l => !l.closest('.img') && (l === ed ? opensOutside(ed, range) : range.intersectsNode(l)));
// Words typed into an empty page sit in the page itself until they get a paragraph.
const opensOutside = (ed, range) => ed.contains(range.startContainer) && !lineAt(ed, range.startContainer);

function addIndent(line) {
  const first = line.firstChild;
  if (first && first.nodeType === 3) first.insertData(0, '\t');
  else line.prepend('\t');
}
function removeIndent(line) {
  const n = document.createTreeWalker(line, NodeFilter.SHOW_TEXT).nextNode();
  if (!n || n.parentElement.closest('[contenteditable="false"]')) return false;
  const indent = n.data.match(LEADING_INDENT);
  if (!indent) return false;
  n.deleteData(0, indent[0].length);
  // An empty paragraph needs a line break to keep its height.
  if (!line.textContent && !line.querySelector('br')) line.append(document.createElement('br'));
  return true;
}
function tabAtCursor(range) {
  const { startContainer: node, startOffset: at } = range;
  if (node.nodeType === 3) {
    node.insertData(at, '\t');
    return selectRange(node, at + 1);
  }
  const tab = document.createTextNode('\t');
  range.insertNode(tab);
  selectRange(tab, 1);
}
// The line with the drop cap stays at the margin, so a tab in front of the letter would never show.
const beforeDropCap = (line, range) =>
  !!line && line.hasAttribute('data-cap') && opensLine(line, range.startContainer, range.startOffset);

function pressTab(ed, back) {
  const s = getSelection();
  if (!s.rangeCount || !ed.contains(s.anchorNode) || !ed.contains(s.focusNode)) return;
  const range = intoLines(ed, s.getRangeAt(0)),
    lines = linesAcross(ed, range);
  if (back) {
    if (!lines.some(l => LEADING_INDENT.test(l.textContent))) return;
    editStarts(ed);
    lines.forEach(removeIndent);
  } else if (range.collapsed) {
    if (beforeDropCap(lines[0], range)) return dropCapStays();
    editStarts(ed);
    tabAtCursor(range);
  } else {
    // Selected words are never replaced. Every paragraph they are in moves instead, apart from blank ones.
    const moving = lines.filter(l => l.textContent.trim() && !l.hasAttribute('data-cap'));
    if (!moving.length) return lines.some(l => l.hasAttribute('data-cap')) ? dropCapStays() : undefined;
    editStarts(ed);
    moving.forEach(addIndent);
  }
  ed.dispatchEvent(new Event('input', { bubbles: true }));
  repaintHighlights();
}
const dropCapStays = () =>
  toast('The paragraph with the drop cap stays at the margin. To indent it, turn off View > Drop caps.');

// What Tab would reach from here if the editor didn't use it.
function leaveEditor(ed, back) {
  const stops = [...document.querySelectorAll(CAN_TAKE_CURSOR)].filter(
      x => x === ed || (!ed.contains(x) && !x.disabled && x.tabIndex >= 0 && x.getClientRects().length)
    ),
    next = stops[stops.indexOf(ed) + (back ? -1 : 1)];
  if (next) next.focus();
}

document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
  // The Linux app has another name for Tab while Shift is down, so this goes by the key itself.
  if (e.code !== 'Tab' && e.key !== 'Tab' && e.key !== 'F6') return;
  const ed = e.target.closest && e.target.closest('.prose[contenteditable="true"]');
  if (!ed) return;
  e.preventDefault();
  if (e.key === 'F6') leaveEditor(ed, e.shiftKey);
  else pressTab(ed, e.shiftKey);
});
