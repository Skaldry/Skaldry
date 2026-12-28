// The Write view: scenes, chapter pages, status, targets and point of view.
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
    // The chapter's word count lives in the status bar alone; typing keeps it up to date.
    upd = () => liveCounts();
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
        opensRecord(s.id, makeButton(s.name, () => openRecord(s.id)))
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
// The Write sidebar: the book's chapters and their scenes. With full = false it lists the chapters
// only.
// Scenes with no chapter, at the foot of the Write list. The heading is always there (once the book
// has a chapter) so a scene can be dragged onto it to leave its chapter; it folds like a chapter.
function noChapterGroup() {
  const list = unassignedScenes(),
    open = !(uiState.ncl && uiState.ncl[NOT_ASSIGNED]),
    toggle = () => {
      uiState.ncl = uiState.ncl || {};
      uiState.ncl[NOT_ASSIGNED] = open;
      render();
    },
    head = navItem(
      { id: NOT_ASSIGNED, name: 'Unassigned' },
      '',
      false,
      toggle,
      countsOn() && list.length ? list.reduce((n, s) => n + words(s.text), 0) : null
    );
  head.classList.add('no-chapter');
  head.title = list.length
    ? 'Scenes that are not in a chapter. They are left out of export and the book\u2019s word count.'
    : 'Drag a scene here to take it out of its chapter';
  head.setAttribute('aria-expanded', String(open));
  head.prepend(
    h(
      'span',
      { className: 'tree-toggle' + (list.length ? '' : ' tree-spacer'), 'aria-hidden': 'true' },
      list.length ? (open ? '\u25be' : '\u25b8') : ''
    )
  );
  return [
    h('div', { className: 'nav-row no-chapter-row' }, head),
    ...(open
      ? list.map(s =>
          navItem(s, '\u2003', uiState.Write === s.id, () => openRecord(s.id), countsOn() ? words(s.text) : null)
        )
      : [])
  ];
}
function manuscriptNav(full) {
  // Until the book has a chapter, the page itself offers the first one. An open chapter has New scene on its
  // page, so its row doesn't repeat it.
  const open = records[uiState.Write],
    starting = !bookChapters().length && !(open && !open.trashed),
    nav = h(
    'nav',
    {},
    full && !starting ? makeButton('New chapter', () => openRecord(createRecord('chapter')), 'newb') : null,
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
        full && uiState.Write !== c.id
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
  if (full && (allChapters().length || unassignedScenes().length)) nav.append(...noChapterGroup());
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
            '',
            null,
            'Choose a chapter or scene from the list. To add a scene, point at a chapter and click its +.'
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
    const ss = recordsOf('scene').filter(s => s.parent === scene.id);
    // One sheet for the whole chapter: its number (or Prologue, Epilogue) and title, then every scene with
    // its name in small caps between hairlines. The chapter's settings and scene list sit in the side panel.
    const head = h(
      'div',
      { className: 'record-header compact page-head' },
      moreMenu([
        ...order,
        ['Word target\u2026', () => wordTargetDialog(scene)],
        revisitMenuItem(scene),
        ['Delete chapter\u2026', () => confirmDelete(scene)]
      ]),
      h('p', { className: 'breadcrumb chapter-number' }, chapterTitleLine(scene)),
      name,
      sheetOrnament()
    );
    chapterFlow(scene, page, [
      head
    ]);
    side.append(
      ...[
        panelSection('chapter', 'Chapter', [
          selectField('Type', chapterKind(scene), CHAPTER_KINDS, v => {
            setField(scene.id, 'kind', v);
            render();
          }),
          chapterPovPick(scene),
          selectField('Between scenes', prefs.sb || 'both', SCENE_BREAKS, v => {
            setPref('sb', v);
            render();
          }),
          chapterPlacement(scene),
          scene.target ? progress(scene) : null
        ]),
        panelSection('chapter-synopsis', 'Synopsis', summaryField(scene)),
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
                    h('button', { className: 'linkish', 'data-open': s.id, onclick: () => openRecord(s.id) }, s.name),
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
  const ch = records[scene.parent];
  // The scene is set as a page of a book: the chapter's number, the title in italic, a quiet diamond,
  // then the text with a drop cap, all on one double-ruled sheet. Nothing else: the chapter's name and
  // the counts are in the binder and the status bar already.
  const ed = editor(scene.id, scene.text, 'Start writing', () => liveCounts());
  ed.onkeydown = formatShortcuts;
  page.append(
    writingSheet(
      h(
        'div',
        {
          className: 'record-header compact page-head'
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
                'data-open': ch.id,
                onclick: () => openRecord(ch.id)
              },
              chapterTitleLine(ch)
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
  const ref = refPanel(scene.id);
  if (ref) main.insertBefore(ref, side);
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
                'data-open': id,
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
        chapterPick(scene),
        scenePovPick(scene),
        sceneStatusPick(scene),
        selectField('Location', scene.loc, placeOpts(), v => setField(scene.id, 'loc', v)),
        scene.target ? progress(scene) : null
      ]),
      panelSection('comments', 'Comments', commentsPanel(scene)),
      panelSection('synopsis', 'Synopsis', summaryField(scene)),
      panelSection('purpose', 'Purpose', purposeField(scene)),
      panelSection('accomplishments', 'Accomplishments', accomplishmentsField(scene)),
      panelSection('cast', 'Characters and plots', [
        chipList('char', 'Characters'),
        chipList('plot', 'Plots')
      ]),
      panelSection('keywords', 'Keywords', keywordField(scene)),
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
        setPov(scene.id, v);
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
// The reference panel: one record kept open beside the page (View > Reference panel).
// Write and Free write both show it; a character's knowledge needs a scene, so only Write has that.
function refPanel(sceneId) {
  const r = records[uiState.ref];
  if (!r || r.trashed) return null;
  return h(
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
    r.type === 'char' && sceneId ? knowledge(r.id, sceneId) : null,
    // The book button above the page closes the panel.
    h(
      'div',
      {},
      opensRecord(r.id, makeButton('Open', () => goToRecord(r)))
    )
  );
}
