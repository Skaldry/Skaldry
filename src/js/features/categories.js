// Categories ("sections") for characters, World Notes and knowledge,
// shown as collapsible groups in the sidebar. A category exists while something is filed in it;
// world notes also always offer the built-in categories.
'use strict';

// Categories offered for a type: the ones you defined in Settings, the ones in use, and for
// World Notes the built-in ones.
function categoriesOf(type) {
  const used = recordsOf(type)
      .map(x => x.cat)
      .filter(Boolean),
    defined = (projectSettings().categories || {})[type] || [];
  return [...new Set([...(type === 'note' ? NOTE_CATEGORIES : []), ...defined, ...used])].sort((a, b) =>
    a.localeCompare(b)
  );
}

// The template a new record in a category starts from: the category's own template if you made one,
// the built-in one for World Notes categories, or the type's template.
function categoryTemplate(type, cat) {
  const saved = allTemplates()[type + ':' + cat];
  if (cat && saved != null) return saved;
  if (type === 'note' && cat && NOTE_TEMPLATES[cat] != null) return NOTE_TEMPLATES[cat];
  return templateFor(type);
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

// Settings > Organize > Categories: add, rename and remove categories, and open each one's template.
const CATEGORY_TYPES = [
  ['char', 'Characters'],
  ['note', 'World Notes'],
  ['fact', 'Knowledge']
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
    count = cat => recordsOf(type).filter(x => x.cat === cat).length,
    defined = () => (projectSettings().categories || {})[type] || [];
  const rename = (from, to) => {
    to = to.trim();
    if (!to || to === from) return;
    recordsOf(type)
      .filter(x => x.cat === from)
      .forEach(x => setField(x.id, 'cat', to));
    const templates = { ...allTemplates() };
    if (templates[type + ':' + from] != null) {
      templates[type + ':' + to] = templates[type + ':' + from];
      delete templates[type + ':' + from];
      records.templates = templates;
      saveRecord('templates');
    }
    defineCategories(type, [...defined().filter(c => c !== from), to]);
    paint();
  };
  return [
    h(
      'p',
      {},
      'Categories group records in their sidebar. Each can have its own template, so new records in it start with the right headings.'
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
                onchange: e => rename(cat, e.target.value)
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
              defined().includes(cat) && !count(cat)
                ? makeButton(
                    'Remove',
                    () => {
                      defineCategories(
                        type,
                        defined().filter(c => c !== cat)
                      );
                      paint();
                    },
                    'linkish'
                  )
                : null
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
        defineCategories(type, [...defined(), 'New category' + (n > 1 ? ' ' + n : '')]);
        paint();
      })
    ),
    h('small', {}, 'A category you add here stays until you remove it, even while nothing is filed in it.')
  ];
}

function newSectionDialog(type, record, choose) {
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
        : 'A new ' +
            LABEL[type].toLowerCase() +
            ' starts it off, since a category shows while it has something in it.'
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

// The sidebar list: grouped by category once any category is in use, nested records under their parent.
function sectionNav(type, record, choose) {
  const tops = recordsOf(type).filter(x => !parentOf(x)),
    cats = [...new Set(tops.map(x => x.cat || ''))],
    named = cats.filter(Boolean).sort((a, b) => a.localeCompare(b)),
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
  const newCat = makeButton(
    'New category\u2026',
    () => newSectionDialog(type, record, choose),
    'linkish new-category'
  );
  if (!named.length)
    return [
      sortMenu(type),
      h(
        'div',
        {
          className: 'nav-group flat',
          'data-cat': ''
        },
        rows(tops)
      ),
      newCat
    ];
  uiState.gcol = uiState.gcol || {};
  return [
    sortMenu(type),
    [...named, ...(cats.includes('') ? [''] : [])].map(c => {
      const key = type + ':' + c,
        open = !uiState.gcol[key],
        list = tops.filter(x => (x.cat || '') === c),
        nm = c || 'No category',
        n = list.reduce((k, x) => k + 1 + descOf(x.id).length, 0);
      return h(
        'div',
        {
          className: 'nav-group',
          'data-cat': c
        },
        h(
          'div',
          {
            className: 'nav-row group-row'
          },
          h(
            'button',
            {
              className: 'group-heading',
              'aria-expanded': String(open),
              onclick: () => {
                uiState.gcol[key] = open;
                render();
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
          )
        ),
        open ? rows(list) : null
      );
    }),
    newCat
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
              'small',
              {
                className: 'muted'
              },
              'Filed with ' + parentOf(record).name
            )
          )
        : h('label', {}, 'Category', cat),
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
