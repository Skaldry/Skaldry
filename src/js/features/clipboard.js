// Cut, copy and paste between editors. A passage moved inside Skaldry keeps its bold and italics,
// alignment, headings, lists, @ links, pictures and footnotes (#84). Text from other programs comes in
// plain, and so does anything pasted with Ctrl+Shift+V.
'use strict';

// Skaldry's own copy travels beside the plain text other programs read:
//   { text: the passage in the stored format, notes: { footnote id: wording }, project: where it came from }
const PASSAGE_TYPE = 'application/x-skaldry';
// The last passage copied in this window. The Paste in Skaldry's menus can only read plain text from the
// clipboard, so it looks here for the rest.
let lastCopied = null;

const markdownOf = fragment => {
  const box = document.createElement('div');
  box.append(fragment);
  return htmlToMarkdown(box);
};
// The selection in the stored format, with the bold or list around it when it starts and ends inside one.
function passageMarkdown(ed, range) {
  let part = range.cloneContents(),
    n = range.commonAncestorContainer;
  if (n.nodeType === 3) n = n.parentElement;
  for (; n !== ed && !/^(DIV|P|LI|H[1-6])$/.test(n.tagName); n = n.parentElement) {
    const around = n.cloneNode(false);
    around.append(part);
    part = around;
  }
  return markdownOf(part);
}
const footnoteIds = md => [...md.matchAll(FOOTNOTE_MARKER)].map(m => m[1]);
function passageFrom(ed, range) {
  const text = passageMarkdown(ed, intoLines(ed, range)),
    wording = (records[ed.dataset.sid] || {}).footnotes || {},
    notes = {};
  for (const id of footnoteIds(text)) if (wording[id] != null) notes[id] = wording[id];
  return { text, notes, project: store.where() };
}
// What other programs get when they accept formatting: links as plain words, without theme colors.
function passageHtml(md) {
  const box = document.createElement('div');
  box.innerHTML = markdownToHtml(md);
  box.querySelectorAll('.wl').forEach(x => x.replaceWith(x.textContent));
  box.querySelectorAll('.img').forEach(x => x.remove());
  box.querySelectorAll('.footnote-ref').forEach(x => {
    const n = document.createElement('sup');
    n.textContent = x.textContent;
    x.replaceWith(n);
  });
  return box.innerHTML;
}
const typingInField = el => !!el.closest && !!el.closest('input,textarea');
function copyPassage(e) {
  const sl = getSelection();
  if (!e.clipboardData || !sl.rangeCount || sl.isCollapsed || typingInField(e.target)) return;
  const range = sl.getRangeAt(0),
    ed = editorOf(range.startContainer);
  if (!ed || !ed.classList.contains('prose') || !ed.contains(range.endContainer)) return;
  const plain = sl.toString();
  try {
    const passage = passageFrom(ed, range);
    e.clipboardData.setData('text/plain', plain);
    e.clipboardData.setData('text/html', passageHtml(passage.text));
    e.clipboardData.setData(PASSAGE_TYPE, JSON.stringify(passage));
    lastCopied = { plain, passage };
  } catch (err) {
    // The browser's own copy still goes ahead, as plain text for Skaldry.
    lastCopied = null;
    return;
  }
  e.preventDefault();
  if (e.type === 'cut') replacePassage(ed, range, '');
}
document.addEventListener('copy', copyPassage);
document.addEventListener('cut', copyPassage);

// Cut and Copy in Skaldry's menus. One editing command can't run inside another, so Cut copies first and
// takes the passage out after, and only if the copy worked.
const copyFromMenu = () => document.execCommand('copy');
function cutFromMenu() {
  if (!copyFromMenu()) return toast("Skaldry couldn't copy that, so nothing was cut. Try Ctrl+X.");
  const range = getSelection().getRangeAt(0),
    ed = editorOf(range.startContainer);
  if (ed) replacePassage(ed, range, '');
}

