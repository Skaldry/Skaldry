// The Write view: scenes, chapter pages, status, targets, point of view and split view.
'use strict';

function historyPanel(scene) {
  const box = h(
    'div',
    {
      className: 'hist'
    },
    h('h3', {}, 'Version history'),
    h(
      'small',
      {},
      versionsAvailable ? 'Loading' : 'History needs your saved project and is unavailable in offline mode.'
    )
  );
  if (versionsAvailable)
    loadVersions(scene.id)
      .then(l =>
        box.replaceChildren(
          h('h3', {}, 'Version history'),
          ...l.map(v =>
            h(
              'div',
              {
                className: 'row'
              },
              h(
                'div',
                {},
                h(
                  'small',
                  {},
                  new Date(v.t).toLocaleString() + ', ' + v.w + ' words' + (v.label ? ', ' + v.label : '')
                ),
                h('p', {}, plainText(v.text).slice(0, 140))
              ),
              makeButton('Preview', () => {
                const d = h('div', {
                  className: 'refdoc vprev'
                });
                d.innerHTML = markdownToHtml(v.fmt3 ? v.text : escape3(v.fmt2 ? v.text : legacyText(v.text)));
                openDialog('Version from ' + new Date(v.t).toLocaleString(), [d, doneBtn()], true);
              }),
              ' ',
              danger('Restore', () => {
                saveVersion(scene.id, records[scene.id].text, 'Before restore');
                setField(scene.id, 'text', v.fmt3 ? v.text : escape3(v.fmt2 ? v.text : legacyText(v.text)));
                uiState.hist = null;
                render();
              })
            )
          ),
          ...(l.length ? [] : [h('small', {}, 'No earlier versions yet. They are saved as you write.')]),
          h(
            'div',
            {},
            makeButton('Close', () => {
              uiState.hist = null;
              render();
            })
          )
        )
      )
      .catch(() => box.replaceChildren(h('small', {}, 'Could not load history.')));
  return box;
}
function newScene() {
  const c = records[uiState.Write],
    cs = bookChapters(),
    parent =
      c && !c.trashed
        ? c.type === 'chapter'
          ? c.id
          : c.parent
        : cs.length
          ? cs[cs.length - 1].id
          : createRecord('chapter', {
              name: 'Chapter 1'
            });
  openRecord(
    createRecord('scene', {
      parent,
      cast: []
    })
  );
}
function flowKey(e, tas, i) {
  const t = e.currentTarget || e.target,
    g = textEdges(t);
  if (e.key === 'ArrowDown' && g.end && tas[i + 1]) {
    e.preventDefault();
    caret(tas[i + 1], false);
  }
  if (e.key === 'ArrowUp' && g.start && tas[i - 1]) {
    e.preventDefault();
    caret(tas[i - 1], true);
  }
}
function chapterFlow(c, page, top) {
  const list = recordsOf('scene').filter(s => s.parent === c.id),
    tas = [],
    // The whole chapter sits on one sheet, with each scene's name as a divider.
    sheet = writingSheet(...(top || [])),
    // The chapter's word count lives in its header and the status bar; typing keeps the header's up to date.
    upd = () => {
      const w = page.querySelector('.chapter-words strong');
      if (w) w.textContent = formatNumber(list.reduce((n, s) => n + words(records[s.id].text), 0));
    };
  list.forEach((s, i) => {
    const t = editor(s.id, s.text, 'Continue writing', () => {
      upd();
      liveCounts();
    });
    t.classList.add('flow');
    t.setAttribute('aria-label', s.name);
    t.onkeydown = e => {
      formatShortcuts(e);
      flowKey(e, tas, i);
    };
    tas.push(t);
    sheet.append(
      h(
        'div',
        {
          className: 'sdiv'
        },
        makeButton(s.name, () => openRecord(s.id))
      ),
      t
    );
  });
  sheet.classList.add('chapter-sheet');
  if (list.length || top) page.append(sheet);
  page.append(
    h(
      'div',
      {},
      makeButton('New scene', () => {
        uiState.fresh = createRecord('scene', {
          parent: c.id,
          cast: []
        });
        render();
      })
    )
  );
  upd();
  requestAnimationFrame(() => {
    tas.forEach(autoGrow);
    const f = uiState.fresh && page.querySelector('[data-sid="' + uiState.fresh + '"]');
    if (f) {
      uiState.fresh = null;
      f.focus();
    }
  });
}
// The manuscript's part of the binder: the book's chapters and their scenes. Outside Write it lists the
// chapters only (full = false), so Planning and Memory stay in view.
function manuscriptNav(full) {
  const nav = h(
    'nav',
    {},
    full ? makeButton('New chapter', () => openRecord(createRecord('chapter')), 'newb') : null,
    full && actsOn() ? makeButton('New act', () => (addAct(), render()), 'newb') : null,
    bookChapters().map((c, i, list) => [
      actHeading(list, i),
      h(
        'div',
        {
          className: 'nav-row'
        },
        navItem(
          c,
          '',
          full && uiState.Write === c.id,
          () => openRecord(c.id),
          countsOn() ? chapterWords(c.id) : null
        ),
        full
          ? h(
              'button',
              {
                className: 'group-add',
                title: 'New scene in ' + c.name,
                'aria-label': 'New scene in ' + c.name,
                onclick: () =>
                  openRecord(
                    createRecord('scene', {
                      parent: c.id,
                      cast: []
                    })
                  )
              },
              '+'
            )
          : null
      ),
      (full ? recordsOf('scene') : [])
        .filter(s => s.parent === c.id)
        .map(s =>
          navItem(
            s,
            '\u2003',
            uiState.Write === s.id,
            () => openRecord(s.id),
            countsOn() ? words(s.text) : null
          )
        )
    ])
  );
  // A series shows one book at a time; acts with no chapters yet still get a heading.
  nav.prepend(bookPicker());
  nav.append(...emptyActs().map(a => actRow(a)));
  // Scenes and chapters drag to reorder; a chapter dropped on an act heading moves into that act.
  if (full) wireSceneRowDrag(nav, '[data-id]');
  return nav;
}
function writeView(main) {
  main.className = 'w';
  const s0 = records[uiState.Write],
    scene = s0 && !s0.trashed ? s0 : null;
  const nav = manuscriptNav(true);
  const page = h('div', {
      className: 'page'
    }),
    side = h('aside'),
    so = sideOpen(),
    isScene = scene && scene.type === 'scene';
  main.append(nav, h('section', {}, page), side);
  side.classList.toggle('hide', !so || !scene);
  page.append(
    h(
      'div',
      {
        // With the formatting toolbar off, only a small floating button group remains, so no empty
        // band sits over the text; with it on, the row is a solid toolbar.
        className: 'page-tools' + (scene && prefs.tb ? ' with-toolbar' : '')
      },
      scene ? formatToolbar() : h('span'),
      h(
        'div',
        {
          className: 'tools-end'
        },
        isScene
          ? iconBtn(
              ICONS.ref,
              records[uiState.ref] ? 'Close the reference panel' : 'Open an entry beside your writing',
              refToggle,
              !!records[uiState.ref]
            )
          : null,
        scene
          ? iconBtn(ICONS.panel, so ? 'Hide the side panel' : 'Show the side panel', () => setSide(!so), so)
          : null
      )
    )
  );
  if (!scene) {
    page.append(
      bookChapters().length
        ? emptyState(
            'Pick a scene',
            'New scene',
            null,
            'Choose a chapter or scene from the list, or click + to add a scene to the last chapter.',
            newScene
          )
        : emptyState('Start your book', 'New chapter', () => openRecord(createRecord('chapter')))
    );
    return;
  }
  const name = titleField({
      className: 'title',
      value: scene.name,
      rid: scene.id,
      ariaLabel: 'Title',
      oninput: e => rename(scene.id, e.target.value)
    }),
    order = [
      ['Move up', () => move(records[scene.id], -1)],
      ['Move down', () => move(records[scene.id], 1)]
    ];
  if (!isScene) {
    const n = bookChapters().indexOf(scene) + 1,
      ss = recordsOf('scene').filter(s => s.parent === scene.id);
    // One sheet for the whole chapter: its running head, number and title, then every scene with its
    // name in small caps between hairlines. The chapter's settings and scene list sit in the side panel.
    const head = h(
      'div',
      { className: 'record-header compact sheet-head' },
      moreMenu([
        ...order,
        ['Word target\u2026', () => wordTargetDialog(scene)],
        revisitMenuItem(scene),
        ['Delete chapter\u2026', () => confirmDelete(scene)]
      ]),
      h('p', { className: 'breadcrumb chapter-number' }, 'Chapter ' + numberWord(n)),
      name,
      sheetOrnament()
    );
    chapterFlow(scene, page, [
      h(
        'div',
        { className: 'running-head' },
        h('span', {}, scene.name),
        countsOn()
          ? h(
              'span',
              { className: 'chapter-words num' },
              h('strong', {}, formatNumber(chapterWords(scene.id))),
              ' words'
            )
          : null
      ),
      head
    ]);
    side.append(
      ...[
        panelSection('chapter', 'Chapter', [
          chapterPovPick(scene),
          selectField('Between scenes', prefs.sb || 'both', SCENE_BREAKS, v => {
            setPref('sb', v);
            render();
          }),
          chapterPlacement(scene),
          scene.target ? progress(scene) : null
        ]),
        panelSection('chapter-synopsis', 'Synopsis', subtitleSummary(scene)),
        panelSection(
          'chapter-scenes',
          'Scenes',
          ss.length
            ? h(
                'ol',
                { className: 'chapter-scene-list' },
                ss.map(s =>
                  h(
                    'li',
                    {},
                    statusDot(s) || h('span', { className: 'status-dot' }),
                    h('button', { className: 'linkish', onclick: () => openRecord(s.id) }, s.name),
                    countsOn() ? h('span', { className: 'num' }, formatNumber(words(s.text))) : null
                  )
                )
              )
            : h('p', { className: 'muted' }, 'No scenes yet.')
        ),
        // A chapter's side panel holds its custom fields, the same way a scene's does.
        panelSection('chapter-fields', 'Fields', customFieldsSection(scene) || noFieldsYet('chapter'))
      ].filter(Boolean)
    );
    requestAnimationFrame(() => main.querySelectorAll('textarea.sum').forEach(autoGrow));
    return;
  }
  const ch = records[scene.parent],
    sibs = ch ? recordsOf('scene').filter(s => s.parent === ch.id) : [],
    at = sibs.indexOf(scene) + 1;
  // The scene is set as a page of a book: a small-caps running head, the chapter's number, the title in
  // italic, a quiet diamond, then the text with a drop cap, all on one double-ruled sheet.
  const ed = editor(scene.id, scene.text, 'Start writing', () => liveCounts());
  ed.onkeydown = formatShortcuts;
  page.append(
    writingSheet(
      ch
        ? h(
            'div',
            { className: 'running-head' },
            h('span', {}, ch.name),
            at
              ? h(
                  'span',
                  {},
                  'Scene ',
                  h('span', { className: 'num' }, at),
                  ' of ',
                  h('span', { className: 'num' }, sibs.length)
                )
              : null
          )
        : null,
      h(
        'div',
        {
          className: 'record-header compact sheet-head'
        },
        moreMenu([
          ...order,
          ['Word target\u2026', () => wordTargetDialog(scene)],
          revisitMenuItem(scene),
          ['Delete scene\u2026', () => confirmDelete(scene)]
        ]),
        ch
          ? h(
              'button',
              {
                className: 'breadcrumb',
                title: 'Open this chapter',
                onclick: () => openRecord(ch.id)
              },
              'Chapter ' + numberWord(bookChapters().indexOf(ch) + 1)
            )
          : null,
        name,
        sheetOrnament()
      ),
      ed
    )
  );
  page.querySelector('.writing-sheet').classList.add('scene-sheet');
  if (uiState.hist === scene.id) page.append(historyPanel(scene));
  const r = records[uiState.ref];
  if (r && !r.trashed)
    main.insertBefore(
      h(
        'aside',
        {
          className: 'ref'
        },
        h(
          'small',
          {
            className: 'kind'
          },
          LABEL[r.type]
        ),
        h('h3', {}, r.name),
        (() => {
          const d = h('div', {
            className: 'refdoc'
          });
          d.innerHTML = markdownToHtml(r.text || '');
          return d;
        })(),
        r.type === 'char' ? knowledge(r.id, scene.id) : null,
        h(
          'div',
          {},
          makeButton('Open', () => goToRecord(r)),
          ' ',
          makeButton('Close', () => {
            uiState.ref = '';
            render();
          })
        )
      ),
      side
    );
  const chipList = (t, label) => {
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
                onclick: () => goToRecord(records[id])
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
  };
  // The panel is grouped into sections you can fold away; each remembers how you left it.
  side.append(
    ...[
      panelSection('scene', 'Scene', [
        selectField(
          'Chapter',
          scene.parent,
          bookChapters().map(c => [c.id, c.name]),
          v => {
            setField(scene.id, 'parent', v);
            render();
          }
        ),
        scenePovPick(scene),
        sceneStatusPick(scene),
        selectField('Location', scene.loc, placeOpts(), v => setField(scene.id, 'loc', v)),
        scene.target ? progress(scene) : null
      ]),
      panelSection('synopsis', 'Synopsis', subtitleSummary(scene)),
      panelSection('cast', 'Characters and plots', [
        chipList('char', 'Characters'),
        chipList('plot', 'Plots')
      ]),
      panelSection('keywords', 'Keywords', keywordField(scene)),
      panelSection('comments', 'Comments', commentsPanel(scene)),
      records[scene.pov]
        ? panelSection('knowledge', 'Knowledge', knowledge(scene.pov, scene.id), false)
        : null,
      panelSection('events', 'Story events', sceneEvents(scene), false),
      panelSection('fields', 'Fields', customFieldsSection(scene)),
      panelSection(
        'history',
        'History',
        makeButton('Version history', () => {
          uiState.hist = scene.id;
          render();
        }),
        false
      )
    ].filter(Boolean)
  );
  requestAnimationFrame(() => main.querySelectorAll('textarea.sum').forEach(autoGrow));
}
function chapterPovPick(c) {
  const ss = recordsOf('scene').filter(s => s.parent === c.id),
    own = ss.filter(s => ownPov(s) && s.pov !== (c.pov || '')).length;
  return h(
    'div',
    {
      className: 'cpov'
    },
    selectField(
      'Point of view',
      c.pov || '',
      [['', 'None'], ...recordsOf('char').map(x => [x.id, x.name])],
      v => {
        setField(c.id, 'pov', v);
        recordsOf('scene')
          .filter(s => s.parent === c.id && !ownPov(s))
          .forEach(followPov);
        render();
      }
    ),
    own
      ? h(
          'small',
          {
            className: 'muted'
          },
          own + (own === 1 ? ' scene uses its own point of view' : ' scenes use their own point of view')
        )
      : null
  );
}
function scenePovPick(scene) {
  const c = records[scene.parent],
    cp = c && c.pov && records[c.pov] ? c.pov : '',
    own = ownPov(scene);
  return selectField(
    'Point of view',
    !own && cp ? '@ch' : scene.pov || '',
    [
      ...(cp ? [['@ch', 'Same as chapter (' + records[cp].name + ')']] : []),
      ['', 'None'],
      ...recordsOf('char').map(x => [x.id, x.name])
    ],
    v => {
      if (v === '@ch') followPov(scene);
      else {
        records[scene.id].povOwn = true;
        setField(scene.id, 'pov', v);
        if (v) linkRecords(scene.id, 'char', v, true);
      }
      render();
    }
  );
}
const STATUS = [
  ['', 'No status'],
  ['draft', 'Draft'],
  ['revised', 'In revision'],
  ['final', 'Final']
];
// Status by shape and word: ○ Draft, ◐ In revision, ● Final. Readable in any theme, by color-blind
// writers, and in print.
const STATUS_MARK = { draft: '\u25cb', revised: '\u25d0', final: '\u25cf' };
const statusName = s => (STATUS.find(x => x[0] === s.status) || [])[1];
const statusDot = s =>
  s && STATUS_MARK[s.status]
    ? h(
        'span',
        {
          className: 'status-dot st-' + s.status,
          title: 'Status: ' + statusName(s),
          role: 'img',
          'aria-label': 'Status: ' + statusName(s)
        },
        STATUS_MARK[s.status]
      )
    : null;
