// Templates that new entries start from.
'use strict';

const DEFAULT_TEMPLATES = {
  char: '## Role\n\n## Appearance\n\n## Personality\n\n## Wants and fears\n\n## Backstory\n\n## Relationships\n\n## Notes\n',
  place: '## Description\n\n## History\n\n## Notes\n',
  plot: '## Premise\n\n## Stakes\n\n## Key beats\n\n## Resolution\n',
  note: '',
  fact: '',
  research: ''
};
const allTemplates = () =>
  records.templates || {
    id: 'templates',
    type: 'templates',
    ...DEFAULT_TEMPLATES
  };
const templateFor = (t, from = allTemplates()) => {
  if (!(t in DEFAULT_TEMPLATES)) return '';
  const x = from[t];
  return x == null ? DEFAULT_TEMPLATES[t] : x;
};
// Record types that have templates, in the order the menu lists them.
const TEMPLATE_TYPES = [
  ['char', 'Characters'],
  ['place', 'Locations'],
  ['plot', 'Plots'],
  ['note', 'World Notes'],
  ['fact', 'Knowledge'],
  ['research', 'Research']
];

// Templates kept for new projects, by type or "type:category". They stay on this computer with
// Skaldry's own settings, not in a project. A new project copies them once, when it is made.
const SAVED_TEMPLATES = 'skaldry-templates';
function savedTemplates() {
  const saved = {};
  try {
    for (const [key, text] of Object.entries(JSON.parse(localStorage.getItem(SAVED_TEMPLATES)) || {}))
      if (typeof text === 'string' && TEMPLATE_TYPES.some(([type]) => type === key.split(':')[0])) saved[key] = text;
  } catch (e) {} // unreadable: new projects start from the built-in templates
  return saved;
}
// Keeps one template for new projects, or stops keeping it when there is no text.
function saveTemplate(key, text) {
  const saved = savedTemplates();
  if (text == null) delete saved[key];
  else saved[key] = text;
  try {
    localStorage.setItem(SAVED_TEMPLATES, JSON.stringify(saved));
    return true;
  } catch (e) {
    toast('Could not save that for new projects');
    return false;
  }
}
function splitTemplateKey(key) {
  const at = key.indexOf(':');
  return at < 0 ? [key, ''] : [key.slice(0, at), key.slice(at + 1)];
}
// Pictures are files in the project's own folder, so a kept template goes without them.
const withoutPictures = text =>
  text
    .split('\n')
    .filter(l => !/^!\[\]\(asset:[0-9a-f]{32}\)$/.test(l))
    .join('\n');

// What a new project's skaldry.json starts with: the kept templates and any categories they need.
function newProjectItems() {
  const saved = savedTemplates(),
    keys = Object.keys(saved),
    categories = {},
    items = {};
  if (!keys.length) return items;
  items.templates = { id: 'templates', type: 'templates', ...saved, fmt2: 1, fmt3: 1 };
  for (const [type, cat] of keys.map(splitTemplateKey)) {
    const list = categories[type] || DEFAULT_CATEGORIES[type] || [];
    if (cat && !list.includes(cat)) categories[type] = [...list, cat];
  }
  if (Object.keys(categories).length)
    items.project = { id: 'project', type: 'project', fields: {}, categories };
  return items;
}

