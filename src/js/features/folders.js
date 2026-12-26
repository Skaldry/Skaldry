// Folders inside categories: Category > Folder > entries. A folder belongs to one category of one type,
// is saved with the project (so it stays while empty), and is stored on each entry as record.folder.
// Entries nested under another entry follow their parent and are never filed into a folder themselves.
'use strict';

function definedFolders(type, cat) {
  return (((projectSettings().folders || {})[type] || {})[cat] || []).slice();
}
function defineFolders(type, cat, list) {
  const p = projectSettings(),
    byType = { ...((p.folders || {})[type] || {}), [cat]: [...new Set(list)] };
  p.folders = { ...(p.folders || {}), [type]: byType };
  saveRecord('project');
}
// The folders of a category: the saved ones in their order, then any others in use.
function foldersOf(type, cat) {
  const defined = definedFolders(type, cat),
    used = recordsOf(type)
      .filter(x => x.cat === cat && x.folder && !parentOf(x) && !defined.includes(x.folder))
      .map(x => x.folder);
  return [...defined, ...[...new Set(used)].sort((a, b) => a.localeCompare(b))];
}
function rememberFolder(type, cat, folder) {
  if (cat && folder && !definedFolders(type, cat).includes(folder))
    defineFolders(type, cat, [...definedFolders(type, cat), folder]);
}

function newFolderDialog(type, cat, fileRecord) {
  const name = h('input', { placeholder: 'Folder name', ariaLabel: 'Folder name' });
  const add = () => {
    const folder = name.value.trim();
    if (!folder) return;
    if (foldersOf(type, cat).includes(folder))
      return toast('\u201c' + cat + '\u201d already has a folder called \u201c' + folder + '\u201d');
    defineFolders(type, cat, [...definedFolders(type, cat), folder]);
    if (fileRecord) setField(fileRecord.id, 'folder', folder);
    closeDialog();
    render();
  };
  name.onkeydown = e => {
    if (e.key === 'Enter') add();
  };
  openDialog('New folder in \u201c' + cat + '\u201d', [
    fileRecord ? h('p', {}, '\u201c' + fileRecord.name + '\u201d moves into the new folder.') : null,
    name,
    h('div', { className: 'dact' }, makeButton('Cancel', closeDialog), makeButton('Add folder', add, 'on'))
  ]);
  requestAnimationFrame(() => name.focus());
}

function renameFolder(type, cat, from, to) {
  to = to.trim();
  if (!to || to === from) return;
  if (foldersOf(type, cat).includes(to))
    return toast('\u201c' + cat + '\u201d already has a folder called \u201c' + to + '\u201d');
  recordsOf(type)
    .filter(x => x.cat === cat && x.folder === from)
    .forEach(x => setField(x.id, 'folder', to));
  defineFolders(
    type,
    cat,
    definedFolders(type, cat)
      .map(f => (f === from ? to : f))
      .concat(definedFolders(type, cat).includes(from) ? [] : [to])
  );
  render();
}

