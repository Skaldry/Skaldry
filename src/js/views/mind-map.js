// The mind map: every Codex entry and event as a circle, with lines between the ones that are connected.
// It opens with everything in view. The map arranges itself until Edit layout is used; from then on the project
// settings hold a place for each entry (mapPlaces). Entries can be added and edited in the panel beside it.
'use strict';

const MAP_VIEW = 'Mind map';
const MAP_ICONS = { ...VIEWS, event: 'Timeline' };
// What the Lines menu can draw. A line for an entry inside another is always there.
const MAP_LINES = [
  ['names', 'Mentions'],
  ['scenes', 'Shared scenes'],
  ['both', 'Both']
];
// The most a whole map is enlarged to fill the window, and how far zooming goes.
const MAP_FIT_MAX = 1.5,
  MAP_ZOOM = [0.1, 3];
// The size of the names at full size, as in app.css, and the least room kept between two entries.
const MAP_NAME_SIZE = 13,
  MAP_GAP = 8;

// What the map is showing, for this session: where entries are (pos), the zoom and place (at, or null while
// everything is fitted to the window), the types switched off, the lines drawn, the one entry whose connections
// are shown alone (only) and where the map was before that (before), the entry whose details are in the panel (details), and whether the layout is being
// edited, with the layouts Undo and Redo go back to.
const mapState = () =>
  uiState.mindMap ||
  (uiState.mindMap = {
    pos: {},
    at: null,
    off: [],
    lone: true,
    lines: 'names',
    only: null,
    before: null,
    details: null,
    editing: false,
    undo: [],
    redo: []
  });

// --- The saved layout ---
// The places in the project settings, as id: [x, y]. Anything that isn't a pair of numbers is passed over, so a
// skaldry.json edited by hand can't break the map.
function savedPlaces() {
  const saved = projectSettings().mapPlaces;
  return Object.fromEntries(
    Object.entries(saved && typeof saved === 'object' ? saved : {}).filter(
      ([, p]) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
    )
  );
}
function setLayout(places) {
  if (places) projectSettings().mapPlaces = places;
  else delete projectSettings().mapPlaces;
  // The next drawing starts from the saved places, whatever was moved on screen since the last one.
  Object.assign(mapState(), { drawn: null, kept: true });
  saveRecord('project');
}
// Every change to the layout goes through here, so each one can be undone. Holding an arrow key down is one step.
function changeLayout(places, nudged = null) {
  const state = mapState();
  if (!nudged || state.nudged !== nudged) state.undo.push(projectSettings().mapPlaces || null);
  state.nudged = nudged;
  state.redo = [];
  setLayout(places);
}
// Saves where everything is now, so the rest of the map stays as it was when an entry was moved. Entries in the
// Trash keep their place for when they come back.
function keepLayout(nudged) {
  const { pos } = mapState(),
    places = Object.fromEntries(Object.entries(savedPlaces()).filter(([id]) => records[id]));
  for (const [id, p] of Object.entries(pos)) places[id] = [Math.round(p.x), Math.round(p.y)];
  changeLayout(places, nudged);
}
// Ctrl+Z and Ctrl+Y while the layout is being edited. False leaves the keys to the text.
function stepLayout(way) {
  const state = mapState();
  if (view !== MAP_VIEW || !state.editing) return false;
  const [from, to] = way === 'undo' ? [state.undo, state.redo] : [state.redo, state.undo];
  if (!from.length) return true;
  to.push(projectSettings().mapPlaces || null);
  state.nudged = null;
  setLayout(from.pop());
  render();
  if (openMap) openMap.focus();
  return true;
}
function resetLayout() {
  const state = mapState(),
    before = projectSettings().mapPlaces;
  changeLayout(null);
  state.at = null;
  render();
  toast('The map is back to its own layout', 'Undo', () => {
    changeLayout(before);
    render();
  });
}

// --- Connections ---
const pairKey = (a, b) => (a < b ? a + ' ' + b : b + ' ' + a);
// Reading every text takes a moment in a long book, so the answer is kept until something it came from changes.
const keptUntilChanged = (source, work) => {
  let from = null,
    result;
  return () => {
    const now = source();
    if (now !== from) {
      result = work();
      from = now;
    }
    return result;
  };
};
const mapSource = () =>
  JSON.stringify([prefs.mci, mentionEntries().map(x => [x.id, x.parent, x.name, x.aliases, entryTexts(x)])]);
// Pairs where one entry's text names the other.
const namedPairs = keptUntilChanged(mapSource, () => {
  const kept = new Map(),
    find = x => {
      if (!kept.has(x.id)) kept.set(x.id, nameFinder(x));
      return kept.get(x.id);
    };
  return new Set(mentionEntries().flatMap(x => mentionsIn(x, find).map(r => pairKey(x.id, r.x.id))));
});
// The scenes each entry is in: named there, or linked to the scene itself.
const entryScenes = keptUntilChanged(
  () =>
    mapSource() +
    JSON.stringify([
      mentionEntries().map(x => [x.known, x.scenes]),
      [...scenes(), ...unassignedScenes()].map(s => [s.id, s.text, s.pov, s.cast, s.plots, s.loc])
    ]),
  () => {
    const list = [...scenes(), ...unassignedScenes()],
      texts = list.map(s => looseText(matchText(s)));
    return new Map(
      mentionEntries().map(x => {
        const names = namesOf(x).map(looseText),
          linked = linkedDirectly(x);
        let find = null;
        return [
          x.id,
          new Set(
            list
              .filter(
                (s, i) =>
                  linked(s) ||
                  (names.some(n => texts[i].includes(n)) &&
                    (find || (find = nameFinder(x)))(matchText(s)).length)
              )
              .map(s => s.id)
          )
        ];
      })
    );
  }
);
// Unlike the Scenes list on a page, a plot or location doesn't take in the scenes of the ones inside it. Those
// are on the map themselves.
function linkedDirectly({ id, type, known, scenes: own }) {
  if (type === 'char') return s => s.pov === id || sceneHas(s, 'char', id);
  if (type === 'plot') return s => sceneHas(s, 'plot', id);
  if (type === 'place') return s => s.loc === id;
  const ids = type === 'fact' ? Object.values(known || {}) : type === 'event' ? own || [] : [];
  return s => ids.includes(s.id);
}
const sharedScenes = (byEntry, a, b) => [...byEntry.get(a)].filter(id => byEntry.get(b).has(id));

