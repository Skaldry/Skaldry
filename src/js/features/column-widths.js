// Column widths in the Outline table. Until one is resized the columns start at the widths below, and the
// summary takes the room that is left. From then on each has a set width, as in Explorer and Finder. Either
// way the table scrolls sideways when it outgrows the page. Widths are kept by column in prefs.ocw, on this
// computer, so nothing in the project changes.
'use strict';

const COLUMN_MIN = 60, // narrowest a column can go
  COLUMN_START = {
    scene: 150,
    status: 118,
    summary: 260,
    pov: 124,
    characters: 170,
    plot: 176,
    place: 124,
    time: 130,
    accomplishments: 190
  },
  COLUMN_OTHER = 140, // the chapter and your own fields
  COLUMN_FIT = 480, // widest a double-click makes a column
  COLUMN_STEP = 16; // one press of Shift with an arrow

const columnsResized = () => Object.keys(prefs.ocw || {}).length > 0;

// The widths on screen now, by column.
const columnsNow = table =>
  Object.fromEntries(
    [...table.querySelectorAll('thead th')].map(th => [
      th.dataset.column,
      Math.round(th.getBoundingClientRect().width)
    ])
  );
function setColumns(table, widths) {
  const sized = Object.keys(widths || {}).length > 0;
  let total = 0;
  table.querySelectorAll('col').forEach(col => {
    const key = col.dataset.column,
      w = (sized && widths[key]) || COLUMN_START[key] || COLUMN_OTHER;
    col.style.width = !sized && key === 'summary' ? '' : w + 'px';
    total += w;
  });
  table.style.width = sized ? total + 'px' : '';
  table.style.minWidth = sized ? '0' : total + 'px';
}
// Columns off the table for now keep the widths they had.
const keepColumns = widths => setPref('ocw', { ...prefs.ocw, ...widths });

function resizeColumn(table, key, width) {
  const widths = { ...columnsNow(table), [key]: Math.max(COLUMN_MIN, Math.round(width)) };
  setColumns(table, widths);
  keepColumns(widths);
}
function resetColumns() {
  setPref('ocw', {});
  render();
}
// Wide enough for the longest line in the column, up to COLUMN_FIT.
function fitColumn(table, key) {
  const widths = columnsNow(table),
    col = [...table.querySelectorAll('col')].find(c => c.dataset.column === key);
  col.style.width = '';
  table.classList.add('measuring');
  const needed = columnsNow(table)[key] + 1;
  table.classList.remove('measuring');
  setColumns(table, widths);
  resizeColumn(table, key, Math.min(COLUMN_FIT, needed));
}

// The grip at the right of a heading.
function columnHandle(key) {
  const handle = h('span', {
    className: 'column-handle',
    title: 'Drag to resize. Double-click to fit.'
  });
  handle.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    const table = handle.closest('table'),
      widths = columnsNow(table),
      was = widths[key],
      from = e.clientX;
    let moved = false;
    const move = ev => {
      if (!moved && ev.clientX === from) return;
      moved = true;
      widths[key] = Math.max(COLUMN_MIN, Math.round(was + ev.clientX - from));
      setColumns(table, widths);
    };
    const stop = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', stop);
      handle.removeEventListener('pointercancel', stop);
      handle.classList.remove('drag');
      document.body.classList.remove('resizing');
      if (moved) keepColumns(widths);
    };
    if (handle.setPointerCapture) handle.setPointerCapture(e.pointerId);
    handle.classList.add('drag');
    document.body.classList.add('resizing');
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
  });
  // Without this a double-click also selects the words beside it.
  handle.addEventListener('mousedown', e => e.preventDefault());
  handle.addEventListener('dblclick', () => fitColumn(handle.closest('table'), key));
  return handle;
}
// Shift with the left or right arrow, on a heading.
function columnKeys(e) {
  const step = { ArrowLeft: -COLUMN_STEP, ArrowRight: COLUMN_STEP }[e.key];
  if (!step || !e.shiftKey || modKey(e) || e.altKey) return;
  e.preventDefault();
  const th = e.currentTarget.closest('th');
  resizeColumn(th.closest('table'), th.dataset.column, th.getBoundingClientRect().width + step);
}
