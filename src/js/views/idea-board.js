// Idea boards (#74): sheets for loose ideas. Notes go anywhere on one, lines join them, and any note can become a
// scene, a character or another record. A board is a record (type ideaboard, in idea-boards/) that holds its name.
// Each note is a record of its own (type idea, in ideas/) that says which board it is on, and so are titled areas,
// pictures and the cards that stand for existing entries. The lines from a note are kept on it (joins).
'use strict';

const IDEA_VIEW = 'Idea board';
// The first board has the same id in every project. Notes from before there could be several name no board, and
// they are on this one.
const FIRST_IDEA_BOARD = 'ideaboard-first';
const IDEA_ICONS = { ...MAP_ICONS, scene: 'Write', chapter: 'Outline', task: 'Tasks' };
// What a note can become, in the order of its menu.
const IDEA_TURNS = ['scene', 'chapter', 'char', 'plot', 'place', 'note', 'fact', 'event', 'task'];
const IDEA_LINES = [
  ['solid', 'Solid line', '<path d="M2 10h30"/>'],
  ['dashed', 'Dashed line', '<path d="M2 10h30" stroke-dasharray="6 5"/>'],
  ['dotted', 'Dotted line', '<path d="M2 10h30" stroke-dasharray="0.1 5" stroke-width="2.2"/>']
];
const IDEA_ARROWS = [
  ['', 'No arrow', ''],
  ['end', 'Arrow at the end', '<path d="M26 5l5 5-5 5"/>'],
  ['start', 'Arrow at the start', '<path d="M8 5l-5 5 5 5"/>'],
  ['both', 'Arrow at both ends', '<path d="M26 5l5 5-5 5M8 5l-5 5 5 5"/>']
];
// Said by screen readers for a color without a name. The writer names the colors; nothing on screen does.
const IDEA_COLOR_WORDS = ['Red', 'Ochre', 'Olive', 'Teal', 'Blue', 'Plum'];
const IDEA_WIDTH = 200,
  IDEA_AREA = [420, 280],
  IDEA_AREA_TOP = 36,
  IDEA_LEAST = { area: [160, 100], picture: [60, 0], other: [110, 0] },
  IDEA_ZOOM = [0.2, 2.5],
  IDEA_STEPS = 200,
  // The longest first line that reads as a title.
  IDEA_TITLE = 80;

// The board everything below works on: the one on screen, or the one something is being sent to.
let openIdeaBoard = '';
// What each board is showing, for this session: its zoom and place (at), the selected notes (sel) or line, the note
// being written in, and the changes Undo and Redo go through.
const ideaStates = () => uiState.ideas || (uiState.ideas = {});
const ideaState = () =>
  ideaStates()[openIdeaBoard] ||
  (ideaStates()[openIdeaBoard] = { at: null, sel: [], line: null, editing: null, undo: [], redo: [] });
// The board on screen, and places that are only being tried out: a note on its way somewhere.
let ideaBoard = null,
  ideaSpaceHeld = false,
  ideaDragStop = null;
const ideaLive = new Map();

// --- the boards ---
const ideaBoards = () => recordsOf('ideaboard');
// The board a note is on. If that board was deleted for good, the note turns up on the first one there is.
function boardOfIdea(x) {
  const id = x.board || FIRST_IDEA_BOARD;
  return records[id] ? id : (ideaBoards()[0] || { id: FIRST_IDEA_BOARD }).id;
}
// Every note that can be seen. The notes on a board in the Trash wait there with it, unchanged.
const allIdeas = () =>
  recordsOf('idea').filter(x => records[boardOfIdea(x)] && !records[boardOfIdea(x)].trashed);
const ideasOn = id => recordsOf('idea').filter(x => boardOfIdea(x) === id);
// A project has a board from the start, and notes from before boards had names belong to it. Once boards have been
// made and deleted, the screen offers a new one instead.
function startIdeaBoards() {
  if (records[FIRST_IDEA_BOARD] || ideaBoards().length) return;
  records[FIRST_IDEA_BOARD] = {
    id: FIRST_IDEA_BOARD,
    type: 'ideaboard',
    name: 'Idea board',
    created: Date.now(),
    order: 0,
    text: ''
  };
  saveRecord(FIRST_IDEA_BOARD);
}
function newIdeaBoard() {
  finishIdea();
  uiState[IDEA_VIEW] = createRecord('ideaboard');
  view = IDEA_VIEW;
  render();
}
// Runs something on another board than the one on screen, which stays as it is.
function onIdeaBoard(id, work) {
  const was = openIdeaBoard;
  if (id !== was) finishIdea();
  openIdeaBoard = id;
  try {
    return work();
  } finally {
    openIdeaBoard = was;
  }
}
// The boards to choose from, the one used last at the top.
function ideaBoardsByUse() {
  const list = ideaBoards(),
    last = records[uiState[IDEA_VIEW] || lastEntryOf('ideaboard')];
  return list.includes(last) ? [last, ...list.filter(b => b !== last)] : list;
}
// Asks which board, in a menu at a point in the window. With one board there is nothing to ask.
function chooseIdeaBoard(x, y, choose, { not, ask, has } = {}) {
  const list = ideaBoardsByUse().filter(b => b.id !== not);
  if (!ask && list.length < 2) {
    if (!list.length) startIdeaBoards();
    const only = list[0] || ideaBoards()[0];
    return choose(only ? only.id : createRecord('ideaboard', { name: 'New idea board' }));
  }
  openContextMenu(
    [
      ...list.map(b => [b.name || 'Untitled', () => choose(b.id), has && has(b.id) ? '\u2713' : '']),
      ...(list.length ? ['-'] : []),
      ['New idea board', () => choose(createRecord('ideaboard', { name: 'New idea board' }))]
    ],
    x,
    y
  );
}

// --- what is on the board ---
const ideas = () => ideasOn(openIdeaBoard);
const ideaAlive = id =>
  !!records[id] &&
  records[id].type === 'idea' &&
  !records[id].trashed &&
  boardOfIdea(records[id]) === openIdeaBoard;
// The record a card stands for. If it is deleted for good, the card goes back to being the note it was.
const ideaEntry = x => (x.ref && records[x.ref]) || null;
const ideaKind = x => (ideaEntry(x) ? 'entry' : x.kind === 'area' || x.kind === 'picture' ? x.kind : 'note');
const firstLine = text =>
  clip(
    String(text || '')
      .trim()
      .split('\n')[0],
    60
  );
function ideaName(x) {
  const entry = ideaEntry(x);
  return (
    (entry ? entry.name : x.name || firstLine(commentPlain(x.text))) ||
    { area: 'Untitled area', picture: 'Picture' }[ideaKind(x)] ||
    'Empty note'
  );
}
// A note's name is always plain words. When its title has @ links in it, `title` holds the same words with the links,
// and counts for as long as the two agree.
const ideaTitle = x => (x.title && commentPlain(x.title) === x.name ? x.title : x.name || '');
const titled = title => {
  const name = commentPlain(title);
  return { name, title: name === title ? undefined : title };
};
// A name for lists such as Search and the Trash. Only notes can be without one.
const nameOf = x => (x.type === 'idea' ? ideaName(x) : x.name);
// Search leaves out cards, since the entry itself is listed, whatever has no words, and boards in the Trash.
const isSearchable = x =>
  x.type !== 'idea' ||
  (!ideaEntry(x) && !!(x.name || x.text) && !(records[boardOfIdea(x)] || { trashed: 1 }).trashed);

// --- changes, undo and redo ---
// Every change to the board happens inside a step, which remembers how each record was before it. A step stays open
// while a note is being written, so a new note and its words are taken back together.
let ideaStep = null;
const recordNow = id => (records[id] ? JSON.parse(JSON.stringify(records[id])) : null);
const keepBefore = id => ideaStep && !ideaStep.has(id) && ideaStep.set(id, recordNow(id));
function changeIdeas(work, tag) {
  if (ideaStep) return work();
  ideaStep = new Map();
  try {
    return work();
  } finally {
    closeIdeaStep(tag);
  }
}
function closeIdeaStep(tag) {
  const before = ideaStep || new Map(),
    state = ideaState();
  ideaStep = null;
  const changes = [...before]
    .map(([id, was]) => {
      const now = recordNow(id),
        keys =
          was && now
            ? [...new Set([...Object.keys(was), ...Object.keys(now)])].filter(
                k => !VERSION_SKIP.has(k) && JSON.stringify(was[k]) !== JSON.stringify(now[k])
              )
            : null;
      return { id, was, now, keys };
    })
    .filter(c => (c.keys ? c.keys.length : c.was || c.now));
  if (!changes.length) return null;
  state.redo = [];
  const last = state.undo[state.undo.length - 1];
  // Holding an arrow key down is one step.
  if (tag && last && last.tag === tag && Date.now() - last.t < 1200) {
    for (const c of changes) {
      const first = last.changes.find(x => x.id === c.id);
      if (first) Object.assign(first, { now: c.now, keys: [...new Set([...first.keys, ...c.keys])] });
      else last.changes.push(c);
    }
    last.t = Date.now();
    return last;
  }
  const step = { changes, tag, t: Date.now() };
  state.undo.push(step);
  if (state.undo.length > IDEA_STEPS) state.undo.shift();
  return step;
}
function setIdea(id, fields, quiet = true) {
  keepBefore(id);
  for (const [key, value] of Object.entries(fields))
    if (value === undefined) delete records[id][key];
    else records[id][key] = value;
  saveRecord(id, quiet);
}
// A card for an entry holds only its place, so it can go. Everything else keeps its words in the Trash.
const isOnlyPlace = x => {
  const entry = ideaEntry(x);
  return entry ? !entry.trashed : ideaKind(x) !== 'picture' && !x.name && !x.text;
};
function dropIdea(id) {
  keepBefore(id);
  if (records[id].type === 'idea' && isOnlyPlace(records[id])) return deleteForever(id);
  records[id].trashed = Date.now();
  saveRecord(id, true);
}
function applyIdeaStep({ changes }, back) {
  for (const { id, was, now, keys } of changes) {
    const to = back ? was : now,
      x = records[id];
    if (keys) {
      if (!x) continue;
      // It has been moved to another board since, where this change means nothing.
      if (x.type === 'idea' && !keys.includes('board') && boardOfIdea(x) !== openIdeaBoard) continue;
      for (const k of keys)
        if (k in to) x[k] = JSON.parse(JSON.stringify(to[k]));
        else delete x[k];
      saveRecord(id, true);
    } else if (!to) x && dropIdea(id);
    else if (x) {
      delete x.trashed;
      saveRecord(id, true);
    } else {
      records[id] = JSON.parse(JSON.stringify(to));
      saveRecord(id, true);
    }
  }
}
// A renamed entry keeps its new name in notes that Undo or Redo brings back.
function renameInIdeas(rename) {
  for (const step of Object.values(ideaStates()).flatMap(({ undo, redo }) => [...undo, ...redo]))
    for (const c of step.changes)
      for (const x of [c.was, c.now]) {
        if (!x || x.type !== 'idea') continue;
        if (x.text) x.text = rename(x.text);
        if (x.title && commentPlain(x.title) === x.name) Object.assign(x, titled(rename(x.title)));
      }
}
function afterIdeaStep(step) {
  const state = ideaState();
  state.line = null;
  state.sel = step.changes.map(c => c.id).filter(ideaAlive);
  paintIdeas();
  if (state.sel.length) revealIdea(state.sel[0]);
}
// Ctrl+Z and Ctrl+Y on the board. False leaves the keys to the text on other screens.
function stepIdeas(way) {
  if (view !== IDEA_VIEW) return false;
  finishIdea();
  const state = ideaState(),
    [from, to] = way === 'undo' ? [state.undo, state.redo] : [state.redo, state.undo],
    step = from.pop();
  if (!step) return true;
  applyIdeaStep(step, way === 'undo');
  step.tag = null;
  to.push(step);
  afterIdeaStep(step);
  focusIdea();
  return true;
}
// Undo on a message takes back that change alone.
function ideaToast(message, step) {
  const board = openIdeaBoard;
  toast(message, 'Undo', () => {
    onIdeaBoard(board, () => {
      const { undo, redo } = ideaState(),
        i = undo.indexOf(step);
      if (i < 0) return;
      undo.splice(i, 1);
      applyIdeaStep(step, true);
      redo.push(step);
      if (view === IDEA_VIEW && ideaBoard && ideaBoard.id === board) afterIdeaStep(step);
    });
    // The other board is on screen, and something may have come off it.
    if (openIdeaBoard !== board) paintIdeas();
  });
}