// Every line, one for each pair. A pair that names each other and is also nested gets the line for the name.
function mapLinks(lines) {
  const links = new Map(),
    add = (a, b, kind) => {
      const key = pairKey(a, b);
      if (!links.has(key)) links.set(key, { a, b, kind });
    };
  if (lines !== 'scenes') namedPairs().forEach(key => add(...key.split(' '), 'named'));
  const list = mentionEntries();
  list.forEach(x => parentOf(x) && add(x.id, x.parent, 'inside'));
  if (lines !== 'names') {
    const byEntry = entryScenes(),
      seen = list.filter(x => byEntry.get(x.id).size);
    seen.forEach((x, i) =>
      seen.slice(i + 1).forEach(y => sharedScenes(byEntry, x.id, y.id).length && add(x.id, y.id, 'scenes'))
    );
  }
  return [...links.values()];
}

// --- Arrangement ---
const mapRadius = lines => 15 + Math.min(11, lines * 1.5);
// Half the width of each name at full size, by id. They are measured bold, as the selected entry's name is, so
// selecting an entry never makes it touch its neighbor. Without a screen to measure on, the length has to do.
function measureNames(list) {
  const names = list.map(x => h('span', { className: 'map-name' }, x.name)),
    ruler = h('div', { className: 'map-ruler', 'aria-hidden': 'true' }, names);
  document.body.append(ruler);
  const half = new Map(
    list.map((x, i) => [
      x.id,
      Math.ceil(names[i].getBoundingClientRect().width) / 2 || Math.min(91, x.name.length * 3.6 + 5)
    ])
  );
  ruler.remove();
  return half;
}
// The room an entry takes around its point, from the top of the circle to the foot of the name.
const mapRoom = (lines, half) => {
  const r = mapRadius(lines);
  return { side: Math.max(r, half), up: r, down: r + 20 };
};
const tooClose = (p, a, q, b, gap) =>
  Math.abs(p.x - q.x) < a.side + b.side + gap &&
  p.y - a.up < q.y + b.down + gap &&
  q.y - b.up < p.y + a.down + gap;

// The nearest place to p that is clear of the others, or the first one in a direction.
function clearSpot(p, room, others, way) {
  const clear = spot => !others.some(o => tooClose(spot, room, o.p, o.room, MAP_GAP));
  for (let out = 0; ; out += 4) {
    const turns = way || !out ? 1 : Math.min(48, 8 + out / 4);
    for (let i = 0; i < turns; i++) {
      const turn = (i / turns) * 2 * Math.PI,
        [dx, dy] = way || [Math.cos(turn), Math.sin(turn)],
        spot = { ...p, x: p.x + dx * out, y: p.y + dy * out };
      if (clear(spot)) return spot;
    }
  }
}
// The last step of every arrangement: an entry that would still cover another moves to the nearest clear place.
// Saved places come first, then the entries with the most lines. In a saved layout this only changes what is
// drawn. A little less than the full gap is let through, because saved places are whole numbers.
function clearOverlaps(list, rooms, pos) {
  const kept = [],
    over = [];
  [...list]
    .sort((a, b) => !!pos[b.id].held - !!pos[a.id].held || rooms.get(b.id).up - rooms.get(a.id).up)
    .forEach(({ id }) => {
      const entry = { p: pos[id], room: rooms.get(id), id },
        clash = kept.some(o => tooClose(entry.p, entry.room, o.p, o.room, MAP_GAP - 3));
      (clash ? over : kept).push(entry);
    });
  for (const entry of over) {
    entry.p = pos[entry.id] = clearSpot(entry.p, entry.room, kept);
    kept.push(entry);
  }
}

