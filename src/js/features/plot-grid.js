// The Board's grid layout: plots as rows, scenes as columns in reading order, with chapter
// (and act) headings above. A filled cell means the scene is part of that plot; click a cell
// to add or remove it.
'use strict';

const PLOT_COLUMN_WIDTH = 220,
  SCENE_COLUMN_WIDTH = 120;

// A scene's number in the book: its chapter in Roman numerals, then its place there, such as IV.2.
function sceneNumber(s) {
  const c = records[s.parent];
  if (!c || !bookChapters().includes(c)) return '';
  const k = chapterKind(c),
    i = chapterScenes(c.id).indexOf(s) + 1,
    many = chapterScenes(c.id).length > 1;
  if (k === 'chapter') return roman(chapterNumber(c)) + '.' + i;
  return (k === 'prologue' ? 'Prologue' : 'Epilogue') + (many ? ' ' + i : '');
}

function plotGrid(main) {
  const filtered = bookScenes().filter(sceneMatchesFilters),
    scenesShown = uiState.gridOrder === 'story' ? inStoryOrder(filtered) : filtered,
    plots = treeOf('plot'),
    wrap = h('div', {
      className: 'plot-grid-wrap'
    });
  if (!plots.length || !scenesShown.length) {
    wrap.append(
      emptyState(
        plots.length ? 'No scenes to show' : 'No plots yet',
        '',
        null,
        plots.length
          ? 'Add scenes, or clear the filters, to fill the grid.'
          : 'Add plots in the Plots view, and each becomes a row here.'
      )
    );
    return wrap;
  }
  // Header rows: acts (when on), chapters spanning their scenes, then scene names.
  const runs = (keyOf, nameOf) => {
    const out = [];
    for (const s of scenesShown) {
      const k = keyOf(s),
        last = out[out.length - 1];
      if (last && last.key === k) last.span++;
      else
        out.push({
          key: k,
          name: nameOf(s),
          span: 1
        });
    }
    return out;
  };
  const chapterOf = s => records[s.parent];
  const head = h('thead', {});
  if (actsOn())
    head.append(
      h(
        'tr',
        {
          className: 'grid-acts'
        },
        h('th', {}),
        runs(
          s => chapterOf(s).act || '',
          s =>
            (
              actOf(chapterOf(s)) || {
                name: 'No act'
              }
            ).name
        ).map(r =>
          h(
            'th',
            {
              colSpan: r.span
            },
            r.name
          )
        )
      )
    );
  // Each scene column is headed by its number and its name; the number stands in for a row of chapter headings.
  head.append(
    h(
      'tr',
      {
        className: 'grid-scenes'
      },
      h('th', {}),
      scenesShown.map(s =>
        h(
          'th',
          {},
          h('span', { className: 'grid-num' }, sceneNumber(s)),
          h(
            'button',
            {
              className: 'grid-scene',
              'data-id': s.id,
              title: 'Open ' + s.name,
              onclick: () => openRecord(s.id)
            },
            s.name
          )
        )
      )
    )
  );
  const body = h(
    'tbody',
    {},
    plots.map(([p, depth]) => {
      const color = plotColor(p),
        label = h(
          'th',
          {
            className: 'grid-plot',
            'data-id': p.id
          },
          h('span', {
            className: 'plot-dot'
          }),
          h('span', {}, p.name)
        );
      label.style.paddingLeft = 10 + depth * 16 + 'px';
      label.querySelector('.plot-dot').style.background = color;
      return h(
        'tr',
        {},
        label,
        scenesShown.map(s => {
          const on = sceneHas(s, 'plot', p.id),
            cell = h('button', {
              className: 'grid-cell' + (on ? ' on' : ''),
              title: (on ? 'Remove ' : 'Add ') + s.name + (on ? ' from ' : ' to ') + p.name,
              'aria-pressed': String(on),
              'aria-label': s.name + ', ' + p.name,
              onclick: () => {
                linkRecords(s.id, 'plot', p.id, !on);
                render();
              }
            });
          // A scene in the plot fills its cell with the plot's color.
          if (on) cell.style.background = color;
          return h('td', {}, cell);
        })
      );
    })
  );
  // Declared column widths, so the grid keeps even scene columns and a steady plot-name column.
  const columns = h(
    'colgroup',
    {},
    h('col', { className: 'grid-col-plot' }),
    scenesShown.map(() => h('col', { className: 'grid-col-scene' }))
  );
  const table = h('table', { className: 'plot-grid' }, columns, head, body);
  // Fixed layout needs a definite width: the plot-name column plus one column per scene.
  table.style.width = PLOT_COLUMN_WIDTH + SCENE_COLUMN_WIDTH * scenesShown.length + 'px';
  wrap.append(table);
  return wrap;
}
