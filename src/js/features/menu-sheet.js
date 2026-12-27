// Screens opened from the menus: Templates, Export, Trash, Search, Page view, Help, Writing statistics, Revisit
// and Polish. Each fills the window as the views in the rail do. Back, or Esc, returns to the screen before it and
// in the end to your work, with the page and the cursor where you left them.
'use strict';

const MENU_SCREENS = new Set(['Templates', 'Build', 'Trash', 'Search', 'Pages', 'Help', 'Stats', 'Revisit', 'Polish']);
const SCREEN_NAMES = { Build: 'Export', Pages: 'Page view', Stats: 'Writing statistics' };
const screenName = v => SCREEN_NAMES[v] || binderName(v);

// The work you came from, for Back and for what Ctrl+N makes.
const workScreen = () => (backTo && !MENU_SCREENS.has(backTo) ? backTo : 'Write');

// Remembers the menu screens on the way to this one.
function noteScreens(from, to) {
  if (!MENU_SCREENS.has(to)) {
    uiState.screensBefore = [];
    uiState.templateFromSettings = false;
    return;
  }
  if (uiState.goingBack) return;
  if (!MENU_SCREENS.has(from)) uiState.screensBefore = [];
  else {
    // Going on to a screen you already passed through, as between Page view and Export, is not a longer way back.
    const before = [...uiState.screensBefore, from],
      seen = before.indexOf(to);
    uiState.screensBefore = seen < 0 ? before : before.slice(0, seen);
  }
}
function goBack() {
  const before = uiState.screensBefore || [],
    // A category's template opened from Settings goes back to Settings.
    toSettings = view === 'Templates' && uiState.templateFromSettings;
  uiState.templateFromSettings = false;
  view = before.length ? before.pop() : workScreen();
  uiState.goingBack = true;
  try {
    render();
  } finally {
    uiState.goingBack = false;
  }
  if (toSettings) openSettings('Organize');
}

// The bar at the top of a screen: Back where there is somewhere to go back to, the screen's name, then its tools.
function screenBar(...tools) {
  return h(
    'div',
    { className: 'view-toolbar page-strip' },
    MENU_SCREENS.has(view) ? makeButton('\u2039 Back', goBack, 'small-button strip-back') : null,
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
