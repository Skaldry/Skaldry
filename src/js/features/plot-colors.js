// Plotline colors: each plot has a color, shown as a stripe on board cards, dots in the Outline,
// and its row in the plot grid. Colors are muted so they read on light and dark themes.
'use strict';

const PLOT_COLORS = [
  '#5b84b1',
  '#b5655f',
  '#5f9c6b',
  '#c08a3e',
  '#8a6fb0',
  '#3e8e8e',
  '#b0607f',
  '#7d8a3e',
  '#a3734f',
  '#6b7a99'
];

// A plot's own color, or one from the palette by creation order for plots made before colors existed.
function plotColor(plot) {
  if (plot.color) return plot.color;
  const byAge = [...recordsOf('plot')].sort((a, b) => createdAt(a) - createdAt(b));
  return PLOT_COLORS[
    Math.max(
      0,
      byAge.findIndex(p => p.id === plot.id)
    ) % PLOT_COLORS.length
  ];
}
const nextPlotColor = () => PLOT_COLORS[recordsOf('plot').length % PLOT_COLORS.length];
function plotColorPicker(plot) {
  const current = plotColor(plot);
  return h(
    'div',
    {
      className: 'plot-color-picker',
      role: 'radiogroup',
      'aria-label': 'Plot color'
    },
    h(
      'span',
      {
        className: 'muted'
      },
      'Color'
    ),
    PLOT_COLORS.map(c => {
      const b = h('button', {
        className: 'plot-swatch' + (c === current ? ' on' : ''),
        role: 'radio',
        'aria-checked': String(c === current),
        'aria-label': 'Color ' + c,
        title: c,
        onclick: () => {
          setField(plot.id, 'color', c);
          render();
        }
      });
      b.style.background = c;
      return b;
    })
  );
}
const scenePlots = scene => (scene.plots || []).map(id => records[id]).filter(p => p && !p.trashed);

// Adds the color marks after each render (called from decorateView).
function paintPlotColors() {
  const main = $('main');
  main.querySelectorAll('.card').forEach(card => {
    const input = card.querySelector('[data-sid]'),
      scene = input && records[input.dataset.sid];
    if (!scene || card.querySelector('.plot-stripe')) return;
    const plots = scenePlots(scene);
    if (!plots.length) return;
    card.append(
      h(
        'div',
        {
          className: 'plot-stripe',
          'aria-hidden': 'true'
        },
        plots.map(p => {
          const seg = h('span', {
            title: p.name
          });
          seg.style.background = plotColor(p);
          return seg;
        })
      )
    );
  });
  main.querySelectorAll('.outline-row[data-id]').forEach(row => {
    const scene = records[row.dataset.id];
    if (!scene || scene.type !== 'scene' || row.querySelector('.plot-dots')) return;
    const plots = scenePlots(scene),
      name = row.querySelector('.outline-name');
    if (plots.length && name)
      name.after(
        h(
          'span',
          {
            className: 'plot-dots'
          },
          plots.map(p => {
            const d = h('span', {
              className: 'plot-dot',
              title: p.name
            });
            d.style.background = plotColor(p);
            return d;
          })
        )
      );
  });
  main.querySelectorAll('nav [data-id]').forEach(item => {
    const plot = records[item.dataset.id];
    if (!plot || plot.type !== 'plot' || item.querySelector('.plot-dot')) return;
    const d = h('span', {
      className: 'plot-dot',
      'aria-hidden': 'true'
    });
    d.style.background = plotColor(plot);
    const name = item.querySelector('.item-name');
    name ? name.before(d) : item.prepend(d);
  });
}
