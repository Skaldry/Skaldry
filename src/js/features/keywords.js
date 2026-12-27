// Keywords: free-form tags with colors on scenes, Codex records and research. They show as colored dots
// in sidebars and on board cards, can filter the Board, and are found by search. Collections are saved
// searches you can rerun from the Search screen.
'use strict';

const keywordColors = () => projectSettings().keywords || {};
const keywordColor = name => keywordColors()[name] || '#8a8a8a';
const allKeywords = () => Object.keys(keywordColors()).sort((a, b) => a.localeCompare(b));

function defineKeyword(name) {
  const p = projectSettings();
  if (!(name in (p.keywords || {}))) {
    p.keywords = {
      ...(p.keywords || {}),
      [name]: PLOT_COLORS[Object.keys(p.keywords || {}).length % PLOT_COLORS.length]
    };
    saveRecord('project');
  }
}

function setKeywords(record, list) {
  setField(record.id, 'tags', [...new Set(list.map(k => k.trim()).filter(Boolean))]);
}

// Chips for the record's keywords, plus a box to add one (with suggestions).
function keywordField(record) {
  const tags = record.tags || [],
    listId = 'keyword-options',
    input = h('input', {
      className: 'keyword-input',
      placeholder: '+ Keyword',
      ariaLabel: 'Add a keyword'
    });
  // The suggestion list is linked by attribute; browsers do not allow setting it as a property.
  input.setAttribute('list', listId);
  input.onkeydown = e => {
    if (e.key !== 'Enter' || !input.value.trim()) return;
    e.preventDefault();
    const name = input.value.trim();
    defineKeyword(name);
    setKeywords(record, [...(records[record.id].tags || []), name]);
    render();
  };
  return h(
    'div',
    { className: 'keyword-field' },
    tags.map(name => {
      const dot = h('span', { className: 'keyword-dot' });
      dot.style.background = keywordColor(name);
      return h(
        'span',
        { className: 'chip keyword-chip' },
        dot,
        name,
        h(
          'button',
          {
            'aria-label': 'Remove keyword ' + name,
            onclick: () => (
              setKeywords(
                record,
                tags.filter(t => t !== name)
              ),
              render()
            )
          },
          '\u00d7'
        )
      );
    }),
    input,
    h(
      'datalist',
      { id: listId },
      allKeywords()
        .filter(k => !tags.includes(k))
        .map(k => h('option', { value: k }))
    )
  );
}

// Colored dots after names in sidebars and on board cards (called from decorateView).
function paintKeywordDots() {
  const dotsFor = record => {
    const tags = (record && record.tags) || [];
    if (!tags.length) return null;
    return h(
      'span',
      { className: 'keyword-dots', title: tags.join(', ') },
      tags.map(name => {
        const d = h('span', { className: 'keyword-dot' });
        d.style.background = keywordColor(name);
        return d;
      })
    );
  };
  const main = $('main');
  main.querySelectorAll('nav [data-id]').forEach(item => {
    if (item.querySelector('.keyword-dots')) return;
    const dots = dotsFor(records[item.dataset.id]),
      name = item.querySelector('.item-name');
    if (dots && name) name.after(dots);
  });
  main.querySelectorAll('.card').forEach(card => {
    const input = card.querySelector('[data-sid]');
    if (!input || card.querySelector('.keyword-dots')) return;
    const dots = dotsFor(records[input.dataset.sid]);
    if (dots) input.after(dots);
  });
}

