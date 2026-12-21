// The Outline view: tree and table.
'use strict';

function outlineTable(main) {
  const cols = [
    [
      'Chapter',
      s => (inChapter(s) ? records[s.parent].name : 'No chapter'),
      s => (inChapter(s) ? bookChapters().indexOf(records[s.parent]) : Infinity)
    ],
    ['Scene', s => s.name],
    // Status by mark and word; sorts Draft, In revision, Final.
    ['Status', s => statusName(s) || '', s => STATUS.findIndex(x => x[0] === (s.status || ''))],
    ['Summary', s => s.synopsis || ''],
    ['Point of view', s => names([s.pov])],
    ['Characters', s => names(s.cast)],
    ['Plots', s => names(s.plots)],
    ['Location', s => names([s.loc])],
    [
      'Story time',
      s => storyTime(s),
      s => {
        const e = recordsOf('event')
          .filter(x => (x.scenes || []).includes(s.id))
          .sort((a, b) => a.start - b.start)[0];
        return e ? e.start : Infinity;
      }
    ],
    countsOn() ? ['Words', s => formatNumber(words(s.text)), s => words(s.text)] : null,
    ...outlineFieldColumns()
  ].filter(Boolean);
  const o = uiState.os || {
      k: -1,
      d: 1
    },
    rows = bookScenes()
      .concat(unassignedScenes())
      .map((s, i) => ({
        s,
        i
      }));
  if (o.k >= 0) {
    const c = cols[o.k],
      key = c[2] || c[1];
    rows.sort((a, b) => {
      const x = key(a.s),
        y = key(b.s);
      return (x < y ? -1 : x > y ? 1 : 0) * o.d || a.i - b.i;
    });
  }
  // Rows can be dragged to reorder scenes only while the table shows book order.
  const reorderable = o.k < 0 && /^(chapter|none)$/.test(outlineGroup()[0]);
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
  main.append(
    h(
      'section',
      {},
      h(
        'div',
        {
          className: 'wide'
        },
        h(
          'table',
          {
            className: 'otab'
          },
          h(
            'thead',
            {},
            h(
              'tr',
              {},
              cols.map((c, k) =>
                h(
                  'th',
                  {},
                  h(
                    'button',
                    {
                      className: 'thb',
                      title: 'Sort by ' + c[0].toLowerCase(),
                      onclick: () => {
                        uiState.os =
                          o.k === k
                            ? o.d === 1
                              ? {
                                  k,
                                  d: -1
                                }
                              : {
                                  k: -1,
                                  d: 1
                                }
                            : {
                                k,
                                d: 1
                              };
                        render();
                      }
                    },
                    c[0] + (o.k === k ? (o.d === 1 ? ' \u2191' : ' \u2193') : '')
                  )
                )
              )
            )
          ),
          h(
            'tbody',
            {},
            groupRows(rows, cols.length).map(item =>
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
                    cols.map(c =>
                      c[0] === 'Scene'
                        ? h(
                            'td',
                            {},
                            h(
                              'button',
                              {
                                className: 'outline-link',
                                title: 'Open ' + item.s.name,
                                onclick: () => openRecord(item.s.id)
                              },
                              item.s.name
                            )
                          )
                        : c[0] === 'Status'
                          ? h('td', { className: 'outline-status' }, statusMark(item.s))
                          : h('td', {}, String(c[1](item.s) ?? ''))
                    )
                  )
            )
          )
        )
      )
    )
  );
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
      return [
        label,
        s => {
          const v = raw(s);
          if (f.kind === 'check') return v ? 'Yes' : '';
          return v == null ? '' : f.kind === 'number' && v !== '' ? formatNumber(v) : String(v);
        },
        s => {
          const v = raw(s);
          if (f.kind === 'check') return v ? 0 : 1;
          if (f.kind === 'number') return v === '' || v == null ? Infinity : +v;
          return v == null || v === '' ? '\uffff' : String(v).toLowerCase();
        }
      ];
    });
}
function outlineColumnsMenu() {
  const choices = outlineFieldChoices(),
    chosen = outlineColumnKeys(),
    shown = choices.filter(c => chosen.includes(c[0])).length;
  return toolbarMenu('outline-columns', 'Columns' + (shown ? ' (' + shown + ')' : ''), [
    choices.length
      ? choices.map(([key, , label]) => {
          const on = chosen.includes(key);
          return h(
            'button',
            {
              className: 'menu-choice' + (on ? ' chosen' : ''),
              role: 'menuitemcheckbox',
              'aria-checked': String(on),
              onclick: () => {
                projectSettings().outlineCols = on ? chosen.filter(k => k !== key) : [...chosen, key];
                saveRecord('project');
                // Columns moved, so a sort by position would point at the wrong one.
                uiState.os = { k: -1, d: 1 };
                uiState.openToolbarMenu = 'outline-columns';
                render();
              }
            },
            h('span', { className: 'check', 'aria-hidden': 'true' }, on ? '\u2713' : ''),
            label
          );
        })
      : h('small', { className: 'muted' }, 'No custom fields for scenes or chapters yet.'),
    h('hr'),
    makeButton(
      'Manage custom fields\u2026',
      () => {
        uiState.openToolbarMenu = null;
        uiState.fieldType = fieldsFor('scene').length || !fieldsFor('chapter').length ? 'scene' : 'chapter';
        openSettings('Organize');
      },
      'linkish'
    )
  ]);
}