// Deleting a category or folder. Its entries go to another place ({ cat, folder }) or to the Trash
// ({ trash: true }), and anything nested inside an entry goes along with it. No entry is ever deleted for
// good here. Without a folder, this empties the whole category. Returns how many entries went, what to say
// about it, and undo(), which puts them back; undo(false) only takes them out of the Trash.
function emptyGroup(type, cat, folder, to) {
  const inside = Object.values(records).filter(x => x.type === type && x.cat === cat && (!folder || x.folder === folder)),
    filed = inside.filter(x => !x.trashed && !parentOf(x)).map(x => x.id),
    ids = filed.flatMap(id => [id, ...descOf(id)]),
    // Deleting a folder leaves its category in place; deleting a category leaves none.
    left = { cat: folder ? cat : '' },
    goal = to.trash ? left : to,
    when = Date.now(),
    put = (id, place) => {
      if ((records[id].cat || '') !== place.cat) setField(id, 'cat', place.cat);
      if ((records[id].folder || '') !== (place.folder || '')) setField(id, 'folder', place.folder || '');
    },
    // Entries in the Trash and nested ones can still name the category or folder, which would bring it
    // back later, so they change too.
    moves = inside.map(x => ({
      id: x.id,
      from: { cat, folder: x.folder },
      to: filed.includes(x.id) ? goal : ids.includes(x.id) ? { cat: goal.cat } : left
    }));
  moves.forEach(m => put(m.id, m.to));
  if (to.trash) {
    for (const id of ids) {
      records[id].trashed = when;
      saveRecord(id, true);
    }
    for (const k of Object.keys(uiState)) if (ids.includes(uiState[k])) uiState[k] = null;
  } else if (filed.length && uiState.gcol) {
    // Unfold the place they went to, so the entries are in sight.
    delete uiState.gcol[type + ':' + goal.cat];
    if (goal.folder) delete uiState.gcol[type + ':' + goal.cat + '/' + goal.folder];
  }
  const one = ids.length === 1,
    went = to.trash
      ? 'moved to the Trash.'
      : goal.folder
        ? 'moved to \u201c' + goal.folder + '\u201d.'
        : !goal.cat
          ? (one ? 'has' : 'have') + ' no category now.'
          : goal.cat !== cat
            ? 'moved to \u201c' + goal.cat + '\u201d.'
            : (one ? 'is' : 'are') + ' still in \u201c' + cat + '\u201d.';
  return {
    message: ids.length ? (one ? ' Its entry ' : ' Its ' + ids.length + ' entries ') + went : '',
    undo(places = true) {
      // Entries restored by hand, filed somewhere else or deleted for good since then are left as they are.
      if (to.trash)
        for (const id of ids)
          if (records[id] && records[id].trashed === when) {
            delete records[id].trashed;
            saveRecord(id, true);
          }
      if (!places) return;
      for (const m of moves) {
        const x = records[m.id];
        if (x && (x.cat || '') === m.to.cat && (x.folder || '') === (m.to.folder || '')) put(m.id, m.from);
      }
    }
  };
}

function deleteFolder(type, cat, folder, to = { cat }) {
  const at = definedFolders(type, cat).indexOf(folder),
    // Entries first, so a stop halfway leaves a smaller folder and never a lost entry.
    emptied = emptyGroup(type, cat, folder, to);
  if (at >= 0)
    defineFolders(
      type,
      cat,
      definedFolders(type, cat).filter(f => f !== folder)
    );
  if (uiState.gcol) delete uiState.gcol[type + ':' + cat + '/' + folder];
  render();
  toast('Folder \u201c' + folder + '\u201d deleted.' + emptied.message, 'Undo', () => {
    const here = categoriesOf(type).includes(cat),
      now = definedFolders(type, cat);
    if (here && at >= 0 && !now.includes(folder))
      defineFolders(type, cat, [...now.slice(0, at), folder, ...now.slice(at)]);
    emptied.undo(here);
    render();
  });
}

// Every other place in a type's list, as [label, place], for the question below.
const otherPlaces = (type, cat, them) =>
  categoriesOf(type)
    .filter(c => c !== cat)
    .flatMap(c => [
      ['Move ' + them + ' to \u201c' + c + '\u201d', { cat: c }],
      ...foldersOf(type, c).map(f => [
        'Move ' + them + ' to \u201c' + f + '\u201d in \u201c' + c + '\u201d',
        { cat: c, folder: f }
      ])
    ]);
// The question before deleting a category or folder. With entries in it, it also asks where they go: the
// first of places unless another is picked, or the Trash. remove(place) does it, back() runs after either answer.
function askGroupDelete({ kind, name, count, places, notes = [], restored = '', remove, back }) {
  const one = count === 1,
    them = one ? 'it' : 'them',
    all = [...places, ['Move ' + them + ' to the Trash', { trash: true }]],
    chosen = () => all[+where.value || 0][1],
    note = h('p', { className: 'muted', hidden: true }, 'You can restore ' + them + ' from the Trash' + restored + '.'),
    ok = h(
      'button',
      {
        className: 'danger-btn',
        onclick: () => {
          closeDialog();
          remove(count ? chosen() : places[0][1]);
          if (back) back();
        }
      },
      'Delete ' + kind
    ),
    where = h(
      'select',
      {
        ariaLabel: one ? 'What happens to its entry' : 'What happens to its entries',
        onchange: () => {
          const trash = chosen().trash;
          note.hidden = !trash;
          ok.textContent = 'Delete ' + kind + (trash ? (one ? ' and entry' : ' and entries') : '');
        }
      },
      all.map(([label], i) => h('option', { value: String(i) }, label))
    );
  openDialog('Delete \u201c' + name + '\u201d?', [
    h('p', {}, 'This ' + kind + ' has ' + (count ? count + (one ? ' entry.' : ' entries.') : 'no entries in it.')),
    count ? h('label', {}, one ? 'Its entry' : 'Its entries', where) : null,
    note,
    notes.map(text => h('p', {}, text)),
    h(
      'div',
      { className: 'dact' },
      makeButton('Cancel', () => {
        closeDialog();
        render();
        if (back) back();
      }),
      ok
    )
  ]);
  ok.focus();
}
function confirmFolderDelete(type, cat, folder) {
  const count = countIn(type, cat, folder),
    them = count === 1 ? 'it' : 'them';
  askGroupDelete({
    kind: 'folder',
    name: folder,
    count,
    places: [
      ['Keep ' + them + ' in \u201c' + cat + '\u201d, without a folder', { cat }],
      ...foldersOf(type, cat)
        .filter(f => f !== folder)
        .map(f => ['Move ' + them + ' to \u201c' + f + '\u201d', { cat, folder: f }]),
      ...otherPlaces(type, cat, them),
      ['Leave ' + them + ' without a category', { cat: '' }]
    ],
    remove: to => deleteFolder(type, cat, folder, to)
  });
}

