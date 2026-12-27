// Bars above the page on Write, for going through the text: the one Polish steps with and the one Read aloud
// plays from. Also what both need to find their way in an open scene.
'use strict';

// Puts a bar in the row above the text, under the formatting toolbar, in place of the last one of its kind.
function drawWriteBar(kind, ...items) {
  const old = document.querySelector('.write-bar.' + kind);
  if (old) removePaneBar(old);
  const host = items.length && document.querySelector('main section');
  if (!host) return null;
  // A click on a button leaves the cursor in the text.
  const bar = h(
    'div',
    { className: 'write-bar ' + kind, role: 'toolbar', onmousedown: e => e.target.closest('button') && e.preventDefault() },
    items
  );
  host.prepend(bar);
  liftPaneHeaders($('main'));
  return bar;
}

const sceneEditors = () => [...document.querySelectorAll('main .prose[data-sid]:not(.free-write)')];
const editorFor = sid => sceneEditors().find(ed => ed.dataset.sid === sid);

// The lines of an open editor as they read, and where in the page each character is. Footnote numbers are left out.
function editorLines(ed) {
  const out = [],
    walk = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, n =>
      n.nodeType === 1 && n.matches('.footnote-ref') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    );
  let line = null,
    n;
  while ((n = walk.nextNode())) {
    if (n.nodeType === 1) {
      if (n.tagName === 'BR') line = null;
      continue;
    }
    const el = n.parentElement.closest(LINE + ',[contenteditable="true"]');
    if (!line || line.el !== el) out.push((line = { el, text: '', spots: [] }));
    for (let i = 0; i < n.data.length; i++) line.spots.push([n, i]);
    line.text += n.data;
  }
  return out;
}
function rangeOver(spots) {
  const r = document.createRange(),
    last = spots[spots.length - 1];
  r.setStart(...spots[0]);
  r.setEnd(last[0], last[1] + 1);
  return r;
}

// Scrolls the page until the words can be seen, a third of the way down. Words already in view stay where they are.
function bringIntoView(range) {
  const at = range.startContainer.parentElement;
  if (!at || !at.isConnected || !range.getBoundingClientRect) return;
  let box = at.closest('section');
  // In a narrow window the whole page scrolls instead of the text.
  while (box && !(box.scrollHeight > box.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box) return;
  const words = range.getBoundingClientRect(),
    view = box.getBoundingClientRect(),
    top = Math.max(0, view.top),
    bottom = Math.min(innerHeight, view.bottom);
  if (words.top < top + 60 || words.bottom > bottom - 24)
    box.scrollTop += words.top - top - (bottom - top) / 3;
}

// Esc stops the reading, and closes the Polish bar after it.
document.addEventListener(
  'keydown',
  e => {
    if (e.key !== 'Escape' || e.isComposing || view !== 'Write' || !(reading || uiState.polishStep)) return;
    const at = document.activeElement;
    if (openMenu || contextMenu || mentionPicker || windowOpen() || onMenuBar() || at === searchInput || at.closest('.findbar')) return;
    if (document.body.classList.contains('focus') || document.querySelector('details.pop[open]')) return;
    e.preventDefault();
    e.stopPropagation();
    reading ? stopReading() : closePolishBar();
  },
  true
);
