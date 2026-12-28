// The Board view.
'use strict';

function boardView(main) {
  const mt = group === 'Plots' ? 'plot' : group === 'Characters' ? 'char' : null,
    byPlot = !!mt,
    key = group === 'Chapters' ? 'parent' : 'loc';
  // Scenes with no chapter show on every grouping. On Chapters they have their own Unassigned
  // column at the end, which is always there so a card can be dragged into it to leave its chapter.
  const orphans = unassignedScenes(),
    sceneList = bookScenes().concat(orphans);
  let cols =
    group === 'Chapters'
      ? [...bookChapters().map(c => [c.id, c.name]), [NOT_ASSIGNED, 'Unassigned']]
      : byPlot
        ? [
            ['', mt === 'plot' ? 'No plot' : 'No characters'],
            ...(mt === 'plot' ? treeOf('plot').map(([p]) => p) : recordsOf(mt)).map(p => [p.id, p.name])
          ]
        : placeOpts();
  const inCol = (s, v) =>
    v === NOT_ASSIGNED
      ? orphans.includes(s)
      : byPlot
        ? v
          ? sceneHas(s, mt, v)
          : !(s[linkField(mt)] || []).some(p => records[p] && !records[p].trashed)
        : (s[key] || '') === v;
  // The built-in No plot, No characters and None columns show only while a scene is in them. Columns for
  // your own chapters, plots, characters and locations always show, even when empty.
  if (group !== 'Chapters') cols = cols.filter(([v]) => v !== '' || sceneList.some(s => inCol(s, v)));
  const put = (data, v, before) => {
    const [id, from] = data.split('|');
    if (!records[id] || records[id].type !== 'scene') return;
    if (byPlot) {
      if (from !== v) {
        if (from && !boardCopy) linkRecords(id, mt, from, false);
        if (v) linkRecords(id, mt, v, true);
      }
    } else if (group === 'Chapters') placeScene(id, v, before);
    else setField(id, key, v);
    // In the other groupings, dropping a card onto another card also moves the scene to just before
    // that card in the book (taking that scene's chapter). Dropping below the cards, or Ctrl/Alt
    // dropping to link a second column, only changes the grouping.
    // A card with no chapter never pulls the dropped scene out of its chapter this way.
    if (group !== 'Chapters' && before && before !== id && !boardCopy && inChapter(records[before]))
      moveSceneNextTo(id, before);
    render();
  };
  const GT = {
      Chapters: 'chapter',
      Plots: 'plot',
      Characters: 'char',
      Locations: 'place'
    },
    addScene = v => {
      const cs = bookChapters(),
        parent =
          group === 'Chapters'
            ? v
            : cs.length
              ? cs[cs.length - 1].id
              : createRecord('chapter', {
                  name: 'Chapter 1'
                });
      uiState.fresh = createRecord('scene', {
        parent,
        cast: [],
        name: 'New scene',
        ...(mt === 'plot'
          ? {
              plots: v ? [v] : []
            }
          : mt === 'char'
            ? {
                cast: v ? [v] : []
              }
            : group === 'Locations'
              ? {
                  loc: v
                }
              : {})
      });
      render();
    };
  const drop = (el, fn) => {
    el.ondragover = e => e.preventDefault();
    el.ondrop = e => {
      e.preventDefault();
      e.stopPropagation();
      fn(e.dataTransfer.getData('text'));
    };
    return el;
  };
  main.append(
    h(
      'section',
      {},
      h('div', { className: 'toolbar-slot' }),
      uiState.boardLayout === 'grid' ? null : plotLegend(sceneList.filter(sceneMatchesFilters)),
      h(
        'div',
        {
          className: 'board'
        },
        cols.map(([v, n]) =>
          drop(
            h(
              'div',
              {
                className: 'col',
                ...(records[v]
                  ? {
                      'data-id': v
                    }
                  : {})
              },
              records[v]
                ? [
                    h(
                      'div',
                      {
                        className: 'column-header'
                      },
                      records[v].type === 'chapter' && chapterNumber(records[v])
                        ? h(
                            'span',
                            { className: 'col-number' },
                            roman(chapterNumber(records[v])) + '.'
                          )
                        : null,
                      titleField({
                        className: 'ch',
                        'data-sid': v,
                        value: records[v].name,
                        ariaLabel: 'Name',
                        oninput: e => setField(v, 'name', e.target.value)
                      }),
                      moreMenu([
                        [
                          'Delete ' + LABEL[records[v].type].toLowerCase() + '\u2026',
                          () => confirmDelete(records[v])
                        ]
                      ])
                    ),
                    records[v].type === 'plot' && parentOf(records[v])
                      ? h(
                          'small',
                          {
                            className: 'subplot-label'
                          },
                          'Sub-plot of ' + parentOf(records[v]).name
                        )
                      : null,
                    /^(chapter|plot)$/.test(records[v].type) ? summaryField(records[v]) : null
                  ]
                : h('h3', {}, n),
              countsOn()
                ? h(
                    'small',
                    {
                      className: 'word-total'
                    },
                    formatNumber(sceneList.filter(s => inCol(s, v)).reduce((t, s) => t + words(s.text), 0)) +
                      ' words'
                  )
                : null,
              sceneList
                .filter(s => inCol(s, v) && sceneMatchesFilters(s))
                .map(s =>
                  drop(
                    h(
                      'div',
                      {
                        className: 'card',
                        draggable: true,
                        // Double-click a card (anywhere but its text boxes) to open the scene.
                        ondblclick: e => {
                          if (!(e.target.closest && e.target.closest('input,textarea,select,button,summary')))
                            openRecord(s.id);
                        },
                        ondragstart: e => e.dataTransfer.setData('text', s.id + '|' + v)
                      },
                      plotBand(s),
                      h(
                        'div',
                        {
                          className: 'row card-title'
                        },
                        titleField({
                          'data-sid': s.id,
                          value: s.name,
                          ariaLabel: 'Scene title',
                          oninput: e => setField(s.id, 'name', e.target.value)
                        })
                      ),
                      cardNote(summaryField(s), s.synopsis || s.id === uiState.fresh),
                      cardNote(prefixedPurpose(s), s.purpose),
                      // Status by mark and word, then point of view and place, then the count.
                      h(
                        'div',
                        { className: 'card-meta' },
                        statusMark(s),
                        h(
                          'span',
                          { className: 'card-where' },
                          [records[s.pov], records[s.loc]]
                            .filter(x => x && !x.trashed)
                            .map(x => '\u00b7 ' + x.name)
                            .join(' ')
                        ),
                        countsOn()
                          ? h('span', { className: 'word-total num' }, formatNumber(words(s.text)))
                          : null
                      ),
                      moreMenu([
                        ...(s.synopsis ? [] : [['Add summary', e => openCardNote(e, '.card > .sum')]]),
                        ...(s.purpose ? [] : [['Add purpose', e => openCardNote(e, '.purpose')]]),
                        ['Add to chapter\u2026', () => openAddToChapter(s.id)],
                        ...(inChapter(s) ? [['Unassign scene', () => unassignScene(s.id)]] : [])
                      ])
                    ),
                    id => put(id, v, s.id)
                  )
                ),
              v === NOT_ASSIGNED ? null : makeButton('New scene', () => addScene(v))
            ),
            id => put(id, v)
          )
        ),
        h(
          'div',
          {
            className: 'col'
          },
          makeButton(
            'New ' +
              {
                chapter: 'chapter',
                plot: 'plot',
                place: 'location',
                char: 'character'
              }[GT[group]],
            () => {
              uiState.fresh = createRecord(GT[group], {});
              render();
            }
          )
        )
      )
    )
  );
  requestAnimationFrame(() => main.querySelectorAll('textarea.sum').forEach(autoGrow));
  // Filters sit under the bar; the grid layout replaces the columns.
  const boardSection = main.querySelector('section');
  boardSection.querySelector('.toolbar-slot').replaceWith(boardToolbar());
  if (uiState.boardLayout === 'grid') boardSection.querySelector('.board').replaceWith(plotGrid(main));
  wireBoardDragOptions(main);
  const f = uiState.fresh;
  uiState.fresh = null;
  if (f) {
    const el = main.querySelector('[data-sid="' + f + '"]');
    if (el) {
      el.focus();
      el.select();
    }
  }
}
// A card shows a scene's summary and purpose once they are written, so a card is only as tall as what is on
// it. Add summary and Add purpose in the card's menu open the boxes, and a new scene starts with its summary open.
function cardNote(box, shown) {
  box.hidden = !shown;
  return box;
}
function openCardNote(e, selector) {
  const box = e.target.closest('.card').querySelector(selector),
    text = box.querySelector('textarea') || box;
  e.target.closest('details').open = false;
  box.hidden = false;
  autoGrow(text);
  text.focus();
}
function wireBoardDrag(main) {
  let ghost = null,
    dragId = null,
    dragH = 60;
  const sid = c => {
      const i = c.querySelector('[data-sid]');
      return i && i.dataset.sid;
    },
    drops = new Map();
  const clear = () => {
    if (ghost) ghost.remove();
    ghost = null;
  };
  main.querySelectorAll('.card').forEach(c => {
    drops.set(c, c.ondrop);
    c.ondrop = null;
    c.addEventListener('dragstart', () => {
      dragId = sid(c);
      dragH = c.offsetHeight || 60;
      setTimeout(() => c.classList.add('dragging'));
    });
    c.addEventListener('dragend', () => {
      c.classList.remove('dragging');
      dragId = null;
      clear();
    });
  });
  main.querySelectorAll('.col').forEach(col => {
    if (!col.querySelector('.word-total')) return;
    const orig = col.ondrop;
    col.addEventListener('dragover', e => {
      if (!dragId) return;
      e.preventDefault();
      if (e.target.closest && e.target.closest('.ghost')) return;
      const cards = [...col.querySelectorAll('.card')].filter(c => sid(c) !== dragId);
      let before = null;
      {
        const over = e.target.closest && e.target.closest('.card'),
          k = cards.indexOf(over);
        if (k >= 0) {
          const r = over.getBoundingClientRect();
          before = e.clientY < r.top + r.height / 2 ? over : cards[k + 1] || null;
        } else
          before =
            cards.find(c => {
              const r = c.getBoundingClientRect();
              return e.clientY < r.top + r.height / 2;
            }) || null;
      }
      if (!ghost) {
        ghost = h('div', {
          className: 'ghost',
          'aria-hidden': 'true'
        });
        ghost.style.height = dragH + 'px';
      }
      const anchor = before || col.querySelector(':scope>button');
      if (ghost.parentNode !== col || ghost.nextSibling !== anchor) col.insertBefore(ghost, anchor);
    });
    col.ondrop = e => {
      const nxt = ghost && ghost.parentNode === col ? ghost.nextElementSibling : null;
      clear();
      if (nxt && nxt.classList.contains('card') && drops.get(nxt)) return drops.get(nxt)(e);
      if (orig) orig(e);
    };
  });
  main.addEventListener('dragleave', e => {
    if (ghost && !main.contains(e.relatedTarget)) clear();
  });
}
let boardCopy = false;
function wireBoardDragOptions(main) {
  main.querySelectorAll('.card').forEach(c =>
    c.addEventListener('mousedown', e => {
      c.draggable = !(e.target.closest && e.target.closest('input,textarea,select'));
    })
  );
  main.querySelectorAll('.col').forEach(col => {
    col.addEventListener(
      'dragover',
      e => {
        boardCopy = e.ctrlKey || e.altKey || e.metaKey;
        try {
          e.dataTransfer.dropEffect =
            boardCopy && group !== 'Chapters' && group !== 'Locations' ? 'copy' : 'move';
        } catch (x) {}
      },
      true
    );
    col.addEventListener(
      'drop',
      e => {
        boardCopy = e.ctrlKey || e.altKey || e.metaKey;
        setTimeout(() => {
          boardCopy = false;
        });
      },
      true
    );
  });
  wireBoardDrag(main);
}
