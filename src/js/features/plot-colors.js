// Plotline colors: each plot has a color, shown as a square beside its name on board cards, dots in the
// Outline, and its row in the plot grid. New plots take one of six earth pigments of similar weight, which
// read on Light and Dark alike; a color the writer set is kept as it is.
'use strict';

const PLOT_COLORS = ['#9a4a3a', '#a8743a', '#6b7a3e', '#3f6b70', '#45597e', '#74506f'];
// The palette before December 2026. Plots saved without a color of their own keep the one it gave them.
const OLD_PLOT_COLORS = [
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
  return OLD_PLOT_COLORS[
    Math.max(
      0,
      byAge.findIndex(p => p.id === plot.id)
    ) % OLD_PLOT_COLORS.length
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
      scene = input && records[input.dataset.sid],
      line = card.querySelector('.card-plots');
    if (!scene || !line || line.childNodes.length) return;
    const plots = scenePlots(scene);
    line.hidden = !plots.length;
    line.append(
      ...plots.map(p => {
        const sq = h('i', { className: 'plot-square', 'aria-hidden': 'true' });
        sq.style.background = plotColor(p);
        return h('span', { className: 'card-plot' }, sq, p.name);
      })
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
