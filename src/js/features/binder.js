// The binder: one sidebar on every screen, in the order Planning, Manuscript, Memory, with Trash at the
// bottom. Each view still builds its own list (the manuscript tree, a Codex type's entries, the
// Timeline's events); the binder places that list under its own row and fills in the rest. Collapsed,
// the binder becomes the icon rail (rail.js), with the same groups in the same order.
// Write and Free write are tabs above the page, with Revisit, Split and Focus at the right of that strip.
'use strict';

const PLANNING_VIEWS = ['Board', 'Outline', 'Timeline', 'Tasks'];
const MEMORY_VIEWS = ['Characters', 'Plots', 'Locations', 'World Notes', 'Knowledge', 'Research'];
// Names as the binder shows them, in sentence case.
const BINDER_NAMES = { 'World Notes': 'World notes' };
const binderName = v => BINDER_NAMES[v] || v;
const openTaskCount = () => recordsOf('task').filter(t => taskColOf(t) !== 'done').length;
const openRevisitCount = () =>
  Object.values(records).reduce((n, x) => n + (x && !x.trashed ? openFlags(x).length : 0), 0);

function binderLabel(text, count) {
  return h(
    'p',
    { className: 'binder-label' },
    h('span', {}, text),
    count == null ? null : h('span', { className: 'num binder-total', id: 'novelwc' }, formatNumber(count))
  );
}
// A row for a view. Memory rows, and the Timeline while it is open, carry an arrow: open, they hold
// that view's own list.
// Each row carries its view's icon (the same one as on the collapsed rail), so the rows read as places to go.
const binderIcon = v =>
  RAIL_ICONS[v] ? h('span', { className: 'binder-icon', 'aria-hidden': 'true' }, railIcon(RAIL_ICONS[v])) : null;
function binderRow(v, count, open, arrow) {
  return h(
    'button',
    {
      className: 'binder-row' + (view === v ? ' on' : ''),
      'aria-current': view === v ? 'page' : null,
      'aria-expanded': arrow ? String(!!open) : null,
      'data-view': v,
      onclick: () => goView(v)
    },
    arrow
      ? h('span', { className: 'binder-arrow', 'aria-hidden': 'true' }, open ? '\u25be' : '\u25b8')
      : null,
    binderIcon(v),
    h('span', { className: 'binder-name' }, binderName(v)),
    count ? h('span', { className: 'num binder-count' }, formatNumber(count)) : null
  );
}
// The list a view built for itself, set under its row in the binder.
const binderSub = own => h('div', { className: 'binder-sub' }, ...(own ? [...own.childNodes] : []));

function drawBinder() {
  const main = $('main');
  if (!main || main.querySelector(':scope > nav.binder')) return;
  const own = main.querySelector(':scope > nav'),
    memType = Object.keys(VIEWS).find(t => VIEWS[t] === view && MEMORY_VIEWS.includes(view)),
    binder = h('nav', { className: 'binder', 'aria-label': 'Binder' });
  // Planning
  binder.append(binderLabel('Planning'));
  for (const v of PLANNING_VIEWS) {
    const here = v === 'Timeline' && view === 'Timeline' && own;
    binder.append(binderRow(v, v === 'Tasks' ? openTaskCount() : 0, here, v === 'Timeline' && here));
    if (here) binder.append(binderSub(own));
  }
  // Manuscript: the full tree on the Write screens, the chapters alone elsewhere.
  const writing = view === 'Write' && own,
    tree = writing ? own : manuscriptNav(false);
  // Free write opens from any screen, without going through a chapter or scene first.
  const fw = typeof freeWriteRecord === 'function' ? freeWriteRecord() : null;
  binder.append(
    binderLabel('Manuscript', countsOn() ? (seriesOn() ? bookWords() : total()) : null),
    binderRow('Free write', countsOn() && fw ? words(fw.text) : 0),
    h('div', { className: 'binder-manuscript' + (writing ? '' : ' chapters-only') }, ...tree.childNodes)
  );
  // Memory: the Codex, one row per kind of entry; the one on screen opens with its list.
  binder.append(binderLabel('Memory'));
  for (const v of MEMORY_VIEWS) {
    const t = Object.keys(VIEWS).find(k => VIEWS[k] === v),
      here = memType === t && own;
    binder.append(binderRow(v, recordsOf(t).length, here, true));
    if (here) binder.append(binderSub(own));
  }
  // Trash, pinned at the bottom.
  binder.append(
    h('span', { className: 'binder-spacer' }),
    h(
      'button',
      {
        className: 'binder-row binder-trash' + (view === 'Trash' ? ' on' : ''),
        onclick: () => goView('Trash')
      },
      binderIcon('Trash'),
      h('span', { className: 'binder-name' }, 'Trash')
    )
  );
  if (own) {
    if (own.style.width) binder.style.width = own.style.width;
    own.replaceWith(binder);
  } else main.prepend(binder);
}

// --- the strip of tabs above the page on Write and Free write ---
function drawTabStrip() {
  const m = $('main');
  if (!m || !['Write', 'Free write'].includes(view) || m.querySelector('.tabstrip')) return;
  const pane = m.querySelector(':scope > .text-pane:not(.split-pane)') || m.querySelector(':scope > section');
  if (!pane) return;
  const fw = typeof freeWriteRecord === 'function' ? freeWriteRecord() : null,
    tab = (v, label, count) =>
      h(
        'button',
        {
          className: 'wtab' + (view === v ? ' on' : ''),
          role: 'tab',
          'aria-selected': String(view === v),
          onclick: () => view !== v && goView(v)
        },
        label,
        count ? h('span', { className: 'num tab-count' }, formatNumber(count)) : null
      ),
    flags = openRevisitCount(),
    tools = h('div', { className: 'tab-tools' });
  // The page's own tools (Split, the reference and panel buttons) move up into the strip.
  const ends = pane.querySelector('.page-tools > .tools-end');
  if (ends) tools.append(...ends.childNodes);
  const strip = h(
    'div',
    { className: 'tabstrip' },
    h(
      'div',
      { className: 'wtabs', role: 'tablist', 'aria-label': 'Writing' },
      tab('Write', 'Write'),
      tab('Free write', 'Free write', countsOn() && fw ? words(fw.text) : 0)
    ),
    h('span', { className: 'tab-spacer' }),
    h(
      'button',
      { className: 'strip-button', title: 'Everything flagged to revisit', onclick: () => goView('Revisit') },
      flags ? 'Revisit (' + formatNumber(flags) + ')' : 'Revisit'
    ),
    h('span', { className: 'strip-rule', 'aria-hidden': 'true' }),
    tools,
    h(
      'button',
      {
        className: 'strip-button focus-button',
        title: 'Only the page (Esc leaves focus)',
        onclick: () => enterFocus()
      },
      'Focus'
    )
  );
  pane.prepend(strip);
  // With the formatting toolbar off, the row the tools came from has nothing left to show.
  const pt = pane.querySelector('.page-tools');
  if (pt && !pt.classList.contains('with-toolbar')) {
    const header = pt.closest('.pane-header');
    (header || pt).classList.add('emptied');
  }
}

// Planning pages open with a strip: the page's name in small caps, then its tools.
function titlePlanningPages() {
  const m = $('main');
  if (!m || !PLANNING_VIEWS.includes(view)) return;
  const bar = m.querySelector('section .view-toolbar');
  if (!bar || bar.querySelector('.view-title')) return;
  bar.classList.add('page-strip');
  bar.prepend(h('h1', { className: 'view-title' }, view));
}
