// Reordering scenes and chapters: one place that every view (Board, Outline, Write sidebar) uses.
// Scenes:
// A move only changes the scene's chapter and the order numbers of the scenes in that chapter, so
// nothing is copied or lost. The chapter is renumbered 1, 2, 3... so repeated moves never pile up
// equal or fractional numbers, and only scenes whose number actually changes are saved.
'use strict';

// A scene can also have no chapter. It stays in the project and shows under "Unassigned" in the
// Write list, the Board and the Outline, but not in the book: export and the book's word count
// leave it out. On disk it lives in manuscript/00 Unfiled. Its parent is '' (or, for scenes made
// outside Skaldry, a chapter that no longer exists). NOT_ASSIGNED stands for that group wherever a
// column or row needs an id.
const NOT_ASSIGNED = '__unassigned';
function inChapter(s) {
  const c = records[s.parent];
  return !!c && !c.trashed && c.type === 'chapter';
}
const unassignedScenes = () => recordsOf('scene').filter(s => !inChapter(s));
const chapterKey = s => (inChapter(s) ? s.parent : '');
const chapterNameOf = s => (inChapter(s) ? records[s.parent].name : 'Unassigned');

function chapterScenes(chapterId) {
  return chapterId ? recordsOf('scene').filter(s => s.parent === chapterId) : unassignedScenes();
}

// Put a scene into a chapter, just before another scene of that chapter, or at the end when no
// scene is given (or the given one is not in that chapter). A chapterId of '' means Unassigned.
function placeScene(id, chapterId, beforeId) {
  if (chapterId === NOT_ASSIGNED) chapterId = '';
  const scene = records[id],
    chapter = records[chapterId];
  if (!scene || scene.type !== 'scene' || beforeId === id) return false;
  if (chapterId && (!chapter || chapter.type !== 'chapter')) return false;
  const list = chapterScenes(chapterId).filter(s => s.id !== id),
    at = list.findIndex(s => s.id === beforeId);
  list.splice(at < 0 ? list.length : at, 0, scene);
  const from = chapterKey(scene);
  if (scene.parent !== chapterId) {
    // The scene's file moves to another folder, so keep a copy of its text in its history first.
    if (!chapterId) saveVersion(id, scene.text, 'Before removing from chapter');
    setField(id, 'parent', chapterId);
  }
  // The chapter it left closes the gap.
  if (from !== chapterId) renumber(chapterScenes(from));
  list.forEach((s, i) => {
    if (s.order !== i + 1) setField(s.id, 'order', i + 1);
  });
  return true;
}

// Move a scene to just before (or just after) another scene in the book, taking on its chapter.
function moveSceneNextTo(id, otherId, after) {
  const other = records[otherId];
  if (!other || other.type !== 'scene' || otherId === id) return false;
  const ch = chapterKey(other);
  if (!after) return placeScene(id, ch, otherId);
  const list = chapterScenes(ch).filter(s => s.id !== id),
    next = list[list.findIndex(s => s.id === otherId) + 1];
  return placeScene(id, ch, next ? next.id : null);
}

// Take a scene out of its chapter (to the end of Unassigned), with Undo. Used by the scene's
// right-click menu, Edit > Unassign scene (Ctrl+Shift+U) and the Board card's menu.
function unassignScene(id) {
  const s = records[id];
  if (!s || s.type !== 'scene' || s.trashed || !inChapter(s)) return false;
  const from = s.parent,
    sibs = chapterScenes(from),
    next = sibs[sibs.findIndex(x => x.id === id) + 1];
  placeScene(id, '');
  render();
  toast((s.name || 'Scene') + ' moved to Unassigned', 'Undo', () => {
    if (records[from] && !records[from].trashed) placeScene(id, from, next && next.id);
    render();
  });
  return true;
}
// The Chapter picker in a scene's panel (Write and Outline). Unassigned comes first; picking a
// chapter puts the scene at its end.
function chapterPick(scene) {
  return selectField(
    'Chapter',
    chapterKey(scene),
    [['', 'Unassigned'], ...bookChapters().map(c => [c.id, c.name])],
    v => {
      if (v === chapterKey(scene)) return;
      if (!v) return unassignScene(scene.id);
      placeScene(scene.id, v);
      render();
    }
  );
}
// The scene that Unassign scene acts on: the focused list row or card, else the open scene.
function sceneToUnassign() {
  const f = recordFrom(document.activeElement),
    x = f && f.type === 'scene' ? f : currentRecord();
  return x && x.type === 'scene' && inChapter(x) ? x : null;
}