// How the Outline table can group its rows. Chapter grouping is the default.
const OUTLINE_GROUPS = [
  ['chapter', 'Chapter', s => chapterKey(s), s => (inChapter(s) ? records[s.parent].name : 'No chapter')],
  [
    'pov',
    'Point of view',
    s => s.pov || '',
    s => (records[s.pov] ? records[s.pov].name : 'No point of view')
  ],
  [
    'status',
    'Status',
    s => s.status || '',
    s => (STATUS.find(x => x[0] === (s.status || '')) || ['', 'No status'])[1]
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

// Rows with a heading wherever the group changes. Groups keep the order they first appear in,
// and rows inside a group keep the table's sort.
function groupRows(rows) {
  const [key, , valueOf, labelOf] = outlineGroup();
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
            'toolbar-text'
          ),
          makeButton(
            'Collapse all',
            () => {
              uiState.osx = {};
              bookChapters().forEach(c => (uiState.ox[c.id] = 0));
              render();
            },
            'toolbar-text'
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
        s.pov && records[s.pov]
          ? miniAvatar(records[s.pov])
          : h('span', {
              className: 'mini blank'
            }),
        h(
          'span',
          {
            className: 'outline-name'
          },
          s.name
        ),
        h(
          'span',
          {
            className: 'outline-summary'
          },
          s.synopsis || ''
        ),
        countsOn()
          ? h(
              'span',
              {
                className: 'outline-meta'
              },
              formatNumber(words(s.text))
            )
          : null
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
        h('span', { className: 'outline-name' }, 'No chapter'),
        h('span', { className: 'outline-summary' }, 'Left out of export and the book\u2019s word count'),
        h(
          'span',
          { className: 'outline-meta' },
          loose.length +
            (loose.length === 1 ? ' scene' : ' scenes') +
            (countsOn() ? ', ' + formatNumber(loose.reduce((n, x) => n + words(x.text), 0)) + ' words' : '')
        )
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
          c.pov && records[c.pov] ? miniAvatar(records[c.pov]) : null,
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
          ),
          h(
            'span',
            {
              className: 'outline-meta'
            },
            ss.length +
              (ss.length === 1 ? ' scene' : ' scenes') +
              (countsOn() ? ', ' + formatNumber(chapterWords(c.id)) + ' words' : '')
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
  const sum = x =>
    h(
      'label',
      {},
      'Summary',
      h('textarea', {
        rows: 3,
        value: x.synopsis || '',
        oninput: e => setField(x.id, 'synopsis', e.target.value)
      })
    );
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
      chapterPlacement(sel),
      customFieldsSection(sel),
      targetField(sel),
      h(
        'div',
        {
          className: 'stats'
        },
        countsOn() ? statItem(formatNumber(chapterWords(sel.id)), 'words') : null
      ),
      h(
        'div',
        {},
        makeButton('Open chapter', () => openRecord(sel.id), 'on')
      )
    );
  else if (sel.type === 'scene') {
    d.append(
      sum(sel),
      chapterPick(sel),
      scenePovPick(sel),
      sceneStatusPick(sel),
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
        {
          className: 'stats'
        },
        countsOn() ? statItem(formatNumber(words(sel.text)), 'words') : null
      ),
      h(
        'div',
        {},
        makeButton('Open scene', () => openRecord(sel.id), 'on')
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
        makeButton('Open full page', () => goToRecord(sel))
      )
    );
  }
}