// Settings > Organize > Keywords: rename, recolor or remove keywords everywhere.
function keywordsTab(paint) {
  const rename = (from, to) => {
    to = to.trim();
    if (!to || to === from) return;
    for (const x of Object.values(records))
      if ((x.tags || []).includes(from))
        setKeywords(
          x,
          x.tags.map(t => (t === from ? to : t))
        );
    const colors = { ...keywordColors() };
    colors[to] = colors[from];
    delete colors[from];
    projectSettings().keywords = colors;
    saveRecord('project');
    paint();
  };
  const remove = name => {
    for (const x of Object.values(records))
      if ((x.tags || []).includes(name))
        setKeywords(
          x,
          x.tags.filter(t => t !== name)
        );
    const colors = { ...keywordColors() };
    delete colors[name];
    projectSettings().keywords = colors;
    saveRecord('project');
    paint();
  };
  const recolor = (name, color) => {
    projectSettings().keywords = { ...keywordColors(), [name]: color };
    saveRecord('project');
    paint();
  };
  const uses = name => Object.values(records).filter(x => !x.trashed && (x.tags || []).includes(name)).length;
  return [
    h(
      'p',
      {},
      'Colored tags for scenes, Codex entries and research.'
    ),
    allKeywords().length
      ? h(
          'div',
          { className: 'category-list' },
          allKeywords().map(name =>
            h(
              'div',
              { className: 'keyword-line' },
              h(
                'span',
                { className: 'keyword-colors', role: 'radiogroup', 'aria-label': 'Color for ' + name },
                PLOT_COLORS.slice(0, 6).map(c => {
                  const b = h('button', {
                    className: 'plot-swatch small' + (keywordColor(name) === c ? ' on' : ''),
                    'aria-label': 'Color ' + c,
                    onclick: () => recolor(name, c)
                  });
                  b.style.background = c;
                  return b;
                })
              ),
              h('input', {
                value: name,
                ariaLabel: 'Keyword name',
                onchange: e => rename(name, e.target.value)
              }),
              h('small', { className: 'muted' }, uses(name) + (uses(name) === 1 ? ' use' : ' uses')),
              makeButton('Remove', () => remove(name), 'small-button')
            )
          )
        )
      : h('small', { className: 'muted' }, 'No keywords yet.'),
    addKeywordRow(paint)
  ];
}

// Settings > Organize > Keywords: define a keyword before using it on any record.
function addKeywordRow(paint) {
  const input = h('input', {
      placeholder: 'New keyword',
      ariaLabel: 'New keyword',
      onkeydown: e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          add();
        }
      }
    }),
    add = () => {
      const name = input.value.trim();
      if (!name) return input.focus();
      // Reuse an existing keyword that differs only in capitalization rather than making a near-duplicate.
      if (allKeywords().some(k => k.toLowerCase() === name.toLowerCase())) {
        input.value = '';
        return input.focus();
      }
      defineKeyword(name);
      paint();
      const next = document.querySelector('.add-keyword input');
      if (next) next.focus();
    };
  return h('div', { className: 'add-keyword' }, input, makeButton('Add keyword', add));
}

// --- collections (saved searches) ---
const collections = () => projectSettings().collections || [];
function saveCollection(name) {
  const p = projectSettings();
  p.collections = [
    ...collections(),
    { id: 'c' + Date.now().toString(36), name, q: uiState.q || '', kinds: [...(uiState.kinds || [])] }
  ];
  saveRecord('project');
}
function runCollection(c) {
  uiState.q = c.q;
  uiState.kinds = [...(c.kinds || [])];
  render();
}
function removeCollection(id) {
  projectSettings().collections = collections().filter(c => c.id !== id);
  saveRecord('project');
  render();
}

// The Collections menu on the Search screen: saved searches to rerun, and saving the current one.
function collectionsMenu() {
  return toolbarMenu('collections', 'Collections', [
    collections().length
      ? collections().map(c =>
          h(
            'div',
            { className: 'collection-line' },
            menuChoice(c.name, false, () => runCollection(c)),
            h(
              'button',
              {
                className: 'linkish',
                'aria-label': 'Remove collection ' + c.name,
                onclick: () => removeCollection(c.id)
              },
              '\u00d7'
            )
          )
        )
      : h(
          'small',
          { className: 'menu-note' },
          'Search for something, then save it here to run it again later.'
        ),
    uiState.q
      ? [
          h('hr'),
          h(
            'button',
            {
              className: 'menu-choice',
              onclick: () => {
                uiState.openToolbarMenu = null;
                const name = h('input', { value: uiState.q, ariaLabel: 'Collection name' });
                openDialog('Save as a collection', [
                  name,
                  h(
                    'div',
                    { className: 'dact' },
                    makeButton('Cancel', closeDialog),
                    makeButton(
                      'Save',
                      () => {
                        if (!name.value.trim()) return;
                        saveCollection(name.value.trim());
                        closeDialog();
                        render();
                      },
                      'on'
                    )
                  )
                ]);
                requestAnimationFrame(() => name.select());
              }
            },
            h('span', { className: 'check' }),
            'Save this search\u2026'
          )
        ]
      : null
  ]);
}
