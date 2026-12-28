// Keeps the cursor where the writer left it. Menus, Find, windows and every redraw of the page take it away.
'use strict';

// Where typing would go now, in a form that outlives a redraw: an editor by its id with line and character,
// a title by its record. Anything else is only good while it stays on the page.
function cursorNow() {
  const el = document.activeElement;
  if (!el || el === document.body || el === searchInput || el.closest('.menubar,.findbar,.write-bar')) return null;
  if (isWriting(el)) return { el, key: el.historyKey, spots: cursorIn(el) };
  if (/^(INPUT|TEXTAREA)$/.test(el.tagName))
    return { el, title: el.dataset.rid, from: el.selectionStart, to: el.selectionEnd };
  return { el };
}
function fieldOf({ el, key, title }) {
  if (el.isConnected) return el;
  if (key) return [...document.querySelectorAll('[contenteditable="true"]')].find(x => x.historyKey === key);
  return title && document.querySelector('textarea.title[data-rid="' + title + '"]');
}
// With a window open, only what is in that window can have the cursor.
function inFront(el) {
  const top =
    [...document.querySelectorAll('.scrim')].pop() || [...document.querySelectorAll('.sheet-scrim')].pop();
  return !top || top.contains(el);
}
// Puts the cursor back, unless it has already gone somewhere else.
function putCursor(c) {
  const el = c && document.activeElement === document.body && fieldOf(c);
  if (!el || !inFront(el)) return;
  el.focus({ preventScroll: true });
  if (c.spots) selectRange(...pointAt(el, c.spots[0]), ...pointAt(el, c.spots[1]));
  else if (c.from != null) el.setSelectionRange(c.from, c.to);
}

// --- through a redraw ---
// render() calls these before and after it draws. The cursor of the page you were working on waits in workCursor
// while a menu screen such as Help is open.
let pageDrawn = '',
  heldCursor = null,
  workCursor = null;
const onMenuScreen = page => MENU_SCREENS.has(page.split('|')[0]);
function holdCursor() {
  const c = cursorNow();
  if (c && c.el.closest('main,.task-sheet')) heldCursor = { page: pageDrawn, c };
}
function returnCursor() {
  const before = pageDrawn,
    held = heldCursor;
  heldCursor = null;
  pageDrawn = view + '|' + (uiState[view] || '');
  if (MENU_SCREENS.has(view)) {
    if (!onMenuScreen(before)) workCursor = held;
  }
  const c = [held, workCursor].find(x => x && x.page === pageDrawn);
  if (!MENU_SCREENS.has(view)) workCursor = null;
  if (returning && returning.cursor) putCursor(returning.cursor);
  else if (c) putCursor(c.c);
}

// --- menus ---
// The letter that opens each menu with Alt, as Windows and Ubuntu have them. Format is O because File has F.
const MENU_LETTERS = { File: 'F', Edit: 'E', View: 'V', Format: 'o', Help: 'H' };
let menuCursor = null;
const showMenuLetters = on => document.documentElement.classList.toggle('menu-letters', on && !isMac());
function menuName(n) {
  const at = isMac() ? -1 : n.indexOf(MENU_LETTERS[n]);
  return at < 0 ? n : [n.slice(0, at), h('u', {}, n[at]), n.slice(at + 1)];
}
// Alt on its own goes to the menu bar and opens nothing, as in other Windows apps. The arrow keys, Enter or a
// menu's letter go on from there.
const onMenuBar = () => !openMenu && !!document.activeElement.closest('.menubar');
const menuFor = key =>
  Object.keys(MENU_LETTERS).find(n => MENU_LETTERS[n].toLowerCase() === key.toLowerCase());
// Focus mode hides the menus.
const menusHidden = () => document.body.classList.contains('focus');
function goToMenuBar(n = 0) {
  if (menusHidden()) return;
  if (!onMenuBar()) menuCursor = cursorNow();
  showMenuLetters(true);
  const names = document.querySelectorAll('.menubar > .menu-item > button');
  names[(n + names.length) % names.length].focus();
}
function menuBarKey(e) {
  if (e.ctrlKey || e.metaKey || ['Shift', 'Control', 'Meta'].includes(e.key)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const names = Object.keys(MENU_LETTERS),
    i = names.indexOf(document.activeElement.textContent),
    name = menuFor(e.key);
  if (name) showMenu(name, true);
  else if (e.key === 'ArrowRight') goToMenuBar(i + 1);
  else if (e.key === 'ArrowLeft') goToMenuBar(i - 1);
  else if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) showMenu(names[i], true);
  else if (e.key === 'Escape' || e.key === 'Tab') hideMenu();
}
function showMenu(name, withKeys) {
  if (menusHidden()) return;
  if (!openMenu && !onMenuBar()) menuCursor = cursorNow();
  openMenu = name;
  drawHeader();
  if (!withKeys) return;
  showMenuLetters(true);
  focusItem(0);
}
function hideMenu() {
  const c = menuCursor;
  menuCursor = openMenu = null;
  showMenuLetters(false);
  drawHeader();
  putCursor(c);
}