// Chapters: a chapter dropped next to another takes on that chapter's act (and book, in a series) and
// the chapters of that act are renumbered 1, 2, 3... the same way scenes are.
function chapterGroup(c) {
  return allChapters().filter(
    o => (!seriesOn() || o.book === c.book) && (!actsOn() || actOf(o) === actOf(c))
  );
}
function renumber(list) {
  list.forEach((x, i) => {
    if (x.order !== i + 1) setField(x.id, 'order', i + 1);
  });
}
function placeChapter(id, otherId, after) {
  const ch = records[id],
    other = records[otherId];
  if (!ch || ch.type !== 'chapter' || !other || other.type !== 'chapter' || id === otherId) return false;
  if (seriesOn() && ch.book !== other.book) setField(id, 'book', other.book);
  if (actsOn() && actOf(ch) !== actOf(other)) setField(id, 'act', actOf(other) ? other.act : '');
  const list = chapterGroup(other).filter(c => c.id !== id);
  list.splice(list.findIndex(c => c.id === otherId) + (after ? 1 : 0), 0, ch);
  renumber(list);
  return true;
}
// A chapter dropped on an act heading goes to the end of that act.
function chapterToAct(id, actId) {
  const ch = records[id],
    act = records[actId];
  if (!ch || ch.type !== 'chapter' || !act || act.type !== 'act') return false;
  if (ch.act !== actId) setField(id, 'act', actId);
  if (seriesOn() && act.book && ch.book !== act.book) setField(id, 'book', act.book);
  const list = chapterGroup(ch).filter(c => c.id !== id);
  renumber([...list, ch]);
  return true;
}

// The drop marks every list uses: a line above or below a row when the item lands beside it, and a
// highlight when it goes inside (a scene into a chapter, a record into a category or folder).
function dropHalf(e, el) {
  const r = el.getBoundingClientRect();
  return r.height && e.clientY > r.top + r.height / 2 ? 'after' : 'before';
}
function markDrop(el, mode) {
  clearDropMarks();
  el.classList.add(mode === 'before' ? 'drop-before' : mode === 'after' ? 'drop-after' : 'drop-target');
}

// Drag rows that carry data-id to reorder scenes and chapters. A scene dropped on a scene goes before
// it (after it on its lower half); on a chapter it goes to that chapter's end. A chapter dropped on a
// chapter goes before or after it; on an act heading it goes to the end of that act.
let rowDrag = null;
function rowDropMode(e, row) {
  const x = records[row.dataset.id],
    y = records[rowDrag];
  // The Unassigned heading takes scenes, the same as a chapter does.
  if (row.dataset.id === NOT_ASSIGNED) return y && y.type === 'scene' ? 'inside' : null;
  if (!x || !y || x.id === y.id) return null;
  if (y.type === 'scene') return x.type === 'scene' ? dropHalf(e, row) : x.type === 'chapter' ? 'inside' : null;
  if (y.type === 'chapter') return x.type === 'chapter' ? dropHalf(e, row) : x.type === 'act' ? 'inside' : null;
  return null;
}
function wireSceneRowDrag(container, selector) {
  container.querySelectorAll(selector).forEach(row => {
    const x = records[row.dataset.id] || (row.dataset.id === NOT_ASSIGNED && { id: NOT_ASSIGNED, type: 'none' });
    if (!x || !/^(scene|chapter|act|none)$/.test(x.type)) return;
    if (/^(scene|chapter)$/.test(x.type)) {
      row.draggable = true;
      row.addEventListener('dragstart', e => {
        rowDrag = x.id;
        e.dataTransfer.setData('text', 'scene-row|' + x.id);
        e.dataTransfer.effectAllowed = 'move';
        row.classList.add('dragging');
      });
      row.addEventListener('dragend', () => {
        rowDrag = null;
        row.classList.remove('dragging');
        clearDropMarks();
      });
    }
    row.addEventListener('dragover', e => {
      const mode = rowDropMode(e, row);
      if (!mode) return;
      e.preventDefault();
      markDrop(row, mode);
    });
    row.addEventListener('dragleave', e => {
      if (!row.contains(e.relatedTarget)) row.classList.remove('drop-target', 'drop-before', 'drop-after');
    });
    row.addEventListener('drop', e => {
      const mode = rowDropMode(e, row),
        id = rowDrag;
      clearDropMarks();
      if (!mode) return;
      e.preventDefault();
      e.stopPropagation();
      rowDrag = null;
      const y = records[id],
        moved =
          y.type === 'scene'
            ? x.type === 'chapter' || x.type === 'none'
              ? placeScene(id, x.id)
              : moveSceneNextTo(id, x.id, mode === 'after')
            : x.type === 'act'
              ? chapterToAct(id, x.id)
              : placeChapter(id, x.id, mode === 'after');
      if (moved) render();
    });
  });
}
