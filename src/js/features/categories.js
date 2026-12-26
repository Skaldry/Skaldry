// Categories ("sections") for characters, World Notes and knowledge,
// shown as collapsible groups in the sidebar. A category exists while something is filed in it;
// world notes also always offer the built-in categories.
'use strict';

// Categories a type starts with. They are ordinary categories: rename or delete them like any other.
const DEFAULT_CATEGORIES = {
  char: ['Main Characters', 'Secondary Characters', 'Supporting Characters'],
  note: NOTE_CATEGORIES
};

// The project's saved categories for a type, or the defaults if none have been saved yet.
// Saved categories stay until you delete them, even while nothing is filed in them.
function definedCategories(type) {
  const saved = (projectSettings().categories || {})[type];
  return saved || DEFAULT_CATEGORIES[type] || [];
}

// Adds a category to the saved list when a record is filed in it, so it outlives its records.
function rememberCategory(type, cat) {
  if (cat && SECTION_TYPES.has(type) && !definedCategories(type).includes(cat))
    defineCategories(type, [...definedCategories(type), cat]);
}

// Categories offered for a type: the saved ones in their order, then any others in use.
function categoriesOf(type) {
  const defined = definedCategories(type),
    used = recordsOf(type)
      .map(x => x.cat)
      .filter(x => x && !defined.includes(x));
  return [...defined, ...[...new Set(used)].sort((a, b) => a.localeCompare(b))];
}

// The template a new record in a category starts from: the category's own template if you made one,
// the built-in one for World Notes categories, or the type's template.
function categoryTemplate(type, cat, from = allTemplates()) {
  const saved = from[type + ':' + cat];
  if (cat && saved != null) return saved;
  if (type === 'note' && cat && NOTE_TEMPLATES[cat] != null) return NOTE_TEMPLATES[cat];
  return templateFor(type, from);
}

const newRecordIn = (type, cat) => ({ cat, text: categoryTemplate(type, cat) });

// Changing a record's category swaps in the new category's template, but only if the text is
// still the untouched template of the old one.
function applyCategory(record, v) {
  const x = records[record.id],
    text = (x.text || '').trim();
  if (!text || text === categoryTemplate(x.type, x.cat || '').trim())
    setField(record.id, 'text', categoryTemplate(x.type, v));
  setField(record.id, 'cat', v);
  render();
}

// The category whose heading holds el in a Codex sidebar, or null. Folder headings don't count.
function categoryFrom(el) {
  const row = el && el.closest && !el.closest('input') && el.closest('.group-row:not(.folder-row)'),
    group = row && row.parentElement;
  return group && group.dataset.type && group.dataset.cat ? { type: group.dataset.type, cat: group.dataset.cat } : null;
}

// What the right-click menu and the ⋯ button on a category's heading offer.
const categoryMenu = ({ type, cat }) => [
  ['Rename category', () => renameCategoryHere(type, cat), 'F2'],
  '-',
  ['Delete category\u2026', () => confirmCategoryDelete(type, cat), 'Del', true]
];
// The ⋯ button on a category or folder heading. It opens the same menu as a right-click.
function groupMenuButton(name, items) {
  return h(
    'button',
    {
      className: 'group-add group-menu',
      title: 'Rename or delete ' + name,
      'aria-label': 'Rename or delete ' + name,
      'aria-haspopup': 'menu',
      onclick: e => {
        const at = e.currentTarget.getBoundingClientRect();
        openContextMenu(items, at.left, at.bottom + 2);
      }
    },
    '\u22ef'
  );
}
// Turns the category's heading in the sidebar into a box for its new name.
function renameCategoryHere(type, cat) {
  const group = [...document.querySelectorAll('nav .nav-group')].find(
    g => g.dataset.type === type && g.dataset.cat === cat
  );
  if (group) renameHeading(group.querySelector('.group-row'), cat, 'Category name', to => renameCategory(type, cat, to));
}