// Finds a place for every entry: connected ones draw together, all of them push apart, and then names are moved
// clear of each other and of lines that aren't theirs. Entries with no lines go in rows underneath. The same Codex
// always gives the same map. Entries that have a place already start from it, so an edit doesn't rearrange
// everything, and ones with a saved place don't move.
function arrangeMap(all, links, pos, half) {
  const tied = new Set(links.flatMap(l => [l.a, l.b])),
    list = all.filter(x => tied.has(x.id)),
    n = list.length,
    WIDE = 1.35, // windows are wider than tall
    GAP = 90,
    index = new Map(list.map((x, i) => [x.id, i])),
    pairs = links.map(l => [index.get(l.a), index.get(l.b)]),
    degree = new Array(n).fill(0);
  pairs.forEach(([a, b]) => (degree[a]++, degree[b]++));
  // A place in the rows is no place to start from once an entry has a line.
  list.forEach(x => pos[x.id] && pos[x.id].row && delete pos[x.id]);
  const X = new Float64Array(n),
    Y = new Float64Array(n),
    held = list.map(x => !!(pos[x.id] && pos[x.id].held)),
    order = list.map((_, i) => i).sort((a, b) => degree[b] - degree[a] || a - b),
    fresh = order.filter(i => !pos[list[i].id]);
  order.forEach((i, rank) => {
    const p = pos[list[i].id];
    if (p) [X[i], Y[i]] = [p.x / WIDE, p.y];
    else {
      const turn = rank * 2.39996,
        out = GAP * 0.5 * Math.sqrt(rank + 0.5);
      [X[i], Y[i]] = [Math.cos(turn) * out, Math.sin(turn) * out];
    }
  });
  const warm = fresh.length < n,
    // A new entry starts beside something it is connected to.
    beside = i => pairs.find(([a, b]) => (a === i && pos[list[b].id]) || (b === i && pos[list[a].id]));
  if (warm)
    fresh.forEach(i => {
      const pair = beside(i);
      if (!pair) return;
      const j = pair[0] === i ? pair[1] : pair[0];
      X[i] = X[j] + Math.cos(i) * GAP * 0.6;
      Y[i] = Y[j] + Math.sin(i) * GAP * 0.6;
    });

  const rounds = warm ? 60 : 300,
    DX = new Float64Array(n),
    DY = new Float64Array(n);
  for (let round = 0; round < rounds; round++) {
    DX.fill(0);
    DY.fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = X[i] - X[j] || 0.01,
          dy = Y[i] - Y[j] || 0.01,
          push = (GAP * GAP) / Math.max(100, dx * dx + dy * dy);
        DX[i] += dx * push;
        DY[i] += dy * push;
        DX[j] -= dx * push;
        DY[j] -= dy * push;
      }
      DX[i] -= X[i] * 1.8;
      DY[i] -= Y[i] * 1.8;
    }
    for (const [a, b] of pairs) {
      const dx = X[b] - X[a],
        dy = Y[b] - Y[a],
        // An entry with many lines would otherwise pull everything into one knot.
        pull = Math.hypot(dx, dy) / GAP / Math.sqrt(Math.max(1, Math.min(degree[a], degree[b])));
      DX[a] += dx * pull;
      DY[a] += dy * pull;
      DX[b] -= dx * pull;
      DY[b] -= dy * pull;
    }
    const step = (warm ? 12 : GAP * 0.6) * (1 - round / rounds) + 0.5;
    for (let i = 0; i < n; i++) {
      if (held[i]) continue;
      const long = Math.hypot(DX[i], DY[i]) || 1,
        by = Math.min(long, step) / long;
      X[i] += DX[i] * by;
      Y[i] += DY[i] * by;
    }
  }
  for (let i = 0; i < n; i++) X[i] *= WIDE;

  const R = degree.map(mapRadius),
    W = list.map((x, i) => Math.max(R[i], half.get(x.id)) + 8),
    move = (i, dx, dy) => {
      if (held[i]) return;
      X[i] += dx;
      Y[i] += dy;
    };
  for (let round = 0; round < 80; round++) {
    let clear = true;
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const overX = W[i] + W[j] - Math.abs(X[i] - X[j]);
        if (overX <= 0) continue;
        const [up, low] = Y[i] <= Y[j] ? [i, j] : [j, i],
          // From the top of a circle to the foot of the name under it.
          overY = Y[up] + R[up] + 30 - (Y[low] - R[low] - 4);
        if (overY <= 0) continue;
        clear = false;
        if (overY < overX) {
          move(up, 0, -overY * 0.26);
          move(low, 0, overY * 0.26);
        } else {
          const side = X[i] < X[j] ? -1 : 1;
          move(i, side * overX * 0.26, 0);
          move(j, -side * overX * 0.26, 0);
        }
      }
    if (round % 4 === 0)
      for (const [a, b] of pairs) {
        const dx = X[b] - X[a],
          dy = Y[b] - Y[a],
          long = dx * dx + dy * dy || 1;
        for (let i = 0; i < n; i++) {
          if (i === a || i === b) continue;
          const t = ((X[i] - X[a]) * dx + (Y[i] - Y[a]) * dy) / long;
          if (t <= 0 || t >= 1) continue;
          const ox = X[i] - X[a] - dx * t,
            oy = Y[i] - Y[a] - dy * t,
            off = Math.hypot(ox, oy) || 0.01,
            near = R[i] + 8 - off;
          if (near <= 0) continue;
          clear = false;
          move(i, (ox / off) * near * 0.5, (oy / off) * near * 0.5);
        }
      }
    if (clear) break;
  }
  list.forEach((x, i) => held[i] || (pos[x.id] = { x: X[i], y: Y[i] }));
  const loose = all.filter(x => !tied.has(x.id));
  arrangeLoose(
    loose.filter(x => !(pos[x.id] && pos[x.id].held)),
    [...list, ...loose].map(x => pos[x.id]).filter((p, i) => p && (i < n || p.held)),
    pos,
    half
  );
}
// Rows of entries with no lines, centered under the rest of the map and about as wide.
function arrangeLoose(list, above, pos, half) {
  const left = Math.min(...above.map(p => p.x)),
    right = Math.max(...above.map(p => p.x)),
    center = above.length ? (left + right) / 2 : 0,
    width = Math.max(above.length ? right - left : 0, 190 * Math.sqrt(list.length)),
    room = x => half.get(x.id) * 2 + 24;
  let y = above.length ? Math.max(...above.map(p => p.y)) + 110 : 0,
    row = [];
  const place = () => {
    let x = center - row.reduce((sum, e) => sum + room(e), 0) / 2;
    for (const e of row) {
      pos[e.id] = { x: x + room(e) / 2, y, row: true };
      x += room(e);
    }
    y += 70;
    row = [];
  };
  for (const e of list) {
    if (row.length && row.reduce((sum, x) => sum + room(x), room(e)) > width) place();
    row.push(e);
  }
  if (row.length) place();
}

// --- The screen ---
const svgPart = (tag, props) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(props)) el.setAttribute(name, value);
  return el;
};
const mapColor = x => (x.type === 'plot' ? plotColor(x) : 'var(--type-' + x.type + ')');

// The map on screen, for Find, Undo and the panel.
let openMap = null;
const showOnMap = id => openMap && openMap.show(id);

// Puts an entry's details in the panel. An entry the map is leaving out is brought back first.
function editOnMap(id) {
  const state = mapState(),
    x = records[id];
  state.off = state.off.filter(t => t !== x.type);
  if (state.only !== id) state.only = null;
  state.lone = true;
  uiState[MAP_VIEW] = state.details = state.reveal = id;
  if (!sideOpen()) setSide(true);
}

