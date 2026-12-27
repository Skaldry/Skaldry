// Undo and redo for the writing editors (#85). The browser forgets its own undo history whenever an editor
// is redrawn, and never learns about links and passages Skaldry puts in. So each scene, entry and comment
// keeps a list of how its text read after every edit, for as long as the project is open. Titles and other
// plain boxes still use the browser's undo.
'use strict';

const MOST_STEPS = 200,
  MOST_CHARACTERS = 8e6,
  PAUSE = 1000;
// By scene, entry or comment id:
//   steps  how the text read, oldest first: { text, cursor: after the edit, from: before it, n: its turn }
//   at     the step on the page now; the ones after it can be redone
//   notes  the wording of every footnote seen, in case undo brings one back
const histories = new Map();
let turn = 0,
  // The step that typing is still adding to.
  openStep = null,
  typedAt = 0,
  // Where the cursor was as an edit began.
  before = null,
  steppingBack = false;

const isWriting = el => !!el && !!el.historyKey;
const textIn = ed => (ed.classList.contains('comment-text') ? commentText(ed) : htmlToMarkdown(ed));
function keepNotes(ed, h) {
  const record = records[ed.dataset.sid];
  if (record && record.footnotes) Object.assign(h.notes, record.footnotes);
}
// Called for every editor as it is drawn. Text that changed while it was off the page, through find and
// replace or a restored version, counts as an edit too.
function trackEdits(ed, key, text) {
  ed.historyKey = key;
  const h = histories.get(key);
  if (!h) histories.set(key, { steps: [{ text, n: 0 }], at: 0, notes: {} });
  else if (h.steps[h.at].text !== text) addStep(h, { text, n: ++turn });
  keepNotes(ed, histories.get(key));
}
function addStep(h, step) {
  h.steps.length = h.at + 1;
  h.steps.push(step);
  let size = h.steps.reduce((n, s) => n + s.text.length, 0);
  while (h.steps.length > 2 && (h.steps.length > MOST_STEPS || size > MOST_CHARACTERS))
    size -= h.steps.shift().text.length;
  h.at = h.steps.length - 1;
}

// --- where the cursor is, in a form that outlives the page ---
const LINE = 'div,p,li,h1,h2,h3,h4,h5,h6';
// The editor's lines. Words typed into an empty box sit in the box itself, which is then its own first line.
function linesIn(ed) {
  const lines = [...ed.querySelectorAll(LINE)].filter(x => !x.querySelector(LINE)),
    first = ed.firstChild;
  return !first || first.nodeType === 3 || !(first.matches(LINE) || first.matches('ul,ol'))
    ? [ed, ...lines]
    : lines;
}
function spotOf(ed, node, offset) {
  if (
    node.nodeType === 1 &&
    node.childNodes[offset] &&
    node.childNodes[offset].nodeType === 1 &&
    node.childNodes[offset].matches(LINE)
  )
    [node, offset] = [node.childNodes[offset], 0];
  const lines = linesIn(ed),
    own = (node.nodeType === 1 ? node : node.parentElement).closest(LINE + ',[contenteditable="true"]'),
    line = lines.includes(own) ? own : lines.filter(l => l !== ed && ed.contains(l)).pop() || ed,
    r = document.createRange();
  r.selectNodeContents(line);
  if (line === own) r.setEnd(node, offset);
  return { line: Math.max(0, lines.indexOf(line)), at: r.toString().length };
}
function cursorIn(ed) {
  const s = getSelection();
  if (!s.rangeCount || !ed.contains(s.anchorNode) || !ed.contains(s.focusNode)) return null;
  const r = s.getRangeAt(0),
    a = spotOf(ed, r.startContainer, r.startOffset);
  return [a, r.collapsed ? a : spotOf(ed, r.endContainer, r.endOffset)];
}
function pointAt(ed, { line, at }) {
  const lines = linesIn(ed),
    el = lines[Math.min(line, lines.length - 1)],
    walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let n,
    last = [el, el.querySelector('br') ? 0 : el.childNodes.length];
  while ((n = walk.nextNode())) {
    // The box itself stands for its first line only.
    if (el === ed && n.parentElement.closest(LINE) && ed.contains(n.parentElement.closest(LINE))) break;
    const locked = n.parentElement.closest('[contenteditable="false"]');
    if (!locked && at <= n.data.length) return [n, at];
    at -= n.data.length;
    if (locked) last = [locked.parentNode, [...locked.parentNode.childNodes].indexOf(locked) + 1];
    else last = [n, n.data.length];
    if (at <= 0) break;
  }
  return last;
}
const sameSpot = (a, b) => !!a && !!b && a.every((x, i) => x.line === b[i].line && x.at === b[i].at);
// For an edit made off the page: the end of the first line that differs.
function firstChange(a, b) {
  const x = a.split('\n'),
    y = b.split('\n');
  let line = 0;
  while (line < x.length - 1 && x[line] === y[line]) line++;
  return [
    { line, at: 1e9 },
    { line, at: 1e9 }
  ];
}