// Deletes a category and its folders. Its entries stay with no category, unless to names another place or
// the Trash. The category's own template is kept, so a category made with the same name later picks it up.
function deleteCategory(type, cat, to = { cat: '' }) {
  const at = definedCategories(type).indexOf(cat),
    folders = definedFolders(type, cat),
    // Entries first, so a stop halfway leaves a smaller category and never a lost one.
    emptied = emptyGroup(type, cat, '', to);
  forgetFolders(type, cat);
  if (at >= 0)
    defineCategories(
      type,
      definedCategories(type).filter(c => c !== cat)
    );
  if (uiState.tt === type && uiState.tcat === cat) uiState.tcat = '';
  render();
  toast('Category \u201c' + cat + '\u201d deleted.' + emptied.message, 'Undo', () => {
    const now = definedCategories(type);
    if (at >= 0 && !now.includes(cat)) defineCategories(type, [...now.slice(0, at), cat, ...now.slice(at)]);
    if (folders.length) defineFolders(type, cat, [...folders, ...definedFolders(type, cat)]);
    emptied.undo();
    render();
    const list = document.querySelector('.dialog .category-list');
    if (list) showCategorySettings(list.closest('.dialog').scrollTop);
  });
}
// How many entries a category's or folder's heading counts: those filed in it, and any nested inside them.
const countIn = (type, cat, folder) =>
  recordsOf(type)
    .filter(x => x.cat === cat && (!folder || x.folder === folder) && !parentOf(x))
    .reduce((n, x) => n + 1 + descOf(x.id).length, 0);
// Asks first. back() returns to the window this was asked from.
function confirmCategoryDelete(type, cat, back) {
  const count = countIn(type, cat),
    folders = foldersOf(type, cat).length,
    them = count === 1 ? 'it' : 'them';
  askGroupDelete({
    kind: 'category',
    name: cat,
    count,
    places: [['Keep ' + them + ', without a category', { cat: '' }], ...otherPlaces(type, cat, them)],
    notes: [
      folders ? (folders === 1 ? 'Its folder is' : 'Its ' + folders + ' folders are') + ' deleted with it.' : '',
      allTemplates()[type + ':' + cat] != null
        ? 'Its template is kept. A new category with the same name will use it.'
        : ''
    ].filter(Boolean),
    restored: ', without a category',
    remove: to => deleteCategory(type, cat, to),
    back
  });
}

// Renames a category everywhere: its place in the list, its folders, its template and its entries, those in
// the Trash included. Another category's name is refused, or the two would run together.
function renameCategory(type, from, to) {
  to = to.trim();
  if (!to || to === from) return;
  if (categoriesOf(type).includes(to)) return toast('There is already a category called \u201c' + to + '\u201d');
  const list = definedCategories(type),
    folders = definedFolders(type, from),
    templates = { ...allTemplates() },
    filed = Object.values(records)
      .filter(x => x.type === type && x.cat === from)
      .map(x => ({ id: x.id, folder: x.folder }));
  // The lists come first. Filing an entry adds any name they lack, at the end.
  defineCategories(type, list.includes(from) ? list.map(c => (c === from ? to : c)) : [...list, to]);
  if (folders.length) defineFolders(type, to, folders);
  forgetFolders(type, from);
  for (const { id, folder } of filed) {
    setField(id, 'cat', to);
    // A change of category empties the folder, so it is set again.
    if (folder) setField(id, 'folder', folder);
  }
  if (templates[type + ':' + from] != null) {
    templates[type + ':' + to] = templates[type + ':' + from];
    delete templates[type + ':' + from];
    records.templates = templates;
    saveRecord('templates');
  }
  if (uiState.tt === type && uiState.tcat === from) uiState.tcat = to;
}

// Opens Settings on the category list again, scrolled to where it was.
function showCategorySettings(scroll) {
  openSettings('Organize');
  document.querySelector('.dialog').scrollTop = scroll;
}

