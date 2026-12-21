// The icon rail down the left edge, on every screen: Planning, Manuscript and Memory divided by short
// rules, with Trash at the bottom. The open screen's list sits beside it (binder.js); Ctrl+[ hides that
// list, and the button at the bottom of the rail brings it back.
'use strict';

const RAIL_ICONS = {
  Write: '<path d="M13.6 3.6l2.8 2.8-8.9 8.9-3.6.8.8-3.6z"/><path d="M11.8 5.4l2.8 2.8"/>',
  'Free write': '<path d="M3 8.5c1.6-2.4 3-2.4 4.5 0s2.9 2.4 4.5 0 2.9-2.4 4.5 0"/><path d="M3 14h9"/>',
  Tasks: '<rect x="3.5" y="3.5" width="13" height="13" rx="2"/><path d="M7 10.2l2.1 2.1L13.3 8"/>',
  Revisit: '<path d="M6 16.5V3.5M6 4h8l-2 3 2 3H6"/>',
  Board:
    '<rect x="3" y="3.5" width="4" height="13" rx="1"/><rect x="8.5" y="3.5" width="4" height="9" rx="1"/><rect x="14" y="3.5" width="3" height="6" rx="1"/>',
  Outline: '<path d="M4 5h12M7 10h9M7 15h9"/>',
  Timeline: '<path d="M3 10h14"/><circle cx="6.5" cy="10" r="1.6"/><circle cx="13.5" cy="10" r="1.6"/>',
  Characters: '<circle cx="10" cy="7" r="3.2"/><path d="M3.8 17c.8-3.3 3.3-5 6.2-5s5.4 1.7 6.2 5"/>',
  Plots:
    '<circle cx="5" cy="4.5" r="1.8"/><circle cx="5" cy="15.5" r="1.8"/><circle cx="15" cy="8" r="1.8"/><path d="M5 6.3v7.4M5 11c0-2.2 1.5-3 4-3h4.2"/>',
  Locations:
    '<path d="M10 17.5s-5.5-5.2-5.5-9.2a5.5 5.5 0 0 1 11 0c0 4-5.5 9.2-5.5 9.2z"/><circle cx="10" cy="8.2" r="2"/>',
  'World Notes':
    '<path d="M10 5.2C8.4 4 6 3.6 3.2 3.8v11.4c2.8-.2 5.2.2 6.8 1.4 1.6-1.2 4-1.6 6.8-1.4V3.8C14 3.6 11.6 4 10 5.2zM10 5.2v11.4"/>',
  Knowledge:
    '<path d="M7.2 13.2c-1.6-1-2.7-2.8-2.7-4.8a5.5 5.5 0 0 1 11 0c0 2-1.1 3.8-2.7 4.8v1.6H7.2z"/><path d="M7.6 17.2h4.8"/>',
  Research:
    '<path d="M13.8 7.2l-5.9 5.9a1.6 1.6 0 0 0 2.3 2.3l6.4-6.4a3 3 0 0 0-4.3-4.3l-6.6 6.6a4.4 4.4 0 0 0 6.2 6.2l5.4-5.4"/>',
  Trash: '<path d="M4 6h12M8 6V4h4v2M5.5 6l.8 10.5h7.4L14.5 6"/>'
};
// Ctrl+1 to Ctrl+9 keep the views they always had: Write, then Board, Outline and Timeline, then the Codex.
const RAIL_SHORTCUTS = [
  'Write',
  'Board',
  'Outline',
  'Timeline',
  'Characters',
  'Plots',
  'Locations',
  'World Notes',
  'Knowledge',
  'Research'
];
// A Memory view is a list of entries, so opening one (from the rail, or Ctrl+5 to Ctrl+9) shows the
// sidebar again if it was hidden.
function goView(v) {
  if (prefs.lhide && MEMORY_VIEWS.includes(v)) setPref('lhide', false);
  view = v;
  render();
}
const railIcon = paths => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 20 20');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = paths;
  return s;
};
function drawRail() {
  const main = $('main');
  if (!main || main.querySelector('.rail')) return;
  const list = main.querySelector(':scope > nav');
  const button = (v, label, on) => {
    const k = RAIL_SHORTCUTS.indexOf(v),
      tip = k >= 0 && k < 9 ? label + ' (Ctrl+' + (k + 1) + ')' : label;
    return h(
      'button',
      {
        className: 'rail-button' + (on ? ' on' : ''),
        title: tip,
        'aria-label': label,
        'aria-current': on ? 'page' : null,
        onclick: () => goView(v)
      },
      railIcon(RAIL_ICONS[v])
    );
  };
  const rule = () => h('span', { className: 'rail-divider', 'aria-hidden': 'true' });
  const rail = h(
    'div',
    { className: 'rail', role: 'navigation', 'aria-label': 'Binder' },
    PLANNING_VIEWS.map(v => button(v, v, view === v)),
    rule(),
    button('Write', 'Manuscript', view === 'Write'),
    button('Free write', 'Free write', view === 'Free write'),
    rule(),
    MEMORY_VIEWS.map(v => button(v, binderName(v), view === v)),
    h('span', { className: 'rail-spacer' }),
    button('Trash', 'Trash', view === 'Trash'),
    // With the sidebar hidden, this brings the screen's list back.
    list && prefs.lhide
      ? h(
          'button',
          {
            className: 'rail-button rail-toggle',
            title: 'Show the sidebar (Ctrl+[)',
            'aria-label': 'Show the sidebar',
            'aria-expanded': 'false',
            onclick: () => togglePane('l')
          },
          railIcon('<path d="M7.5 5l5 5-5 5"/>')
        )
      : null
  );
  main.prepend(rail);
}
