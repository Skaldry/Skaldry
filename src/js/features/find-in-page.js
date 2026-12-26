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
function findRoots() {
  return [...document.querySelectorAll('main .prose, main .refdoc')];
}
function openFind() {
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
// F3 and Ctrl+G. With nothing to look for yet, they open the bar.
function findNext(step) {
  if (uiState.find && uiState.find.q) runFind(step);
  else openFind();
}
function closeFind() {
  uiState.find = null;
  setHL('find', null);
  setHL('findcur', null);
  const b = document.querySelector('.findbar');
  if (b) b.remove();
}
function runFind(step) {
  const f = uiState.find;
  if (!f) return;
  const rs = findRanges(findRoots(), f.q),
    cnt = document.querySelector('.findbar .fcount');
  if (!rs.length) {
    f.i = 0;
    setHL('find', null);
    setHL('findcur', null);
    if (cnt) cnt.textContent = f.q ? 'No matches' : '';
    return;
  }
  f.i = (((f.i + (step || 0)) % rs.length) + rs.length) % rs.length;
  setHL('find', rs);
  setHL('findcur', [rs[f.i]]);
  if (cnt) cnt.textContent = f.i + 1 + ' of ' + rs.length;
  const el = rs[f.i].startContainer.parentElement;
  if (el && el.scrollIntoView && step != null)
    el.scrollIntoView({
      block: 'center'
    });
  if (!HIGHLIGHTS_SUPPORTED && step != null) {
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(rs[f.i]);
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
