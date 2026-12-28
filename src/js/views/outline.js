// The Outline view: tree and table.
'use strict';

// The table's columns: a key (for sorting, widths and grouping), a heading, the text shown, and what to
// sort by when that differs from the text.
function outlineColumnList() {
  const eventOf = s =>
      recordsOf('event')
        .filter(x => (x.scenes || []).includes(s.id))
        .sort((a, b) => a.start - b.start)[0],
    [group, , groupValue] = outlineGroup(),
    // Grouped by plot, a scene sits under its first plot and this column lists the rest.
    otherPlots = s => (s.plots || []).filter(id => id !== groupValue(s));
  return [
    {
      key: 'chapter',
      name: 'Chapter',
      text: s => (inChapter(s) ? records[s.parent].name : 'Unassigned'),
      sort: s => (inChapter(s) ? bookChapters().indexOf(records[s.parent]) : Infinity)
    },
    { key: 'scene', name: 'Scene', text: s => s.name },
    // Status by mark and word; sorts in the order of the project's list.
    {
      key: 'status',
      name: 'Status',
      text: s => statusName(s),
      sort: statusPlace
    },
    { key: 'summary', name: 'Summary', text: s => s.synopsis || '' },
    { key: 'pov', name: 'Point of view', text: s => names([s.pov]) },
    { key: 'characters', name: 'Characters', text: s => names(s.cast) },
    group === 'plot'
      ? { key: 'plot', name: 'Other plots', text: s => names(otherPlots(s)) }
      : { key: 'plot', name: 'Plots', text: s => names(s.plots) },
    { key: 'place', name: 'Location', text: s => names([s.loc]) },
    {
      key: 'time',
      name: 'Story time',
      text: s => storyTime(s),
      sort: s => (eventOf(s) ? eventOf(s).start : Infinity)
    },
    // Sorts by how many are ticked, so scenes with none come first.
    {
      key: 'accomplishments',
      name: 'Accomplishments',
      text: s => accomplished(s).join(', '),
      sort: s => accomplished(s).length
    },
    ...outlineFieldColumns()
  ];
}
// The columns on the table now. The group's heading already says what its rows share, so they don't repeat it.
const outlineColumns = () => {
  const [group] = outlineGroup();
  return outlineColumnList().filter(c => !columnHidden(c.key) && (c.key !== group || group === 'plot'));
};
// Built-in columns turned off under Columns, kept on this computer. A new table starts without these two.
const hiddenColumns = () => prefs.ohide || ['characters', 'time'];
// Accomplishments came later and starts off for everyone, so it has a switch of its own: a list of hidden
// columns saved before then doesn't name it.
const columnHidden = key => (key === 'accomplishments' ? !prefs.oacc : hiddenColumns().includes(key));
const toggleColumn = key =>
  key === 'accomplishments'
    ? setPref('oacc', !prefs.oacc)
    : setPref(
        'ohide',
        columnHidden(key) ? hiddenColumns().filter(k => k !== key) : [...hiddenColumns(), key]
      );