// One entry and what it is connected to, with the rest left out. Going back returns to the zoom and place the map
// had before.
function onlyAround(id) {
  const state = mapState();
  if (!state.only) state.before = state.at;
  state.only = id;
  state.at = null;
  render();
  focusMap();
}
// The keys go on working on the map once the button that was clicked is gone.
function focusMap() {
  const node = $('.map-node.selected') || $('.map-node');
  if (node) node.focus({ preventScroll: true });
}
function backToMap() {
  const state = mapState();
  state.at = state.before;
  state.only = state.before = null;
  render();
  focusMap();
}
// Both ways use one spot, under the entry's name. A double click there counts once.
const focusButton = (label, go) => makeButton(label, e => e.detail > 1 || go(), 'map-focus'),
  backButton = () => focusButton('\u2190 Back to full map', backToMap),
  onlyNote = () =>
    h('span', {}, 'Showing only the connections of ', h('strong', {}, records[mapState().only].name));

// With a panel, only the map is drawn again: someone is typing in the panel.
function mindMapView(main, panel) {
  openMap = null;
  const state = mapState(),
    all = mentionEntries(),
    section = h('section', { className: 'mind-map' });
  if (panel) main.querySelector('section.mind-map').replaceWith(section);
  else main.append(section);
  if (!all.length)
    return section.append(
      mapToolbar(all),
      emptyState(
        'Nothing on the map yet',
        null,
        null,
        'Characters, locations and everything else in your Codex show up here once you add them.'
      )
    );

  if (state.only && !all.some(x => x.id === state.only)) state.only = null;
  if (!all.some(x => x.id === uiState[MAP_VIEW])) uiState[MAP_VIEW] = null;
  if (state.details !== uiState[MAP_VIEW]) state.details = null;
  const links = mapLinks(state.lines),
    linksOf = id => links.filter(l => l.a === id || l.b === id),
    otherEnd = (l, id) => (l.a === id ? l.b : l.a),
    count = new Map(all.map(x => [x.id, 0]));
  links.forEach(l => [l.a, l.b].forEach(id => count.set(id, count.get(id) + 1)));

  // Only a change to the entries, their lines or the saved layout moves anything.
  const saved = savedPlaces(),
    kept = Object.keys(saved).length > 0,
    half = measureNames(all),
    rooms = new Map(all.map(x => [x.id, mapRoom(count.get(x.id), half.get(x.id))])),
    drawn = JSON.stringify([all.map(x => [x.id, half.get(x.id)]), links, saved]);
  if (state.drawn !== drawn) {
    if (kept || state.kept) state.pos = {};
    for (const id of Object.keys(state.pos)) if (!count.has(id)) delete state.pos[id];
    for (const [id, [x, y]] of Object.entries(saved)) if (count.has(id)) state.pos[id] = { x, y, held: true };
    if (!kept || all.some(x => !state.pos[x.id])) arrangeMap(all, links, state.pos, half);
    clearOverlaps(all, rooms, state.pos);
    state.drawn = drawn;
    state.kept = kept;
  }

  // An entry opened on the map from its page shows even when entries with no connections are left out.
  if (state.reveal && !count.get(state.reveal)) state.lone = true;

  const around =
      state.only && new Set([state.only, ...linksOf(state.only).map(l => otherEnd(l, state.only))]),
    list = all.filter(
      x =>
        x.id === state.only ||
        (!state.off.includes(x.type) && (around ? around.has(x.id) : state.lone || count.get(x.id)))
    ),
    shown = new Set(list.map(x => x.id)),
    shownLinks = links.filter(l => shown.has(l.a) && shown.has(l.b));

  // --- drawing ---
  const lineLayer = svgPart('g', {}),
    svg = svgPart('svg', { 'aria-hidden': 'true' }),
    canvas = h('div', {
      className: 'map-canvas' + (state.editing ? ' editing' : ''),
      role: 'group',
      'aria-label': 'Mind map'
    }),
    nodes = new Map();
  svg.append(lineLayer);
  canvas.append(svg);
  const lineEls = shownLinks.map(l => {
    const el = svgPart('line', { class: 'map-line ' + l.kind });
    lineLayer.append(el);
    return { ...l, el };
  });
  // Entries with the most lines come first when tabbing through the map.
  for (const x of [...list].sort((a, b) => count.get(b.id) - count.get(a.id))) {
    const lines = count.get(x.id),
      el = h(
        'button',
        {
          className: 'map-node' + (x.type === 'plot' ? ' solid' : ''),
          'data-id': x.id,
          title: x.name + '\n' + LABEL[x.type],
          'aria-label': x.name + ', ' + LABEL[x.type].toLowerCase() + ', ' + countOf(lines, 'connection'),
          tabIndex: -1
        },
        h('span', { className: 'map-dot' }, railIcon(RAIL_ICONS[MAP_ICONS[x.type]])),
        h('span', { className: 'map-name' }, x.name)
      );
    el.style.setProperty('--type', mapColor(x));
    nodes.set(x.id, { x, el, r: mapRadius(lines), half: half.get(x.id) });
    canvas.append(el);
  }

  const size = () => [canvas.clientWidth || 1000, canvas.clientHeight || 700];
  let at = null;
  const onScreen = id => [state.pos[id].x * at.s + at.x, state.pos[id].y * at.s + at.y],
    // Circles and names shrink with the map, so entries that are clear of each other stay clear at every zoom.
    // Zooming in stops enlarging them once they are easy to read.
    dotScale = (s = at.s) => Math.min(1.6, s),
    nameScale = (s = at.s) => Math.min(1.3, s);
  // The left, right, top and bottom of the whole map at a zoom, names included.
  function mapEnds(s) {
    const placed = [...nodes.values()].map(n => ({ ...n, ...state.pos[n.x.id] })),
      k = dotScale(s),
      font = nameScale(s);
    return [
      Math.min(...placed.map(p => p.x * s - Math.max(p.half * font, p.r * k))),
      Math.max(...placed.map(p => p.x * s + Math.max(p.half * font, p.r * k))),
      Math.min(...placed.map(p => p.y * s - p.r * k)),
      Math.max(...placed.map(p => p.y * s + p.r * k + 20 * font))
    ];
  }
  // The part of the window the map is fitted to, clear of the key.
  const roomFor = () => {
    const [w, height] = size();
    return [w - 40, height - key.offsetHeight - 44];
  };
  // The zoom and place that show the whole map.
  function fitted() {
    const [w] = size(),
      room = roomFor();
    for (let s = MAP_FIT_MAX; ; s *= 0.96) {
      const ends = mapEnds(s);
      if ((ends[1] - ends[0] <= room[0] && ends[3] - ends[2] <= room[1]) || s < 0.03)
        return { s, x: w / 2 - (ends[0] + ends[1]) / 2, y: 18 + room[1] / 2 - (ends[2] + ends[3]) / 2 };
    }
  }
  function placeNode(id) {
    const { el } = nodes.get(id),
      [x, y] = onScreen(id);
    el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
  }
  function placeLines(id) {
    for (const { a, b, el } of lineEls)
      if (!id || a === id || b === id) {
        const p = state.pos[a],
          q = state.pos[b];
        for (const [name, value] of Object.entries({ x1: p.x, y1: p.y, x2: q.x, y2: q.y }))
          el.setAttribute(name, value.toFixed(1));
      }
  }
  function draw() {
    at = state.at || fitted();
    const k = dotScale();
    lineLayer.setAttribute('transform', 'translate(' + at.x + ' ' + at.y + ') scale(' + at.s + ')');
    canvas.style.setProperty('--name-size', MAP_NAME_SIZE * nameScale() + 'px');
    canvas.classList.toggle('far-out', k < 0.55);
    nodes.forEach(({ el, r }, id) => {
      el.style.setProperty('--dot', (r * 2 * k).toFixed(1) + 'px');
      placeNode(id);
    });
    fitButton.disabled = !state.at;
  }
  function zoomBy(factor, x, y) {
    const [w, height] = size(),
      s = Math.max(Math.min(MAP_ZOOM[0], fitted().s), Math.min(MAP_ZOOM[1], at.s * factor));
    if (x == null) [x, y] = [w / 2, height / 2];
    state.at = { s, x: x - ((x - at.x) / at.s) * s, y: y - ((y - at.y) / at.s) * s };
    draw();
  }
  function fit() {
    state.at = null;
    draw();
  }
  // Scrolling stops at the edges of the map, like a page, so a map that is all in view stays where it is.
  function scrollBy(dx, dy) {
    const [left, right, top, bottom] = mapEnds(at.s),
      room = roomFor(),
      along = (now, by, low, high) =>
        by > 0 ? Math.min(now + by, Math.max(now, low)) : Math.max(now + by, Math.min(now, high)),
      x = along(at.x, -dx, 20 - left, 20 + room[0] - right),
      y = along(at.y, -dy, 18 - top, 18 + room[1] - bottom);
    if (Math.abs(x - at.x) < 0.5 && Math.abs(y - at.y) < 0.5) return;
    state.at = { s: at.s, x, y };
    draw();
  }
  // Brings an entry into the window when the map is zoomed in past it.
  function reveal(id) {
    if (!state.at) return;
    const [w, height] = size(),
      [x, y] = onScreen(id),
      inside = (v, max) => Math.max(Math.min(70, max / 2), Math.min(max - Math.min(90, max / 2), v)),
      dx = inside(x, w) - x,
      dy = inside(y, height) - y;
    if (!dx && !dy) return;
    state.at = { s: at.s, x: at.x + dx, y: at.y + dy };
    draw();
  }

  // --- selecting ---
  const aside = panel || h('aside', { className: 'map-panel', 'aria-label': 'Selected entry' });
  function select(id, focus) {
    // Leaving a name finishes it, as a click elsewhere does on any other page.
    if (state.details !== id && aside.contains(document.activeElement)) document.activeElement.blur();
    uiState[MAP_VIEW] = id;
    if (state.details !== id) state.details = null;
    const near = new Set(id ? linksOf(id).map(l => otherEnd(l, id)) : []);
    canvas.classList.toggle('picked', !!id);
    nodes.forEach(({ el }, other) => {
      el.classList.toggle('selected', other === id);
      el.classList.toggle('near', near.has(other));
      el.setAttribute('aria-pressed', String(other === id));
      el.tabIndex = -1;
    });
    lineEls.forEach(l => l.el.classList.toggle('on', !!id && (l.a === id || l.b === id)));
    const start = nodes.get(id) || nodes.values().next().value;
    if (start) start.el.tabIndex = 0;
    if (!panel || !state.details) {
      panel = null;
      aside.replaceChildren(
        ...mapPanel(
          id && records[id],
          pick,
          showTab,
          id && linksOf(id).some(l => !state.off.includes(records[otherEnd(l, id)].type))
        )
      );
      aside.scrollTop = 0;
    }
    if (id && focus) {
      reveal(id);
      nodes.get(id).el.focus({ preventScroll: true });
    }
  }
  // From the panel: an entry left out by Show only its connections becomes the one the map is drawn around.
  function pick(id) {
    if (nodes.has(id)) return select(id, true);
    uiState[MAP_VIEW] = id;
    onlyAround(id);
    showOnMap(id);
  }
  // The panel's two sides: what an entry is connected to, and its details.
  function showTab(id, details) {
    if (details) editOnMap(id);
    else {
      if (aside.contains(document.activeElement)) document.activeElement.blur();
      state.details = null;
    }
    render();
    const name = $('.map-panel textarea.title');
    if (!details) openMap.focus();
    else if (name) {
      name.focus();
      name.setSelectionRange(name.value.length, name.value.length);
    }
  }
  // The nearest entry in the direction of an arrow key.
  function neighbor(id, [dx, dy]) {
    const [x, y] = onScreen(id);
    let best = null,
      least = Infinity;
    nodes.forEach((_, other) => {
      if (other === id) return;
      const [ox, oy] = onScreen(other),
        along = (ox - x) * dx + (oy - y) * dy,
        across = Math.abs((ox - x) * dy) + Math.abs((oy - y) * dx);
      if (along <= 0 || across > along * 2.5) return;
      if (along + across * 1.5 < least) [best, least] = [other, along + across * 1.5];
    });
    return best;
  }

  // --- the panel while its details are open ---
  // The name on the map follows the typing. The lines catch up a moment after it stops.
  let timer = 0;
  const catchUp = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!canvas.isConnected || !state.details) return;
      if (canvas.onpointermove) return catchUp();
      mindMapView(main, aside);
    }, 500);
  };
  aside.oninput = e => {
    if (!state.details) return;
    if (e.target.matches('textarea.title') && nodes.has(state.details))
      nodes.get(state.details).el.lastChild.textContent = e.target.value;
    catchUp();
  };
  aside.onchange = () => state.details && catchUp();
  aside.onkeydown = e => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (state.details) showTab(state.details, false);
    else if (!stepBack()) return;
    e.preventDefault();
    if (!state.details) focusMap();
  };

  // Esc: first nothing is selected, then the whole map is back.
  function stepBack() {
    if (uiState[MAP_VIEW]) select(null);
    else if (state.only) backToMap();
    else return false;
    return true;
  }

  // --- mouse and keyboard ---
  // Entries only move while the layout is being edited. Otherwise a drag moves the map, wherever it starts.
  const moveNode = (id, x, y) => {
    state.pos[id] = { x, y, held: true };
    placeNode(id);
    placeLines(id);
  };
  // An entry left on top of another goes to the nearest clear place, or on past it in the direction of the key.
  const settle = (id, way) => {
    const others = all.filter(x => x.id !== id).map(x => ({ p: state.pos[x.id], room: rooms.get(x.id) })),
      { x, y } = clearSpot(state.pos[id], rooms.get(id), others, way);
    moveNode(id, x, y);
    keepLayout(way && id);
    const reset = $('.map-reset');
    if (reset) reset.disabled = false;
  };
  const nodeAt = e => {
    const el = e.target.closest('.map-node');
    return el && el.dataset.id;
  };
  canvas.onpointerdown = e => {
    if (e.button !== 0 || e.target.closest('.map-zoom')) return;
    const id = nodeAt(e),
      mover = state.editing && id,
      box = canvas.getBoundingClientRect(),
      within = (v, a, z) => Math.max(a + 12, Math.min(z - 12, v)),
      from = { x: e.clientX, y: e.clientY, at: { ...at }, pos: id && { ...state.pos[id] } };
    let moved = false;
    const move = ev => {
      // An entry can't be dropped outside the window.
      const dx = (mover ? within(ev.clientX, box.left, box.right) : ev.clientX) - from.x,
        dy = (mover ? within(ev.clientY, box.top, box.bottom) : ev.clientY) - from.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        moved = true;
        canvas.setPointerCapture(e.pointerId);
        canvas.classList.add(mover ? 'dragging' : 'panning');
      }
      if (mover) moveNode(id, from.pos.x + dx / at.s, from.pos.y + dy / at.s);
      else {
        state.at = { s: at.s, x: from.at.x + dx, y: from.at.y + dy };
        draw();
      }
    };
    const end = ev => {
      canvas.onpointermove = canvas.onpointerup = canvas.onpointercancel = null;
      canvas.classList.remove('dragging', 'panning');
      if (moved) {
        if (mover) settle(id);
      } else if (ev.type === 'pointerup') select(id || null, !!id);
    };
    canvas.onpointermove = move;
    canvas.onpointerup = canvas.onpointercancel = end;
  };
  // A click that didn't come from the mouse: Space, or a screen reader.
  canvas.onclick = e => !e.detail && nodeAt(e) && select(nodeAt(e), true);
  canvas.ondblclick = e => nodeAt(e) && showTab(nodeAt(e), true);
  // Two fingers on a trackpad, or a mouse wheel, scroll the map. A pinch zooms, and so does the wheel with Ctrl:
  // Windows and Linux report a pinch as exactly that.
  canvas.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      const box = canvas.getBoundingClientRect(),
        unit = e.deltaMode === 1 ? 30 : 1;
      let dx = e.deltaX * unit,
        dy = e.deltaY * unit;
      if (e.ctrlKey || e.metaKey) {
        // The map keeps pace with the fingers. One notch of a wheel reports far more than a pinch does.
        const by = Math.max(-25, Math.min(25, dy));
        return zoomBy(Math.exp(-by * 0.01), e.clientX - box.left, e.clientY - box.top);
      }
      // Shift turns a wheel sideways. Some systems have already done that.
      if (e.shiftKey && !dx) [dx, dy] = [dy, 0];
      scrollBy(dx, dy);
    },
    { passive: false }
  );
  // The Mac reports a pinch as a gesture, with the zoom since it began.
  let pinchFrom = 1;
  canvas.addEventListener('gesturestart', e => {
    e.preventDefault();
    pinchFrom = at.s;
  });
  canvas.addEventListener('gesturechange', e => {
    e.preventDefault();
    const box = canvas.getBoundingClientRect();
    zoomBy((pinchFrom * e.scale) / at.s, e.clientX - box.left, e.clientY - box.top);
  });
  // The browser scrolls to whatever gets the focus. The map moves by itself.
  canvas.onscroll = () => canvas.scrollTo(0, 0);
  canvas.onkeydown = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const id = nodeAt(e),
      way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (way && id && e.shiftKey) {
      if (!state.editing) return;
      const p = state.pos[id];
      moveNode(id, p.x + (way[0] * 12) / at.s, p.y + (way[1] * 12) / at.s);
      settle(id, way);
      draw();
      reveal(id);
    } else if (way && id) {
      const next = uiState[MAP_VIEW] === id ? neighbor(id, way) : id;
      if (next) select(next, true);
    } else if (e.key === 'Enter' && id) showTab(id, true);
    else if (e.key === 'Escape' && stepBack());
    else if (e.key === '+' || e.key === '=') zoomBy(1.25);
    else if (e.key === '-') zoomBy(0.8);
    else if (e.key === '0') fit();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  // --- around the map ---
  const key = mapKey(list),
    zoomButton = (label, title, fn) =>
      h('button', { className: 'map-zoom-button', title, 'aria-label': title, onclick: fn }, label),
    fitButton = zoomButton('Fit', 'Show the whole map', fit);
  canvas.append(
    key,
    h(
      'div',
      { className: 'map-zoom', role: 'group', 'aria-label': 'Map zoom' },
      zoomButton('\u2212', 'Zoom out of the map', () => zoomBy(0.8)),
      fitButton,
      zoomButton('+', 'Zoom in on the map', () => zoomBy(1.25))
    )
  );
  section.append(mapToolbar(all));
  // With the side panel closed, the way back is above the map.
  if (state.only && !sideOpen())
    section.append(h('div', { className: 'map-only' }, backButton(), onlyNote()));
  section.append(canvas);
  if (!panel) main.append(aside);
  if (!list.length) {
    canvas.replaceChildren(h('p', { className: 'map-none' }, 'Nothing to show. Choose a type under Show.'));
    if (!panel) aside.replaceChildren(...mapPanel(null));
    return;
  }
  at = state.at || fitted();
  placeLines();
  select(uiState[MAP_VIEW] && nodes.has(uiState[MAP_VIEW]) ? uiState[MAP_VIEW] : null);
  draw();
  if (state.reveal && nodes.has(state.reveal)) reveal(state.reveal);
  state.reveal = null;
  // The window or the panel changed size. A map that was zoomed or moved by hand stays as it is.
  if (typeof ResizeObserver === 'function')
    new ResizeObserver(() => canvas.isConnected && draw()).observe(canvas);
  openMap = {
    show(id) {
      if (!nodes.has(id)) return;
      nodes.forEach(({ el }, other) => el.classList.toggle('found', other === id));
      reveal(id);
    },
    focus() {
      const n = nodes.get(uiState[MAP_VIEW]);
      if (n) n.el.focus({ preventScroll: true });
    }
  };
}

