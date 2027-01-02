// The rail down the left edge (rail.js) is on every screen, in the order Manuscript, Planning, Memory,
// with Trash at the bottom. Expanded, the open screen's own list sits beside it: the manuscript on Write,
// a Codex type's entries, the Timeline's events. Screens without a list (Board, Outline, Tasks and the
// rest) have the rail alone.
// Write and Free write are tabs above the page, with Polish (Write only), Revisit and the
// panel buttons at the right of that strip.
// Focus mode is in the View menu.
'use strict';

const PLANNING_VIEWS = ['Board', 'Outline', 'Timeline', 'Tasks', 'Idea board'];
const MEMORY_VIEWS = [
  'Story concept',
  'Characters',
  'Plots',
  'Locations',
  'World Notes',
  'Knowledge',
  'Research',
  'Mind map'
];
// The rail's groups, in order. Trash sits by itself at the foot.
const RAIL_GROUPS = [
  ['Manuscript', ['Write', 'Free write']],
  ['Planning', PLANNING_VIEWS],
  ['Memory', MEMORY_VIEWS]
];
// Names as the rail shows them, in sentence case.
const BINDER_NAMES = { 'World Notes': 'World notes', 'Idea board': 'Idea boards' };
const binderName = v => BINDER_NAMES[v] || v;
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

// Styles the screen's own list as the sidebar. On Write it opens with the book's word count.
function drawBinder() {
  const own = $('main') && $('main').querySelector(':scope > nav');
  if (!own || own.classList.contains('binder')) return;
  own.classList.add('binder');
  if (view !== 'Write') return;
  own.classList.add('binder-manuscript');
  const label = binderLabel('Manuscript', countsOn() ? (seriesOn() ? bookWords() : total()) : null),
    fold = foldAllButton();
  if (fold) label.append(fold);
  own.prepend(
    ...[
      label,
      bookChapters().length ? manuscriptButton() : null
    ].filter(Boolean)
  );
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
          'data-view': v,
          onclick: () => view !== v && goView(v)
        },
        label,
        count ? h('span', { className: 'num tab-count' }, formatNumber(count)) : null
      ),
    flags = openRevisitCount(),
    tools = h('div', { className: 'tab-tools' });
  // The page's own tools (the reference and side panel buttons) move up into the strip.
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
    view === 'Write'
      ? h(
          'button',
          {
            className: 'small-button strip-button polish-button',
            title: 'Repeated words, overused phrases and dialogue tags in ' + (chapterToPolish() ? 'this chapter' : 'the whole book'),
            'data-view': 'Polish',
            onclick: polishHere
          },
          'Polish'
        )
      : null,
    h(
      'button',
      {
        className: 'small-button strip-button',
        title: 'Everything flagged to revisit',
        'data-view': 'Revisit',
        onclick: () => goView('Revisit')
      },
      flags ? 'Revisit (' + formatNumber(flags) + ')' : 'Revisit'
    ),
    h('span', { className: 'strip-rule', 'aria-hidden': 'true' }),
    tools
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