// --- places ---
const ideaSheetSize = () => [
  (ideaBoard && ideaBoard.sheet.clientWidth) || 1000,
  (ideaBoard && ideaBoard.sheet.clientHeight) || 700
];
const ideaView = () => ideaState().at || { s: 1, x: 0, y: 0 };
// From a point in the window to a point on the board, and the other way for the pieces drawn over it.
function ideaPoint(e) {
  const box = ideaBoard.sheet.getBoundingClientRect(),
    at = ideaView();
  return [(e.clientX - box.left - at.x) / at.s, (e.clientY - box.top - at.y) / at.s];
}
const onIdeaSheet = ([x, y]) => {
  const at = ideaView();
  return [x * at.s + at.x, y * at.s + at.y];
};
function ideaBox(id) {
  const x = records[id],
    live = ideaLive.get(id),
    placed = Number.isFinite(x.x) && Number.isFinite(x.y),
    loose = (!placed && ideaBoard && ideaBoard.loose.get(id)) || [0, 0],
    high = ideaBoard && ideaBoard.high.get(id),
    box = {
      x: placed ? x.x : loose[0],
      y: placed ? x.y : loose[1],
      w: Math.max(60, +x.w || (x.kind === 'area' ? IDEA_AREA[0] : IDEA_WIDTH)),
      ...live
    };
  box.h =
    x.kind === 'area' && !ideaEntry(x)
      ? Math.max(60, (live && live.h) || +x.h || IDEA_AREA[1])
      : high || Math.max(+x.h || 0, guessIdeaHeight(x, box.w));
  return box;
}
// About how tall a note will be, for finding it room before it is drawn.
const guessIdeaHeight = ({ name, text }, w) =>
  24 +
  20 *
    [name, ...commentPlain(text).split('\n')]
      .filter(Boolean)
      .reduce((n, l) => n + Math.ceil((l.length * 7.4) / (w - 28)), 0);
const ideaBounds = list => {
  const boxes = list.map(ideaBox),
    x = Math.min(...boxes.map(b => b.x)),
    y = Math.min(...boxes.map(b => b.y));
  return {
    x,
    y,
    w: Math.max(...boxes.map(b => b.x + b.w)) - x,
    h: Math.max(...boxes.map(b => b.y + b.h)) - y
  };
};
const boxesMeet = (a, b, gap = 0) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;
const boxInside = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const isFreeIdeaSpot = (box, inAreas) =>
  !ideas().some(
    x => Number.isFinite(x.x) && (ideaKind(x) !== 'area' || !inAreas) && boxesMeet(box, ideaBox(x.id), 18)
  );
// Points along every line, close enough together that a note can't fall between them.
const ideaLinePoints = () =>
  drawnLines().flatMap(({ p, q }) => {
    const steps = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 40) || 1;
    return Array.from({ length: steps + 1 }, (_, i) => ({
      x: p[0] + ((q[0] - p[0]) * i) / steps,
      y: p[1] + ((q[1] - p[1]) * i) / steps,
      w: 0,
      h: 0
    }));
  });
// The free place nearest a point, clear of notes and lines, for whatever is added without pointing at one.
function freeIdeaSpot(w, high, [cx, cy]) {
  const x = cx - w / 2,
    y = cy - high / 2,
    lines = ideaLinePoints();
  for (let ring = 0; ring < 60; ring++) {
    const turns = Math.max(1, ring * 8);
    for (let i = 0; i < turns; i++) {
      const angle = (i / turns) * Math.PI * 2,
        spot = [Math.round(x + Math.cos(angle) * ring * 40), Math.round(y + Math.sin(angle) * ring * 30)],
        box = { x: spot[0], y: spot[1], w, h: high };
      if (!lines.some(at => boxesMeet(box, at, 14)) && isFreeIdeaSpot(box)) return spot;
    }
  }
  return [Math.round(x), Math.round(y)];
}
// The middle of what is in view, or when the board isn't open, of what is on it.
function ideaCenter() {
  if (ideaBoard && ideaBoard.section.isConnected && ideaState().at) {
    const [w, high] = ideaSheetSize(),
      at = ideaView();
    return [(w / 2 - at.x) / at.s, (high / 2 - at.y) / at.s];
  }
  const list = ideas().filter(x => Number.isFinite(x.x) && Number.isFinite(x.y));
  if (!list.length) return [500, 300];
  const b = ideaBounds(list.map(x => x.id));
  return [b.x + b.w / 2, b.y + b.h / 2];
}
// Files put into ideas/ by hand have no place yet. They get one on screen, saved once they are moved.
function placeLooseIdeas(list) {
  const placed = list.filter(x => Number.isFinite(x.x) && Number.isFinite(x.y)),
    bottom = placed.length ? Math.max(...placed.map(x => x.y + (+x.h || 80))) + 60 : 60;
  ideaBoard.loose = new Map(
    list
      .filter(x => !placed.includes(x))
      .map((x, i) => [x.id, [60 + (i % 4) * 230, bottom + Math.floor(i / 4) * 130]])
  );
}

// --- making and removing ---
function newIdea(fields) {
  const id = createRecord('idea', { name: '', text: '', board: openIdeaBoard, ...fields });
  if (ideaStep) ideaStep.set(id, null);
  return id;
}
// A new note opens for writing. Its step closes when the writing ends, and a note left empty goes again.
function startIdea(fields, from) {
  finishIdea();
  ideaStep = new Map();
  const id = newIdea(fields);
  if (from) addIdeaJoin(from.id, { to: id, a: from.side });
  editIdea(id);
  return id;
}
function newIdeaNote([x, y] = freeIdeaSpot(IDEA_WIDTH, 60, ideaCenter())) {
  return startIdea({ x: Math.round(x), y: Math.round(y), w: IDEA_WIDTH });
}
function newIdeaArea(around) {
  finishIdea();
  let place;
  if (around && around.length) {
    const b = ideaBounds(around);
    place = { x: b.x - 24, y: b.y - IDEA_AREA_TOP - 14, w: b.w + 48, h: b.h + IDEA_AREA_TOP + 38 };
  } else {
    const [w, high] = IDEA_AREA,
      [x, y] = freeIdeaSpot(w, high, ideaCenter());
    place = { x, y, w, h: high };
  }
  for (const k in place) place[k] = Math.round(place[k]);
  return startIdea({ kind: 'area', ...place });
}
// The note next to another: on the side its line was drawn from, or the first side with room.
function newConnectedIdea(id, side, point) {
  finishIdea();
  const b = ideaBox(id),
    w = IDEA_WIDTH,
    high = 44,
    beside = {
      r: [b.x + b.w + 90, b.y + b.h / 2 - high / 2],
      b: [b.x + b.w / 2 - w / 2, b.y + b.h + 80],
      l: [b.x - 90 - w, b.y + b.h / 2 - high / 2],
      t: [b.x + b.w / 2 - w / 2, b.y - 80 - high]
    };
  let spot;
  if (point) {
    // Its near side goes where the line was let go.
    const [px, py] = point,
      [dx, dy] = [px - (b.x + b.w / 2), py - (b.y + b.h / 2)];
    spot =
      Math.abs(dx) > Math.abs(dy)
        ? [dx > 0 ? px : px - w, py - high / 2]
        : [px - w / 2, dy > 0 ? py : py - high];
  } else
    spot =
      Object.values(beside).find(([x, y]) => isFreeIdeaSpot({ x, y, w, h: high }, true)) ||
      freeIdeaSpot(w, high, [beside.r[0] + w / 2, beside.r[1] + high / 2]);
  return startIdea({ x: Math.round(spot[0]), y: Math.round(spot[1]), w }, { id, side });
}
function removeIdeas(ids) {
  finishIdea();
  ids = ids.filter(ideaAlive);
  if (!ids.length) return;
  const one = records[ids[0]],
    placeOnly = ids.every(id => isOnlyPlace(records[id])),
    message =
      ids.length > 1
        ? countOf(ids.length, 'item') + (placeOnly ? ' taken off the board' : ' removed from the board')
        : '\u201c' + ideaName(one) + '\u201d ' + (placeOnly ? 'taken off the board' : 'moved to Trash');
  ideaStep = new Map();
  ids.forEach(dropIdea);
  const step = closeIdeaStep();
  ideaState().sel = [];
  paintIdeas();
  ideaBoard.sheet.focus({ preventScroll: true });
  ideaToast(message, step);
}
function colorIdeas(ids, color) {
  changeIdeas(() => ids.forEach(id => setIdea(id, { color: color || undefined }, false)));
  paintIdeas();
}

// --- moving notes to another board ---
// They keep their places among each other. A line to a note that stays behind isn't drawn, and it is back when they
// are on the same board again.
function moveIdeasTo(ids, to) {
  finishIdea();
  ids = withInside(ids.filter(ideaAlive));
  if (!ids.length || !records[to]) return;
  const b = ideaBounds(ids),
    one = ids.length === 1 && ideaName(records[ids[0]]),
    [x, y] = onIdeaBoard(to, () => freeIdeaSpot(b.w, b.h, ideaCenter())),
    places = ids.map(ideaBox);
  ideaStep = new Map();
  ids.forEach((id, i) =>
    setIdea(id, { board: to, x: Math.round(x + places[i].x - b.x), y: Math.round(y + places[i].y - b.y) })
  );
  const step = closeIdeaStep();
  ideaState().sel = [];
  // A board made just now has to join the list.
  render();
  if (ideaBoard) ideaBoard.sheet.focus({ preventScroll: true });
  ideaToast(
    (one ? '\u201c' + one + '\u201d' : countOf(ids.length, 'item')) + ' moved to \u201c' + records[to].name + '\u201d',
    step
  );
}
const ideaMoveItem = (ids, mx, my) => [
  'Move to another board\u2026',
  () => chooseIdeaBoard(mx, my, to => moveIdeasTo(ids, to), { not: openIdeaBoard, ask: true })
];

// --- existing entries as cards ---
const BOARD_ENTRIES = [...Object.keys(VIEWS), 'event', 'scene', 'chapter', 'task'];
const IDEA_CARD = [176, 64],
  IDEA_CARD_GAP = [24, 20];