// What the colors and icons stand for. Only types on the map are listed.
function mapKey(list) {
  const plots = list.filter(x => x.type === 'plot');
  return h(
    'div',
    { className: 'map-key' },
    MENTION_KINDS.filter(t => t !== 'plot' && list.some(x => x.type === t)).map(t => {
      const item = h('span', {}, railIcon(RAIL_ICONS[MAP_ICONS[t]]), LABEL[t]);
      item.style.setProperty('--type', 'var(--type-' + t + ')');
      return item;
    }),
    plots.length
      ? h(
          'span',
          {},
          h(
            'span',
            { className: 'map-key-plots', 'aria-hidden': 'true' },
            [...new Set(plots.map(plotColor))].slice(0, 3).map(c => {
              const dot = h('i');
              dot.style.background = c;
              return dot;
            })
          ),
          plots.length > 1 ? 'Plots, each in its own color' : 'Plot, in its own color'
        )
      : null
  );
}

// The New entry menu. The entry goes on the map, and its details open in the panel.
function newOnMap() {
  const show = id => {
      editOnMap(id);
      render();
    },
    choice = (label, make) =>
      h(
        'button',
        {
          className: 'menu-choice',
          onclick: () => {
            uiState.openToolbarMenu = null;
            make();
          }
        },
        label
      ),
    menu = toolbarMenu('map-new', '+ New entry', [
      ['char', 'plot', 'place', 'note', 'fact'].map(t => choice(LABEL[t], () => show(createRecord(t)))),
      choice(LABEL.event, () => show(createEvent())),
      h('hr'),
      choice('Research document', () => show(createRecord('research'))),
      choice('Research files\u2026', () => (render(), addResearchFiles(show))),
      choice('Web link\u2026', () => (render(), addResearchLink(show)))
    ]);
  menu.classList.add('toolbar-new');
  return menu;
}
const openNewOnMap = () => {
  uiState.openToolbarMenu = 'map-new';
  render();
  const first = $('.toolbar-new .menu-choice');
  if (first) first.focus();
};

