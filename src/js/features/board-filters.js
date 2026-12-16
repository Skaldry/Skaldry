// Board filters: show only the scenes with certain characters, plots or locations.
// Choosing a plot includes its sub-plots, and choosing a location includes the places inside it.
'use strict';

// Every filter list is always present, including keywords, even on filters saved before keywords existed.
// The same object is kept and filled in place, so menus holding it stay in sync.
const boardFilters = () => {
  const f = (uiState.boardFilters = uiState.boardFilters || {});
  for (const key of ['char', 'plot', 'place', 'tag']) f[key] = f[key] || [];
  return f;
};
const filtersActive = () => Object.values(boardFilters()).some(list => list.length);
function sceneMatchesFilters(scene) {
  const f = boardFilters(),
    withChildren = ids => ids.flatMap(id => [id, ...descOf(id)]);
  if (f.char.length && !f.char.some(id => (scene.cast || []).includes(id) || scene.pov === id)) return false;
  if (f.plot.length && !withChildren(f.plot).some(id => (scene.plots || []).includes(id))) return false;
  if (f.place.length && !withChildren(f.place).includes(scene.loc)) return false;
  if (f.tag.length && !f.tag.some(name => (scene.tags || []).includes(name))) return false;
  return true;
}

// A button that opens a list of checkboxes, like the search type filter.