// The parts of the Templates page about new projects: the button that keeps this template for them,
// a note on what they start with now, and the list of templates kept so far. text() is the template
// as it stands on the page.
function newProjectControls(type, cat, key, text) {
  const kept = h('div', { className: 'kept-templates' }),
    note = h('p', { className: 'muted template-note' }),
    keep = makeButton(
      'Use in new projects',
      () => {
        const before = savedTemplates()[key],
          now = withoutPictures(text());
        if (!saveTemplate(key, now)) return;
        draw();
        toast(
          now === text()
            ? 'New projects will start with this template'
            : 'New projects will start with this template, without its pictures',
          'Undo',
          () => saveTemplate(key, before) && draw()
        );
      },
      'keep-template'
    );
  function draw() {
    const saved = savedTemplates(),
      isNew = cat && saved[key] == null && !(DEFAULT_CATEGORIES[type] || []).includes(cat),
      same = !isNew && withoutPictures(text()).trim() === categoryTemplate(type, cat, saved).trim();
    keep.disabled = same;
    note.textContent = same
      ? 'New projects start with this template.'
      : isNew
        ? 'New projects start without this category.'
        : 'New projects start with a different version.';
    const keys = Object.keys(saved).sort((a, b) => templateName(a).localeCompare(templateName(b)));
    kept.replaceChildren(
      ...(keys.length ? [h('h3', { className: 'sec' }, 'Used in new projects')] : []),
      ...keys.map(k =>
        h(
          'div',
          { className: 'kept-template' },
          h('span', {}, templateName(k)),
          h(
            'button',
            {
              className: 'linkish',
              'aria-label': 'Remove ' + templateName(k) + ' from new projects',
              onclick: () => {
                if (!saveTemplate(k)) return;
                draw();
                toast(templateName(k) + ' removed from new projects', 'Undo', () => saveTemplate(k, saved[k]) && draw());
              }
            },
            'Remove'
          )
        )
      )
    );
  }
  draw();
  return { keep, note, kept, draw };
}
function templateName(key) {
  const [type, cat] = splitTemplateKey(key);
  return TEMPLATE_TYPES.find(([k]) => k === type)[1] + (cat ? ', ' + cat : '');
}

function templatesView(main) {
  const t = uiState.tt || 'char',
    hasCategories = SECTION_TYPES.has(t),
    cat = hasCategories ? uiState.tcat || '' : '',
    key = cat ? t + ':' + cat : t,
    page = h('div', {
      className: 'page'
    });
  main.append(h('section', {}, page));
  const ed = h('div', {
    className: 'prose doc',
    contentEditable: 'true',
    spellcheck: true,
    'data-ph': 'Blank document',
    'data-images': '1'
  });
  const text = categoryTemplate(t, cat);
  ed.innerHTML = markdownToHtml(text);
  trackEdits(ed, 'template ' + key, text);
  const forNew = newProjectControls(t, cat, key, () => categoryTemplate(t, cat));
  ed.oninput = () => {
    records.templates = {
      ...allTemplates(),
      [key]: htmlToMarkdown(ed),
      fmt2: 1,
      fmt3: 1
    };
    saveRecord('templates');
    forNew.draw();
  };
  ed.onpaste = e => {
    const passage = passageIn(e.clipboardData);
    if (!passage) return;
    e.preventDefault();
    pasteInto(ed, '', passage);
  };
  const typeName = LABEL;
  page.append(
    h(
      'p',
      {},
      'Every new entry of this type starts as a copy of this document, and each category can have its own template. Edits apply to entries you create in this project from now on.'
    ),
    h(
      'div',
      { className: 'view-toolbar', role: 'toolbar', 'aria-label': 'Templates' },
      toolbarMenu(
        'template-type',
        'Template for: ' + TEMPLATE_TYPES.find(([k]) => k === t)[1],
        TEMPLATE_TYPES.map(([key, label]) => menuChoice(label, key === t, () => (uiState.tt = key)))
      ),
      hasCategories
        ? toolbarMenu('template-category', 'Category: ' + (cat || 'Any'), [
            menuChoice('Any category', !cat, () => (uiState.tcat = '')),
            categoriesOf(t).map(c => menuChoice(c, cat === c, () => (uiState.tcat = c)))
          ])
        : null,
      forNew.keep
    ),
    forNew.note,
    h(
      'div',
      {
        className: 'record-header compact'
      },
      t === 'char'
        ? h(
            'div',
            {
              className: 'avatar'
            },
            'N'
          )
        : null,
      h(
        'small',
        {
          className: 'kind'
        },
        typeName[t] + (cat ? ', ' + cat : '')
      ),
      h(
        'div',
        {
          className: 'title'
        },
        'New ' + typeName[t].toLowerCase()
      )
    ),
    formatToolbar(),
    ed,
    h(
      'div',
      {},
      danger('Reset to default', () => {
        const T = {
          ...allTemplates()
        };
        if (cat) delete T[key];
        else T[t] = DEFAULT_TEMPLATES[t];
        records.templates = T;
        saveRecord('templates');
        render();
      })
    ),
    forNew.kept
  );
}