const cardFor = entry => ideas().find(x => x.ref === entry.id);
// Rows of cards, about as many across as down, as places from the corner of the first.
function ideaCardRows(list) {
  const [w, least] = IDEA_CARD,
    across = Math.min(6, Math.ceil(Math.sqrt(list.length))),
    places = [];
  let y = 0;
  for (let i = 0; i < list.length; i += across) {
    const row = list.slice(i, i + across),
      highs = row.map(({ name }) => Math.max(least, guessIdeaHeight({ name, text: 'Kind' }, w)));
    row.forEach((_, j) => places.push({ x: j * (w + IDEA_CARD_GAP[0]), y, w, h: highs[j] }));
    y += Math.max(...highs) + IDEA_CARD_GAP[1];
  }
  return { places, w: across * (w + IDEA_CARD_GAP[0]) - IDEA_CARD_GAP[0], h: y - IDEA_CARD_GAP[1] };
}
// Room for a block of cards near the middle, or under everything when the board is too full for that.
function freeIdeaRoom(w, high) {
  const [x, y] = freeIdeaSpot(w, high, ideaCenter()),
    list = ideas();
  if (!list.length || isFreeIdeaSpot({ x, y, w, h: high })) return [x, y];
  const b = ideaBounds(list.map(i => i.id));
  return [b.x, b.y + b.h + 60];
}
// Makes the cards, as one step for Undo, and returns their ids. Entries that have a card here already are left out.
// A point is where the middle of the first card goes.
function makeIdeaCards(list, point) {
  const fresh = list.filter(entry => !cardFor(entry));
  if (!fresh.length) return [];
  const { places, w, h: high } = ideaCardRows(fresh),
    [x, y] = point ? [point[0] - places[0].w / 2, point[1] - places[0].h / 2] : freeIdeaRoom(w, high);
  return changeIdeas(() =>
    fresh.map((entry, i) =>
      newIdea({
        name: entry.name,
        ref: entry.id,
        x: Math.round(x + places[i].x),
        y: Math.round(y + places[i].y),
        w: places[i].w
      })
    )
  );
}
function addEntriesToBoard(list, point) {
  finishIdea();
  const ids = makeIdeaCards(list, point);
  if (!ids.length && list.length === 1)
    toast('\u201c' + list[0].name + '\u201d is already on the board');
  paintIdeas();
  selectIdeas(ids.length ? ids : list.map(cardFor).filter(Boolean).map(x => x.id), true);
  if (ids.length > 1) revealIdeas(ids);
}
function addEntryToBoard(point) {
  finishIdea();
  pickEntry(
    'Add an existing entry',
    entry => addEntriesToBoard([entry], point),
    BOARD_ENTRIES.flatMap(t => recordsOf(t))
  );
}
// From a scene's or an entry's own menu, on any screen.
function sendEntryToBoard(entry, x, y) {
  const on = board => ideasOn(board).find(i => i.ref === entry.id);
  chooseIdeaBoard(
    x,
    y,
    board => {
      const there = on(board),
        name = records[board].name || 'Untitled';
      if (there) return goToRecord(there);
      const [id] = onIdeaBoard(board, () => makeIdeaCards([entry]));
      toast('\u201c' + entry.name + '\u201d is now on \u201c' + name + '\u201d', 'Show', () =>
        records[id] && goToRecord(records[id])
      );
    },
    { has: board => !!on(board) }
  );
}
function boardMenuItem(entry, x, y) {
  if (!BOARD_ENTRIES.includes(entry.type)) return [];
  const boards = ideaBoards(),
    there = boards.length === 1 && ideasOn(boards[0].id).some(i => i.ref === entry.id);
  return [
    [
      there ? 'Show on idea board' : 'Add to idea board' + (boards.length > 1 ? '\u2026' : ''),
      () => sendEntryToBoard(entry, x, y)
    ]
  ];
}
function openIdeaEntry(x) {
  const entry = ideaEntry(x);
  if (!entry) return;
  if (entry.trashed)
    return toast('\u201c' + entry.name + '\u201d is in the Trash', 'Restore', () => restore(entry));
  goToRecord(entry);
}
// A scene can go straight into a chapter. With no chapters yet there is nothing to ask.
function turnIdeaIntoScene(id) {
  finishIdea();
  if (!ideaAlive(id)) return;
  if (!bookChapters().length) return turnIdeaInto(id, 'scene');
  pickChapter('Where does this scene go?', {
    unassigned: true,
    done: chapter => ideaAlive(id) && turnIdeaInto(id, 'scene', chapter)
  });
}
// The note stays where it is as a card for the new record. Its own words are kept in its file.
function turnIdeaInto(id, type, chapter) {
  finishIdea();
  const x = records[id],
    // A passage without a title is named by how it starts, and all of it goes along.
    name = x.name || firstLine(commentPlain(x.text)) || 'Untitled',
    words = x.text || '';
  let made;
  ideaStep = new Map();
  if (type === 'scene' || type === 'chapter') {
    // The words are a plan for the scene, so they go in its summary and leave the manuscript alone.
    made = createRecord(type, {
      name,
      synopsis: commentPlain(words).trim(),
      ...(type === 'scene' ? { parent: chapter ? chapter.id : '', cast: [], text: '' } : {})
    });
  } else if (type === 'event') {
    made = createEvent();
    Object.assign(records[made], { name, text: plainToStored(words) });
    namingId = null;
  } else if (type === 'task') {
    const col = taskCols()[0].id;
    made = createRecord('task', {
      name,
      col,
      text: plainToStored(words),
      order: Math.max(0, ...tasksIn(col).map(t => +t.order || 0)) + 1
    });
  } else {
    made = createRecord(type, { name });
    records[made].text = [plainToStored(words), records[made].text].filter(Boolean).join('\n\n');
  }
  ideaStep.set(made, null);
  setIdea(id, { ref: made });
  closeIdeaStep();
  paintIdeas();
  focusIdea();
  const kind = LABEL[type].toLowerCase(),
    where = chapter ? ' in ' + (chapter.name || 'its chapter') : '';
  toast('\u201c' + name + '\u201d is now ' + (kind === 'event' ? 'an ' : 'a ') + kind + where, 'Open', () =>
    goToRecord(records[made])
  );
}

// --- pictures ---
const pictureSize = url =>
  new Promise(done => {
    const img = new Image(),
      stop = setTimeout(() => done(null), 4000);
    img.onload = () => (clearTimeout(stop), done([img.naturalWidth, img.naturalHeight]));
    img.onerror = () => (clearTimeout(stop), done(null));
    img.src = url;
  });
async function addIdeaPicture(file, point) {
  finishIdea();
  const near = point || ideaCenter(),
    asset = await uploadImage(file);
  if (!asset) return;
  const size = await pictureSize(assetUrl(asset)),
    [wide, tall] = size && size[0] && size[1] ? size : [3, 2],
    w = Math.round(size ? Math.max(IDEA_LEAST.picture[0], Math.min(260, wide)) : 240),
    high = Math.round((w * tall) / wide),
    [x, y] = freeIdeaSpot(w, high + 12, near);
  finishIdea();
  const id = changeIdeas(() => newIdea({ kind: 'picture', asset, x, y, w, h: high }));
  if (view !== IDEA_VIEW) return;
  paintIdeas();
  selectIdeas([id], true);
}

