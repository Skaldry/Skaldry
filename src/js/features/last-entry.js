// A Codex screen, or the idea boards, opens on the entry that was open there last. This computer remembers it for each project, in
// its own storage; nothing about it is written to the project's files.
'use strict';

const LAST_ENTRIES = 'skaldry-last-entries',
  // Projects remembered, the ones used longest ago dropped first.
  LAST_ENTRIES_KEPT = 20;

function lastEntries() {
  try {
    return JSON.parse(localStorage.getItem(LAST_ENTRIES)) || {};
  } catch (e) {
    return {};
  }
}
const lastEntryOf = type => (lastEntries()[store.where()] || {})[type];
function rememberEntry(type, id) {
  const { [store.where()]: mine = {}, ...others } = lastEntries();
  if (mine[type] === id) return;
  try {
    localStorage.setItem(
      LAST_ENTRIES,
      JSON.stringify({
        ...Object.fromEntries(Object.entries(others).slice(1 - LAST_ENTRIES_KEPT)),
        [store.where()]: { ...mine, [type]: id }
      })
    );
  } catch (e) {}
}

// Where the open entry sits in each list, so that the one after it opens when it is deleted.
function notePlace(type, nav) {
  const rows = [...nav.querySelectorAll('[data-id]')];
  uiState.entryPlace = { ...uiState.entryPlace, [type]: rows.findIndex(row => row.classList.contains('on')) };
}
// The entry to open when none is: the next one down after a deletion, otherwise the first in the list.
function entryNearby(type) {
  const rows = h('nav', {}, sectionNav(type, null, () => {})).querySelectorAll('[data-id]'),
    place = Math.max(0, (uiState.entryPlace || {})[type] || 0),
    row = rows[Math.min(place, rows.length - 1)];
  // With every category closed the list shows no entries.
  return row ? row.dataset.id : (sortRecs(type, recordsOf(type))[0] || {}).id;
}
// Called before a screen is drawn. Leaves a screen without entries as it is.
function settleEntry() {
  const type = view === IDEA_VIEW ? 'ideaboard' : Object.keys(VIEWS).find(t => VIEWS[t] === view);
  if (!type) return;
  if (type === 'ideaboard') startIdeaBoards();
  const isOpen = id => records[id] && records[id].type === type && !records[id].trashed;
  if (!isOpen(uiState[view])) {
    const seen = uiState.entryPlace && type in uiState.entryPlace,
      last = !seen && lastEntryOf(type),
      id = isOpen(last) ? last : entryNearby(type);
    if (!id) return;
    uiState[view] = id;
  }
  rememberEntry(type, uiState[view]);
}
