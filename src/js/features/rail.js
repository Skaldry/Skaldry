// The rail down the left edge: every view, icons only or with labels.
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
    '<path d="M13.8 7.2l-5.9 5.9a1.6 1.6 0 0 0 2.3 2.3l6.4-6.4a3 3 0 0 0-4.3-4.3l-6.6 6.6a4.4 4.4 0 0 0 6.2 6.2l5.4-5.4"/>'
};
// The views in rail order. The Codex types show a count.
const RAIL_VIEWS = [
  'Write',
  'Free write',
  'Board',
  'Outline',
  'Timeline',
  'Tasks',
  'Revisit',
  'Characters',
  'Plots',
  'Locations',
  'World Notes',
  'Knowledge',
  'Research'
];
const RAIL_COUNT = {
  Characters: 'char',
  Plots: 'plot',
  Locations: 'place',
  'World Notes': 'note',
  Knowledge: 'fact',
  Research: 'research'
};
// Ctrl+1 to Ctrl+9 follow rail order. Free write, Tasks and Revisit have no number, so the others keep
// the ones they had.
const RAIL_UNNUMBERED = ['Free write', 'Tasks', 'Revisit'];
const RAIL_SHORTCUTS = RAIL_VIEWS.filter(v => !RAIL_UNNUMBERED.includes(v));
function goView(v) {
  view = v;
  render();
}
function drawRail() {
  const main = $('main');
  if (!main || main.querySelector('.rail')) return;
  const open = !!prefs.rail,
    icon = (paths, cls) => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 20 20');
      s.setAttribute('aria-hidden', 'true');
      if (cls) s.setAttribute('class', cls);
      s.innerHTML = paths;
      return s;
    };
  const rail = h(
    'div',
    {
      className: 'rail' + (open ? ' open' : ''),
      role: 'navigation',
      'aria-label': 'Views'
    },
    RAIL_VIEWS.map(v => {
      const k = RAIL_SHORTCUTS.indexOf(v),
        tip = k >= 0 && k < 9 ? v + ' (Ctrl+' + (k + 1) + ')' : v,
        b = h(
          'button',
          {
            className: 'rail-button' + (view === v ? ' on' : ''),
            title: tip,
            'aria-label': v,
            'aria-current': view === v ? 'page' : null,
            onclick: () => goView(v)
          },
          icon(RAIL_ICONS[v]),
          h(
            'span',
            {
              className: 'rail-label'
            },
            v
          ),
          RAIL_COUNT[v]
            ? h(
                'small',
                {
                  className: 'rail-count'
                },
                String(recordsOf(RAIL_COUNT[v]).length)
              )
            : null
        );
      return v === 'Characters'
        ? [
            h('span', {
              className: 'rail-divider',
              title: 'Codex',
              'aria-hidden': 'true'
            }),
            h(
              'small',
              {
                className: 'rail-heading'
              },
              'Codex'
            ),
            b
          ]
        : b;
    }),
    h('span', {
      className: 'rail-spacer'
    }),
    h(
      'button',
      {
        className: 'rail-button rail-toggle',
        title: open ? 'Hide labels' : 'Show labels',
        'aria-label': open ? 'Hide labels' : 'Show labels',
        'aria-expanded': String(open),
        onclick: () => {
          setPref('rail', !open);
          render();
        }
      },
      icon(open ? '<path d="M12.5 5 7.5 10l5 5"/>' : '<path d="M7.5 5l5 5-5 5"/>'),
      h(
        'span',
        {
          className: 'rail-label'
        },
        'Hide labels'
      )
    )
  );
  main.prepend(rail);
}