// --- Send to idea board ---
// Text as notes hold it: a short first line is the title, and a long passage is left whole.
function ideaWords(text) {
  const lines = text.replace(/\r\n?/g, '\n').trim().split('\n'),
    first = lines[0].trim();
  return commentPlain(first).length <= IDEA_TITLE
    ? { ...titled(first), text: lines.slice(1).join('\n').trim() }
    : { name: '', text: lines.join('\n') };
}
function newIdeaFrom(text, fields) {
  const words = ideaWords(text),
    w = text.length > 240 ? 280 : IDEA_WIDTH,
    [x, y] = freeIdeaSpot(w, guessIdeaHeight(words, w), ideaCenter());
  return changeIdeas(() => newIdea({ ...words, x, y, w, ...fields }));
}
// The selected words of a scene or the Free write page, without formatting, pictures or footnote numbers. @ links stay.
function wordsForIdea(range) {
  return markdownOf(range.cloneContents())
    .split('\n')
    .map(readLine)
    .filter(l => !l.picture)
    .map(l => l.runs.map(r => r.t).join(''))
    .join('\n')
    .replace(FOOTNOTE_MARKER, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
}
const canSendToIdeas = () => view === 'Write' || view === 'Free write';
function sendToIdeas() {
  const sl = getSelection(),
    range = sl.rangeCount && !sl.isCollapsed ? sl.getRangeAt(0) : null,
    ed = range && editorOf(range.startContainer),
    ok = canSendToIdeas() && ed && ed.classList.contains('prose') && ed.contains(range.endContainer),
    text = ok ? wordsForIdea(range) : '';
  if (!text) return toast('Select some text in Write or Free write first.');
  const scene = records[ed.dataset.sid],
    at = range.getBoundingClientRect ? range.getBoundingClientRect() : { left: 0, bottom: 0 };
  hideSelectionBar();
  chooseIdeaBoard(at.left, at.bottom + 6, board => {
    const several = ideaBoards().length > 1,
      id = onIdeaBoard(board, () =>
        newIdeaFrom(text, scene && scene.type === 'scene' ? { src: scene.id } : {})
      );
    toast(
      several ? 'Sent to \u201c' + records[board].name + '\u201d' : 'Sent to the idea board',
      'Show',
      () => goToRecord(records[id])
    );
  });
}

// --- lines ---
// A line is { id, to, a, b } on the note it starts from: the side it leaves (a) and the side it reaches (b), each
// one of l, r, t and b, or left out to use the nearest. Style, arrow, color and label are there when chosen.
const ideaJoins = x => (Array.isArray(x.joins) ? x.joins.filter(j => j && j.id && j.to) : []);
const findJoin = line =>
  line && ideaAlive(line.from) && ideaJoins(records[line.from]).find(j => j.id === line.id);
function addIdeaJoin(from, join) {
  const list = ideaJoins(records[from]),
    same = list.find(
      j => j.to === join.to && (j.a || '') === (join.a || '') && (j.b || '') === (join.b || '')
    ),
    id = same ? same.id : randomId().slice(0, 8);
  if (!same)
    changeIdeas(() => setIdea(from, { joins: [...list, JSON.parse(JSON.stringify({ id, ...join }))] }));
  return { from, id };
}
function setIdeaJoin(line, fields) {
  changeIdeas(() =>
    setIdea(line.from, {
      joins: ideaJoins(records[line.from]).map(j =>
        // What is undefined or empty is left out of the file.
        j.id === line.id ? Object.fromEntries(Object.entries({ ...j, ...fields }).filter(([, v]) => v)) : j
      )
    })
  );
}
function removeIdeaLine(line) {
  changeIdeas(() =>
    setIdea(line.from, { joins: ideaJoins(records[line.from]).filter(j => j.id !== line.id) })
  );
  const state = ideaState();
  state.line = null;
  state.sel = [line.from];
  paintIdeas();
  focusIdea();
}
const SIDES = ['r', 'l', 'b', 't'];
const sidePoint = (b, side) =>
  side === 'l'
    ? [b.x, b.y + b.h / 2]
    : side === 'r'
      ? [b.x + b.w, b.y + b.h / 2]
      : side === 't'
        ? [b.x + b.w / 2, b.y]
        : [b.x + b.w / 2, b.y + b.h];
const nearestSide = (b, [x, y]) =>
  SIDES.map(side => ({ side, p: sidePoint(b, side) })).reduce((best, s) =>
    Math.hypot(s.p[0] - x, s.p[1] - y) < Math.hypot(best.p[0] - x, best.p[1] - y) ? s : best
  ).side;
// True when a line leaving by this side would first have to cross its own note.
const isBehind = (side, p, q) =>
  side === 'l' ? q[0] > p[0] : side === 'r' ? q[0] < p[0] : side === 't' ? q[1] > p[1] : q[1] < p[1];
// The sides a line was drawn from and to hold for as long as they make sense. When notes move past each other it
// changes over to the nearest sides, and it goes back when they do.
function joinSides(boxA, boxB, a, b) {
  let best = null;
  for (const sa of SIDES)
    for (const sb of SIDES) {
      const p = sidePoint(boxA, sa),
        q = sidePoint(boxB, sb),
        cost =
          Math.hypot(q[0] - p[0], q[1] - p[1]) +
          (isBehind(sa, p, q) ? 1e7 : 0) +
          (isBehind(sb, q, p) ? 1e7 : 0) +
          (a && a !== sa ? 1e5 : 0) +
          (b && b !== sb ? 1e5 : 0);
      if (!best || cost < best.cost) best = { cost, p, q, a: sa, b: sb };
    }
  return best;
}
// Every line that can be drawn. One to a note in the Trash waits for the note to come back.
const drawnLines = () =>
  ideas().flatMap(x =>
    ideaJoins(x)
      .filter(j => j.to !== x.id && ideaAlive(j.to))
      .map(j => ({ from: x.id, j, ...joinSides(ideaBox(x.id), ideaBox(j.to), j.a, j.b) }))
  );
const isIdeaLine = (line, l) => !!line && line.from === l.from && line.id === l.j.id;
function arrowHead([x, y], [fx, fy]) {
  const long = Math.hypot(x - fx, y - fy) || 1,
    [ux, uy] = [(x - fx) / long, (y - fy) / long],
    [bx, by] = [x - ux * 11, y - uy * 11];
  return `M${x} ${y}L${bx - uy * 4.8} ${by + ux * 4.8}L${bx + uy * 4.8} ${by - ux * 4.8}z`;
}
function drawIdeaLines() {
  const { svg, labels } = ideaBoard,
    state = ideaState(),
    lines = drawnLines(),
    part = (cls, props, color) => {
      const el = svgPart(props.d ? 'path' : 'line', { class: cls + (color ? ' tint' : ''), ...props });
      if (color) el.style.setProperty('--c', color);
      return el;
    };
  ideaBoard.lines = lines;
  svg.replaceChildren(
    ...lines.flatMap(l => {
      const { j, p, q } = l,
        long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
        [ux, uy] = [(q[0] - p[0]) / long, (q[1] - p[1]) / long],
        atEnd = j.arrow === 'end' || j.arrow === 'both',
        atStart = j.arrow === 'start' || j.arrow === 'both',
        ends = (inStart, inEnd) => ({
          x1: p[0] + ux * inStart,
          y1: p[1] + uy * inStart,
          x2: q[0] - ux * inEnd,
          y2: q[1] - uy * inEnd
        }),
        style = ['dashed', 'dotted'].includes(j.style) ? ' ' + j.style : '',
        hit = part('idea-hit', ends(0, 0));
      hit.dataset.line = l.from + ' ' + j.id;
      return [
        isIdeaLine(state.line, l) ? part('idea-glow', ends(0, 0)) : null,
        part('idea-line' + style, ends(atStart ? 8 : 0, atEnd ? 8 : 0), j.color),
        atEnd ? part('idea-arrow', { d: arrowHead(q, p) }, j.color) : null,
        atStart ? part('idea-arrow', { d: arrowHead(p, q) }, j.color) : null,
        hit
      ].filter(Boolean);
    })
  );
  const writing = labels.querySelector('input');
  if (writing)
    return placeIdeaLabel(
      writing,
      lines.find(l => isIdeaLine(state.line, l))
    );
  labels.replaceChildren(
    ...lines
      .filter(l => l.j.label)
      .map(l => {
        const el = h('span', { className: 'idea-label', 'data-line': l.from + ' ' + l.j.id }, l.j.label);
        placeIdeaLabel(el, l);
        return el;
      })
  );
}
function placeIdeaLabel(el, l) {
  if (!l) return;
  const x = (l.p[0] + l.q[0]) / 2,
    y = (l.p[1] + l.q[1]) / 2,
    area = ideas().find(
      i => ideaKind(i) === 'area' && boxInside({ x: x - 30, y: y - 9, w: 60, h: 18 }, ideaBox(i.id))
    );
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  // The label hides the line behind it, so its ground has to match the area it sits in.
  el.classList.toggle('in-area', !!area);
  el.classList.toggle('tint', !!(area && area.color));
  el.style.setProperty('--c', (area && area.color) || '');
}
function editIdeaLabel(line) {
  finishIdea();
  const state = ideaState(),
    join = findJoin(line);
  if (!join) return;
  state.line = line;
  state.sel = [];
  paintIdeas();
  const old = ideaBoard.labels.querySelector('[data-line="' + line.from + ' ' + line.id + '"]');
  if (old) old.remove();
  let done = false;
  const finish = keep => {
      if (done) return;
      done = true;
      const label = input.value.trim();
      input.remove();
      if (keep && findJoin(line) && label !== (join.label || '')) setIdeaJoin(line, { label });
      paintIdeas();
    },
    input = h('input', {
      type: 'text',
      className: 'idea-label',
      value: join.label || '',
      placeholder: 'Label',
      ariaLabel: 'Label on the line',
      maxLength: 60,
      onblur: () => finish(true),
      onkeydown: e => {
        if (e.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return;
        e.preventDefault();
        e.stopPropagation();
        finish(e.key === 'Enter');
        ideaBoard.sheet.focus({ preventScroll: true });
      }
    });
  ideaBoard.labels.append(input);
  placeIdeaLabel(
    input,
    ideaBoard.lines.find(l => isIdeaLine(line, l))
  );
  ideaBoard.finishLabel = () => finish(true);
  input.focus({ preventScroll: true });
  input.select();
}

// --- selecting ---
function selectIdeas(ids, focus) {
  const state = ideaState();
  finishIdea();
  state.line = null;
  state.sel = ids;
  paintIdeaSelection();
  if (focus && ids.length) {
    revealIdea(ids[ids.length - 1]);
    focusIdea();
  }
}
function selectIdeaLine(line) {
  const state = ideaState();
  finishIdea();
  state.sel = [];
  state.line = line;
  state.lineOf = null;
  paintIdeaSelection();
  ideaBoard.sheet.focus({ preventScroll: true });
}
function focusIdea() {
  if (!ideaBoard || !ideaBoard.section.isConnected || ideaState().editing) return;
  const { sel } = ideaState(),
    el = ideaBoard.els.get(sel[sel.length - 1]) || ideaBoard.sheet;
  el.focus({ preventScroll: true });
}
function paintIdeaSelection() {
  const { sel } = ideaState(),
    last = sel[sel.length - 1] || ideaBoard.els.keys().next().value;
  ideaBoard.els.forEach((el, id) => {
    el.classList.toggle('selected', sel.includes(id));
    if (el.getAttribute('role') === 'button') el.setAttribute('aria-pressed', String(sel.includes(id)));
    el.tabIndex = id === last ? 0 : -1;
  });
  drawIdeaLines();
  drawIdeaTools();
}
// The nearest note in the direction of an arrow key, measured between middles.
function ideaBeside(id, [dx, dy]) {
  const middle = i => {
      const b = ideaBox(i);
      return [b.x + b.w / 2, b.y + (ideaKind(records[i]) === 'area' ? IDEA_AREA_TOP / 2 : b.h / 2)];
    },
    [x, y] = middle(id);
  let best = null,
    least = Infinity;
  for (const other of ideaBoard.els.keys()) {
    if (other === id) continue;
    const [ox, oy] = middle(other),
      along = (ox - x) * dx + (oy - y) * dy,
      across = Math.abs((ox - x) * dy) + Math.abs((oy - y) * dx);
    if (along <= 0 || across > along * 2.5) continue;
    if (along + across * 1.5 < least) [best, least] = [other, along + across * 1.5];
  }
  return best;
}
// An area takes along what is wholly inside it.
function withInside(ids) {
  const all = new Set(ids);
  for (const id of ids)
    if (ideaKind(records[id]) === 'area')
      for (const x of ideas()) if (x.id !== id && boxInside(ideaBox(x.id), ideaBox(id))) all.add(x.id);
  return [...all];
}

// --- writing in a note ---
function editIdea(id) {
  const x = records[id],
    state = ideaState();
  if (!x) return;
  if (ideaKind(x) === 'entry') return openIdeaEntry(x);
  if (state.editing && state.editing !== id) finishIdea();
  if (!ideaStep) ideaStep = new Map();
  keepBefore(id);
  state.editing = id;
  state.line = null;
  state.sel = [id];
  if (ideaView().s < 0.6) zoomIdeas(1 / ideaView().s, ...onIdeaSheet(sidePoint(ideaBox(id), 't')));
  paintIdeas();
  revealIdea(id);
  caret(ideaBoard.els.get(id).querySelector('.idea-title'), true);
}
// Ends the writing, whichever way the note is left. A new note with nothing in it goes again.
function finishIdea() {
  const state = ideaState(),
    id = state.editing;
  if (ideaBoard && ideaBoard.finishLabel) {
    const finish = ideaBoard.finishLabel;
    ideaBoard.finishLabel = null;
    finish();
  }
  if (!id) return;
  state.editing = null;
  const x = records[id],
    isNew = !!ideaStep && ideaStep.get(id) === null;
  if (x) {
    const text = (x.text || '').replace(/\s+$/, ''),
      words =
        !x.name.trim() && text && ideaKind(x) === 'note'
          ? ideaWords(text)
          : { ...titled(ideaTitle(x).trim()), text };
    if (words.name !== x.name || words.text !== (x.text || '')) setIdea(id, words);
  }
  if (isNew && (!x || (ideaKind(x) === 'note' && !x.name && !x.text))) {
    // Its line goes with it, and Undo has nothing to take back.
    const undone = closeIdeaStep();
    if (undone) {
      applyIdeaStep(undone, true);
      state.undo = state.undo.filter(s => s !== undone);
    }
  } else closeIdeaStep();
  paintIdeas();
}
// A note's title and text are written in the same kind of box as a comment: plain words that can hold @ links.
function ideaTextBox(x, part, text, hint, save) {
  const key = x.id + ' ' + part;
  // Undo inside the box goes back to where this writing began. The board's own undo has what came before.
  histories.delete('comment ' + key);
  const el = commentBox(key, text, save);
  el.classList.add('idea-' + part);
  el.dataset.ph = hint;
  el.setAttribute('aria-label', hint);
  return el;
}
function ideaTextBoxes(x) {
  const id = x.id,
    kind = ideaKind(x),
    hint = { area: 'Name this area', picture: 'Caption' }[kind] || 'Idea',
    show = (el, text) => (el.innerHTML = commentLines(text)),
    save = () => {
      // Several lines pasted into the title: the first is the title.
      const lines = commentText(title).split('\n');
      if (lines.length > 1) {
        const rest = lines.slice(1).join('\n').trim();
        show(title, lines[0] + (body || !rest ? '' : ' ' + rest.replace(/\n+/g, ' ')));
        if (body && rest) {
          const more = commentText(body);
          show(body, rest + (more ? '\n' + more : ''));
          body.hidden = false;
          caret(body, true);
        } else caret(title, true);
      }
      const text = body ? commentText(body) : '';
      setIdea(id, { ...titled(commentText(title)), ...(body ? { text } : {}) }, false);
      ideaBoard.els.get(id).classList.toggle('one', !!body && !text);
      measureIdea(id);
      drawIdeaLines();
      drawIdeaTools();
    },
    keys = e => {
      if (e.isComposing || e.defaultPrevented) return;
      const el = e.currentTarget,
        at = textEdges(el);
      if (e.key === 'Escape' || (e.key === 'Enter' && modKey(e))) {
        const connect = e.key === 'Enter';
        finishIdea();
        if (connect && ideaAlive(id)) newConnectedIdea(id);
        else focusIdea();
      } else if (
        el === title &&
        (e.key === 'Enter' || (e.key === 'ArrowDown' && at.end && body && commentText(body)))
      ) {
        if (!body) {
          finishIdea();
          focusIdea();
        } else {
          body.hidden = false;
          measureIdea(id);
          drawIdeaLines();
          caret(body, false);
        }
      } else if (
        el === body &&
        at.start &&
        ((e.key === 'Backspace' && !commentText(body)) || e.key === 'ArrowUp')
      )
        caret(title, true);
      else return;
      e.preventDefault();
      e.stopPropagation();
    },
    title = ideaTextBox(x, 'title', ideaTitle(x), hint, save),
    body = kind === 'note' ? ideaTextBox(x, 'text', x.text || '', 'More about this idea', save) : null;
  title.onkeydown = keys;
  if (body) {
    body.hidden = !x.text;
    body.onkeydown = keys;
  }
  return [title, body];
}

// --- drawing ---
function ideaElement(x) {
  const state = ideaState(),
    id = x.id,
    kind = ideaKind(x),
    entry = ideaEntry(x),
    editing = state.editing === id,
    count = ideaBoard.counts.get(id) || 0,
    kindName = entry ? LABEL[entry.type] : { area: 'Area', picture: 'Picture', note: 'Note' }[kind],
    words = editing
      ? ideaTextBoxes(x)
      : [
          entry
            ? h('div', { className: 'idea-title' }, entry.name)
            : x.name
              ? h('div', { className: 'idea-title', innerHTML: commentHtml(ideaTitle(x)) })
              : null,
          kind === 'note' && x.text
            ? h('div', { className: 'idea-text', innerHTML: commentHtml(x.text) })
            : null
        ],
    el = h(
      'div',
      {
        className:
          'idea ' + kind + (kind === 'note' && !(x.name && x.text) ? ' one' : '') + (x.color ? ' tint' : ''),
        'data-idea': id,
        role: editing ? 'group' : 'button',
        'aria-label': [
          ideaName(x),
          kindName.toLowerCase(),
          entry && entry.trashed ? 'in the Trash' : '',
          count ? countOf(count, 'line') : ''
        ]
          .filter(Boolean)
          .join(', '),
        tabIndex: -1
      },
      entry
        ? h(
            'span',
            { className: 'idea-kind' },
            railIcon(RAIL_ICONS[IDEA_ICONS[entry.type]] || ''),
            kindName + (entry.trashed ? ', in the Trash' : '')
          )
        : null,
      kind === 'picture'
        ? assetUrl(x.asset)
          ? h('img', { src: assetUrl(x.asset), alt: x.name || '', draggable: false })
          : h('div', { className: 'idea-missing' }, 'Picture not found')
        : null,
      kind === 'area'
        ? [
            h('div', { className: 'idea-area-title' }, words),
            ['l', 'r', 'b'].map(s => h('span', { className: 'idea-edge ' + s }))
          ]
        : words
    );
  if (entry && entry.trashed) el.classList.add('gone');
  if (entry && VIEWS[entry.type]) el.style.setProperty('--type', mapColor(entry));
  if (x.color) el.style.setProperty('--c', x.color);
  return el;
}
function placeIdea(id) {
  const el = ideaBoard.els.get(id),
    x = records[id],
    kind = ideaKind(x),
    b = ideaBox(id),
    live = ideaLive.get(id) || {},
    high = live.h || +x.h || 0,
    img = el.querySelector('img');
  el.style.left = b.x + 'px';
  el.style.top = b.y + 'px';
  el.style.width = b.w + 'px';
  if (kind === 'area') el.style.height = b.h + 'px';
  else if (img) img.style.height = (high || b.w * 0.67) + 'px';
  else el.style.minHeight = high && kind === 'note' ? high + 'px' : '';
}
const measureIdea = id => {
  const el = ideaBoard.els.get(id);
  if (el && el.offsetHeight) ideaBoard.high.set(id, el.offsetHeight);
};
function paintIdeas() {
  if (!ideaBoard || !ideaBoard.section.isConnected || ideaBoard.id !== openIdeaBoard) return;
  const state = ideaState(),
    list = ideas(),
    { world, svg, labels, sheet, hint } = ideaBoard,
    focused = sheet.contains(document.activeElement) && document.activeElement !== sheet;
  state.sel = state.sel.filter(ideaAlive);
  if (!findJoin(state.line)) state.line = null;
  placeLooseIdeas(list);
  ideaBoard.counts = new Map();
  for (const x of list)
    for (const j of ideaJoins(x))
      if (ideaAlive(j.to))
        for (const id of [x.id, j.to]) ideaBoard.counts.set(id, (ideaBoard.counts.get(id) || 0) + 1);
  ideaBoard.els = new Map(list.map(x => [x.id, ideaElement(x)]));
  const isArea = x => ideaKind(x) === 'area',
    size = x => ideaBox(x.id).w * ideaBox(x.id).h,
    els = l => l.map(x => ideaBoard.els.get(x.id));
  // Areas lie under everything, the largest at the bottom, and lines pass under the notes.
  world.replaceChildren(
    ...els(list.filter(isArea).sort((a, b) => size(b) - size(a))),
    svg,
    labels,
    ...els(list.filter(x => !isArea(x)))
  );
  ideaBoard.high.clear();
  list.forEach(x => placeIdea(x.id));
  list.forEach(x => measureIdea(x.id));
  if (hint) hint.hidden = !!list.length;
  ideaBoard.fit.disabled = !list.length;
  paintIdeaSelection();
  drawIdeaKey();
  ideaBoard.entries();
  if (focused) focusIdea();
}

// --- the view: zoom and place ---
function moveIdeaView(at) {
  const state = ideaState();
  state.at = { s: at.s, x: Math.round(at.x), y: Math.round(at.y) };
  ideaBoard.world.style.transform = `translate(${state.at.x}px,${state.at.y}px) scale(${at.s})`;
  // A line stays easy to click when it is small on screen.
  ideaBoard.world.style.setProperty('--hit', 16 / at.s + 'px');
  drawIdeaTools();
}
function fittedIdeas() {
  const list = ideas(),
    [w, high] = ideaSheetSize();
  if (!list.length) return { s: 1, x: 0, y: 0 };
  const b = ideaBounds(list.map(x => x.id)),
    s = Math.min(1, (w - 80) / b.w, (high - 110) / b.h);
  return { s, x: w / 2 - (b.x + b.w / 2) * s, y: (high - 20) / 2 - (b.y + b.h / 2) * s };
}
function zoomIdeas(factor, px, py) {
  const at = ideaView(),
    [w, high] = ideaSheetSize(),
    s = Math.max(Math.min(IDEA_ZOOM[0], fittedIdeas().s), Math.min(IDEA_ZOOM[1], at.s * factor));
  if (px == null) [px, py] = [w / 2, high / 2];
  moveIdeaView({ s, x: px - ((px - at.x) / at.s) * s, y: py - ((py - at.y) / at.s) * s });
}
// The board has no edge, but some of what is on it always stays in view.
function panIdeas(dx, dy, from = ideaView()) {
  const list = ideas();
  if (!list.length) return;
  const b = ideaBounds(list.map(x => x.id)),
    [w, high] = ideaSheetSize(),
    { s } = from,
    keep = 60,
    within = (now, by, start, long, room) => {
      const low = keep - (start + long) * s,
        top = room - keep - start * s;
      return Math.max(Math.min(low, now), Math.min(Math.max(top, now), now + by));
    };
  moveIdeaView({ s, x: within(from.x, dx, b.x, b.w, w), y: within(from.y, dy, b.y, b.h, high) });
}
// Several notes that don't fit in view together make the board zoom out.
function revealIdeas(ids) {
  const b = ideaBounds(ids),
    at = ideaView(),
    [w, high] = ideaSheetSize(),
    s = Math.max(IDEA_ZOOM[0], Math.min(at.s, (w - 140) / b.w, (high - 120) / b.h));
  if (s < at.s) moveIdeaView({ s, x: w / 2 - (b.x + b.w / 2) * s, y: high / 2 - (b.y + b.h / 2) * s });
  else ids.forEach(revealIdea);
}
function revealIdea(id) {
  if (!ideaBoard || !ideaBoard.section.isConnected || !ideaBoard.els.has(id)) return;
  const b = ideaBox(id),
    at = ideaView(),
    [w, high] = ideaSheetSize(),
    [x, y] = onIdeaSheet([b.x, b.y]),
    inside = (from, long, room) => {
      const [start, end] = [70, room - 60];
      return from < start || long > end - start ? start - from : from + long > end ? end - from - long : 0;
    },
    dx = x >= 0 && x + b.w * at.s <= w ? 0 : inside(x, b.w * at.s, w),
    dy = y >= 50 && y + b.h * at.s <= high ? 0 : inside(y, b.h * at.s, high);
  if (dx || dy) moveIdeaView({ s: at.s, x: at.x + dx, y: at.y + dy });
}

// --- the tools over a selected note or line ---
const ideaColorName = c => ((projectSettings().ideaColors || {})[c] || '').trim();
const ideaColorLabel = c => ideaColorName(c) || IDEA_COLOR_WORDS[PLOT_COLORS.indexOf(c)];
function ideaSwatches(current, choose) {
  return [null, ...PLOT_COLORS].map(c => {
    const on = c === (current || null),
      b = h('button', {
        className: 'idea-swatch' + (on ? ' on' : '') + (c ? '' : ' none'),
        title: c ? ideaColorName(c) : 'No color',
        'aria-label': c ? ideaColorLabel(c) : 'No color',
        'aria-pressed': String(on),
        onclick: () => {
          finishIdea();
          choose(c);
        }
      });
    if (c) b.style.setProperty('--c', c);
    return b;
  });
}
const wideIcon = paths => {
  const icon = railIcon(paths);
  icon.setAttribute('viewBox', '0 0 34 20');
  icon.classList.add('wide');
  return icon;
};
function ideaTool(content, label, fn, on) {
  // Words get a frame, so that they read as a button among the icons.
  const words = typeof content === 'string' || Array.isArray(content),
    b = h('button', { className: words ? 'idea-word' : '', 'aria-label': label, title: label, onclick: fn }, content);
  if (on != null) {
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('on', on);
  }
  return b;
}
const menuUnder = (e, items) => {
  const box = e.currentTarget.getBoundingClientRect();
  openContextMenu(items, box.left, box.bottom + 6);
};
const ideaTurnItems = id =>
  IDEA_TURNS.map(type => [
    h('span', { className: 'idea-turn' }, railIcon(RAIL_ICONS[IDEA_ICONS[type]]), LABEL[type]),
    () => (type === 'scene' ? turnIdeaIntoScene(id) : turnIdeaInto(id, type))
  ]);
const ideaRule = () => h('span', { className: 'idea-rule' });
function noteTools(ids) {
  const x = records[ids[0]],
    one = ids.length === 1,
    kind = ideaKind(x),
    pictures = ids.every(id => ideaKind(records[id]) === 'picture'),
    shared = ids.every(id => records[id].color === x.color) ? x.color : undefined,
    turn = ideaTool(
      ['Turn into', h('span', { className: 'chev', 'aria-hidden': 'true' }, '\u25be')],
      'Turn into',
      e => {
        const at = e;
        finishIdea();
        if (ideaAlive(x.id)) menuUnder(at, ideaTurnItems(x.id));
      }
    );
  turn.setAttribute('aria-haspopup', 'menu');
  return [
    pictures ? null : [ideaSwatches(shared, c => colorIdeas(ids.filter(ideaAlive), c)), ideaRule()],
    one && kind === 'note' ? [turn, ideaRule()] : null,
    one && kind === 'entry' ? [ideaTool('Open', 'Open', () => openIdeaEntry(x)), ideaRule()] : null,
    one && kind === 'picture' ? [ideaTool('Caption', 'Caption', () => editIdea(x.id)), ideaRule()] : null,
    ideaTool(
      railIcon(RAIL_ICONS.Trash),
      one && kind === 'entry' ? 'Take off the board' : one ? 'Delete' : 'Delete ' + ids.length + ' items',
      () => removeIdeas(ids)
    )
  ];
}
function lineTools(line) {
  const j = findJoin(line),
    set = fields => {
      finishIdea();
      setIdeaJoin(line, fields);
      paintIdeas();
    },
    arrow = IDEA_ARROWS.find(([k]) => k === (j.arrow || '')) || IDEA_ARROWS[0],
    arrows = ideaTool(
      [
        wideIcon('<path d="M3 10h28"/>' + arrow[2]),
        h('span', { className: 'chev', 'aria-hidden': 'true' }, '\u25be')
      ],
      'Arrows',
      e =>
        menuUnder(
          e,
          IDEA_ARROWS.map(([k, name]) => [name, () => set({ arrow: k }), k === arrow[0] ? '\u2713' : ''])
        )
    );
  arrows.setAttribute('aria-haspopup', 'menu');
  return [
    IDEA_LINES.map(([style, name, paths]) =>
      ideaTool(
        wideIcon(paths),
        name,
        () => set({ style: style === 'solid' ? '' : style }),
        (j.style || 'solid') === style
      )
    ),
    ideaRule(),
    arrows,
    ideaTool('Label', 'Label', () => editIdeaLabel(line)),
    ideaRule(),
    ideaSwatches(j.color, color => set({ color })),
    ideaRule(),
    ideaTool(railIcon(RAIL_ICONS.Trash), 'Delete the line', () => removeIdeaLine(line))
  ];
}
const boxOnSheet = b => {
  const [x, y] = onIdeaSheet([b.x, b.y]),
    { s } = ideaView();
  return { x, y, w: b.w * s, h: b.h * s };
};
// The bar goes over what is selected, inside the sheet, and where it covers the least of it.
function placeIdeaBar(bar, middle, tries, avoid) {
  const [w, high] = ideaSheetSize(),
    bw = bar.offsetWidth || 260,
    bh = bar.offsetHeight || 40,
    x = Math.max(10, Math.min(w - bw - 10, middle - bw / 2)),
    covers = y =>
      avoid.reduce((sum, b) => {
        const wide = Math.min(x + bw, b.x + b.w) - Math.max(x, b.x),
          tall = Math.min(y + bh, b.y + b.h) - Math.max(y, b.y);
        return sum + (wide > 0 && tall > 0 ? wide * tall : 0);
      }, 0),
    best = tries(bh)
      .map((y, i) => {
        const inside = Math.max(10, Math.min(high - bh - 10, y));
        return { y: inside, cost: covers(inside) + Math.abs(inside - y) * 10 + i };
      })
      .reduce((a, b) => (b.cost < a.cost ? b : a));
  bar.style.left = Math.round(x) + 'px';
  bar.style.top = Math.round(best.y) + 'px';
}
function ideaHandle(cls, [x, y], data, label) {
  const el = h('span', { className: cls, ...data, title: label });
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  return el;
}
function drawIdeaTools() {
  const { over } = ideaBoard,
    state = ideaState(),
    { sel, line, editing } = state,
    bar = over.querySelector('.idea-bar'),
    // The bar stays put while its note is being written in, so its buttons can be reached.
    key = JSON.stringify([
      sel,
      line,
      sel.map(id => records[id] && [records[id].color, records[id].ref]),
      findJoin(line)
    ]);
  if (ideaDragStop) return;
  const keep = bar && bar.dataset.key === key ? bar : null,
    join = findJoin(line);
  if (!sel.length && !join) return over.replaceChildren();
  const next =
    keep ||
    h(
      'div',
      { className: 'idea-bar', role: 'toolbar', 'aria-label': join ? 'Line' : 'Note' },
      join ? lineTools(line) : noteTools(sel)
    );
  next.dataset.key = key;
  if (join) {
    const l = ideaBoard.lines.find(x => isIdeaLine(line, x));
    if (!l) return over.replaceChildren();
    const [p, q] = [onIdeaSheet(l.p), onIdeaSheet(l.q)],
      mid = (p[1] + q[1]) / 2,
      ends = [line.from, l.j.to].map(id => boxOnSheet(ideaBox(id)));
    swapIdeaTools(
      next,
      ideaHandle('idea-dot full', p, { 'data-end': 'a' }, 'Drag to another note'),
      ideaHandle('idea-dot full', q, { 'data-end': 'b' }, 'Drag to another note')
    );
    return placeIdeaBar(
      next,
      (p[0] + q[0]) / 2,
      bh => [
        mid - bh - 22,
        mid + 22,
        Math.min(...ends.map(b => b.y)) - bh - 14,
        Math.max(...ends.map(b => b.y + b.h)) + 14
      ],
      ends
    );
  }
  const b = boxOnSheet(ideaBounds(sel)),
    one = sel.length === 1 && !editing,
    used = new Set(ideaBoard.lines.flatMap(l => [l.from === sel[0] && l.a, l.j.to === sel[0] && l.b])),
    kind = ideaKind(records[sel[0]]);
  swapIdeaTools(
    next,
    ...(one
      ? [
          ...SIDES.map(side =>
            ideaHandle(
              'idea-dot' + (used.has(side) ? ' full' : ''),
              sidePoint(b, side),
              { 'data-side': side },
              'Drag to connect'
            )
          ),
          ideaHandle('idea-size', [b.x + b.w - 5, b.y + b.h - 5], { 'data-size': '1' }, 'Drag to resize')
        ]
      : [])
  );
  placeIdeaBar(next, b.x + b.w / 2, bh => [b.y - bh - 15, b.y + b.h + 15], kind === 'area' ? [] : [b]);
}
// The bar isn't taken off the page when only the dots change, since a button in it may have the focus.
function swapIdeaTools(bar, ...rest) {
  const { over } = ideaBoard;
  [...over.children].forEach(x => x !== bar && x.remove());
  if (!bar.isConnected) over.append(bar);
  bar.before(...rest);
}

// --- colors ---
// The names are the writer's own, kept with the project. Only named colors are listed at the foot of the board.
function nameIdeaColor(color, name) {
  const names = { ...projectSettings().ideaColors };
  if (name.trim()) names[color] = name;
  else delete names[color];
  if (Object.keys(names).length) projectSettings().ideaColors = names;
  else delete projectSettings().ideaColors;
  saveRecord('project');
  drawIdeaKey();
}
function ideaColorsMenu() {
  return toolbarMenu(
    'idea-colors',
    'Colors',
    PLOT_COLORS.map((c, i) => {
      const dot = h('i', { className: 'idea-swatch', 'aria-hidden': 'true' });
      dot.style.setProperty('--c', c);
      return h(
        'label',
        { className: 'idea-color-row' },
        dot,
        h('input', {
          type: 'text',
          value: ideaColorName(c),
          placeholder: 'Name this color',
          'aria-label': 'Name for ' + IDEA_COLOR_WORDS[i].toLowerCase(),
          'data-nomention': '',
          maxLength: 40,
          oninput: e => nameIdeaColor(c, e.target.value)
        })
      );
    })
  );
}
function drawIdeaKey() {
  if (!ideaBoard) return;
  const named = PLOT_COLORS.filter(ideaColorName);
  ideaBoard.key.hidden = !named.length;
  ideaBoard.key.replaceChildren(
    ...named.map(c => {
      const dot = h('i');
      dot.style.setProperty('--c', c);
      return h('span', {}, dot, ideaColorName(c));
    })
  );
}

// --- mouse ---
// Follows the pointer until it is let go. The listeners are on the window, so a redraw on the way doesn't lose it.
function followPointer(e, { start, move, end }) {
  const from = [e.clientX, e.clientY];
  let moved = false;
  const onMove = ev => {
      if (ev.pointerId !== e.pointerId) return;
      if (!moved && Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) < 4) return;
      if (!moved) {
        moved = true;
        ideaDragStop = () => stop(ev, false);
        if (ideaBoard.sheet.setPointerCapture) ideaBoard.sheet.setPointerCapture(e.pointerId);
        ideaBoard.over.replaceChildren();
        if (start) start();
      }
      move(ev, ev.clientX - from[0], ev.clientY - from[1]);
    },
    stop = (ev, kept) => {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onEnd);
      removeEventListener('pointercancel', onEnd);
      ideaDragStop = null;
      end(ev, moved && kept, moved);
    },
    onEnd = ev => ev.pointerId === e.pointerId && stop(ev, ev.type === 'pointerup');
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onEnd);
  addEventListener('pointercancel', onEnd);
}
function dragIdeas(e, ids, clicked) {
  const all = withInside(ids),
    from = new Map(all.map(id => [id, ideaBox(id)])),
    { s } = ideaView();
  followPointer(e, {
    start: () => ideaBoard.sheet.classList.add('moving'),
    move: (ev, dx, dy) => {
      for (const id of all) {
        const b = from.get(id);
        ideaLive.set(id, { x: b.x + dx / s, y: b.y + dy / s });
        if (ideaBoard.els.has(id)) placeIdea(id);
      }
      drawIdeaLines();
    },
    end: (ev, kept, moved) => {
      ideaBoard.sheet.classList.remove('moving');
      const places = new Map(ideaLive);
      ideaLive.clear();
      if (!moved) return clicked && clicked();
      if (kept) {
        const now = Date.now();
        changeIdeas(() =>
          all
            .filter(ideaAlive)
            .sort((a, b) => records[a].order - records[b].order)
            .forEach((id, i) => {
              const p = places.get(id);
              // What was moved last lies on top.
              setIdea(id, { x: Math.round(p.x), y: Math.round(p.y), order: now + i });
            })
        );
      }
      paintIdeas();
      focusIdea();
    }
  });
}
function resizeIdea(e, id) {
  const from = ideaBox(id),
    x = records[id],
    kind = ideaKind(x),
    { s } = ideaView(),
    least = IDEA_LEAST[kind] || IDEA_LEAST.other,
    ratio = kind === 'picture' ? (+x.h || from.w * 0.67) / from.w : 0;
  followPointer(e, {
    move: (ev, dx, dy) => {
      const w = Math.max(least[0], from.w + dx / s),
        high = ratio ? w * ratio : Math.max(least[1], from.h + dy / s);
      ideaLive.set(id, { w, ...(kind === 'entry' ? {} : { h: high }) });
      placeIdea(id);
      measureIdea(id);
      drawIdeaLines();
    },
    end: (ev, kept, moved) => {
      const size = ideaLive.get(id);
      ideaLive.clear();
      if (moved && kept) {
        const fields = { w: Math.round(size.w) };
        if (size.h) fields.h = Math.round(size.h);
        if (kind === 'note') {
          // No taller than its words need: then its height follows them again.
          const el = ideaBoard.els.get(id);
          el.style.minHeight = '';
          if (size.h <= el.offsetHeight + 4) fields.h = undefined;
        }
        changeIdeas(() => setIdea(id, fields));
      }
      paintIdeas();
      focusIdea();
    }
  });
}
// The note at a point, for the end of a line. An area counts along its title and edges only.
function ideaAt([x, y], not) {
  const all = ideas()
      .filter(i => i.id !== not)
      .reverse(),
    inside = (i, by = 0) => {
      const b = ideaBox(i.id);
      return x >= b.x - by && x <= b.x + b.w + by && y >= b.y - by && y <= b.y + b.h + by;
    },
    hit =
      all.find(i => ideaKind(i) !== 'area' && inside(i, 8)) ||
      all.find(i => {
        if (ideaKind(i) !== 'area' || !inside(i, 8)) return false;
        const b = ideaBox(i.id);
        return y < b.y + IDEA_AREA_TOP || x < b.x + 8 || x > b.x + b.w - 8 || y > b.y + b.h - 8;
      });
  return hit ? hit.id : null;
}
// Draws a line from a note to the pointer. It snaps to a note's nearest side.
function dragIdeaLine(e, fixed, side, drop) {
  const ghost = svgPart('line', { class: 'idea-line drawing' });
  let target = null,
    end = null;
  followPointer(e, {
    move: ev => {
      const point = ideaPoint(ev),
        box = ideaBox(fixed);
      target = ideaAt(point, fixed);
      const other = target && ideaBox(target);
      end = other ? nearestSide(other, point) : null;
      const p = sidePoint(box, side || nearestSide(box, point)),
        q = other ? sidePoint(other, end) : point;
      for (const [k, v] of Object.entries({ x1: p[0], y1: p[1], x2: q[0], y2: q[1] }))
        ghost.setAttribute(k, v);
      if (!ghost.isConnected) ideaBoard.svg.append(ghost);
      ideaBoard.els.forEach((el, id) => el.classList.toggle('target', id === target));
    },
    end: (ev, kept) => {
      ghost.remove();
      ideaBoard.els.forEach(el => el.classList.remove('target'));
      if (kept) drop(target, end, ideaPoint(ev));
      else paintIdeas();
    }
  });
}
function lineFromDot(e, id, side) {
  dragIdeaLine(e, id, side, (target, end, point) => {
    if (target) {
      const line = addIdeaJoin(id, { to: target, a: side, b: end });
      paintIdeas();
      return selectIdeaLine(line);
    }
    const b = ideaBox(id),
      near = 20 / ideaView().s;
    // Let go over the note it came from: nothing was meant.
    if (boxesMeet({ x: point[0], y: point[1], w: 1, h: 1 }, b, near)) return paintIdeas();
    newConnectedIdea(id, side, point);
  });
}
// One end of a line, moved to another note or another side. Dropped on nothing, it goes back.
function moveLineEnd(e, line, which) {
  const j = findJoin(line),
    fixed = which === 'a' ? j.to : line.from;
  dragIdeaLine(e, fixed, which === 'a' ? j.b : j.a, (target, side) => {
    if (target && target !== fixed) {
      if (which === 'b') setIdeaJoin(line, { to: target, b: side });
      else if (target === line.from) setIdeaJoin(line, { a: side });
      else {
        // Lines are kept on the note they start from.
        const moved = { ...j, a: side };
        changeIdeas(() => {
          setIdea(line.from, { joins: ideaJoins(records[line.from]).filter(x => x.id !== j.id) });
          setIdea(target, { joins: [...ideaJoins(records[target]), moved] });
        });
        line = { from: target, id: j.id };
      }
      ideaState().line = line;
    }
    paintIdeas();
    ideaBoard.sheet.focus({ preventScroll: true });
  });
}
function boxSelectIdeas(e) {
  const from = ideaPoint(e),
    before = e.shiftKey || modKey(e) ? ideaState().sel : [],
    frame = h('div', { className: 'idea-frame' });
  followPointer(e, {
    move: ev => {
      const to = ideaPoint(ev),
        box = {
          x: Math.min(from[0], to[0]),
          y: Math.min(from[1], to[1]),
          w: Math.abs(to[0] - from[0]),
          h: Math.abs(to[1] - from[1])
        },
        shown = boxOnSheet(box);
      Object.assign(frame.style, {
        left: shown.x + 'px',
        top: shown.y + 'px',
        width: shown.w + 'px',
        height: shown.h + 'px'
      });
      if (!frame.isConnected) ideaBoard.over.append(frame);
      const inside = ideas()
        .filter(x => (ideaKind(x) === 'area' ? boxInside(ideaBox(x.id), box) : boxesMeet(ideaBox(x.id), box)))
        .map(x => x.id);
      ideaState().sel = [...new Set([...before, ...inside])];
      ideaBoard.els.forEach((el, id) => el.classList.toggle('selected', ideaState().sel.includes(id)));
    },
    end: (ev, kept, moved) => {
      frame.remove();
      if (!moved || !kept) ideaState().sel = before;
      ideaState().line = null;
      paintIdeaSelection();
      focusIdea();
    }
  });
}
function dragIdeaView(e) {
  const from = { ...ideaView() },
    { sheet } = ideaBoard;
  sheet.classList.add('panning');
  followPointer(e, {
    move: (ev, dx, dy) => panIdeas(dx, dy, from),
    end: () => {
      sheet.classList.remove('panning');
      drawIdeaTools();
    }
  });
}
const lineOf = el => {
  const at = el.closest('[data-line]');
  if (!at) return null;
  const [from, id] = at.dataset.line.split(' ');
  return { from, id };
};
const IDEA_WRITING = 'input,[contenteditable="true"]';
let ideaLinkWait = 0;
function pressOnIdeas(e) {
  const el = e.target;
  clearTimeout(ideaLinkWait);
  if (el.closest('.idea-bar,.map-zoom,' + IDEA_WRITING)) return;
  if (e.button === 1 || (e.button === 0 && ideaSpaceHeld)) {
    e.preventDefault();
    return dragIdeaView(e);
  }
  // Ctrl and a click is a right-click on a Mac.
  if (e.button !== 0 || (isMac() && e.ctrlKey)) return;
  const state = ideaState(),
    note = el.closest('[data-idea]'),
    { side, size, end } = el.dataset,
    line = lineOf(el),
    more = e.shiftKey || modKey(e),
    only = state.sel[0],
    chosen = state.line;
  finishIdea();
  if (side) return lineFromDot(e, only, side);
  if (size) return resizeIdea(e, only);
  if (end) return moveLineEnd(e, chosen, end);
  if (line) return selectIdeaLine(line);
  if (!note) {
    if (!more) selectIdeas([]);
    return boxSelectIdeas(e);
  }
  const id = note.dataset.idea;
  if (!ideaAlive(id)) return;
  if (more) return selectIdeas(state.sel.includes(id) ? state.sel.filter(x => x !== id) : [...state.sel, id]);
  const among = state.sel.length > 1 && state.sel.includes(id),
    link = only === id && !among && el.closest('.wl');
  if (!among) selectIdeas([id]);
  dragIdeas(e, state.sel, () => {
    if (among) selectIdeas([id]);
    // A click on a name opens it once its note is selected. A second click means writing in the note instead.
    else if (link) ideaLinkWait = setTimeout(() => state.editing || openLink(link.dataset.link), 350);
  });
}
function ideaMenu(e) {
  if (e.target.closest(IDEA_WRITING)) return;
  e.preventDefault();
  if (e.target.closest('.idea-bar,.map-zoom')) return;
  const state = ideaState(),
    note = e.target.closest('[data-idea]'),
    line = lineOf(e.target),
    byKey = !e.clientX && !e.clientY,
    box = (note || ideaBoard.sheet).getBoundingClientRect(),
    [mx, my] = byKey ? [box.left + 24, box.top + 24] : [e.clientX, e.clientY],
    point = ideaPoint({ clientX: mx, clientY: my });
  finishIdea();
  if (line) selectIdeaLine(line);
  else if (note && !state.sel.includes(note.dataset.idea)) selectIdeas([note.dataset.idea], true);
  else if (!note) selectIdeas([]);
  openContextMenu(
    line ? ideaLineMenu(line) : note ? ideaNoteMenu(state.sel, mx, my) : ideaEmptyMenu(point),
    mx,
    my
  );
}
const ideaLineMenu = line => [
  [findJoin(line).label ? 'Edit label' : 'Add a label', () => editIdeaLabel(line), 'Enter'],
  '-',
  ['Delete the line', () => removeIdeaLine(line), 'Del', true]
];
// The entries a note links to, for its menu.
const ideaLinks = x => {
  const names = linksIn({ want: ideaTitle(x), text: x.text }).map(n => n.toLowerCase());
  return entries()
    .filter(e => names.includes(e.name.toLowerCase()))
    .slice(0, 6);
};
function ideaNoteMenu(ids, mx, my) {
  const x = records[ids[0]],
    kind = ideaKind(x),
    inArea = ['Put in a titled area', () => newIdeaArea(ids)];
  if (ids.length > 1)
    return [
      inArea,
      ideaMoveItem(ids, mx, my),
      '-',
      ['Delete ' + ids.length + ' items', () => removeIdeas(ids), 'Del', true]
    ];
  const connect = ['New connected note', () => newConnectedIdea(x.id), keyText('Ctrl+Enter')];
  if (kind === 'entry')
    return [
      ['Open', () => openIdeaEntry(x), 'Enter'],
      ideaEntry(x) && !ideaEntry(x).trashed ? ['Open in new window', () => openInNewWindow(ideaEntry(x))] : null,
      connect,
      inArea,
      ideaMoveItem(ids, mx, my),
      '-',
      ['Take off the board', () => removeIdeas(ids), 'Del', true]
    ].filter(Boolean);
  const source = kind === 'note' && x.src && records[x.src];
  return [
    [{ area: 'Rename', picture: 'Edit caption' }[kind] || 'Edit', () => editIdea(x.id), 'Enter'],
    kind === 'note' ? ['Turn into\u2026', () => openContextMenu(ideaTurnItems(x.id), mx, my)] : null,
    connect,
    source && !source.trashed ? ['Go to its scene', () => goToRecord(source)] : null,
    ...ideaLinks(x).map(entry => ['Open \u201c' + entry.name + '\u201d', () => openInNewWindow(entry)]),
    kind === 'area' ? null : inArea,
    ideaMoveItem(ids, mx, my),
    '-',
    ['Version history\u2026', () => openHistoryFor(x)],
    '-',
    [kind === 'area' ? 'Delete area, keep its notes' : 'Delete', () => removeIdeas(ids), 'Del', true]
  ].filter(Boolean);
}
const ideaEmptyMenu = point => [
  ['New note', () => newIdeaNote(point)],
  ['Existing entry\u2026', () => addEntryToBoard(point)],
  ['Titled area', () => newIdeaArea()],
  ['Picture\u2026', () => pickFile(f => addIdeaPicture(f, point))],
  '-',
  [
    'Select all',
    () =>
      selectIdeas(
        ideas().map(x => x.id),
        true
      ),
    keyText('Ctrl+A')
  ]
];

