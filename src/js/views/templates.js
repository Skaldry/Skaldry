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
const templateFor = t => {
  if (!(t in DEFAULT_TEMPLATES)) return '';
  const x = allTemplates()[t];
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
  const text = cat ? categoryTemplate(t, cat) : templateFor(t);
  ed.innerHTML = markdownToHtml(text);
  trackEdits(ed, 'template ' + key, text);
  ed.oninput = () => {
    records.templates = {
      ...allTemplates(),
      [key]: htmlToMarkdown(ed),
      fmt2: 1,
      fmt3: 1
    };
    saveRecord('templates');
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
      'Every new entry of this type starts as a copy of this document, and each category can have its own template. Edits apply to entries created from now on.'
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
        : null
    ),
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
    )
  );
}