// --- recording ---
// Skaldry's own edits call this first. For typing, the browser announces each edit before making it.
function editStarts(ed, typed = false) {
  if (!isWriting(ed)) return;
  const s = getSelection(),
    n = s.anchorNode,
    written = n && n.nodeType === 3 ? n.data.slice(0, s.anchorOffset) : '';
  before = {
    ed,
    typed,
    cursor: cursorIn(ed),
    newSentence: /[.!?\u2026]["'\u201d\u2019)]*\s+$/.test(written)
  };
}
// Edits of the same kind can share a step. Skaldry's own, and any without a kind, never do.
function kindOfEdit(e, began) {
  const type = e.inputType || '';
  if (began && !began.typed) return '';
  if (e.isComposing || type === 'insertParagraph' || (type === 'insertText' && (e.data || '').length < 3))
    return 'typing';
  if (/Drag|Drop/.test(type)) return 'moving';
  // Deleting selected words is an edit of its own; deleting letter by letter adds up.
  const one = began && began.cursor && sameSpot(began.cursor, [began.cursor[0], began.cursor[0]]);
  return one && /^delete(Content|Word)(Back|For)ward$/.test(type) ? 'deleting' : '';
}
function editMade(ed, e, seen) {
  const h = histories.get(ed.historyKey);
  if (!h || steppingBack) return;
  const record = records[ed.dataset.sid],
    text = seen || (record && ed.classList.contains('prose') ? record.text || '' : textIn(ed)),
    began = before && before.ed === ed ? before : null,
    now = h.steps[h.at],
    kind = kindOfEdit(e, began);
  before = null;
  keepNotes(ed, h);
  if (text === now.text) return;
  const cursor = cursorIn(ed),
    time = Date.now(),
    // Typing goes on as one step until a pause, a new line or sentence, or a move of the cursor.
    goesOn =
      openStep === now &&
      kind &&
      now.kind === kind &&
      now.n === turn &&
      (kind === 'moving' ||
        (time - typedAt < PAUSE &&
          e.inputType !== 'insertParagraph' &&
          (e.isComposing ||
            (began && !(began.newSentence && now.keys > 1) && sameSpot(began.cursor, now.cursor)))));
  typedAt = time;
  if (goesOn) {
    now.text = text;
    now.cursor = cursor;
    now.keys++;
    return;
  }
  openStep = { text, cursor, from: began && began.cursor, kind, n: ++turn, keys: 1 };
  addStep(h, openStep);
  // On a chapter page the scenes are undone together, so a new edit ends redo for all of them.
  for (const other of boxesWith(ed)) {
    const x = histories.get(other.historyKey);
    if (x && x !== h) x.steps.length = x.at + 1;
  }
}
document.addEventListener('input', e => isWriting(e.target) && editMade(e.target, e));

// --- undo and redo ---
const boxesWith = ed => {
  const sheet = ed.closest('.chapter-sheet');
  return sheet ? [...sheet.querySelectorAll('.prose')].filter(isWriting) : [ed];
};
// The box being written in, or after a redraw, the one that took its place.
function boxInUse() {
  const focused = document.activeElement && document.activeElement.closest('[contenteditable="true"]');
  if (isWriting(focused)) return focused;
  if (document.querySelector('.scrim') || !isWriting(lastEditor)) return null;
  return lastEditor.isConnected
    ? lastEditor
    : [...document.querySelectorAll('[contenteditable="true"]')].find(
        x => x.historyKey === lastEditor.historyKey
      );
}
const inPlainBox = () =>
  !!document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
function undoRedo(way, ed = inPlainBox() ? null : boxInUse()) {
  if (inPlainBox() && !ed) return document.execCommand(way);
  if (!isWriting(document.activeElement) && (stepLayout(way) || stepIdeas(way))) return true;
  if (!ed) return false;
  // The latest edit among the boxes, or for redo, the one undone last.
  let pick = null;
  for (const box of boxesWith(ed)) {
    const h = histories.get(box.historyKey),
      step = h && (way === 'undo' ? h.at > 0 && h.steps[h.at] : h.steps[h.at + 1]);
    if (step && (!pick || (way === 'undo' ? step.n > pick.step.n : step.n < pick.step.n)))
      pick = { box, h, step };
  }
  if (!pick) return false;
  const { box, h, step } = pick,
    left = h.steps[h.at];
  h.at += way === 'undo' ? -1 : 1;
  openStep = null;
  const now = h.steps[h.at];
  showText(box, now.text, (way === 'undo' ? step.from : step.cursor) || firstChange(now.text, left.text));
  // What was just read back is what the next edit starts from.
  now.text = textIn(box);
  return true;
}
function showText(ed, text, cursor) {
  const comment = ed.classList.contains('comment-text'),
    record = comment ? null : records[ed.dataset.sid],
    { notes } = histories.get(ed.historyKey),
    lost = record
      ? footnoteIds(text).filter(id => notes[id] != null && (record.footnotes || {})[id] == null)
      : [];
  if (lost.length)
    setField(record.id, 'footnotes', {
      ...(record.footnotes || {}),
      ...Object.fromEntries(lost.map(id => [id, notes[id]]))
    });
  if (comment) ed.innerHTML = commentLines(text);
  else replaceLines(ed, markdownToHtml(text));
  if (document.activeElement !== ed) ed.focus({ preventScroll: true });
  const [a, z] = cursor.map(spot => pointAt(ed, spot)),
    line = a[0].nodeType === 1 ? a[0] : a[0].parentElement;
  selectRange(...a, ...z);
  if (line !== ed && line.scrollIntoView) line.scrollIntoView({ block: 'nearest' });
  steppingBack = true;
  try {
    ed.dispatchEvent(new Event('input', { bubbles: true }));
  } finally {
    steppingBack = false;
  }
  repaintHighlights();
}
// A renamed entry keeps its new name in links that undo brings back.
function renameInHistory(rename) {
  for (const h of histories.values()) for (const s of h.steps) s.text = rename(s.text);
}

addEventListener(
  'beforeinput',
  e => {
    const ed = e.target.closest && e.target.closest('[contenteditable="true"]');
    if (!isWriting(ed)) return;
    if (!/^history(Undo|Redo)$/.test(e.inputType)) return editStarts(ed, true);
    e.preventDefault();
    undoRedo(e.inputType === 'historyUndo' ? 'undo' : 'redo', ed);
  },
  true
);
document.addEventListener('keydown', e => {
  if (!modKey(e) || e.altKey || e.defaultPrevented) return;
  const k = e.key.toLowerCase(),
    way = k === 'z' ? (e.shiftKey ? 'redo' : 'undo') : k === 'y' && !e.shiftKey ? 'redo' : '';
  if (!way) return;
  // The Linux app has no undo keys of its own, so this covers titles and other plain boxes as well.
  e.preventDefault();
  undoRedo(way);
});
