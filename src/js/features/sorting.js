// Sorting in the Codex sidebars. "Custom" is the order you drag records into; the other sorts only
// change the view. Dragging while another sort is showing keeps exactly what you saw as the new
// custom order. "Clear sort order" returns the custom order to creation order.
'use strict';

const SORTS = [
  ['custom', 'Custom order'],
  ['az', 'Name, A to Z'],
  ['za', 'Name, Z to A'],
  ['new', 'Newest first'],
  ['old', 'Oldest first'],
  ['edited', 'Recently edited']
];

// Creation time: stored on new records, and encoded in the id of older ones.
function createdAt(x) {
  if (x.created) return x.created;
  const t = parseInt(String(x.id).slice(1, -4), 36);
  return t > 1e12 && t < 4e12 ? t : x.order || 0;
}
const editedAt = x => x.edited || createdAt(x);
const sortOf = type => (prefs.sorts || {})[type] || 'custom';
function sortRecs(type, list) {
  const s = sortOf(type),
    by = {
      custom: (a, b) => a.order - b.order,
      az: (a, b) =>
        a.name.localeCompare(b.name, undefined, {
          sensitivity: 'base',
          numeric: true
        }),
      za: (a, b) =>
        b.name.localeCompare(a.name, undefined, {
          sensitivity: 'base',
          numeric: true
        }),
      new: (a, b) => createdAt(b) - createdAt(a),
      old: (a, b) => createdAt(a) - createdAt(b),
      edited: (a, b) => editedAt(b) - editedAt(a)
    }[s];
  // Ties fall back to the custom order, so equal values never shuffle.
  return [...list].sort((a, b) => by(a, b) || a.order - b.order);
}

// [record, depth] pairs in sidebar order, children under their parent, using the chosen sort.
function navTree(type, parent = '', depth = 0) {
  return sortRecs(
    type,
    recordsOf(type).filter(x => (parentOf(x) ? x.parent : '') === parent)
  ).flatMap(x => [[x, depth], ...navTree(type, x.id, depth + 1)]);
}
function setSort(type, s) {
  setPref('sorts', {
    ...(prefs.sorts || {}),
    [type]: s
  });
}

// Freeze the order on screen as the custom order, so a drag starts from what you see.
function adoptVisibleOrder(type) {
  if (sortOf(type) === 'custom') return;
  const cats = [
    ...new Set(
      recordsOf(type)
        .filter(x => !parentOf(x))
        .map(x => x.cat || '')
    )
  ];
  let i = 0;
  for (const c of cats) {
    const tops = sortRecs(
      type,
      recordsOf(type).filter(x => !parentOf(x) && (x.cat || '') === c)
    );
    for (const t of tops) for (const [x] of [[t, 0], ...navTree(type, t.id, 1)]) setField(x.id, 'order', ++i);
  }
  setSort(type, 'custom');
}
const hasCustomOrder = type => {
  const l = recordsOf(type);
  return l.some((x, i) => i && createdAt(l[i - 1]) > createdAt(x));
};
function clearSortOrder(type) {
  recordsOf(type).forEach(x => setField(x.id, 'order', createdAt(x)));
  setSort(type, 'custom');
  render();
}
function sortMenu(type) {
  const s = sortOf(type),
    item = (label, on, fn) => {
      const b = makeButton((on ? '\u2713\u2002' : '\u2003\u2002') + label, fn);
      b.setAttribute('role', 'menuitemradio');
      b.setAttribute('aria-checked', String(!!on));
      return b;
    };
  const sum = h('summary', {
    'aria-label': 'Sort: ' + SORTS.find(x => x[0] === s)[1],
    title: 'Sort: ' + SORTS.find(x => x[0] === s)[1]
  });
  sum.innerHTML =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4v12M3.5 13.5 6 16l2.5-2.5M14 16V4M11.5 6.5 14 4l2.5 2.5"/></svg>';
  return h(
    'details',
    {
      className: 'pop more sort-menu' + (s === 'custom' ? '' : ' active')
    },
    sum,
    h(
      'div',
      {
        role: 'menu'
      },
      SORTS.map(([k, n]) =>
        item(n, k === s, () => {
          setSort(type, k);
          render();
        })
      ),
      hasCustomOrder(type) ? h('hr') : null,
      hasCustomOrder(type) ? makeButton('Clear sort order', () => clearSortOrder(type)) : null
    )
  );
}