// Settings > Organize > Categories: add, rename and delete categories, and open each one's template.
const CATEGORY_TYPES = [
  ['char', 'Characters'],
  ['plot', 'Plots'],
  ['place', 'Locations'],
  ['note', 'World Notes'],
  ['fact', 'Knowledge'],
  ['research', 'Research']
];
function defineCategories(type, list) {
  const p = projectSettings();
  p.categories = { ...(p.categories || {}), [type]: [...new Set(list)] };
  saveRecord('project');
}
function categoriesTab(paint) {
  uiState.categoryType = uiState.categoryType || 'char';
  const type = uiState.categoryType,
    list = categoriesOf(type),
    count = cat => recordsOf(type).filter(x => x.cat === cat).length;
  // The question takes the place of the Settings window, which then comes back.
  const remove = cat => {
    const scroll = document.querySelector('.dialog').scrollTop;
    confirmCategoryDelete(type, cat, () => showCategorySettings(scroll));
  };
  return [
    h(
      'p',
      {},
      'Group entries in their sidebar. Each category can have its own template.'
    ),
    selectField('Categories for', type, CATEGORY_TYPES, v => {
      uiState.categoryType = v;
      paint();
    }),
    h(
      'div',
      { className: 'category-list' },
      list.length
        ? list.map(cat =>
            h(
              'div',
              { className: 'category-line' },
              h('input', {
                value: cat,
                ariaLabel: 'Category name',
                onchange: e => {
                  renameCategory(type, cat, e.target.value);
                  paint();
                }
              }),
              h('small', { className: 'muted' }, count(cat) + (count(cat) === 1 ? ' record' : ' records')),
              makeButton(
                'Template…',
                () => {
                  closeDialog();
                  Object.assign(uiState, { tt: type, tcat: cat, sheetFromSettings: 'Organize' });
                  view = 'Templates';
                  render();
                },
                'linkish'
              ),
              h(
                'button',
                { className: 'linkish', 'aria-label': 'Delete category ' + cat, onclick: () => remove(cat) },
                'Delete'
              )
            )
          )
        : h('small', { className: 'muted' }, 'No categories yet.')
    ),
    h(
      'div',
      {},
      makeButton('Add a category', () => {
        let n = 1;
        while (list.includes('New category' + (n > 1 ? ' ' + n : ''))) n++;
        defineCategories(type, [...definedCategories(type), 'New category' + (n > 1 ? ' ' + n : '')]);
        paint();
      })
    ),
    h('small', {}, 'Empty categories stay until you delete them. Skaldry asks what to do with a category\u2019s entries before deleting it.')
  ];
}

function newSectionDialog(type, record, choose) {
  // With no entry open there is nothing to move, so this is simply a new, empty category.
  if (!record) return newCategoryDialog(type);
  const name = h('input', {
    placeholder: 'Category name',
    ariaLabel: 'Category name'
  });
  const make = () => {
    const v = name.value.trim();
    if (!v) return name.focus();
    closeDialog();
    if (record) {
      if (parentOf(record)) setField(record.id, 'parent', '');
      applyCategory(record, v);
    } else choose(createRecord(type, newRecordIn(type, v)));
  };
  name.onkeydown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      make();
    }
  };
  openDialog('New category', [
    h(
      'p',
      {},
      record
        ? '\u201c' + record.name + '\u201d moves into the new category.'
        : 'A new ' + LABEL[type].toLowerCase() + ' starts it off.'
    ),
    name,
    h(
      'div',
      {
        className: 'dact'
      },
      makeButton('Cancel', () => {
        closeDialog();
        render();
      }),
      ' ',
      makeButton('Create', make, 'on')
    )
  ]);
  requestAnimationFrame(() => name.focus());
}

// The sidebar list: grouped by category once the type has any, with nested records under their parent.
function sectionNav(type, record, choose) {
  const tops = recordsOf(type).filter(x => !parentOf(x)),
    cats = [...new Set(tops.map(x => x.cat || ''))],
    // Every saved category shows, even an empty one, so you can file records into it.
    named = categoriesOf(type),
    rows = list =>
      sortRecs(type, list)
        .flatMap(x => [[x, 0], ...navTree(type, x.id, 1)])
        .map(([x, d]) => navItem(x, '\u2003'.repeat(d), record && record.id === x.id, () => choose(x.id)));
  // Locations and plots: one tree, organized only by nesting.
  if (!SECTION_TYPES.has(type))
    return [
      sortMenu(type),
      h(
        'div',
        {
          className: 'nav-group flat',
          'data-cat': ''
        },
        rows(tops)
      )
    ];
  if (!named.length)
    return [
      sortMenu(type),
      newCategoryButton(type),
      h(
        'div',
        {
          className: 'nav-group flat',
          'data-cat': ''
        },
        rows(tops)
      )
    ];
  uiState.gcol = uiState.gcol || {};
  return [
    sortMenu(type),
    newCategoryButton(type),
    [...named, ...(cats.includes('') ? [''] : [])].map(c => {
      const key = type + ':' + c,
        open = !uiState.gcol[key],
        list = tops.filter(x => (x.cat || '') === c),
        nm = c || 'No category',
        n = list.reduce((k, x) => k + 1 + descOf(x.id).length, 0);
      const row = h(
          'div',
          {
            className: 'nav-row group-row'
          },
          h(
            'button',
            {
              className: 'group-heading',
              'aria-expanded': String(open),
              onclick: e => {
                uiState.gcol[key] = open;
                render();
                if (c && e.detail === 2) renameCategoryHere(type, c);
              }
            },
            h(
              'span',
              {
                className: 'caret-icon',
                'aria-hidden': 'true'
              },
              open ? '\u25be' : '\u25b8'
            ),
            h(
              'span',
              {
                className: 'item-name'
              },
              nm
            ),
            h(
              'small',
              {
                className: 'item-count'
              },
              String(n)
            )
          ),
          h(
            'button',
            {
              className: 'group-add',
              title: 'New ' + LABEL[type].toLowerCase() + ' in ' + nm,
              'aria-label': 'New ' + LABEL[type].toLowerCase() + ' in ' + nm,
              onclick: () => choose(createRecord(type, newRecordIn(type, c)))
            },
            '+'
          ),
          c ? folderButton(type, c) : null,
          c ? groupMenuButton(c, categoryMenu({ type, cat: c })) : null
        );
      wireGroupDrag(row, 'cat', type, c);
      return h(
        'div',
        {
          className: 'nav-group',
          'data-type': type,
          'data-cat': c
        },
        row,
        open ? categoryContents(type, c, list, rows, choose) : null
      );
    })
  ];
}

