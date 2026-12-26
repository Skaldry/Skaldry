// The header row of a Codex sidebar: the view's name, then small icon buttons for a new entry
// (the type's rail icon with a +), a new category, and sorting.
'use strict';

// A small + in the bottom-right corner; the circle behind it clears the icon's lines.
const PLUS_BADGE =
  '<circle class="badge-knockout" cx="15.5" cy="15.5" r="4.2"/><path d="M15.5 13.2v4.6M13.2 15.5h4.6"/>';
const RESEARCH_ICONS = {
  file: '<path d="M5 2.5h6.5l3.5 3.5v11.5H5z"/><path d="M11.5 2.5V6H15"/>',
  link: '<path d="M8.6 11.4a3 3 0 0 0 4.2 0l2.4-2.4a3 3 0 0 0-4.2-4.2l-1 1"/><path d="M11.4 8.6a3 3 0 0 0-4.2 0l-2.4 2.4a3 3 0 0 0 4.2 4.2l1-1"/>'
};

function plusIconButton(label, iconPaths, onclick, extraClass) {
  const b = h('button', {
    className: 'nav-icon-button' + (extraClass ? ' ' + extraClass : ''),
    title: label,
    'aria-label': label,
    onclick
  });
  b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true">' + iconPaths + PLUS_BADGE + '</svg>';
  return b;
}

// While a type has no entries the page offers the first one, so the button for it waits here (#80).
function sidebarHeader(type, choose, empty) {
  const buttons =
    type === 'research'
      ? [
          empty
            ? null
            : plusIconButton('Add files', RESEARCH_ICONS.file, () => addResearchFiles(choose), 'research-add'),
          plusIconButton('Add a web link', RESEARCH_ICONS.link, () => addResearchLink(choose), 'research-add')
        ]
      : empty
        ? null
        : plusIconButton(
            'New ' + LABEL[type].toLowerCase(),
            RAIL_ICONS[VIEWS[type]],
            () => choose(createRecord(type)),
            'new-entry-button'
          );
  return h(
    'div',
    { className: 'nav-header' },
    h('span', { className: 'nav-title' }, VIEWS[type]),
    h('span', { className: 'nav-header-buttons' }, buttons)
  );
}

// Moves the sidebar's New category and sort buttons into the header row, after the new-entry icon.
function gatherHeaderButtons(nav) {
  const row = nav.querySelector('.nav-header-buttons');
  if (!row) return;
  // New entry, then New category, then sort.
  for (const selector of [':scope > .new-category-button', ':scope > .sort-menu']) {
    const el = nav.querySelector(selector);
    if (el) row.append(el);
  }
}