function outlineTable(main) {
  const cols = outlineColumns(),
    rows = bookScenes()
      .concat(unassignedScenes())
      .map((s, i) => ({ s, i })),
    // The sort waits while its column is off the table.
    by = uiState.os && cols.find(c => c.key === uiState.os.key),
    down = by && uiState.os.down;
  if (by) {
    const key = by.sort || by.text;
    rows.sort((a, b) => {
      const x = key(a.s),
        y = key(b.s);
      return (x < y ? -1 : x > y ? 1 : 0) * (down ? -1 : 1) || a.i - b.i;
    });
  }
  // Rows can be dragged to reorder scenes only while the table shows book order.
  const reorderable = !by && /^(chapter|none)$/.test(outlineGroup()[0]);
  if (!rows.length) {
    main.append(
      h(
        'section',
        {},
        emptyState('No scenes yet', 'New chapter', () => openRecord(createRecord('chapter')))
      )
    );
    return;
  }
  const heading = c =>
    h(
      'th',
      { 'data-column': c.key, scope: 'col' },
      h(
        'button',
        {
          className: 'thb',
          title: 'Sort by ' + c.name.toLowerCase(),
          // Up, then down, then back to book order.
          onclick: () => {
            uiState.os = by !== c ? { key: c.key } : down ? null : { key: c.key, down: true };
            render();
          },
          onkeydown: columnKeys
        },
        c.name + (by === c ? (down ? ' \u2193' : ' \u2191') : '')
      ),
      columnHandle(c.key)
    );
  const cell = (c, s) =>
    c.key === 'scene'
      ? h(
          'td',
          {},
          h(
            'button',
            { className: 'outline-link', title: 'Open ' + s.name, onclick: () => openRecord(s.id) },
            s.name
          )
        )
      : c.key === 'status'
        ? h('td', { className: 'outline-status' }, statusMark(s))
        : c.key === 'summary'
          ? h('td', { className: 'outline-gist' }, h('div', {}, c.text(s)), purposeText(s, 'div'))
          : h('td', {}, String(c.text(s) ?? ''));
  const table = h(
    'table',
    { className: 'otab' },
    h(
      'colgroup',
      {},
      cols.map(c => h('col', { 'data-column': c.key }))
    ),
    h('thead', {}, h('tr', {}, cols.map(heading))),
    h(
      'tbody',
      {},
      groupRows(rows).map(item =>
        item.heading
          ? h(
              'tr',
              { className: 'outline-group' },
              h('th', { colSpan: cols.length, scope: 'colgroup' }, item.heading)
            )
          : h(
              'tr',
              {
                className: 'outline-table-row',
                'data-id': item.s.id,
                tabIndex: 0,
                onkeydown: e => {
                  if (e.key === 'Enter') openRecord(item.s.id);
                }
              },
              cols.map(c => cell(c, item.s))
            )
      )
    )
  );
  setColumns(table, prefs.ocw);
  const sheet = h('div', { className: 'wide outline-sheet' }, table);
  sheet.addEventListener('scroll', () => (uiState.outlineAt = [sheet.scrollTop, sheet.scrollLeft]));
  main.append(h('section', {}, sheet));
  if (reorderable) wireSceneRowDrag(main, '.outline-table-row');
}
// Custom fields you've added as Outline columns, stored with the project as 'scene:<id>' or
// 'chapter:<id>'. Chapter fields show the value from each scene's chapter.
const outlineColumnKeys = () => projectSettings().outlineCols || [];
function outlineFieldChoices() {
  return [
    ...fieldsFor('scene').map(f => ['scene:' + f.id, f, f.name]),
    ...fieldsFor('chapter').map(f => ['chapter:' + f.id, f, 'Chapter ' + f.name.toLowerCase()])
  ];
}
function outlineFieldColumns() {
  const chosen = outlineColumnKeys();
  return outlineFieldChoices()
    .filter(([key]) => chosen.includes(key))
    .map(([key, f, label]) => {
      const from = s => (key.startsWith('chapter:') ? records[s.parent] || {} : s),
        raw = s => (from(s).fields || {})[f.id];
      return {
        key,
        name: label,
        text: s => {
          const v = raw(s);
          if (f.kind === 'check') return v ? 'Yes' : '';
          return v == null ? '' : f.kind === 'number' && v !== '' ? formatNumber(v) : String(v);
        },
        sort: s => {
          const v = raw(s);
          if (f.kind === 'check') return v ? 0 : 1;
          if (f.kind === 'number') return v === '' || v == null ? Infinity : +v;
          return v == null || v === '' ? '\uffff' : String(v).toLowerCase();
        }
      };
    });
}
function outlineColumnsMenu() {
  const choices = outlineFieldChoices(),
    chosen = outlineColumnKeys(),
    [group] = outlineGroup(),
    // Every scene needs its name, and the grouped column is off the table whatever is picked here.
    builtIn = outlineColumnList().filter(
      c => !c.key.includes(':') && c.key !== 'scene' && (c.key !== group || group === 'plot')
    ),
    flip = (list, key) => (list.includes(key) ? list.filter(k => k !== key) : [...list, key]),
    choice = (label, on, toggle) =>
      h(
        'button',
        {
          className: 'menu-choice' + (on ? ' chosen' : ''),
          role: 'menuitemcheckbox',
          'aria-checked': String(on),
          onclick: () => {
            toggle();
            uiState.openToolbarMenu = 'outline-columns';
            render();
          }
        },
        h('span', { className: 'check', 'aria-hidden': 'true' }, on ? '\u2713' : ''),
        label
      ),
    command = (label, run) =>
      h(
        'button',
        {
          className: 'menu-choice',
          onclick: () => {
            uiState.openToolbarMenu = null;
            run();
          }
        },
        h('span', { className: 'check', 'aria-hidden': 'true' }),
        label
      );
  return toolbarMenu('outline-columns', 'Columns', [
    builtIn.map(c =>
      choice(c.name, !columnHidden(c.key), () => toggleColumn(c.key))
    ),
    choices.length ? h('hr') : null,
    choices.map(([key, , label]) =>
      choice(label, chosen.includes(key), () => {
        projectSettings().outlineCols = flip(chosen, key);
        saveRecord('project');
      })
    ),
    h('hr'),
    command('Manage custom fields\u2026', () => {
      uiState.fieldType = fieldsFor('scene').length || !fieldsFor('chapter').length ? 'scene' : 'chapter';
      openSettings('Organize');
    }),
    columnsResized() ? command('Reset column widths', resetColumns) : null
  ]);
}