// Category and, for types that nest, the record this one sits inside.
function recordFields(record, choose) {
  const type = record.type,
    opts = categoriesOf(type);
  if (record.cat && !opts.includes(record.cat)) opts.push(record.cat);
  const cat = h(
    'select',
    {
      ariaLabel: 'Category',
      onchange: e => {
        const v = e.target.value;
        if (v === '\u0000new') {
          e.target.value = record.cat || '';
          newSectionDialog(type, record, choose);
        } else applyCategory(record, v);
      }
    },
    h(
      'option',
      {
        value: ''
      },
      'No category'
    ),
    opts.map(c =>
      h(
        'option',
        {
          value: c
        },
        c
      )
    ),
    h(
      'option',
      {
        value: '\u0000new'
      },
      'New category\u2026'
    )
  );
  cat.value = record.cat || '';
  const bad = [record.id, ...descOf(record.id)];
  return h(
    'div',
    {
      className: 'nfields'
    },
    !SECTION_TYPES.has(type)
      ? null
      : parentOf(record)
        ? h(
            'label',
            {},
            'Category',
            h(
              'span',
              {
                className: 'field-static'
              },
              'Filed with ' + parentOf(record).name
            )
          )
        : h('label', {}, 'Category', cat),
    folderField(record),
    NESTED[type]
      ? selectField(
          type === 'place' ? 'Inside' : 'Part of',
          parentOf(record) ? record.parent : '',
          [
            ['', 'Nothing, top level'],
            ...treeOf(type)
              .filter(([x]) => !bad.includes(x.id))
              .map(([x, d]) => [x.id, '\u00a0\u00a0'.repeat(d) + x.name])
          ],
          v => {
            setField(record.id, 'parent', v);
            render();
          }
        )
      : null
  );
}

// Adds an empty category to a type's sidebar. Entries can then be dragged in or filed with the Category field.
function newCategoryDialog(type) {
  const name = h('input', { placeholder: 'Category name', ariaLabel: 'Category name' });
  const add = () => {
    const category = name.value.trim();
    if (!category) return;
    if (categoriesOf(type).includes(category))
      return toast('There is already a category called \u201c' + category + '\u201d');
    defineCategories(type, [...definedCategories(type), category]);
    closeDialog();
    render();
  };
  name.onkeydown = e => {
    if (e.key === 'Enter') add();
  };
  openDialog('New category', [
    name,
    h('div', { className: 'dact' }, makeButton('Cancel', closeDialog), makeButton('Add category', add, 'on'))
  ]);
  requestAnimationFrame(() => name.focus());
}

// The New category button at the top of a Codex sidebar, beside the sort button.
function newCategoryButton(type) {
  const b = h('button', {
    className: 'new-category-button',
    title: 'New category',
    'aria-label': 'New category',
    onclick: () => newCategoryDialog(type)
  });
  b.innerHTML =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3 3 6.5 10 10l7-3.5z"/><path d="m3 10 7 3.5 7-3.5"/><path d="M15 13v4M13 15h4"/></svg>';
  return b;
}
