// Sidebar and outline trees: collapsing records that have children, renaming by double-click,
// and dragging records between categories or under another record.
'use strict';

function hasKids(x) {
  if (x.type === 'chapter') return recordsOf('scene').some(s => s.parent === x.id);
  return !!NESTED[x.type] && recordsOf(x.type).some(c => c.parent === x.id);
}
function hiddenByParent(x) {
  let p = x.type === 'scene' ? records[x.parent] : parentOf(x);
  while (p) {
    if (uiState.ncl && uiState.ncl[p.id]) return true;
    p = p.type === 'chapter' ? null : parentOf(p);
  }
  return false;
}
let dragRec = null;
function decorateNav() {
  uiState.ncl = uiState.ncl || {};
  document.querySelectorAll('main nav [data-id]').forEach(b => {
    const x = records[b.dataset.id];
    if (!x || b.querySelector('.tree-toggle')) return;
    if (hasKids(x)) {
      const open = !uiState.ncl[x.id];
      b.prepend(
        h(
          'span',
          {
            className: 'tree-toggle',
            role: 'button',
            'aria-label': open ? 'Collapse' : 'Expand',
            onclick: e => {
              e.stopPropagation();
              e.preventDefault();
              uiState.ncl[x.id] = open;
              render();
            }
          },
          open ? '\u25be' : '\u25b8'
        )
      );
    } else
      b.prepend(
        h('span', {
          className: 'tree-toggle tree-spacer',
          'aria-hidden': 'true'
        })
      );
    if (hiddenByParent(x)) b.style.display = 'none';
    if (DRAG_TYPES.has(x.type)) {
      b.draggable = true;
      b.ondragstart = e => {
        dragRec = x.id;
        e.dataTransfer.setData('text/plain', x.id);
        e.dataTransfer.effectAllowed = 'move';
        b.classList.add('dragging');
      };
      b.ondragend = () => {
        dragRec = null;
        b.classList.remove('dragging');
        clearDropMarks();
      };
    }
  });
  document.querySelectorAll('main nav .nav-group').forEach(g => {
    g.ondragover = e => {
      const x = records[dragRec];
      if (!x) return;
      const spot = dropSpot(e, x);
      if (!spot) return;
      e.preventDefault();
      clearDropMarks();
      spot.el.classList.add(
        spot.mode === 'before' ? 'drop-before' : spot.mode === 'after' ? 'drop-after' : 'drop-target'
      );
    };
    g.ondragleave = e => {
      if (!g.contains(e.relatedTarget)) clearDropMarks();
    };
    g.ondrop = e => {
      const x = records[dragRec],
        spot = x && dropSpot(e, x);
      if (!spot) return;
      e.preventDefault();
      dragRec = null;
      clearDropMarks();
      // A folder is the group when the drop lands in one, so the record is filed into that folder.
      applyDrop(x, spot, spot.mode === 'group' ? spot.el : g);
    };
  });
}
const clearDropMarks = () =>
  document
    .querySelectorAll('.drop-target,.drop-before,.drop-after')
    .forEach(d => d.classList.remove('drop-target', 'drop-before', 'drop-after'));

// Where a drag would land: above or below a record, inside it (types that nest), or in a group.
// The top and bottom quarters of a record place beside it; the middle half puts it inside.
function dropSpot(e, x) {
  const r = e.target.closest && e.target.closest('nav [data-id]'),
    y = r && records[r.dataset.id];
  if (y && y.type === x.type && y.id !== x.id && !descOf(x.id).includes(y.id)) {
    const b = r.getBoundingClientRect(),
      f = (e.clientY - b.top) / b.height;
    const mode = NESTED[x.type]
      ? f < 0.28
        ? 'before'
        : f > 0.72
          ? 'after'
          : 'inside'
      : f < 0.5
        ? 'before'
        : 'after';
    return {
      el: r,
      mode,
      y
    };
  }
  if (y && y.id === x.id) return null;
  // A folder inside a category is the more specific target, so it wins over its category.
  const g = e.target.closest && e.target.closest('.folder-group, .nav-group');
  return g
    ? {
        el: g,
        mode: 'group'
      }
    : null;
}
function applyDrop(dragged, spot, group) {
  const type = dragged.type;
  if (spot.mode === 'inside') setField(dragged.id, 'parent', spot.y.id);
  else if (spot.mode === 'group') {
    if (parentOf(dragged)) setField(dragged.id, 'parent', '');
    if (SECTION_TYPES.has(type)) {
      setField(dragged.id, 'cat', group.dataset.cat || '');
      setField(dragged.id, 'folder', group.dataset.folder || '');
    }
  } else {
    // Beside another record: same parent and category as it, placed just above or below it.
    adoptVisibleOrder(type);
    const target = records[spot.y.id],
      parentId = parentOf(target) ? target.parent : '';
    setField(dragged.id, 'parent', parentId);
    if (SECTION_TYPES.has(type) && !parentId) {
      setField(dragged.id, 'cat', target.cat || '');
      setField(dragged.id, 'folder', target.folder || '');
    }
    const siblings = recordsOf(type)
      .filter(
        other =>
          other.id !== dragged.id &&
          (parentOf(other) ? other.parent : '') === parentId &&
          (parentId || !SECTION_TYPES.has(type) || (other.cat || '') === (target.cat || ''))
      )
      .sort((a, b) => a.order - b.order);
    // Order values only need to sort correctly, so the dropped record takes the midpoint of its new neighbors.
    const at = siblings.findIndex(other => other.id === target.id) + (spot.mode === 'after' ? 1 : 0),
      before = siblings[at - 1],
      after = siblings[at];
    setField(
      dragged.id,
      'order',
      before && after
        ? (before.order + after.order) / 2
        : before
          ? before.order + 1
          : after
            ? after.order - 1
            : 0
    );
  }
  render();
}
// A name too long for the list ends in an ellipsis, so resting the pointer on it shows the whole name. So does
// a summary or purpose cut after two lines in the Outline table; the few pixels allow for letters that hang low.
function fullNameTip(name) {
  if (name.scrollWidth > name.clientWidth || name.scrollHeight > name.clientHeight + 6)
    name.title = name.textContent.trim();
  else name.removeAttribute('title');
}
function startRename(el) {
  const x = records[el.dataset.id];
  if (!x || !LABEL[x.type] || document.querySelector('input.rename-input')) return;
  const old = x.name,
    inp = h('input', {
      className: 'rename-input',
      value: x.name,
      ariaLabel: 'Rename ' + x.name
    });
  let done = false;
  const finish = save => {
    if (done) return;
    done = true;
    const v = inp.value.trim();
    if (save && v && v !== old) {
      rename(x.id, v);
      // No link leads to a board, so a link that reads the same is about something else.
      if (x.type !== 'ideaboard') relink(old, v);
      followName(x.id);
    }
    render();
  };
  inp.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      finish(true);
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      finish(false);
    }
  };
  inp.onblur = () => finish(true);
  const box = h(
    'div',
    {
      className: 'rename-box'
    },
    inp
  );
  box.style.paddingLeft = (el.dataset.pad || '').length * 1 + 'em';
  el.replaceWith(box);
  inp.focus();
  inp.select();
}
