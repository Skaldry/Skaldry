// Reordering scenes: one place that every view (Board, Outline, Write sidebar) uses to move a scene.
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

// Drag rows that carry data-id to reorder scenes. Dropping on a scene puts the dragged scene before
// it (after it when dropped on its lower half); dropping on a chapter row puts it at that chapter's end.
function wireSceneRowDrag(container, selector) {
  container.querySelectorAll(selector).forEach(row => {
    const x = records[row.dataset.id];
    if (!x || (x.type !== 'scene' && x.type !== 'chapter')) return;
    if (x.type === 'scene') {
      row.draggable = true;
      row.addEventListener('dragstart', e => {
        e.dataTransfer.setData('text', 'scene-row|' + x.id);
        e.dataTransfer.effectAllowed = 'move';
        row.classList.add('dragging');
      });
      row.addEventListener('dragend', () => row.classList.remove('dragging'));
    }
    row.addEventListener('dragover', e => {
      e.preventDefault();
      row.classList.add('drop-target');
    });
    row.addEventListener('dragleave', () => row.classList.remove('drop-target'));
    row.addEventListener('drop', e => {
      row.classList.remove('drop-target');
      const d = e.dataTransfer.getData('text');
      if (!d.startsWith('scene-row|')) return;
      e.preventDefault();
      e.stopPropagation();
      const id = d.slice(10),
        r = row.getBoundingClientRect(),
        lower = r.height && e.clientY > r.top + r.height / 2,
        moved = x.type === 'chapter' ? placeScene(id, x.id) : moveSceneNextTo(id, x.id, lower);
      if (moved) render();
    });
  });
}