function layoutButtons() {
  const state = mapState(),
    edit = makeButton(
      state.editing ? 'Done' : 'Edit layout',
      () => {
        state.editing = !state.editing;
        state.nudged = null;
        render();
        $('.map-edit').focus();
      },
      'small-button map-edit' + (state.editing ? ' on' : '')
    );
  edit.setAttribute('aria-pressed', String(state.editing));
  if (!state.editing) return [edit];
  const reset = makeButton('Reset', resetLayout, 'small-button map-reset');
  reset.title = 'Put every entry back where the map would place it';
  reset.disabled = !Object.keys(savedPlaces()).length;
  return [edit, reset];
}

function mapToolbar(all) {
  const state = mapState(),
    kinds = MENTION_KINDS.filter(t => all.some(x => x.type === t)),
    on = kinds.filter(t => !state.off.includes(t)),
    plural = t => (t === 'event' ? 'Events' : t === 'fact' ? 'Facts' : binderName(VIEWS[t])),
    check = (label, checked, set) =>
      h(
        'label',
        { className: 'ck' },
        h('input', {
          type: 'checkbox',
          checked,
          onchange: e => {
            set(e.target.checked);
            render();
          }
        }),
        label
      );
  return h(
    'div',
    { className: 'view-toolbar page-strip', role: 'toolbar', 'aria-label': 'Mind map' },
    h('h1', { className: 'view-title' }, MAP_VIEW),
    !all.length
      ? null
      : toolbarMenu(
          'map-show',
          'Show: ' +
            (on.length === kinds.length
              ? 'All types'
              : on.length === 1
                ? plural(on[0])
                : on.length
                  ? countOf(on.length, 'type')
                  : 'Nothing'),
          [
            menuChoice('All types', on.length === kinds.length, () => (state.off = [])),
            // The menu stays open after this one, to choose the types to show instead.
            menuChoice('Deselect all', false, () => {
              state.off = [...kinds];
              uiState.openToolbarMenu = 'map-show';
              setTimeout(() => $('.toolbar-menu[open] input')?.focus());
            }),
            h('hr'),
            h(
              'div',
              { className: 'filter-group' },
              kinds.map(t =>
                check(plural(t), on.includes(t), yes => {
                  state.off = yes ? state.off.filter(x => x !== t) : [...state.off, t];
                })
              )
            ),
            h('hr'),
            h(
              'div',
              { className: 'filter-group' },
              check('Entries with no connections', state.lone, yes => (state.lone = yes))
            )
          ]
        ),
    !all.length
      ? null
      : toolbarMenu('map-lines', 'Lines: ' + MAP_LINES.find(([k]) => k === state.lines)[1], [
          MAP_LINES.map(([k, label]) => menuChoice(label, state.lines === k, () => (state.lines = k))),
          h(
            'small',
            { className: 'menu-note' },
            'Solid: one entry names the other. Dashed: one is inside the other. Dotted: they share a scene.'
          )
        ]),
    all.length ? layoutButtons() : null,
    newOnMap()
  );
}

