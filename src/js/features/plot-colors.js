// Plotline colors: each plot has a color, shown as a band across the top of its Board cards and in the legend
// above them, as dots in the Outline, and on its row in the plot grid. New plots take a color no other plot has,
// from pigments of similar weight that read on Light and Dark alike; a color the writer set is kept as it is.
'use strict';

const PLOT_COLORS = ['#9a4a3a', '#a8743a', '#6b7a3e', '#3f6b70', '#45597e', '#74506f'];
// Six more for books with many plots. Idea boards and keywords keep to the first six.
const PLOT_CHOICES = [...PLOT_COLORS, '#bd6678', '#b8952f', '#3e7f5a', '#5a8fa8', '#8573b5', '#625d58'];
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
// The first color no plot has yet. Once all are taken they come round again.
function nextPlotColor() {
  const plots = recordsOf('plot'),
    taken = plots.map(plotColor);
  return PLOT_CHOICES.find(c => !taken.includes(c)) || PLOT_CHOICES[plots.length % PLOT_CHOICES.length];
}
function plotColorPicker(plot) {
  const current = plotColor(plot),
    ownColor = !PLOT_CHOICES.includes(current),
    pick = h('input', { type: 'color', value: current, ariaLabel: 'Custom color' }),
    custom = h('label', { className: 'plot-custom' + (ownColor ? ' on' : '') }, pick, 'Custom color');
  // The system's color window stays open while colors are tried, so the page is updated around it, not redrawn.
  pick.oninput = () => {
    setField(plot.id, 'color', pick.value);
    custom.classList.add('on');
    custom.parentElement.querySelectorAll('.plot-swatch.on').forEach(b => {
      b.classList.remove('on');
      b.setAttribute('aria-checked', 'false');
    });
    document.querySelectorAll('main nav [data-id="' + plot.id + '"] .plot-dot').forEach(d => (d.style.background = pick.value));
    document.querySelectorAll('.map-node[data-id="' + plot.id + '"]').forEach(n => n.style.setProperty('--type', pick.value));
  };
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
    PLOT_CHOICES.map(c => {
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
    }),
    custom
  );
}
const scenePlots = scene => (scene.plots || []).map(id => records[id]).filter(p => p && !p.trashed);

// Adds the color marks after each render (called from decorateView).
function paintPlotColors() {
  const main = $('main');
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

// --- the Board ---
const plotMark = (tag, plot) => {
  const el = h(tag, { 'aria-hidden': 'true' });
  if (plot) el.style.background = plotColor(plot);
  else el.className = 'no-plot';
  return el;
};
// A part of a bar: pointing at it names the plot, and clicking it opens the plot. The names in the legend do the
// same from the keyboard.
const plotPart = (plot, title) => {
  const part = plotMark('i', plot);
  part.title = title;
  if (plot) part.onclick = () => goToRecord(plot);
  return part;
};
const sceneCount = (name, count) => name + ': ' + formatNumber(count) + (count === 1 ? ' scene' : ' scenes');
// The band across the top of a card, shared out between the scene's plots.
function plotBand(scene) {
  const plots = scenePlots(scene);
  return plots.length
    ? h(
        'div',
        { className: 'card-band', role: 'img', 'aria-label': 'Plots: ' + plots.map(p => p.name).join(', ') },
        plots.map(p => plotPart(p, p.name))
      )
    : null;
}
// The legend above the columns: how the scenes on the Board are shared between the plots, as a bar and in
// numbers. It keeps to one line. When the names don't all fit, a menu at the end lists every plot.
function plotLegend(scenes) {
  const plots = treeOf('plot');
  if (!plots.length) return null;
  const rows = plots.map(([p, depth]) => ({ p, depth, name: p.name, count: scenes.filter(s => sceneHas(s, 'plot', p.id)).length })),
    none = scenes.filter(s => !scenePlots(s).length).length;
  if (none) rows.push({ p: null, depth: 0, name: 'No plot', count: none });
  const row = ({ p, name, count }) =>
      h(
        p ? 'button' : 'span',
        { className: 'legend-plot', title: sceneCount(name, count), ...(p ? { onclick: () => goToRecord(p) } : {}) },
        plotMark('i', p),
        h('span', { className: 'legend-name' }, name),
        h('span', { className: 'num' }, formatNumber(count))
      ),
    list = h('div', { className: 'legend-list' }, rows.map(row)),
    all = toolbarMenu(
      'plots',
      'All ' + plots.length + ' plots',
      rows.map(r => {
        const el = row(r);
        el.style.paddingLeft = 8 + r.depth * 16 + 'px';
        return el;
      })
    ),
    legend = h(
      'div',
      { className: 'plot-legend', role: 'group', 'aria-label': 'Scenes in each plot' },
      h(
        'div',
        { className: 'plot-share', 'aria-hidden': 'true' },
        rows
          .filter(r => r.count)
          .map(r => {
            const part = plotPart(r.p, sceneCount(r.name, r.count));
            part.style.flexGrow = r.count;
            return part;
          })
      ),
      list,
      all
    ),
    // Names that don't fit wrap onto a second line, which is out of sight.
    fit = () => {
      if (!legend.isConnected) return;
      const names = [...list.children],
        cut = () => names.filter(n => n.offsetTop > names[0].offsetTop);
      all.hidden = true;
      all.hidden = !cut().length;
      const out = cut();
      names.forEach(n => n.classList.toggle('cut', out.includes(n)));
    };
  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(legend);
  requestAnimationFrame(fit);
  return legend;
}
