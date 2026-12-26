// Markdown typed into an editor takes effect as it is written: # and ## for headings, - and 1. for lists,
// and * _ ~~ around words. Only what is being typed counts, so text that is already there, or pasted in,
// stays as it reads. Each change is a step of its own, and undo gives back the characters.
'use strict';

const LINE_MARK = /^(#{1,2}|-|\d+\.) $/,
  LETTER = /[\p{L}\p{N}]/u;

// What the marks at the very end of the text close: where they open, how many there are, and what they do.
// They have to hug the words, and open at the start of a word, so 5 * 3 * 2 and f*** stay as typed.
function closedMarks(text) {
  const mark = (text.match(/(\*{1,3}|_{1,3}|~~)$/) || [''])[0],
    size = mark.length;
  if (!size) return null;
  const body = text.slice(0, -size),
    from = body.lastIndexOf(mark[0]) + 1 - size,
    inner = body.slice(from + size),
    before = [...body.slice(0, Math.max(0, from))].pop() || '';
  if (from < 0 || body.slice(from, from + size) !== mark) return null;
  if (before === mark[0] || before === '\\' || LETTER.test(before)) return null;
  if (!LETTER.test(inner) || inner !== inner.trim()) return null;
  return { from, size, b: mark !== '~~' && size > 1, i: size !== 2, s: mark === '~~' };
}
// The runs of a line between two characters.
function cutRuns(runs, a, z = Infinity) {
  let at = 0;
  return runs.map(r => {
    const from = at;
    at += r.t.length;
    return { ...r, t: r.t.slice(Math.max(0, a - from), Math.max(0, z - from)) };
  });
}
const kindOfMark = mark => (/^\d/.test(mark) ? '1. ' : mark);
// The line as it should read after a heading or list mark, or null to leave it alone. `above` is the mark of
// the line before it.
function markLine(line, typed, rest, above) {
  const mark = kindOfMark(typed),
    own = kindOfMark(line.mark),
    empty = !rest.some(r => r.t.replace(PLACE_MARK, '').trim());
  if (own === mark && empty) {
    // Enter in a list has already begun the next item, so typing its mark again adds nothing.
    if (mark[0] !== '#' && kindOfMark(above) === mark) return { ...line, runs: rest };
    // Otherwise a mark typed twice was never meant as one, as in the scene breaks # # # and - - -.
    return { align: '', mark: '', runs: [{ ...NO_FORMATTING, t: typed + typed }, ...rest] };
  }
  // A heading can start with a number or a dash, an item in a list stays one, and 1986. is only a year.
  if (mark[0] === '#') return /^(#|$)/.test(own) ? { ...line, mark, runs: rest } : null;
  return own || typed !== mark ? null : { align: '', mark, runs: rest };
}
// The words after the closing mark are plain. Left alone, the browser goes on in the formatting beside the cursor.
function plainAgain({ b, i, s }) {
  for (const [on, command] of [
    [b, 'bold'],
    [i, 'italic'],
    [s, 'strikeThrough']
  ])
    if (on && document.queryCommandState(command)) document.execCommand(command);
  syncFormatToolbar();
}
function typedMarkdown(ed) {
  const s = getSelection();
  if (!s.rangeCount || !s.isCollapsed || !ed.contains(s.anchorNode)) return;
  const range = s.getRangeAt(0),
    r = document.createRange();
  r.selectNodeContents(lineAt(ed, range.startContainer) || ed);
  r.setEnd(range.startContainer, range.startOffset);
  // A quick look at the page first, as reading the whole text on every space would be slow.
  const written = r.toString().replace(/\u00a0/g, ' ');
  if (!LINE_MARK.test(written) && !closedMarks(written)) return;

  const lines = textWithPassage(ed, range, '').split('\n'),
    at = lines.findIndex(l => l.includes(PLACE_MARK)),
    line = readLine(lines[at]),
    words = line.runs.map(x => x.t).join(''),
    place = words.indexOf(PLACE_MARK),
    typed = words.slice(0, place),
    closed = closedMarks(typed);
  let next = null;
  if (LINE_MARK.test(typed))
    next = markLine(line, typed, cutRuns(line.runs, place), at ? readLine(lines[at - 1]).mark || '' : '');
  else if (closed) {
    const { from, size, b, i, s: struck } = closed;
    next = {
      ...line,
      runs: [
        ...cutRuns(line.runs, 0, from),
        ...cutRuns(line.runs, from + size, place - size).map(x => ({
          ...x,
          b: x.b || b,
          i: x.i || i,
          s: x.s || struck
        })),
        ...cutRuns(line.runs, place)
      ]
    };
  }
  if (!next) return;
  lines[at] = writeLine(next);
  showWithMark(ed, lines.join('\n'));
  if (closed) {
    plainAgain(closed);
    // The Mac and Linux apps put the formatting back as the key press ends.
    const { anchorNode, anchorOffset } = getSelection();
    setTimeout(() => {
      const now = getSelection();
      if (now.anchorNode === anchorNode && now.anchorOffset === anchorOffset) plainAgain(closed);
    });
  }
}
// After the undo history has taken in the character itself, so undo can bring it back.
document.addEventListener('input', e => {
  if (e.inputType !== 'insertText' || e.isComposing || !/^[ \u00a0*_~]$/.test(e.data || '')) return;
  const ed = e.target.closest && e.target.closest('.prose[contenteditable="true"]');
  if (ed) typedMarkdown(ed);
});
