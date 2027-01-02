// One button above the list on Write and every Codex screen that folds all of it at once: chapters, categories,
// folders and entries with others inside them. While anything is open it closes everything, and then it opens
// everything. What is folded lasts until the project closes, as it does when you fold one by hand.
'use strict';

const CLOSE_ALL_ICON = '<path d="M6 3.5l4 4 4-4M6 16.5l4-4 4 4"/>',
  OPEN_ALL_ICON = '<path d="M6 7.5l4-4 4 4M6 12.5l4 4 4-4"/>';

// Everything in the list on screen that can fold, as [where its state is kept, its key].
function foldsInList() {
  if (!ready) return [];
  if (view === 'Write')
    return [...bookChapters().filter(hasKids).map(c => c.id), ...(unassignedScenes().length ? [NOT_ASSIGNED] : [])].map(
      id => ['ncl', id]
    );
  const type = Object.keys(VIEWS).find(t => VIEWS[t] === view);
  if (!type || !LABEL[type] || !recordsOf(type).length) return [];
  const out = recordsOf(type)
      .filter(hasKids)
      .map(x => ['ncl', x.id]),
    cats = SECTION_TYPES.has(type) ? categoriesOf(type) : [];
  if (!cats.length) return out;
  if (recordsOf(type).some(x => !parentOf(x) && !x.cat)) out.push(['gcol', type + ':']);
  for (const cat of cats) {
    out.push(['gcol', type + ':' + cat]);
    for (const folder of foldersOf(type, cat)) out.push(['gcol', type + ':' + cat + '/' + folder]);
  }
  return out;
}
const foldedIn = ([kept, key]) => !!(uiState[kept] && uiState[kept][key]);
const anyOpenIn = folds => folds.some(f => !foldedIn(f));
function foldAll() {
  const folds = foldsInList(),
    close = anyOpenIn(folds),
    fromButton = document.activeElement && document.activeElement.classList.contains('fold-all');
  if (!folds.length) return;
  for (const [kept, key] of folds) (uiState[kept] = uiState[kept] || {})[key] = close;
  render();
  const button = fromButton && document.querySelector('main .fold-all');
  if (button) button.focus();
}
// Null while the list has nothing to fold.
function foldAllButton() {
  const folds = foldsInList();
  if (!folds.length) return null;
  const open = anyOpenIn(folds);
  return headerIconButton(open ? 'Collapse all' : 'Expand all', open ? CLOSE_ALL_ICON : OPEN_ALL_ICON, foldAll, 'fold-all');
}
document.addEventListener(
  'keydown',
  e => {
    if (!ready || e.repeat || windowOpen() || !appKey(e, 'a') || !foldsInList().length) return;
    e.preventDefault();
    e.stopPropagation();
    foldAll();
  },
  true
);