// The panel's details: everything that can be typed or chosen for an entry. Its page has the rest.
function mapDetails(x) {
  const show = id => {
      editOnMap(id);
      render();
    },
    notes = () => {
      const d = editor(x.id, x.text, 'Start writing', null);
      d.classList.add('doc', 'event-notes');
      return writingSheet(formatToolbar(), d);
    };
  if (x.type === 'event') return [h('div', { className: 'map-fields' }, eventFields(x))];
  return [
    x.type === 'char' || x.type === 'note' ? h('div', { className: 'chips' }, aliasChips(x)) : null,
    x.type === 'plot' ? subtitleSummary(x) : null,
    notes(),
    h(
      'div',
      { className: 'entry-details' },
      recordFields(x, show),
      x.type === 'plot' ? plotColorPicker(x) : null,
      h('div', { className: 'record-keywords' }, h('h3', { className: 'sec' }, 'Keywords'), keywordField(x)),
      customFieldsSection(x)
    )
  ].filter(Boolean);
}

// From a record's page or its right-click menu: the map with that entry selected, whatever was left out before.
function openOnMap(x) {
  const state = mapState();
  state.off = state.off.filter(t => t !== x.type);
  state.only = state.details = uiState.openToolbarMenu = null;
  uiState[MAP_VIEW] = state.reveal = x.id;
  view = MAP_VIEW;
  render();
  const node = $('.map-node.selected');
  if (node) node.focus({ preventScroll: true });
}
const mapButton = x => makeButton('Open in Mind Map', () => openOnMap(x), 'open-on-map');