// The mark followed by its word, for the Outline's Status column and the Board's cards.
const statusMark = s =>
  s && STATUS_MARK[s.status]
    ? h('span', { className: 'status-mark st-' + s.status }, STATUS_MARK[s.status] + '\u2002' + statusName(s))
    : null;
const sceneStatusPick = scene =>
  selectField('Status', scene.status || '', STATUS, v => {
    setField(scene.id, 'status', v);
    render();
  });
function progress(x, compact) {
  const t = +x.target || 0;
  if (!t) return null;
  const w = wordsOf(x),
    p = Math.min(100, Math.round((w / t) * 100)),
    bar = h(
      'span',
      {
        className: 'progress-bar' + (w >= t ? ' done' : ''),
        role: 'progressbar',
        'aria-valuemin': '0',
        'aria-valuemax': String(t),
        'aria-valuenow': String(w),
        title: formatNumber(w) + ' of ' + formatNumber(t) + ' words'
      },
      h('span', {})
    );
  bar.firstChild.style.width = p + '%';
  return h(
    'span',
    {
      className: 'progress' + (compact ? ' sm' : '')
    },
    bar,
    compact ? null : h('small', {}, formatNumber(w) + ' of ' + formatNumber(t) + ' words, ' + p + '%')
  );
}
function targetField(x) {
  return h(
    'div',
    {
      className: 'target-field'
    },
    h(
      'label',
      {},
      'Word target',
      h('input', {
        type: 'number',
        min: '0',
        step: '100',
        value: x.target || '',
        placeholder: 'None',
        onchange: e => {
          setField(x.id, 'target', Math.max(0, Math.round(+e.target.value || 0)));
          render();
        }
      })
    ),
    progress(x)
  );
}
const SPLIT_VIEW_ICON =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 3.5v13" stroke="currentColor" stroke-width="1.5"/></svg>';
function toggleSplit() {
  uiState.split = uiState.split ? null : 'pick';
  render();
}
// The split panel can show the book's outline instead of a record.
const SPLIT_OUTLINE = '@outline';

