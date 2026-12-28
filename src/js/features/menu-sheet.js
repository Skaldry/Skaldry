// Screens opened from the menus: Templates, Front and back matter, Export, Trash, Search, Page view, Help, Writing
// statistics, Revisit and Polish. Each fills the window as the views in the rail do. Esc returns to the screen before it, as Back does
// (go-back.js).
'use strict';

const MENU_SCREENS = new Set([
  'Templates',
  'Book pages',
  'Build',
  'Trash',
  'Search',
  'Pages',
  'Help',
  'Stats',
  'Revisit',
  'Polish'
]);
const SCREEN_NAMES = {
  'Book pages': 'Front and back matter',
  Build: 'Export',
  Pages: 'Page view',
  Stats: 'Writing statistics'
};
const screenName = v => SCREEN_NAMES[v] || binderName(v);

// The work you came from, for what Ctrl+N makes.
const workScreen = () => (backTo && !MENU_SCREENS.has(backTo) ? backTo : 'Write');

// The bar at the top of a screen: the screen's name, then its tools.
function screenBar(...tools) {
  return h(
    'div',
    { className: 'view-toolbar page-strip' },
    h('h1', { className: 'view-title' }, screenName(view)),
    tools
  );
}
// A choice between two or three views of a screen, as tabs in its bar.
const barTabs = (options, chosen, choose) =>
  h(
    'div',
    { className: 'seg compact' },
    options.map(([k, name]) => makeButton(name, () => choose(k), chosen === k ? 'on' : ''))
  );
const drawScreen = (main, bar, ...page) => main.append(h('section', { className: 'screen' }, bar, page));

// Esc goes back. Whatever is open on the screen closes first, and in a field the first Esc leaves the field.
document.addEventListener(
  'keydown',
  e => {
    if (e.key !== 'Escape' || e.isComposing || !MENU_SCREENS.has(view)) return;
    const at = document.activeElement;
    if (
      openMenu ||
      contextMenu ||
      mentionPicker ||
      windowOpen() ||
      onMenuBar() ||
      at === searchInput ||
      document.body.classList.contains('focus') ||
      document.querySelector('details.pop[open]')
    )
      return;
    e.preventDefault();
    e.stopPropagation();
    if (uiState.find) return closeFind();
    const field = typing() && !at.matches('.screen-search, [type="checkbox"], [type="radio"]');
    if (field) at.blur();
    else goBack();
  },
  true
);
