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
function removeFolder(type, cat, folder) {
  defineFolders(
    type,
    cat,
    definedFolders(type, cat).filter(f => f !== folder)
  );
  render();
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

// One folder in the sidebar: a collapsible heading, then its entries.
function folderGroup(type, cat, folder, entries, rows, choose) {
  const key = type + ':' + cat + '/' + folder,
    open = !uiState.gcol[key],
    count = entries.reduce((k, x) => k + 1 + descOf(x.id).length, 0),
    name = h('span', { className: 'item-name', title: 'Double-click to rename' }, folder);
  name.ondblclick = e => {
    e.stopPropagation();
    const box = h('input', { className: 'rename-input', value: folder, ariaLabel: 'Folder name' });
    const done = save => (save ? renameFolder(type, cat, folder, box.value) : render());
    box.onkeydown = ev => {
      if (ev.key === 'Enter') done(true);
      if (ev.key === 'Escape') done(false);
    };
    box.onblur = () => done(true);
    name.replaceWith(box);
    box.select();
  };
  return h(
    'div',
    { className: 'folder-group', 'data-cat': cat, 'data-folder': folder },
    h(
      'div',
      { className: 'nav-row group-row folder-row' },
      h(
        'button',
        {
          className: 'group-heading folder-heading',
          'aria-expanded': String(open),
          onclick: () => {
            uiState.gcol[key] = open;
            render();
          }
        },
        h('span', { className: 'caret-icon', 'aria-hidden': 'true' }, open ? '\u25be' : '\u25b8'),
        name,
        h('small', { className: 'item-count' }, String(count))
      ),
      count
        ? null
        : h(
            'button',
            {
              className: 'group-add',
              title: 'Remove this empty folder',
              'aria-label': 'Remove folder ' + folder,
              onclick: () => removeFolder(type, cat, folder)
            },
            '\u00d7'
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
      )
    ),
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
