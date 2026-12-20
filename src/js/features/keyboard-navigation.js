// Keyboard navigation, so the app can be driven without the mouse:
//   Sidebars, the Outline tree and table: Up and Down move, Home and End jump, F2 renames.
//   Board: Tab and Shift+Tab move between column titles, or between card titles;
//          Down from a column title goes to its first card.
'use strict';

const LIST_ITEMS = 'main nav [data-id], .outline-row[data-id], .outline-table-row[data-id]';
const isShown = el => !!(el.offsetParent || el.getClientRects().length) || el.style.display !== 'none';

// Moves focus within the same list (sidebar, outline tree or table) by step, or to an end.
function moveInList(current, step) {
  const container = current.closest('nav, .otree, tbody') || document,
    items = [...container.querySelectorAll(LIST_ITEMS)].filter(el => el.style.display !== 'none'),
    i = items.indexOf(current),
    next = step === 'first' ? items[0] : step === 'last' ? items[items.length - 1] : items[i + step];
  if (next) next.focus();
}

function moveBetween(current, selector, step) {
  const items = [...document.querySelectorAll(selector)],
    next = items[items.indexOf(current) + step];
  if (!next) return false;
  next.focus();
  if (next.select) next.select();
  return true;
}

document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const el = document.activeElement;
  if (!el || !el.matches) return;
  if (e.key === 'Tab' && el.matches('.col input.ch')) {
    if (moveBetween(el, '.col input.ch', e.shiftKey ? -1 : 1)) e.preventDefault();
    return;
  }
  if (e.key === 'Tab' && el.matches('.card input[data-sid]')) {
    if (moveBetween(el, '.card input[data-sid]', e.shiftKey ? -1 : 1)) e.preventDefault();
    return;
  }
  if (e.key === 'ArrowDown' && el.matches('.col input.ch')) {
    const first = el.closest('.col').querySelector('.card input[data-sid]');
    if (first) {
      e.preventDefault();
      first.focus();
      first.select();
    }
    return;
  }
  if (!el.matches(LIST_ITEMS)) return;
  const moves = { ArrowDown: 1, ArrowUp: -1, Home: 'first', End: 'last' };
  if (e.key in moves) {
    e.preventDefault();
    moveInList(el, moves[e.key]);
  } else if (e.key === 'F2') {
    e.preventDefault();
    startRename(el);
  }
});

// What Ctrl+N and File > New make on the screen in front, as [menu label, action]. A Codex screen
// makes an entry of its type, Timeline an event, Tasks a task; every other screen a scene in the
// current chapter. With a menu screen open (Help, Search...), the screen under it decides.
function newHere() {
  const v = MENU_SCREENS.has(view) && backTo ? backTo : view,
    type = Object.keys(VIEWS).find(t => VIEWS[t] === v),
    show = id => {
      view = v;
      uiState[v] = id;
      render();
    };
  if (type === 'research') return ['Add research files\u2026', () => addResearchFiles(show)];
  if (type) return ['New ' + LABEL[type].toLowerCase(), () => show(createRecord(type))];
  if (v === 'Timeline')
    return [
      'New event',
      () => {
        view = v;
        newEvent();
      }
    ];
  if (v === 'Tasks') return ['New task', () => newTask()];
  return ['New scene', newScene];
}

// Ctrl+N: new record of the kind on screen (newHere). Ctrl+Shift+N: new chapter. Ctrl+Shift+O: open in a new window.
// Ctrl+\: split view on or off.
document.addEventListener(
  'keydown',
  e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !ready) return;
    const key = e.key.toLowerCase();
    if (key === 'n') {
      e.preventDefault();
      if (e.shiftKey) return openRecord(createRecord('chapter'));
      newHere()[1]();
    } else if (e.key === '\\' && !e.shiftKey) {
      // Ctrl+\ turns split view on or off, as in most editors.
      e.preventDefault();
      const here = records[uiState.Write];
      if (view === 'Write' && here && here.type === 'scene') toggleSplit();
    } else if (key === 'o' && e.shiftKey) {
      e.preventDefault();
      const r = currentRecord();
      r ? openInNewWindow(r) : toast('Open a scene or record first');
    }
  },
  true
);