// Drops a category's list of folders, when the category itself goes.
function forgetFolders(type, cat) {
  const p = projectSettings(),
    byType = { ...((p.folders || {})[type] || {}) };
  if (!(cat in byType)) return;
  delete byType[cat];
  p.folders = { ...p.folders, [type]: byType };
  saveRecord('project');
}

// The folder icon button in a category's heading row.
function folderButton(type, cat) {
  const b = h('button', {
    className: 'group-add folder-add',
    title: 'New folder in ' + cat,
    'aria-label': 'New folder in ' + cat,
    onclick: () => newFolderDialog(type, cat)
  });
  b.innerHTML =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2.5 6.5v8a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-6A1.5 1.5 0 0 0 16 7H9.5L8 5H4a1.5 1.5 0 0 0-1.5 1.5z"/><path d="M10 9.5v4M8 11.5h4"/></svg>';
  return b;
}

// Swaps a category or folder heading for a box with its name. Enter or leaving the box saves it, Esc doesn't.
function renameHeading(row, name, label, save) {
  const box = h('input', { className: 'rename-input', value: name, ariaLabel: label });
  let finished = false;
  const finish = keep => {
    if (finished) return;
    finished = true;
    if (keep) save(box.value);
    render();
  };
  box.onkeydown = e => {
    e.stopPropagation();
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault();
    finish(e.key === 'Enter');
  };
  box.onblur = () => finish(true);
  row.querySelector('.group-heading').replaceWith(h('div', { className: 'rename-box' }, box));
  box.focus();
  box.select();
}

// The folder whose heading holds el, or null.
function folderFrom(el) {
  const row = el && el.closest && !el.closest('input') && el.closest('.folder-row'),
    group = row && row.parentElement;
  return group ? { type: group.closest('.nav-group').dataset.type, ...group.dataset } : null;
}
const folderMenu = ({ type, cat, folder }) => [
  ['Rename folder', () => renameFolderHere(type, cat, folder), 'F2'],
  '-',
  ['Delete folder\u2026', () => confirmFolderDelete(type, cat, folder), 'Del', true]
];
function renameFolderHere(type, cat, folder) {
  const group = [...document.querySelectorAll('nav .folder-group')].find(
    g => g.dataset.cat === cat && g.dataset.folder === folder
  );
  if (group) renameHeading(group.querySelector('.folder-row'), folder, 'Folder name', to => renameFolder(type, cat, folder, to));
}

// One folder in the sidebar: a collapsible heading, then its entries.
function folderGroup(type, cat, folder, entries, rows, choose) {
  const key = type + ':' + cat + '/' + folder,
    open = !uiState.gcol[key],
    count = entries.reduce((k, x) => k + 1 + descOf(x.id).length, 0);
  const row = h(
    'div',
    { className: 'nav-row group-row folder-row' },
    h(
      'button',
      {
        className: 'group-heading folder-heading',
        'aria-expanded': String(open),
        onclick: e => {
          uiState.gcol[key] = open;
          render();
          // Each click redraws the list, so a double-click is told by its second click.
          if (e.detail === 2) renameFolderHere(type, cat, folder);
        }
      },
      h('span', { className: 'caret-icon', 'aria-hidden': 'true' }, open ? '\u25be' : '\u25b8'),
      h('span', { className: 'item-name' }, folder),
      h('small', { className: 'item-count' }, String(count))
    ),
    h(
      'button',
      {
        className: 'group-add',
        title: 'New ' + LABEL[type].toLowerCase() + ' in ' + folder,
        'aria-label': 'New ' + LABEL[type].toLowerCase() + ' in ' + folder,
        onclick: () => choose(createRecord(type, { ...newRecordIn(type, cat), folder }))
      },
      '+'
    ),
    groupMenuButton(folder, folderMenu({ type, cat, folder }))
  );
  wireGroupDrag(row, 'folder', type, cat, folder);
  return h(
    'div',
    { className: 'folder-group', 'data-cat': cat, 'data-folder': folder },
    row,
    open ? rows(entries) : null
  );
}

