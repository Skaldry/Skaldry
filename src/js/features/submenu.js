// A menu inside a menu, for a list of things to tick, such as View > Rail items. It opens beside its row on a
// click, on hover, or with the Right arrow, and stays open while you tick. The Left arrow or Esc closes it.
'use strict';

const openSubmenu = () => document.querySelector('.menubar .submenu');
const submenuRow = () => document.querySelector('.menubar .has-submenu[aria-expanded="true"]');
// The commands the arrow keys move through: the submenu's while the focus is in it, otherwise the menu's.
function menuCommands() {
  const sub = openSubmenu(),
    list = sub && sub.contains(document.activeElement) ? sub : document.querySelector('.menubar .menu-list');
  return list ? [...list.querySelectorAll(':scope > button:not(:disabled)')] : [];
}

// The row that opens a submenu, from { name, choices } in menus().
function submenuParent({ name, choices }) {
  const row = h(
    'button',
    {
      role: 'menuitem',
      className: 'has-submenu',
      'aria-haspopup': 'menu',
      'aria-expanded': 'false',
      // A click made with Enter or Space has no detail, and takes the focus along.
      onclick: e => showSubmenu(row, !e.detail)
    },
    h('span', {}, name),
    h('kbd', { className: 'submenu-arrow' }, '\u203a')
  );
  row.choices = choices;
  return row;
}

let submenuTimer = null;
function closeSubmenu(withKeys) {
  clearTimeout(submenuTimer);
  const row = submenuRow(),
    sub = openSubmenu();
  if (!sub) return;
  sub.remove();
  row.setAttribute('aria-expanded', 'false');
  if (withKeys) row.focus();
}
// row.choices() lists what to tick: { name, on, choose(on), fixed }, or '-' for a line. fixed says why a choice
// can't be changed.
function showSubmenu(row, withKeys) {
  clearTimeout(submenuTimer);
  if (submenuRow() !== row) {
    closeSubmenu();
    const list = h(
      'div',
      {
        className: 'menu-list submenu',
        role: 'menu',
        'aria-label': row.firstChild.textContent,
        onmousedown: e => e.preventDefault(),
        onmouseenter: () => clearTimeout(submenuTimer)
      },
      row.choices().map(c => (c === '-' ? h('hr') : submenuChoice(c)))
    );
    row.setAttribute('aria-expanded', 'true');
    row.closest('.menu-item').append(list);
    placeSubmenu(row, list);
  }
  if (withKeys) openSubmenu().querySelector('button:not(:disabled)').focus();
}
function submenuChoice(c) {
  const tick = h('kbd', {}, c.on ? '\u2713' : ''),
    button = h(
      'button',
      {
        role: 'menuitemcheckbox',
        'aria-checked': String(c.on),
        disabled: !!c.fixed,
        title: c.fixed || '',
        onclick: () => {
          c.on = !c.on;
          button.setAttribute('aria-checked', String(c.on));
          tick.textContent = c.on ? '\u2713' : '';
          c.choose(c.on);
        }
      },
      h('span', {}, c.name),
      tick
    );
  return button;
}
// Beside its row, level with it. Near the foot of the window it moves up, and near the right edge it moves left.
function placeSubmenu(row, list) {
  const menu = row.parentElement,
    // The list is still growing into place, so its own rectangle is a little small.
    corner = row.closest('.menu-item').getBoundingClientRect(),
    inside = (at, from, size, room) => Math.max(8 - from, Math.min(at, room - 8 - size - from));
  list.style.left =
    inside(menu.offsetLeft + menu.offsetWidth - 4, corner.left, list.offsetWidth, innerWidth) + 'px';
  list.style.top =
    inside(menu.offsetTop + row.offsetTop - menu.scrollTop - 6, corner.top, list.offsetHeight, innerHeight) +
    'px';
}
// Resting on the row opens its submenu, and resting on another row closes it. The short wait lets the pointer cut
// across the rows between on its way in.
function hoverMenu(e) {
  const row = e.target.closest('button');
  if (!row || row === submenuRow()) return clearTimeout(submenuTimer);
  clearTimeout(submenuTimer);
  if (row.matches('.has-submenu')) submenuTimer = setTimeout(() => row.isConnected && showSubmenu(row), 150);
  else if (openSubmenu()) submenuTimer = setTimeout(closeSubmenu, 300);
}
// The arrow keys and Esc, where a submenu answers them before the menu does. True when it did.
function submenuKey(e) {
  const at = document.activeElement,
    inside = openSubmenu() && openSubmenu().contains(at);
  if (e.key === 'ArrowRight' && at.matches('.has-submenu')) showSubmenu(at, true);
  else if (inside && (e.key === 'ArrowLeft' || e.key === 'Escape')) closeSubmenu(true);
  else {
    if (!inside && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) closeSubmenu();
    return false;
  }
  e.preventDefault();
  e.stopPropagation();
  return true;
}
