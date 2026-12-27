// Add to chapter: a small window for putting a scene into a chapter, from a scene's right-click menu
// or a Board card's menu. Search by name, or narrow the list by point of view and plot. A chapter
// matches a point of view when the chapter or any of its scenes has it, and a plot when any of its
// scenes has it (chapters have no plots of their own). The scene goes to the end of the chapter.
// The idea board opens the same window for a note that becomes a scene, with Unassigned as a choice.
'use strict';

function chapterPovs(c) {
  const ids = [c.pov, ...chapterScenes(c.id).map(s => s.pov)];
  return [...new Set(ids)].filter(id => records[id] && !records[id].trashed);
}
function chapterPlots(c) {
  const ids = chapterScenes(c.id).flatMap(s => s.plots || []);
  return [...new Set(ids)].filter(id => records[id] && !records[id].trashed);
}

function openAddToChapter(sceneId) {
  const scene = records[sceneId];
  if (!scene || scene.type !== 'scene') return;
  pickChapter('Add \u201c' + (scene.name || 'scene') + '\u201d to a chapter', {
    current: scene.parent,
    done: c => {
      placeScene(sceneId, c.id);
      render();
      toast((scene.name || 'Scene') + ' added to ' + c.name);
    }
  });
}
// The window itself. `current` is a chapter that can't be picked, `unassigned` adds that choice on top,
// and `done` gets the chapter, or null for Unassigned.
function pickChapter(title, { current, unassigned, done }) {
  const chapters = bookChapters(),
    f = (uiState.addCh = uiState.addCh || { pov: '', plot: '' }),
    used = fn =>
      [...new Set(chapters.flatMap(fn))].map(id => records[id]).sort((a, b) => a.name.localeCompare(b.name));
  // Only the points of view and plots that some chapter has are offered, so no choice comes up empty.
  if (f.pov && !chapters.some(c => chapterPovs(c).includes(f.pov))) f.pov = '';
  if (f.plot && !chapters.some(c => chapterPlots(c).includes(f.plot))) f.plot = '';
  const search = h('input', {
      type: 'search',
      className: 'add-chapter-search',
      placeholder: 'Search chapters',
      ariaLabel: 'Search chapters'
    }),
    pick = (label, list, key) => {
      const s = h(
        'select',
        { ariaLabel: label },
        h('option', { value: '' }, label === 'Point of view' ? 'Any point of view' : 'Any plot'),
        list.map(x => h('option', { value: x.id }, x.name))
      );
      s.value = f[key];
      s.onchange = () => {
        f[key] = s.value;
        fill();
      };
      return h('label', {}, label, s);
    },
    listEl = h('div', { className: 'add-chapter-list', role: 'listbox', ariaLabel: 'Chapters' });
  let shown = [],
    at = 0;
  const choose = c => {
    if (!c || c.id === current) return;
    closeDialog();
    done(c.id === NOT_ASSIGNED ? null : c);
  };
  const mark = () =>
    [...listEl.children].forEach((b, i) => {
      b.classList.toggle('on', i === at);
      b.setAttribute('aria-selected', String(i === at));
      if (i === at && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
    });
  const fill = () => {
    const q = search.value.trim().toLowerCase();
    shown = chapters.filter(
      c =>
        (!q || (c.name || '').toLowerCase().includes(q)) &&
        (!f.pov || chapterPovs(c).includes(f.pov)) &&
        (!f.plot || chapterPlots(c).includes(f.plot))
    );
    if (unassigned && !q && !f.pov && !f.plot) shown.unshift({ id: NOT_ASSIGNED, name: 'Unassigned' });
    at = Math.max(
      0,
      shown.findIndex(c => c.id !== current)
    );
    listEl.replaceChildren(
      ...(shown.length
        ? shown.map((c, i) => {
            const here = c.id === current,
              none = c.id === NOT_ASSIGNED,
              n = none ? 0 : chapterNumber(c),
              pov = none ? [] : chapterPovs(c).map(id => records[id].name),
              plots = none ? [] : chapterPlots(c).map(id => records[id].name);
            return h(
              'button',
              {
                type: 'button',
                role: 'option',
                className: 'add-chapter-item',
                disabled: here,
                onclick: () => choose(c),
                onmousemove: () => {
                  if (at !== i && !here) {
                    at = i;
                    mark();
                  }
                }
              },
              h(
                'span',
                { className: 'add-chapter-name' },
                h('span', { className: 'add-chapter-number num' }, n ? n + '.' : ''),
                c.name,
                here ? h('small', {}, ' (this scene\u2019s chapter)') : null
              ),
              pov.length || plots.length
                ? h(
                    'small',
                    { className: 'add-chapter-meta' },
                    [
                      pov.length ? 'POV: ' + pov.join(', ') : '',
                      plots.length ? 'Plots: ' + plots.join(', ') : ''
                    ]
                      .filter(Boolean)
                      .join(' \u00b7 ')
                  )
                : null
            );
          })
        : [h('p', { className: 'muted add-chapter-empty' }, 'No chapters match.')])
    );
    mark();
  };
  search.oninput = fill;
  // Up and Down move through the list from the search box; Enter picks the marked chapter.
  search.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      for (let i = at + step; i >= 0 && i < shown.length; i += step)
        if (shown[i].id !== current) {
          at = i;
          break;
        }
      mark();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(shown[at]);
    }
  };
  openDialog(
    title,
    [
      h(
        'div',
        { className: 'add-chapter-filters' },
        h('label', {}, 'Search', search),
        pick('Point of view', used(chapterPovs), 'pov'),
        pick('Plot', used(chapterPlots), 'plot')
      ),
      listEl,
      h(
        'div',
        { className: 'dact' },
        makeButton('Cancel', () => {
          closeDialog();
          render();
        })
      )
    ],
    true
  );
  fill();
  search.focus();
}