// The panel: what the selected entry is connected to, and why, or its details. A name among the connections
// selects that entry on the map.
function mapPanel(x, pick, showTab, connected) {
  const state = mapState();
  if (!x)
    return [
      state.only ? backButton() : null,
      state.only ? h('p', { className: 'map-around' }, onlyNote()) : null,
      h(
        'p',
        { className: 'muted map-hint' },
        state.editing
          ? 'Drag entries to where you want them. The layout is saved with your project as you go, and Reset puts everything back.'
          : 'Click an entry to see what it is connected to, or double-click it to edit it here. Drag to move around the map.'
      )
    ].filter(Boolean);
  const editing = state.details === x.id,
    head = [
      h('p', { className: 'entry-kind' }, LABEL[x.type]),
      editing ? entryTitle(x) : h('h2', { className: 'map-entry' }, x.name),
      state.only ? backButton() : null,
      connected && state.only !== x.id
        ? focusButton('Show only its connections', () => onlyAround(x.id))
        : null,
      state.only && state.only !== x.id ? h('p', { className: 'map-around' }, onlyNote()) : null,
      h(
        'div',
        { className: 'seg compact', role: 'group', 'aria-label': 'Show in the panel' },
        makeButton('Connections', () => editing && showTab(x.id, false), editing ? '' : 'on'),
        makeButton('Details', () => editing || showTab(x.id, true), editing ? 'on' : '')
      )
    ].filter(Boolean),
    openPage = opensRecord(x.id, makeButton('Open page', () => goToRecord(x), 'small-button'));
  if (editing) return [...head, h('div', { className: 'map-actions' }, openPage), ...mapDetails(x)];
  const allowed = r => !state.off.includes(r.x.type),
    row = (r, notes, quote) =>
      mentionRow(r.x, [LABEL[r.x.type], ...notes], quote, 'Show ' + r.x.name + ' on the map', () =>
        pick(r.x.id)
      ),
    group = (title, rows) =>
      rows.length
        ? h(
            'div',
            { className: 'mention-group', role: 'group', 'aria-label': title },
            h(
              'div',
              { className: 'mention-group-head' },
              h('h4', {}, title),
              h('small', {}, formatNumber(rows.length))
            ),
            h('ul', {}, rows)
          )
        : null,
    named = list =>
      list.filter(allowed).map(r => row(r, [r.m > 1 ? countOf(r.m, 'mention') : ''], quoteOf(r.first))),
    plain = list =>
      list
        .filter(Boolean)
        .map(y => ({ x: y }))
        .filter(allowed)
        .map(r => row(r, [])),
    names = state.lines !== 'scenes',
    byEntry = state.lines === 'names' ? null : entryScenes(),
    groups = [
      group('Inside', plain([parentOf(x)])),
      group('Contains', plain(recordsOf(x.type).filter(y => parentOf(y) === x))),
      group('Mentioned by', names ? named(mentionedBy(x)) : []),
      group('Mentions', names ? named(mentionsIn(x)) : []),
      group(
        'In the same scenes',
        !byEntry
          ? []
          : mentionEntries()
              .filter(y => y !== x)
              .map(y => ({ x: y, ids: sharedScenes(byEntry, x.id, y.id) }))
              .filter(r => r.ids.length && allowed(r))
              .sort((a, b) => b.ids.length - a.ids.length)
              .map(r =>
                row(
                  r,
                  [countOf(r.ids.length, 'scene')],
                  h(
                    'div',
                    { className: 'mention-quote' },
                    r.ids
                      .slice(0, 3)
                      .map(id => sceneTitle(records[id]))
                      .join(', ') +
                      (r.ids.length > 3 ? ' and ' + formatNumber(r.ids.length - 3) + ' more' : '')
                  )
                )
              )
      )
    ].filter(Boolean);
  return [
    ...head,
    h('div', { className: 'map-actions' }, openPage),
    ...(groups.length
      ? groups
      : [
          h(
            'p',
            { className: 'muted' },
            'No connections yet. Its name in another entry is enough, with or without an @.'
          )
        ])
  ];
}