// --- keyboard ---
// Works from the sheet and the notes on it. After a menu closes, nothing has the focus, and that counts too.
function ideaKeys(e) {
  if (view !== IDEA_VIEW || !ideaBoard || !ideaBoard.section.isConnected) return;
  if (e.defaultPrevented || typing() || windowOpen() || contextMenu || openMenu || e.altKey) return;
  const at = document.activeElement;
  if (at !== document.body && !(ideaBoard.sheet.contains(at) && !at.closest('button'))) return;
  const state = ideaState(),
    { sel, line } = state,
    id = sel[sel.length - 1],
    mod = modKey(e),
    key = e.key,
    way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
  if (key === 'Escape') {
    if (ideaDragStop) ideaDragStop();
    else if (sel.length || line) selectIdeas([]);
    else return;
  } else if (way && mod && id) {
    changeIdeas(
      () =>
        withInside(sel).forEach(i => {
          const b = ideaBox(i);
          setIdea(i, { x: Math.round(b.x + way[0] * 10), y: Math.round(b.y + way[1] * 10) });
        }),
      'nudge ' + sel.join()
    );
    withInside(sel).forEach(placeIdea);
    paintIdeaSelection();
    revealIdea(id);
  } else if (way && !mod) {
    if (e.shiftKey) return;
    const next = id ? ideaBeside(id, way) : (line && line.from) || ideaBoard.els.keys().next().value;
    if (next) selectIdeas([next], true);
  } else if (key === 'Enter' && mod && sel.length === 1) newConnectedIdea(id);
  else if (key === 'Enter' && !mod && sel.length === 1) editIdea(id);
  else if (key === 'Enter' && !mod && line) editIdeaLabel(line);
  else if ((key === 'Delete' || key === 'Backspace') && (sel.length || line))
    line ? removeIdeaLine(line) : removeIdeas(sel);
  else if (mod && !e.shiftKey && key.toLowerCase() === 'a') selectIdeas(ideas().map(x => x.id));
  else if (mod) return;
  else if (key === ' ') {
    ideaSpaceHeld = true;
    ideaBoard.sheet.classList.add('grab');
  } else if (key.toLowerCase() === 'l' && (sel.length === 1 || line)) nextIdeaLine();
  else if (key === '+' || key === '=') zoomIdeas(1.25);
  else if (key === '-') zoomIdeas(0.8);
  else if (key === '0') moveIdeaView(fittedIdeas());
  else return;
  e.preventDefault();
}
// L goes through the lines of the selected note, one press at a time.
function nextIdeaLine() {
  const state = ideaState(),
    note = state.line ? state.lineOf || state.line.from : state.sel[0],
    lines = ideaBoard.lines.filter(l => l.from === note || l.j.to === note),
    i = lines.findIndex(l => isIdeaLine(state.line, l)),
    next = lines[(i + 1) % lines.length];
  if (!next) return;
  selectIdeaLine({ from: next.from, id: next.j.id });
  state.lineOf = note;
}
document.addEventListener('keydown', ideaKeys);
const letGoOfIdeas = () => {
  ideaSpaceHeld = false;
  if (ideaBoard) ideaBoard.sheet.classList.remove('grab');
};
document.addEventListener('keyup', e => e.key === ' ' && letGoOfIdeas());
addEventListener('blur', letGoOfIdeas);
// Pasting on the board, outside any text: a picture goes on it, and words make a note.
document.addEventListener('paste', e => {
  if (view !== IDEA_VIEW || !ideaBoard || !ideaBoard.section.isConnected) return;
  if (typing() || windowOpen() || !e.clipboardData) return;
  const file = [...(e.clipboardData.files || [])].find(f => /^image\//.test(f.type)),
    text = e.clipboardData.getData('text/plain').trim();
  e.preventDefault();
  // Linux web views keep a copied picture to themselves.
  if (!file && !text) return toast('Nothing here to paste. For a picture, use Add > Picture.');
  if (file && !text) return addIdeaPicture(file);
  const id = newIdeaFrom(text);
  paintIdeas();
  selectIdeas([id], true);
});
document.addEventListener('keydown', e => {
  if (!appKey(e, 'p') || !ready) return;
  e.preventDefault();
  sendToIdeas();
});

// --- the screen ---
// The board's name heads its page and is changed there, or in the list as any entry's is.
const ideaBoardName = board =>
  h(
    'h1',
    { className: 'view-title idea-board-name' },
    titleField({
      className: 'title',
      rid: board.id,
      value: board.name,
      ariaLabel: 'Name of this board',
      oninput: e => rename(board.id, e.target.value),
      onblur: e => {
        if (board.name.trim() || !records[board.id]) return;
        rename(board.id, (e.target.value = 'Untitled board'));
      }
    })
  );
function ideaToolbar(board) {
  const choice = (label, fn) =>
      h(
        'button',
        {
          className: 'menu-choice',
          onclick: () => {
            uiState.openToolbarMenu = null;
            closePops();
            fn();
          }
        },
        label
      ),
    add = toolbarMenu('idea-add', 'Add', [
      choice('Existing entry\u2026', () => addEntryToBoard()),
      choice('Titled area', () => newIdeaArea()),
      choice('Picture\u2026', () => pickFile(f => addIdeaPicture(f)))
    ]);
  add.classList.add('idea-add');
  return h(
    'div',
    { className: 'view-toolbar page-strip', role: 'toolbar', 'aria-label': IDEA_VIEW },
    ideaBoardName(board),
    h(
      'div',
      { className: 'idea-tools' },
      ideaColorsMenu(),
      add,
      makeButton('New note', () => newIdeaNote(), 'small-button toolbar-new')
    )
  );
}
function ideaBoardView(main) {
  finishIdea();
  const board = records[uiState[IDEA_VIEW]],
    choose = id => {
      uiState[IDEA_VIEW] = id;
      render();
    },
    nav = h(
      'nav',
      {},
      sidebarHeader('ideaboard', choose, !ideaBoards().length),
      sectionNav('ideaboard', board, choose)
    );
  gatherHeaderButtons(nav);
  notePlace('ideaboard', nav);
  main.append(nav);
  if (!board || board.trashed) {
    openIdeaBoard = '';
    ideaBoard = null;
    main.append(h('section', {}, h('div', { className: 'page' }, emptyState('No idea boards', 'New idea board', newIdeaBoard))));
    return;
  }
  openIdeaBoard = board.id;
  const state = ideaState(),
    zoomButton = (label, title, fn) =>
      h('button', { className: 'map-zoom-button', title, 'aria-label': title, onclick: fn }, label),
    fit = zoomButton('Fit', 'Show the whole board', () => moveIdeaView(fittedIdeas())),
    svg = svgPart('svg', { 'aria-hidden': 'true' }),
    labels = h('div', { className: 'idea-labels' }),
    world = h('div', { className: 'idea-world' }, svg, labels),
    over = h('div', { className: 'idea-over' }),
    key = h('div', { className: 'idea-key' }),
    hint = h('p', { className: 'idea-hint' }, 'Double-click anywhere to add a note.'),
    sheet = h(
      'div',
      { className: 'idea-sheet', tabIndex: 0, role: 'group', 'aria-label': 'Notes' },
      hint,
      world,
      over,
      key,
      h(
        'div',
        { className: 'map-zoom', role: 'group', 'aria-label': 'Board zoom' },
        zoomButton('\u2212', 'Zoom out of the board', () => zoomIdeas(0.8)),
        fit,
        zoomButton('+', 'Zoom in on the board', () => zoomIdeas(1.25))
      )
    ),
    section = h('section', { className: 'idea-board' }, ideaToolbar(board), sheet),
    panel = ideaEntriesPanel();
  ideaBoard = {
    id: board.id,
    section,
    entries: panel.refresh,
    sheet,
    world,
    svg,
    labels,
    over,
    key,
    hint,
    fit,
    els: new Map(),
    high: new Map(),
    loose: new Map(),
    lines: []
  };
  main.append(section, panel.aside);
  sheet.addEventListener('pointerdown', pressOnIdeas);
  sheet.oncontextmenu = ideaMenu;
  sheet.ondblclick = e => {
    if (e.target.closest('.idea-bar,.map-zoom,.idea-key,.idea-dot,.idea-size,' + IDEA_WRITING)) return;
    const note = e.target.closest('[data-idea]'),
      line = lineOf(e.target);
    if (line) return editIdeaLabel(line);
    if (note) return editIdea(note.dataset.idea);
    const [x, y] = ideaPoint(e);
    newIdeaNote([x - IDEA_WIDTH / 2, y - 20]);
  };
  // Pressing a button in the bar leaves the cursor in the note until the button does its work.
  over.onmousedown = e => e.target.closest('.idea-bar') && e.preventDefault();
  // The writing ends when the cursor goes anywhere else. Another window in front changes nothing.
  sheet.addEventListener('focusout', () => {
    const id = state.editing;
    setTimeout(() => {
      const el = id && state.editing === id && ideaBoard && ideaBoard.els.get(id);
      if (el && !el.contains(document.activeElement)) finishIdea();
    });
  });
  // The board moves by itself; the web view would scroll it to whatever gets the focus.
  sheet.onscroll = () => sheet.scrollTo(0, 0);
  sheet.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      const box = sheet.getBoundingClientRect(),
        unit = e.deltaMode === 1 ? 30 : 1;
      let dx = e.deltaX * unit,
        dy = e.deltaY * unit;
      // As on the mind map: a pinch, or Ctrl and the wheel, zooms and everything else scrolls.
      if (e.ctrlKey || e.metaKey)
        return zoomIdeas(
          Math.exp(-Math.max(-25, Math.min(25, dy)) * 0.01),
          e.clientX - box.left,
          e.clientY - box.top
        );
      if (e.shiftKey && !dx) [dx, dy] = [dy, 0];
      panIdeas(-dx, -dy);
    },
    { passive: false }
  );
  let pinchFrom = 1;
  sheet.addEventListener('gesturestart', e => {
    e.preventDefault();
    pinchFrom = ideaView().s;
  });
  sheet.addEventListener('gesturechange', e => {
    e.preventDefault();
    const box = sheet.getBoundingClientRect();
    zoomIdeas((pinchFrom * e.scale) / ideaView().s, e.clientX - box.left, e.clientY - box.top);
  });
  const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  sheet.ondragover = e => {
    if (entriesInHand) dragEntriesOver(e);
    else if (hasFiles(e)) e.preventDefault();
  };
  sheet.ondragleave = e => sheet.contains(e.relatedTarget) || clearEntryPlaces();
  sheet.ondrop = e => {
    if (entriesInHand) return dropEntries(e);
    if (!hasFiles(e)) return;
    e.preventDefault();
    const point = ideaPoint(e);
    [...e.dataTransfer.files].forEach(f => addIdeaPicture(f, point));
  };
  if (typeof ResizeObserver === 'function')
    new ResizeObserver(() => sheet.isConnected && ideaBoard.sheet === sheet && drawIdeaTools()).observe(
      sheet
    );
  paintIdeas();
  moveIdeaView(state.at || fittedIdeas());
  if (state.reveal) {
    revealIdea(state.reveal);
    state.reveal = null;
    setTimeout(focusIdea);
  }
}
// From Search, a link or a message: the board, with that note selected.
function openIdea(id) {
  finishIdea();
  openIdeaBoard = uiState[IDEA_VIEW] = boardOfIdea(records[id]);
  Object.assign(ideaState(), { sel: [id], line: null, reveal: id });
  view = IDEA_VIEW;
  render();
}