// How the Outline table can group its rows. Chapter grouping is the default.
const OUTLINE_GROUPS = [
  ['chapter', 'Chapter', s => chapterKey(s), s => (inChapter(s) ? records[s.parent].name : 'Unassigned')],
  [
    'pov',
    'Point of view',
    s => s.pov || '',
    s => (records[s.pov] ? records[s.pov].name : 'No point of view')
  ],
  [
    'status',
    'Status',
    s => (statusPlace(s) < 0 ? '' : s.status),
    s => statusName(s) || 'No status',
    s => statusPlace(s)
  ],
  ['place', 'Location', s => s.loc || '', s => (records[s.loc] ? records[s.loc].name : 'No location')],
  [
    'plot',
    'Plot',
    s => (s.plots || [])[0] || '',
    s => (records[(s.plots || [])[0]] ? records[s.plots[0]].name : 'No plot')
  ],
  ['none', 'No grouping', () => '', () => '']
];
const outlineGroup = () => OUTLINE_GROUPS.find(g => g[0] === (uiState.og || 'chapter'));

// Rows with a heading wherever the group changes. Groups keep the order they first appear in, except
// statuses, which follow the project's list. Rows inside a group keep the table's sort.
function groupRows(rows) {
  const [key, , valueOf, labelOf, placeOf] = outlineGroup();
  if (key === 'none') return rows;
  const order = [],
    byGroup = {};
  for (const row of rows) {
    const v = valueOf(row.s);
    if (!(v in byGroup)) {
      byGroup[v] = [];
      order.push(v);
    }
    byGroup[v].push(row);
  }
  if (placeOf) order.sort((a, b) => placeOf(byGroup[a][0].s) - placeOf(byGroup[b][0].s));
  return order.flatMap(v => [{ heading: labelOf(byGroup[v][0].s) || 'None' }, ...byGroup[v]]);
}

function outlineGroupPicker() {
  const current = outlineGroup();
  return toolbarMenu(
    'outline-group',
    'Group: ' + current[1],
    OUTLINE_GROUPS.map(([key, label]) => menuChoice(label, current[0] === key, () => (uiState.og = key)))
  );
}