// What a category shows in the sidebar: its folders first, then the entries not in a folder.
function categoryContents(type, cat, entries, rows, choose) {
  if (!cat) return rows(entries);
  const folders = foldersOf(type, cat);
  return [
    folders.map(f =>
      folderGroup(
        type,
        cat,
        f,
        entries.filter(x => x.folder === f),
        rows,
        choose
      )
    ),
    rows(entries.filter(x => !x.folder || !folders.includes(x.folder)))
  ];
}

// The Folder field on an entry's page, shown once the entry has a category.
function folderField(record) {
  if (!record.cat || !SECTION_TYPES.has(record.type) || parentOf(record)) return null;
  const NEW = '\u0000new';
  const field = selectField(
    'Folder',
    record.folder || '',
    [['', 'No folder'], ...foldersOf(record.type, record.cat).map(f => [f, f]), [NEW, 'New folder\u2026']],
    v => {
      if (v === NEW) return newFolderDialog(record.type, record.cat, record);
      setField(record.id, 'folder', v);
      render();
    }
  );
  // Named like the Category field beside it, for screen readers.
  const select = field.querySelector ? field.querySelector('select') || field : field;
  select.setAttribute('aria-label', 'Folder');
  return field;
}

// Reordering categories and folders by dragging their headings. A heading dropped on the upper half of
// another goes before it, on the lower half after it. Folders move only within their own category.
// The new order is saved in the same lists the Category and Folder fields and Settings read.
let groupDrag = null;
function reorderList(list, item, target, after) {
  const l = list.filter(x => x !== item),
    i = l.indexOf(target);
  if (i < 0 || !list.includes(item)) return null;
  l.splice(i + (after ? 1 : 0), 0, item);
  return l;
}
function groupDropOk(kind, type, cat, folder) {
  const g = groupDrag;
  if (!g || g.kind !== kind || g.type !== type) return false;
  return kind === 'cat' ? g.cat !== cat : g.cat === cat && g.folder !== folder;
}
function wireGroupDrag(row, kind, type, cat, folder) {
  const heading = row.querySelector('.group-heading');
  if (!heading || !cat) return;
  heading.draggable = true;
  heading.title = 'Drag to reorder, double-click to rename';
  heading.addEventListener('dragstart', e => {
    e.stopPropagation();
    groupDrag = { kind, type, cat, folder };
    e.dataTransfer.setData('text/plain', folder || cat);
    e.dataTransfer.effectAllowed = 'move';
    row.classList.add('dragging');
  });
  heading.addEventListener('dragend', () => {
    groupDrag = null;
    row.classList.remove('dragging');
    clearDropMarks();
  });
  row.addEventListener('dragover', e => {
    if (!groupDropOk(kind, type, cat, folder)) return;
    e.preventDefault();
    e.stopPropagation();
    markDrop(row, dropHalf(e, row));
  });
  row.addEventListener('dragleave', e => {
    if (!row.contains(e.relatedTarget)) row.classList.remove('drop-before', 'drop-after');
  });
  row.addEventListener('drop', e => {
    if (!groupDropOk(kind, type, cat, folder)) return;
    e.preventDefault();
    e.stopPropagation();
    const g = groupDrag,
      after = dropHalf(e, row) === 'after';
    groupDrag = null;
    clearDropMarks();
    moveGroup(g, kind === 'cat' ? cat : folder, after);
  });
}
// Also used by the tests: put a category or folder just before (or after) another.
function moveGroup(g, target, after) {
  if (g.kind === 'cat') {
    const l = reorderList(categoriesOf(g.type), g.cat, target, after);
    if (l) defineCategories(g.type, l);
  } else {
    const l = reorderList(foldersOf(g.type, g.cat), g.folder, target, after);
    if (l) defineFolders(g.type, g.cat, l);
  }
  render();
}
