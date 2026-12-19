// Reordering scenes and chapters: one place that every view (Board, Outline, Write sidebar) uses.
// Scenes:
// A move only changes the scene's chapter and the order numbers of the scenes in that chapter, so
// nothing is copied or lost. The chapter is renumbered 1, 2, 3... so repeated moves never pile up
// equal or fractional numbers, and only scenes whose number actually changes are saved.
'use strict';

function chapterScenes(chapterId) {
  return recordsOf('scene').filter(s => s.parent === chapterId);
}

// Put a scene into a chapter, just before another scene of that chapter, or at the end when no
// scene is given (or the given one is not in that chapter).
function placeScene(id, chapterId, beforeId) {
  const scene = records[id],
    chapter = records[chapterId];
  if (!scene || scene.type !== 'scene' || !chapter || chapter.type !== 'chapter' || beforeId === id) return false;
  const list = chapterScenes(chapterId).filter(s => s.id !== id),
    at = list.findIndex(s => s.id === beforeId);
  list.splice(at < 0 ? list.length : at, 0, scene);
  if (scene.parent !== chapterId) setField(id, 'parent', chapterId);
  list.forEach((s, i) => {
    if (s.order !== i + 1) setField(s.id, 'order', i + 1);
  });
  return true;
}

// Move a scene to just before (or just after) another scene in the book, taking on its chapter.
function moveSceneNextTo(id, otherId, after) {
  const other = records[otherId];
  if (!other || other.type !== 'scene' || otherId === id) return false;
  if (!after) return placeScene(id, other.parent, otherId);
  const list = chapterScenes(other.parent).filter(s => s.id !== id),
    next = list[list.findIndex(s => s.id === otherId) + 1];
  return placeScene(id, other.parent, next ? next.id : null);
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
  if (!x || !y || x.id === y.id) return null;
  if (y.type === 'scene') return x.type === 'scene' ? dropHalf(e, row) : x.type === 'chapter' ? 'inside' : null;
  if (y.type === 'chapter') return x.type === 'chapter' ? dropHalf(e, row) : x.type === 'act' ? 'inside' : null;
  return null;
}
function wireSceneRowDrag(container, selector) {
  container.querySelectorAll(selector).forEach(row => {
    const x = records[row.dataset.id];
    if (!x || !/^(scene|chapter|act)$/.test(x.type)) return;
    if (x.type !== 'act') {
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
            ? x.type === 'chapter'
              ? placeScene(id, x.id)
              : moveSceneNextTo(id, x.id, mode === 'after')
            : x.type === 'act'
              ? chapterToAct(id, x.id)
              : placeChapter(id, x.id, mode === 'after');
      if (moved) render();
    });
  });
}
