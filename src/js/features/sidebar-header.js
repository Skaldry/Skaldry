// The header row of a Codex sidebar, or of the list of idea boards: the view's name, then small icon buttons for a new entry
// (the type's rail icon with a +), a new category, and sorting. Characters also have the name generator.
'use strict';

// A small + in the bottom-right corner; the circle behind it clears the icon's lines.
const PLUS_BADGE =
  '<circle class="badge-knockout" cx="15.5" cy="15.5" r="4.2"/><path d="M15.5 13.2v4.6M13.2 15.5h4.6"/>';
const RESEARCH_ICONS = {
  document: '<path d="M5 2.5h6.5l3.5 3.5v11.5H5z"/><path d="M11.5 2.5V6H15M7.5 9h5M7.5 12h3.5"/>',
  file: '<path d="M10 2.5v8.5M6.8 5.7L10 2.5l3.2 3.2"/><path d="M3.5 10.5v5.5h13v-5.5"/>',
  link: '<path d="M8.6 11.4a3 3 0 0 0 4.2 0l2.4-2.4a3 3 0 0 0-4.2-4.2l-1 1"/><path d="M11.4 8.6a3 3 0 0 0-4.2 0l-2.4 2.4a3 3 0 0 0 4.2 4.2l1-1"/>'
};

// A die: the names come up at random.
const NAMES_ICON =
  '<rect x="3.5" y="3.5" width="13" height="13" rx="2.5"/>' +
  [
    [7, 7],
    [13, 7],
    [10, 10],
    [7, 13],
    [13, 13]
  ]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".6"/>`)
    .join('');

function headerIconButton(label, iconPaths, onclick, extraClass) {
  const b = h('button', {
    className: 'nav-icon-button' + (extraClass ? ' ' + extraClass : ''),
    title: label,
    'aria-label': label,
    onclick
  });
  b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true">' + iconPaths + '</svg>';
  return b;
}
const plusIconButton = (label, iconPaths, onclick, extraClass) =>
  headerIconButton(label, iconPaths + PLUS_BADGE, onclick, extraClass);

// While a type has no entries the page offers the first one, so the button for it waits here (#80). Research has
// three ways to start, so its buttons stay together here and its empty page points to them.
function sidebarHeader(type, choose, empty) {
  const buttons = [
    empty && type !== 'research'
      ? null
      : plusIconButton(
          'New ' + newLabel(type),
          type === 'research' ? RESEARCH_ICONS.document : RAIL_ICONS[type === 'ideaboard' ? IDEA_VIEW : VIEWS[type]],
          () => choose(createRecord(type)),
          'new-entry-button'
        ),
    type === 'char'
      ? headerIconButton('Name generator', NAMES_ICON, openNameGenerator, 'names-button')
      : null,
    ...(type === 'research'
      ? [
          plusIconButton('Add files', RESEARCH_ICONS.file, () => addResearchFiles(choose), 'research-add'),
          plusIconButton('Add a web link', RESEARCH_ICONS.link, () => addResearchLink(choose), 'research-add')
        ]
      : [])
  ];
  return h(
    'div',
    { className: 'nav-header' },
    h('span', { className: 'nav-title' }, type === 'ideaboard' ? 'Idea boards' : VIEWS[type]),
    h('span', { className: 'nav-header-buttons' }, buttons)
  );
}

// Moves the sidebar's New category and sort buttons into the header row, after the new-entry icon. The button that
// folds the whole list comes last.
function gatherHeaderButtons(nav) {
  const row = nav.querySelector('.nav-header-buttons');
  if (!row) return;
  // New entry, then New category, then sort.
  for (const selector of [':scope > .new-category-button', ':scope > .sort-menu']) {
    const el = nav.querySelector(selector);
    if (el) row.append(el);
  }
  const fold = foldAllButton();
  if (fold) row.append(fold);
}