// A compact outline for the split panel: chapters, then scenes with status and summary.
// Clicking a scene opens it in the main editor; the scene being written is highlighted.
function splitOutline(current) {
  return h(
    'div',
    { className: 'split-outline' },
    bookChapters().map((chapter, i) =>
      h(
        'div',
        { className: 'split-outline-chapter' },
        h('h4', {}, i + 1 + '. ' + chapter.name),
        recordsOf('scene')
          .filter(s => s.parent === chapter.id)
          .map(s =>
            h(
              'div',
              { className: 'split-outline-scene' + (s.id === current.id ? ' current' : '') },
              statusDot(s),
              h(
                'div',
                {},
                h(
                  'button',
                  { className: 'outline-link', title: 'Open ' + s.name, onclick: () => openRecord(s.id) },
                  s.name
                ),
                s.synopsis ? h('p', { className: 'muted' }, s.synopsis) : null
              )
            )
          )
      )
    )
  );
}

function splitPane(main) {
  const scene = records[uiState.Write];
  if (records[uiState.split] && (records[uiState.split].trashed || uiState.split === scene.id))
    uiState.split = 'pick';
  const s2 = records[uiState.split],
    opt = x =>
      h(
        'option',
        {
          value: x.id
        },
        x.name
      ),
    group = (label, list) =>
      list.length
        ? h(
            'optgroup',
            {
              label
            },
            list.map(opt)
          )
        : null;
  const sel = h(
    'select',
    {
      ariaLabel: 'Record to show beside this scene',
      onchange: e => {
        uiState.split = e.target.value || 'pick';
        render();
      }
    },
    h(
      'option',
      {
        value: ''
      },
      'Choose what to show\u2026'
    ),
    h('option', { value: SPLIT_OUTLINE }, 'Outline of the book'),
    bookChapters().map(c =>
      group(
        c.name,
        recordsOf('scene').filter(s => s.parent === c.id && s.id !== scene.id)
      )
    ),
    group('Characters', recordsOf('char')),
    group(
      'Plots',
      treeOf('plot').map(([x]) => x)
    ),
    group(
      'Locations',
      treeOf('place').map(([x]) => x)
    ),
    group(
      'World Notes',
      treeOf('note').map(([x]) => x)
    ),
    group('Knowledge', recordsOf('fact')),
    group('Timeline events', recordsOf('event')),
    group('Research', recordsOf('research'))
  );
  sel.value = uiState.split === SPLIT_OUTLINE ? SPLIT_OUTLINE : s2 ? s2.id : '';
  const page = h(
    'div',
    {
      className: 'page'
    },
    h(
      'div',
      {
        className: 'page-tools split-header'
      },
      sel,
      h(
        'div',
        {
          className: 'tools-end'
        },
        s2 ? makeButton('Open', () => goToRecord(s2)) : null,
        iconText('\u00d7', 'Close split view', toggleSplit)
      )
    )
  );
  if (uiState.split === SPLIT_OUTLINE) page.append(splitOutline(scene));
  // Research items show their file or link above their notes.
  if (s2 && s2.type === 'research') page.append(researchPreview(s2));
  if (s2) {
    // No word count under this page either, the same as the main one; the sidebar shows the scene's count.
    const isScene = s2.type === 'scene',
      ed = editor(s2.id, s2.text, 'Start writing', () => liveCounts());
    if (!isScene) {
      ed.classList.add('doc');
      if (s2.type !== 'event') ed.dataset.images = '1';
    }
    page.append(
      h(
        'small',
        {
          className: 'kind'
        },
        LABEL[s2.type]
      ),
      h(
        'h2',
        {
          className: 'title split-title'
        },
        s2.name
      ),
      isScene ? writingSheet(ed) : writingSheet(formatToolbar(), ed)
    );
  } else if (uiState.split !== SPLIT_OUTLINE)
    page.append(
      emptyState(
        'Pick something to show',
        '',
        null,
        'Choose a scene, character, plot, location, note or fact to keep open beside this scene.'
      )
    );
  const sec = h(
    'section',
    {
      className: 'split'
    },
    page
  );
  // The writing section may already sit in a text pane (see pane-headers.js); place the split beside that.
  const anchor = main.parentElement.classList.contains('text-pane') ? main.parentElement : main;
  anchor.after(sec);
  anchor.parentElement.classList.add('splitting');
  liftPaneHeaders($('main'));
}