function sceneChips(scene, t, label) {
  const k = linkField(t),
    mem = (scene[k] || []).filter(id => records[id] && !records[id].trashed),
    rest = recordsOf(t).filter(x => !mem.includes(x.id));
  return h(
    'div',
    {},
    h(
      'h3',
      {
        className: 'sec'
      },
      label
    ),
    h(
      'div',
      {
        className: 'chips left'
      },
      mem.map(id =>
        h(
          'span',
          {
            className: 'chip'
          },
          h(
            'button',
            {
              className: 'cn',
              onclick: () => {
                uiState.oprev = scene.id;
                uiState.osel = id;
                render();
              }
            },
            records[id].name
          ),
          h(
            'button',
            {
              ariaLabel: 'Remove ' + records[id].name,
              onclick: () => {
                linkRecords(scene.id, t, id, false);
                render();
              }
            },
            '\u00d7'
          )
        )
      ),
      rest.length
        ? h(
            'select',
            {
              className: 'chip add',
              ariaLabel: 'Add ' + label.toLowerCase(),
              onchange: e => {
                if (e.target.value) {
                  linkRecords(scene.id, t, e.target.value, true);
                  render();
                }
              }
            },
            h(
              'option',
              {
                value: ''
              },
              '+ Add'
            ),
            rest.map(x =>
              h(
                'option',
                {
                  value: x.id
                },
                x.name
              )
            )
          )
        : null
    )
  );
}
function sceneLinks(s) {
  return [
    ...(records[s.pov] ? [records[s.pov]] : []),
    ...(s.cast || []).filter(id => id !== s.pov).map(id => records[id]),
    ...(s.plots || []).map(id => records[id]),
    records[s.loc],
    ...recordsOf('event').filter(e => (e.scenes || []).includes(s.id))
  ].filter(x => x && !x.trashed);
}
function outlineView(main) {
  const mode = uiState.om || 'table';
  uiState.ox = uiState.ox || {};
  uiState.osx = uiState.osx || {};
  const bar = h(
    'div',
    {
      className: 'view-toolbar'
    },
    h(
      'div',
      {
        className: 'seg compact'
      },
      [
        ['table', 'Table'],
        ['tree', 'Tree']
      ].map(([k, n]) =>
        makeButton(
          n,
          () => {
            uiState.om = k;
            render();
          },
          mode === k ? 'on' : ''
        )
      )
    ),
    mode === 'tree'
      ? h(
          'span',
          {
            className: 'tools-end'
          },
          makeButton(
            'Expand all',
            () => {
              uiState.ox = {};
              bookScenes().forEach(s => (uiState.osx[s.id] = 1));
              render();
            },
            'small-button'
          ),
          makeButton(
            'Collapse all',
            () => {
              uiState.osx = {};
              bookChapters().forEach(c => (uiState.ox[c.id] = 0));
              render();
            },
            'small-button'
          )
        )
      : null
  );
  if (mode === 'table') {
    outlineTable(main);
    const sec = main.querySelector('section');
    if (sec) {
      bar.append(outlineGroupPicker(), outlineColumnsMenu());
      sec.prepend(bookPicker() || '', bar);
      // The sheet comes back scrolled to where it was left.
      const sheet = sec.querySelector('.outline-sheet');
      if (sheet && uiState.outlineAt) [sheet.scrollTop, sheet.scrollLeft] = uiState.outlineAt;
    }
    return;
  }
  if (!bookChapters().length) {
    main.append(
      h(
        'section',
        {},
        bar,
        emptyState('No chapters yet', 'New chapter', () => openRecord(createRecord('chapter')))
      )
    );
    return;
  }
  const sel0 = records[uiState.osel],
    sel = sel0 && !sel0.trashed ? sel0 : null,
    isSel = x => sel && sel.id === x.id;
  const caret = (open, fn, show) =>
    h(
      'button',
      {
        className: 'caret',
        'aria-label': open ? 'Collapse' : 'Expand',
        onclick: e => {
          e.stopPropagation();
          fn();
        },
        style: show ? '' : 'visibility:hidden'
      },
      open ? '\u25be' : '\u25b8'
    );
  const row = (x, cls, kids) =>
    h(
      'div',
      {
        className: 'outline-row ' + cls + (isSel(x) ? ' sel' : ''),
        'data-id': x.id,
        tabIndex: 0,
        onclick: () => {
          uiState.osel = x.id;
          uiState.oprev = null;
          render();
        },
        onkeydown: e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            uiState.osel = x.id;
            render();
          }
        }
      },
      kids
    );
  const sceneItem = s => {
    const ex = !!uiState.osx[s.id],
      recs = sceneLinks(s);
    return [
      row(s, 'sc', [
        caret(
          ex,
          () => {
            uiState.osx[s.id] = ex ? 0 : 1;
            render();
          },
          recs.length
        ),
        // The place for the mark is kept without a status too, so the names line up.
        h('span', { className: 'outline-mark' }, statusDot(s)),
        h(
          'span',
          {
            className: 'outline-name'
          },
          s.name
        ),
        h(
          'span',
          { className: 'outline-about' },
          h('span', { className: 'outline-summary' }, s.synopsis || ''),
          purposeText(s, 'span')
        )
      ]),
      ex
        ? h(
            'div',
            {
              className: 'outline-links'
            },
            recs.map(r =>
              h(
                'button',
                {
                  className: 'chip link sm' + (isSel(r) ? ' cur' : ''),
                  onclick: () => {
                    uiState.oprev = s.id;
                    uiState.osel = r.id;
                    render();
                  }
                },
                h(
                  'small',
                  {
                    className: 'link-type'
                  },
                  LABEL[r.type]
                ),
                ' ' + r.name
              )
            )
          )
        : null
    ];
  };
  // Scenes with no chapter, after the last chapter, under a heading that takes dropped scenes.
  const noChapterRows = () => {
    const loose = unassignedScenes();
    if (!loose.length) return null;
    const open = uiState.ox[NOT_ASSIGNED] !== 0;
    return [
      h(
        'div',
        {
          className: 'outline-row ch no-chapter',
          'data-id': NOT_ASSIGNED,
          tabIndex: 0,
          title:
            'Scenes that are not in a chapter. They are left out of export and the book\u2019s word count.',
          onkeydown: e => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              uiState.ox[NOT_ASSIGNED] = open ? 0 : 1;
              render();
            }
          }
        },
        caret(
          open,
          () => {
            uiState.ox[NOT_ASSIGNED] = open ? 0 : 1;
            render();
          },
          true
        ),
        h('span', { className: 'outline-number' }, ''),
        h('span', { className: 'outline-name' }, 'Unassigned'),
        h('span', { className: 'outline-summary' }, 'Left out of export and the book\u2019s word count')
      ),
      open ? loose.map(sceneItem) : null
    ];
  };
  const tree = h(
    'div',
    {
      className: 'otree',
      role: 'tree'
    },
    bookChapters().map((c, ci, chapterList) => {
      const open = uiState.ox[c.id] !== 0,
        ss = recordsOf('scene').filter(s => s.parent === c.id);
      return [
        actHeading(chapterList, ci, 'outline'),
        row(c, 'ch', [
          caret(
            open,
            () => {
              uiState.ox[c.id] = open ? 0 : 1;
              render();
            },
            true
          ),
          h(
            'span',
            {
              className: 'outline-number'
            },
            String(ci + 1)
          ),
          h(
            'span',
            {
              className: 'outline-name'
            },
            c.name
          ),
          h(
            'span',
            {
              className: 'outline-summary'
            },
            c.synopsis || ''
          )
        ]),
        open ? ss.map(sceneItem) : null
      ];
    }),
    noChapterRows()
  );
  const d = h('aside', {
    className: 'outline-panel'
  });
  main.append(
    h(
      'section',
      {
        className: 'outline-main'
      },
      bar,
      tree
    ),
    d
  );
  wireSceneRowDrag(tree, '.outline-row');
  if (!sel) {
    d.append(
      emptyState(
        'Select something',
        '',
        null,
        'Click a chapter or scene to edit it here. Expand a scene with \u25b8 to reach its characters, plots, location and events.'
      )
    );
    return;
  }
  const back =
    sel.type !== 'scene' && sel.type !== 'chapter' && records[uiState.oprev]
      ? h(
          'button',
          {
            className: 'oback',
            onclick: () => {
              uiState.osel = uiState.oprev;
              uiState.oprev = null;
              render();
            }
          },
          '\u2039 ' + records[uiState.oprev].name
        )
      : null;
  const name = titleField({
    className: 'title',
    value: sel.name,
    rid: sel.id,
    ariaLabel: 'Name',
    oninput: e => rename(sel.id, e.target.value)
  });
  const textBox = (label, x, key, placeholder = '') =>
      h(
        'label',
        {},
        label,
        h('textarea', {
          rows: 3,
          value: x[key] || '',
          placeholder,
          oninput: e => setField(x.id, key, e.target.value)
        })
      ),
    sum = x => textBox('Summary', x, 'synopsis', summaryHint(x));
  d.append(
    ...[
      back,
      h(
        'small',
        {
          className: 'kind'
        },
        LABEL[sel.type]
      ),
      name
    ].filter(Boolean)
  );
  if (sel.type === 'chapter')
    d.append(
      sum(sel),
      chapterPovPick(sel),
      chapterStatusPick(sel),
      chapterPlacement(sel),
      customFieldsSection(sel),
      targetField(sel),
      h(
        'div',
        {},
        opensRecord(sel.id, makeButton('Open chapter', () => openRecord(sel.id), 'on'))
      )
    );
  else if (sel.type === 'scene') {
    d.append(
      sum(sel),
      textBox('Purpose', sel, 'purpose', PURPOSE_HINT),
      h('div', { className: 'field-group' }, 'Accomplishments', accomplishmentsField(sel)),
      chapterPick(sel),
      scenePovPick(sel),
      ...sceneStatusPick(sel),
      targetField(sel),
      customFieldsSection(sel),
      selectField('Location', sel.loc, placeOpts(), v => {
        setField(sel.id, 'loc', v);
        render();
      }),
      sceneChips(sel, 'char', 'Characters'),
      sceneChips(sel, 'plot', 'Plots'),
      h(
        'div',
        {},
        opensRecord(sel.id, makeButton('Open scene', () => openRecord(sel.id), 'on'))
      )
    );
  } else {
    if (sel.type === 'event')
      d.append(
        h(
          'p',
          {
            className: 'evsub'
          },
          formatStoryDate(sel.start) + (sel.end > sel.start ? ' to ' + formatStoryDate(sel.end) : '')
        )
      );
    if (sel.type === 'plot') d.append(sum(sel));
    const ed = editor(sel.id, sel.text, 'Start writing', null);
    ed.classList.add('doc', 'odoc');
    if (sel.type !== 'event') ed.dataset.images = '1';
    d.append(
      formatToolbar(),
      ed,
      h(
        'div',
        {},
        opensRecord(sel.id, makeButton('Open full page', () => goToRecord(sel)))
      )
    );
  }
}
