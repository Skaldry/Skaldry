// Find in the open page.
'use strict';

function findRanges(roots, q) {
  const out = [];
  if (!q) return out;
  const ql = q.toLowerCase();
  for (const root of roots) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const t = n.nodeValue.toLowerCase();
      let i = t.indexOf(ql);
      while (i >= 0) {
        const r = document.createRange();
        r.setStart(n, i);
        r.setEnd(n, i + q.length);
        out.push(r);
        i = t.indexOf(ql, i + Math.max(1, q.length));
      }
    }
  }
  return out;
}
function setHL(name, ranges) {
  if (!HIGHLIGHTS_SUPPORTED) return;
  if (ranges && ranges.length) CSS.highlights.set(name, new Highlight(...ranges));
  else CSS.highlights.delete(name);
}
// A page with writing on it is searched for its text. The Board, Outline, Timeline and other lists are searched
// as a whole: names and summaries, but not the toolbar, menus and buttons.
const FIND_WHOLE = ['Board', 'Outline', 'Timeline', 'Tasks', 'Revisit', 'Mind map', 'Idea board', 'Polish'];
const FIND_SKIP =
  '.findbar,.view-toolbar,.record-header,details.pop,.repl,.panel-section,select,.thb,.linkish,.small-button,.col>button,.tl-lane-add,.timeline-hint,.task-new,.task-add-col,.map-key,.map-zoom,.map-only,.map-focus,.map-around,.idea-bar,.idea-key,.idea-kind,.idea-hint,.write-bar,.legend-plot.cut';