function passageIn(data) {
  try {
    const p = JSON.parse(data.getData(PASSAGE_TYPE));
    return p && typeof p.text === 'string' ? p : null;
  } catch (err) {
    return null;
  }
}
const sameText = (a, b) => a.replace(/\r/g, '') === b.replace(/\r/g, '');
const copiedAs = plain => (lastCopied && sameText(lastCopied.plain, plain) ? lastCopied.passage : null);
function pasteInto(ed, plain, passage) {
  if (passage && ed.classList.contains('prose')) pastePassage(ed, passage);
  else if (plain) document.execCommand('insertText', false, plain);
}

// --- putting a passage in ---
const PLACE_MARK = '\ue010';
const PICTURE_LINE = /^!\[\]\(asset:([0-9a-f]{32})\)$/;
const ALIGNMENTS = new Set(['center', 'right', 'justify']);
// One line of the stored format, taken apart: alignment, list or heading mark, and its runs of text.
function readLine(l) {
  if (PICTURE_LINE.test(l)) return { picture: l };
  const al = l.match(ALIGNED_LINE);
  if (al) l = al[2];
  const mark = (l.match(/^(#{1,2} |- |\d+\. )/) || [''])[0];
  l = l.slice(mark.length);
  if (!mark && l[0] === '\\' && ESCAPED_LINE_START.test(l.slice(1))) l = l.slice(1);
  return { align: al ? al[1] : '', mark, runs: parseInline(l) };
}
function writeLine(x) {
  if (x.picture) return x.picture;
  let l = formatLine(x.runs);
  if (!x.mark && ESCAPED_LINE_START.test(l)) l = '\\' + l;
  l = x.mark + l;
  return x.align && l ? '<p align="' + x.align + '">' + l + '</p>' : l;
}
// Joins two pieces of a line, which takes its alignment and list or heading mark from `lead`.
const joinLines = (a, b, lead) =>
  a.picture || b.picture
    ? [a, b].filter(x => x.picture || x.mark || x.runs.length)
    : [{ align: lead.align, mark: lead.mark, runs: [...a.runs, ...b.runs] }];
const lineAt = (ed, node) => {
  const line = (node.nodeType === 1 ? node : node.parentElement).closest('div,p,li,h1,h2,h3');
  return line === ed ? null : line;
};
// The whole text as it should read with the passage in place of the range, and the place mark after it.
function textWithPassage(ed, range, md) {
  const r = document.createRange();
  r.selectNodeContents(ed);
  r.setEnd(range.startContainer, range.startOffset);
  const before = markdownOf(r.cloneContents()).split('\n').map(readLine),
    first = before.pop();
  r.selectNodeContents(ed);
  r.setStart(range.endContainer, range.endOffset);
  const [rest, ...after] = markdownOf(r.cloneContents()).split('\n').map(readLine),
    lines = md.split('\n').map(readLine);
  // A line with nothing before the cursor loses its alignment above, so it is read from the page.
  const line = lineAt(ed, range.startContainer);
  if (line && !first.picture && !first.runs.length)
    first.align = ALIGNMENTS.has(line.style.textAlign) ? line.style.textAlign : '';
  // A picture has a line to itself, so the mark goes on the line after it.
  if (lines[lines.length - 1].picture) lines.push(readLine(''));
  const many = lines.length > 1,
    own = !first.picture && !first.runs.length && (many || lines[0].align || lines[0].mark),
    [top, ...more] = joinLines(first, lines[0], own ? lines[0] : first).reverse(),
    middle = [...more.reverse(), top, ...lines.slice(1)],
    last = middle.pop(),
    keep = !many || last.runs.length || last.mark ? last : rest;
  last.runs = [...last.runs, { ...NO_FORMATTING, t: PLACE_MARK }];
  return [...before, ...middle, ...joinLines(last, rest, keep), ...after].map(writeLine).join('\n');
}

// Cuts and pastes that can still be undone or redone, oldest first. Undo only knows about edits made with
// the browser's own commands, and those break lines and drop links when a passage goes in. So Skaldry
// marks the place with one such command, a single character, then swaps in the finished lines:
//   ed       the editor
//   marked   the page with the mark in it, as a list of nodes; markedHtml is the same as text
//   was      the page before the mark, as text
//   picked   what was selected
//   gap      an empty line's <br>, which the browser forgets to put back
//   done     whether the edit is in the page now; while it is not, `nodes` keeps its lines for redo
const swaps = [];
const editorHtml = ed => ed.innerHTML.replace(/ contenteditable="false"/g, '');
const everythingTyped = () =>
  JSON.stringify(
    [...document.querySelectorAll('[contenteditable="true"],textarea,input')].map(x =>
      'value' in x ? x.value : x.innerHTML
    )
  );
// Comment, revisit and moved shading is tied to the lines it was drawn on, so new lines need it again.
const repaintHighlights = () =>
  requestAnimationFrame(() => {
    paintCommentHL();
    paintRevisitHL();
    paintMovedHL();
  });
// One step of undo or redo, called from undoRedo in links.js.
function stepHistory(way) {
  const open = swaps.filter(x => x.ed.isConnected && x.done === (way === 'undo'));
  if (!open.length) return document.execCommand(way);
  if (way === 'redo') {
    document.execCommand('redo');
    const x = open.find(x => editorHtml(x.ed) === x.markedHtml);
    if (!x) return;
    x.ed.replaceChildren(...x.nodes);
    x.done = true;
    if (x.caret) selectRange(...x.caret);
    quietEdit.add(x.ed);
    repaintHighlights();
    return;
  }
  const before = everythingTyped(),
    x = open[open.length - 1];
  document.execCommand('undo');
  if (everythingTyped() !== before) return;
  // Nothing changed, so that step was the mark, which is out of the page. Put the page back as it was with
  // the mark in it, and take the step again.
  const nodes = [...x.ed.childNodes];
  document.execCommand('redo');
  x.ed.replaceChildren(...x.marked);
  document.execCommand('undo');
  if (x.gap && !x.gap.br.isConnected) x.gap.line.append(x.gap.br);
  if (editorHtml(x.ed) !== x.was) {
    document.execCommand('redo');
    x.ed.replaceChildren(...nodes);
    document.execCommand('undo');
    return;
  }
  x.nodes = nodes;
  x.done = false;
  const [a, i, z, j] = x.picked,
    room = n => (n.nodeType === 3 ? n.data.length : n.childNodes.length);
  if (a.isConnected && z.isConnected && i <= room(a) && j <= room(z)) selectRange(a, i, z, j);
  quietEdit.add(x.ed);
  repaintHighlights();
}
// Swaps the editor's lines for new ones, leaving those that stay the same in place.
function replaceLines(ed, html) {
  const box = document.createElement('div');
  box.innerHTML = html;
  const old = [...ed.childNodes],
    fresh = [...box.childNodes];
  let a = 0,
    z = 0;
  while (a < old.length && a < fresh.length && old[a].isEqualNode(fresh[a])) a++;
  while (
    z < old.length - a &&
    z < fresh.length - a &&
    old[old.length - 1 - z].isEqualNode(fresh[fresh.length - 1 - z])
  )
    z++;
  ed.replaceChildren(...old.slice(0, a), ...fresh.slice(a, fresh.length - z), ...old.slice(old.length - z));
}
// Takes the mark out of the finished text and leaves the cursor there.
function caretAtMark(ed) {
  const walk = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
  let n = walk.nextNode();
  while (n && !n.data.includes(PLACE_MARK)) n = walk.nextNode();
  if (!n) return null;
  const at = n.data.indexOf(PLACE_MARK),
    line = n.parentNode;
  n.deleteData(at, 1);
  let caret = [n, at];
  if (!n.data) {
    caret = [line, [...line.childNodes].indexOf(n)];
    n.remove();
    if (!line.childNodes.length) line.append(document.createElement('br'));
  }
  selectRange(...caret);
  if (line.scrollIntoView) line.scrollIntoView({ block: 'nearest' });
  return caret;
}
function pastePassage(ed, passage) {
  const s = getSelection();
  if (!s.rangeCount || !ed.contains(s.anchorNode) || !ed.contains(s.focusNode)) return;
  const range = s.getRangeAt(0),
    // The Free write page has no record until something is written on it.
    record = records[ed.dataset.sid] || (ed.classList.contains('free-write') && ensureFreeWrite());
  // Pictures stay out of scenes, and one from another project has no file here.
  let left = 0,
    md = passage.text
      .split('\n')
      .filter(l => {
        const pic = l.match(PICTURE_LINE);
        if (!pic || (ed.dataset.images === '1' && passage.project === store.where() && assetUrl(pic[1])))
          return true;
        left++;
        return false;
      })
      .join('\n');
  if (left)
    toast(ed.dataset.images === '1' ? 'Pictures from another project were left out.' : IMAGE_PLACEHOLDER);
  if (!md) return;

  // A footnote pasted beside the one it was copied from gets an id, and wording, of its own.
  const taken = new Set(footnoteIds(textWithPassage(ed, range, ''))),
    notes = {};
  if (!record && footnoteIds(md).length) toast('Templates have no footnotes, so they were left out.');
  md = md.replace(FOOTNOTE_MARKER, (marker, id) => {
    const wording = (passage.notes || {})[id];
    if (!record || wording == null) return '';
    const own = taken.has(id) ? newFootnoteId() : id;
    taken.add(own);
    notes[own] = wording;
    return '[^' + own + ']';
  });
  if (Object.keys(notes).length) setField(record.id, 'footnotes', { ...(record.footnotes || {}), ...notes });

  replacePassage(ed, range, md);
}
function opensLine(line, node, offset) {
  const r = document.createRange();
  r.setStart(line, 0);
  r.setEnd(node, offset);
  return !r.toString();
}
// A selection can start or end between two lines. This moves its ends into the lines themselves. A triple
// click selects up to the very start of the next line, which would join the two lines, so that end moves back.
function intoLines(ed, range) {
  const r = range.cloneRange(),
    kids = ed.childNodes,
    isLine = n => n && n.nodeType === 1 && /^(DIV|P|H[1-6])$/.test(n.tagName) && !n.dataset.img;
  if (r.startContainer === ed) {
    const next = kids[r.startOffset],
      prev = kids[r.startOffset - 1];
    if (isLine(next)) r.setStart(next, 0);
    else if (!next && isLine(prev)) r.setStart(prev, prev.childNodes.length);
  }
  if (range.collapsed) r.collapse(true);
  else if (r.endContainer === ed) {
    const prev = kids[r.endOffset - 1];
    if (isLine(prev)) r.setEnd(prev, prev.childNodes.length);
  }
  const from = lineAt(ed, r.startContainer),
    to = lineAt(ed, r.endContainer);
  if (
    from &&
    to &&
    from !== to &&
    opensLine(from, r.startContainer, r.startOffset) &&
    opensLine(to, r.endContainer, r.endOffset)
  ) {
    const lines = [...ed.querySelectorAll('div,p,li,h1,h2,h3')],
      prev = lines[lines.indexOf(to) - 1];
    if (prev && !prev.dataset.img && !prev.classList.contains('img')) r.setEnd(prev, prev.childNodes.length);
  }
  return r;
}
// Puts a passage in place of the range, or takes the range out when there is no passage.
function replacePassage(ed, picked, md) {
  const range = intoLines(ed, picked),
    html = markdownToHtml(textWithPassage(ed, range, md)),
    ends = [range.startContainer, range.startOffset, range.endContainer, range.endOffset],
    was = editorHtml(ed);
  editQuietly(() => {
    const line = lineAt(ed, range.startContainer),
      br = line && !line.textContent && line.querySelector('br'),
      gap = br && { br, line: br.parentNode };
    selectRange(range.startContainer, range.startOffset);
    document.execCommand('insertText', false, PLACE_MARK);
    const edit = {
      ed,
      picked: ends,
      gap,
      was,
      marked: [...ed.childNodes],
      markedHtml: editorHtml(ed),
      done: true
    };
    replaceLines(ed, html);
    edit.caret = caretAtMark(ed);
    for (let k = swaps.length; k--;) if (!swaps[k].ed.isConnected) swaps.splice(k, 1);
    if (edit.markedHtml !== was) swaps.push(edit);
  });
  ed.dispatchEvent(new Event('input', { bubbles: true }));
  repaintHighlights();
}
