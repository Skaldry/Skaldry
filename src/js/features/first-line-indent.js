// First line indent (#27). Turned on in Settings > Writing or the Format menu, it sets in the first line of each
// paragraph in scenes, chapters and Free write. The style sheet draws it, so nothing is added to the text.
// Openings stay flush, as in a printed book, unless Settings says otherwise. This marks them, along with lines
// that are not paragraphs. The line with the drop cap is never indented.
'use strict';

const INDENT_EDITORS = ':is(.scene-sheet, .chapter-sheet) .prose[contenteditable], .prose.free-write';
const indentOn = () => prefs.ind === true;
const openingsIndented = () => prefs.indo === true;
// A line of nothing but marks, such as *** or #, separates scenes.
const BREAK_LINE = /^[\s*#~=_\u2022\u00b7\u2042\u2013\u2014-]+$/;
// Pasted paragraphs can bring an indent of their own.
const OWN_INDENT = /^(\t|[ \u00a0]{2})/;

// The lines that stay flush: openings (the first paragraph, and the one after a heading, a centered line or a
// break), the breaks themselves, and anything centered or aligned right.
function flushLines(ed) {
  const flush = new Set();
  let opening = true;
  for (const line of ed.childNodes) {
    const text = line.textContent,
      blank = !text.trim();
    // Words typed into an empty page sit in the page itself until they get a paragraph.
    if (line.nodeType !== 1 || !/^(DIV|P)$/.test(line.tagName)) {
      if (!blank) opening = /^H\d$/.test(line.tagName || '');
      continue;
    }
    const aside = /^(center|right)$/i.test(line.style.textAlign || line.align),
      separates = !blank && (aside || BREAK_LINE.test(text));
    if ((opening && !openingsIndented()) || separates || aside || OWN_INDENT.test(text)) flush.add(line);
    if (!blank) opening = separates;
  }
  return flush;
}
function markFlushLines(ed) {
  const flush = indentOn() ? flushLines(ed) : new Set();
  for (const x of ed.querySelectorAll('[data-flush]')) if (!flush.has(x)) x.removeAttribute('data-flush');
  for (const x of flush) if (!x.hasAttribute('data-flush')) x.setAttribute('data-flush', '');
}
function drawIndents() {
  document.documentElement.toggleAttribute('data-indent', indentOn());
  document.querySelectorAll(INDENT_EDITORS).forEach(markFlushLines);
}
const freshenIndents = e => {
  if (indentOn() && !e.isComposing && e.target.matches && e.target.matches(INDENT_EDITORS))
    markFlushLines(e.target);
};
document.addEventListener('input', freshenIndents);
document.addEventListener('compositionend', freshenIndents);