// Every match, in the order of the page: a range of text, or a box such as a card's title with the letters in it.
function findMatches(q) {
  const texts = [...document.querySelectorAll('main .prose, main .refdoc')];
  if (texts.length && !FIND_WHOLE.includes(view)) return findRanges(texts, q).map(range => ({ range }));
  const out = [],
    ql = q.toLowerCase();
  if (!q) return out;
  document.querySelectorAll('main > section, main > aside, main > .text-pane > section').forEach(root => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, n =>
      n.nodeType === 1 && n.matches(FIND_SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    );
    let n;
    while ((n = walk.nextNode())) {
      const box = n.nodeType === 1;
      // The panel beside a list is searched for what is written in it, not for its labels and choices.
      if (!box && root.tagName === 'ASIDE' && !n.parentElement.closest('.prose')) continue;
      if (
        box
          ? !n.matches('textarea,input[type="text"],input:not([type])')
          : n.parentElement.closest('textarea')
      )
        continue;
      const text = (box ? n.value : n.data).toLowerCase();
      for (let i = text.indexOf(ql); i >= 0; i = text.indexOf(ql, i + ql.length)) {
        const to = i + ql.length;
        if (box) out.push({ box: n, to });
        else {
          const range = document.createRange();
          range.setStart(n, i);
          range.setEnd(n, to);
          out.push({ range });
        }
      }
    }
  });
  return out;
}
// Text can be marked where it stands. A box can only be marked as a whole.
function markMatches(found, now) {
  document.querySelectorAll('.find-box').forEach(x => x.classList.remove('find-box', 'find-box-now'));
  found.forEach(m => m.box && m.box.classList.add('find-box'));
  if (now && now.box) now.box.classList.add('find-box-now');
  setHL(
    'find',
    found.filter(m => m.range).map(m => m.range)
  );
  setHL('findcur', now && now.range ? [now.range] : null);
}
// Where the cursor was before Find opened.
let findCursor = null;
function openFind() {
  if (!uiState.find) findCursor = cursorNow();
  if (!uiState.find)
    uiState.find = {
      q: '',
      i: 0
    };
  drawFind();
  const i = document.querySelector('.findbar input');
  if (i) {
    i.focus();
    i.select();
  }
}
// F3 and Ctrl+G. With nothing to look for yet, they go through what Polish found, or open the bar.
function findNext(step) {
  if (uiState.find && uiState.find.q) runFind(step);
  else if (view === 'Write' && uiState.polishStep) nextPolish(step);
  else openFind();
}
// The cursor goes right after the match on show, or without one, back to where it was. The match isn't left
// selected, so the next letter typed can't replace it.
function afterMatch() {
  const f = uiState.find,
    match = f && findMatches(f.q)[f.i];
  if (!match) return findCursor;
  if (match.box) return { el: match.box, from: match.to, to: match.to };
  const { endContainer, endOffset } = match.range,
    el = endContainer.parentElement.closest('[contenteditable="true"]');
  if (!isWriting(el)) {
    // On the Outline and the Timeline, the scene or event itself.
    const at = endContainer.parentElement,
      item = at.matches('.blab') ? at.nextElementSibling : at.closest('button,[tabindex]');
    return item ? { el: item } : findCursor;
  }
  const spot = spotOf(el, endContainer, endOffset);
  return { el, key: el.historyKey, spots: [spot, spot] };
}
function closeFind() {
  const c = afterMatch();
  findCursor = openedByFind = null;
  uiState.find = null;
  markMatches([]);
  const b = document.querySelector('.findbar');
  if (b) b.remove();
  putCursor(c);
}
// The folded part Find opened to show a match. It closes again when Find moves on.
let openedByFind = null;
function runFind(step) {
  const f = uiState.find;
  if (!f) return;
  const rs = findMatches(f.q),
    cnt = document.querySelector('.findbar .fcount');
  if (!rs.length) {
    f.i = 0;
    markMatches([]);
    if (cnt) cnt.textContent = f.q ? 'No matches' : '';
    return;
  }
  f.i = (((f.i + (step || 0)) % rs.length) + rs.length) % rs.length;
  markMatches(rs, rs[f.i]);
  if (cnt) cnt.textContent = f.i + 1 + ' of ' + rs.length;
  const el = rs[f.i].box || rs[f.i].range.startContainer.parentElement,
    // A walkthrough in Help, or a scene's flags on Revisit, may be folded away.
    folded = step != null && el && el.closest('details:not([open])');
  if (openedByFind && !(el && openedByFind.contains(el))) openedByFind = openedByFind.open = false;
  if (folded) (openedByFind = folded).open = true;
  // The mind map and the idea board have nothing to scroll; they bring the entry or note into view themselves.
  if (el && el.closest('.map-node')) step != null && showOnMap(el.closest('.map-node').dataset.id);
  else if (el && el.closest('.idea-world')) {
    const at = el.closest('[data-idea],[data-line]');
    if (at && step != null) revealIdea(at.dataset.idea || at.dataset.line.split(' ')[0]);
  } else if (el && el.scrollIntoView && step != null)
    el.scrollIntoView({
      block: 'center',
      inline: 'nearest'
    });
  if (!HIGHLIGHTS_SUPPORTED && step != null && rs[f.i].range) {
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(rs[f.i].range);
  }
}
function drawFind() {
  const old = document.querySelector('.findbar');
  if (old) removePaneBar(old);
  if (!uiState.find) return;
  const host = document.querySelector('main section');
  if (!host) return;
  const inp = h('input', {
    type: 'search',
    value: uiState.find.q,
    placeholder: 'Find in this page',
    ariaLabel: 'Find in this page',
    oninput: e => {
      uiState.find.q = e.target.value;
      uiState.find.i = 0;
      runFind(0);
    },
    onkeydown: e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runFind(e.shiftKey ? -1 : 1);
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeFind();
      }
    }
  });
  host.prepend(
    h(
      'div',
      {
        className: 'findbar',
        role: 'search'
      },
      inp,
      h('small', {
        className: 'fcount',
        'aria-live': 'polite'
      }),
      iconText('\u2191', 'Previous match', () => runFind(-1)),
      iconText('\u2193', 'Next match', () => runFind(1)),
      iconText('\u00d7', 'Close find', closeFind)
    )
  );
  runFind();
  liftPaneHeaders($('main'));
}
