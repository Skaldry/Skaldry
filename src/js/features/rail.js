// The rail down the left edge, on every screen: Manuscript, Planning and Memory, with Trash at the
// bottom. Expanded, it names each view under its group's heading; collapsed (Ctrl+[, or the button at
// its foot), it is icons alone with short rules between the groups. Either way, the open screen's list
// sits beside it (binder.js). Clicking the open screen's icon again hides or shows that list.
// View > Rail items picks which views it shows.
'use strict';

const RAIL_ICONS = {
  Write: '<path d="M13.6 3.6l2.8 2.8-8.9 8.9-3.6.8.8-3.6z"/><path d="M11.8 5.4l2.8 2.8"/>',
  'Free write': '<path d="M3 8.5c1.6-2.4 3-2.4 4.5 0s2.9 2.4 4.5 0 2.9-2.4 4.5 0"/><path d="M3 14h9"/>',
  Tasks: '<rect x="3.5" y="3.5" width="13" height="13" rx="2"/><path d="M7 10.2l2.1 2.1L13.3 8"/>',
  Revisit: '<path d="M6 16.5V3.5M6 4h8l-2 3 2 3H6"/>',
  'Story concept': '<circle cx="10" cy="10" r="6.8"/><path d="M13 7l-1.7 4.3L7 13l1.7-4.3z"/>',
  Board:
    '<rect x="3" y="3.5" width="4" height="13" rx="1"/><rect x="8.5" y="3.5" width="4" height="9" rx="1"/><rect x="14" y="3.5" width="3" height="6" rx="1"/>',
  Outline: '<path d="M4 5h12M7 10h9M7 15h9"/>',
  Timeline: '<path d="M3 10h14"/><circle cx="6.5" cy="10" r="1.6"/><circle cx="13.5" cy="10" r="1.6"/>',
  'Idea board':
    '<path d="M4 3.5h12v8.5l-4.5 4.5H4z"/><path d="M16 12h-4.5v4.5"/><path d="M7 7.5h6M7 10.5h3"/>',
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
  'Mind map':
    '<circle cx="10" cy="10" r="2.4"/><circle cx="4" cy="4.6" r="1.5"/><circle cx="16" cy="5.4" r="1.5"/><circle cx="5" cy="16" r="1.5"/><circle cx="15.4" cy="15.4" r="1.5"/><path d="M8.2 8.4L5.1 5.6M11.9 8.6l2.8-2.3M8.4 11.8l-2.5 3M11.8 11.7l2.5 2.6"/>',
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
  'Knowledge'
];
// Alt+1 to Alt+8 open the screens those leave out, in rail order, then Front and back matter from the File menu.
const ALT_SHORTCUTS = ['Free write', 'Tasks', 'Idea board', 'Story concept', 'Research', 'Mind map', 'Revisit', 'Book pages'];
function screenKeys(v) {
  const i = RAIL_SHORTCUTS.indexOf(v),
    k = ALT_SHORTCUTS.indexOf(v);
  return i >= 0 ? 'Ctrl+' + (i + 1) : k >= 0 ? 'Alt+' + (k + 1) : '';
}
// Opening a screen (from the rail, or Ctrl+1 to Ctrl+9) shows its list, with the rail as it was.
// Opening the screen already open hides or shows its list instead.
function goView(v) {
  if (v === view && $('main') && $('main').querySelector(':scope > nav')) return togglePane('l');
  if (prefs.lhide) setPref('lhide', false);
  view = v;
  render();
}
// Collapse the rail to icons, or expand it to show names.
function toggleRail() {
  setPref('rcol', !prefs.rcol);
  render();
}
// The views left off the rail are kept in prefs.railOff, so a view added in a later version shows until it is
// unticked. Leaving one off only takes away its icon: its records, its shortcut and the links to it still work.
// Write always stays, so there is a way back to the book.
const railShows = v => v === 'Write' || !(prefs.railOff || []).includes(v);
function setRailItem(v, on) {
  const off = (prefs.railOff || []).filter(x => x !== v);
  setPref('railOff', on ? off : [...off, v]);
  const rail = $('main').querySelector('.rail'),
    top = rail ? rail.scrollTop : 0;
  if (!rail) return;
  rail.remove();
  drawRail();
  $('main').querySelector('.rail').scrollTop = top;
}
// What View > Rail items lists: every view in rail order, with a line between the groups.
const railChoices = () =>
  [...RAIL_GROUPS.map(([, views]) => views), ['Trash']].flatMap((views, i) => [
    ...(i ? ['-'] : []),
    ...views.map(v => ({
      name: binderName(v),
      on: railShows(v),
      fixed: v === 'Write' && 'Write always stays on the rail',
      choose: on => setRailItem(v, on)
    }))
  ]);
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
  const open = !prefs.rcol;
  const button = v => {
    const label = binderName(v),
      on = view === v,
      keys = screenKeys(v),
      tip = keys ? label + ' (' + keys + ')' : label;
    return h(
      'button',
      {
        className: 'rail-button' + (on ? ' on' : ''),
        title: tip,
        'aria-label': label,
        'aria-current': on ? 'page' : null,
        'data-view': v,
        onclick: () => goView(v)
      },
      railIcon(RAIL_ICONS[v]),
      open ? h('span', { className: 'rail-label' }, label) : null
    );
  };
  // Each group opens with its name when expanded. Collapsed, a short rule sits between groups. A group with
  // nothing on the rail has neither.
  const groups = RAIL_GROUPS.map(([name, views]) => [name, views.filter(railShows)]).filter(g => g[1].length);
  const rail = h(
    'div',
    { className: 'rail' + (open ? ' open' : ''), role: 'navigation', 'aria-label': 'Views' },
    groups.map(([name, views], i) => [
      open
        ? h('p', { className: 'rail-heading' }, name)
        : i
          ? h('span', { className: 'rail-divider', 'aria-hidden': 'true' })
          : null,
      views.map(button)
    ]),
    h('span', { className: 'rail-spacer' }),
    // Trash and the toggle stay pinned at the foot while the views above them scroll in a short window.
    h(
      'div',
      { className: 'rail-foot' },
      railShows('Trash') ? button('Trash') : null,
      // One button collapses and expands the rail, in the same place, its arrow pointing the way it goes.
      h(
        'button',
        {
          className: 'rail-button rail-toggle',
          title: (open ? 'Collapse' : 'Expand') + ' (Ctrl+[)',
          'aria-label': open ? 'Collapse' : 'Expand',
          'aria-expanded': String(open),
          onclick: toggleRail
        },
        railIcon(open ? '<path d="M12.5 5l-5 5 5 5"/>' : '<path d="M7.5 5l5 5-5 5"/>'),
        open ? h('span', { className: 'rail-label' }, 'Collapse') : null
      )
    )
  );
  main.prepend(rail);
}
