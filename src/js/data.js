// Changing records, saving them, and version history.
'use strict';

// Changes that only move a record around; they do not count as editing it.
const ORG_KEYS = new Set([
  'order',
  'parent',
  'cat',
  'folder',
  // Which idea board a note is on and where, its lines, and the entry it became or stands for.
  ...['board', 'x', 'y', 'w', 'h', 'joins', 'ref']
]);
// Saving happens on its own. The first change to a record starts a short timer, and the record is written
// when it runs out even if the typing never stops, so the file on disk is at most this far behind.
const SAVE_EVERY = 500;
// A pause this long ends a burst of typing. Version history looks at the record only then, so a passage
// deleted a little at a time still counts as one large cut.
const TYPING_PAUSE = 700;
// After a failed save, tries again after 2 seconds, then waits longer each time, up to 30 seconds.
const RETRY_FIRST = 2000,
  RETRY_MAX = 30000;
let saveFailing = false,
  retryTimer = null,
  retryWait = RETRY_FIRST;
function saveRecord(id, quiet) {
  if (records[id]) {
    records[id].rev = Date.now().toString(36) + DEVICE_ID;
    if (!quiet) records[id].edited = Date.now();
  }
  dirty[id] = 1;
  unversioned[id] = 1;
  edits[id] = (edits[id] || 0) + 1;
  // While saves are failing the footer keeps saying so.
  if (!saveFailing) setStatus('Saving');
  if (!timers[id]) timers[id] = setTimeout(() => writeRecord(id, true), SAVE_EVERY);
  clearTimeout(pauses[id]);
  pauses[id] = setTimeout(() => writeRecord(id), TYPING_PAUSE);
}
// Writes a record now. midTyping marks the saves made while the writer is still going, which leave
// version history for the pause that follows.
function writeRecord(id, midTyping) {
  clearTimeout(timers[id]);
  delete timers[id];
  if (!midTyping) {
    clearTimeout(pauses[id]);
    delete pauses[id];
  }
  chains[id] = (chains[id] || Promise.resolve()).then(async () => {
    if (dirty[id]) {
      delete dirty[id];
      writing[id] = 1;
      try {
        if (records[id]) await store.put(records[id]);
        else await store.del(id);
      } catch (e) {
        dirty[id] = 1;
        saveFailed();
        return;
      } finally {
        delete writing[id];
      }
    }
    if (unversioned[id] && !pauses[id]) {
      delete unversioned[id];
      autoSnapshot(id);
    }
    if (hasUnsaved()) return;
    saveFailing = false;
    retryWait = RETRY_FIRST;
    if (!Object.keys(pauses).length) setStatus('Saved');
  });
  return chains[id];
}
function saveFailed() {
  if (!saveFailing) {
    saveFailing = true;
    setStatus('Not saved yet. Skaldry will keep trying.');
  }
  if (retryTimer) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    writeAllRecords();
  }, retryWait);
  retryWait = Math.min(retryWait * 2, RETRY_MAX);
}
const hasUnsaved = () => Object.keys(dirty).length + Object.keys(writing).length > 0;
const writeAllRecords = () =>
  Promise.all(Object.keys({ ...dirty, ...writing, ...unversioned }).map(id => writeRecord(id)));

// Closing the window waits for the last changes to reach the disk, but never longer than this.
const CLOSE_WAIT = 5000;
let closing = false;
async function finishSaving() {
  // Boxes that take effect when you leave them, such as a word target, count as finished.
  if (document.activeElement) document.activeElement.blur();
  await writeAllRecords();
  // Anything typed while that ran, or that failed once, gets one more try.
  if (hasUnsaved()) await writeAllRecords();
  await store.finish();
  return !hasUnsaved();
}
// Hands the project over before this window closes or shows another one. Never holds the window up for long.
const leaveProject = () =>
  Promise.race([store.leave(), new Promise(done => setTimeout(done, CLOSE_WAIT))]).catch(() => {});
// Runs when the window is asked to close. Tauri closes it afterwards unless preventDefault is called,
// so every path out of here has to finish: a window that can't be closed is worse than a failed save.
async function saveBeforeClosing(event) {
  if (closing) return event.preventDefault();
  if (!ready) return;
  closing = true;
  for (;;) {
    const tooLong = new Promise(done => setTimeout(() => done(false), CLOSE_WAIT));
    if (await Promise.race([finishSaving(), tooLong]).catch(() => false)) return leaveProject();
    const answer = await askUnsaved().catch(() => 'No');
    if (answer === 'No') return leaveProject();
    if (answer === 'Yes') continue;
    closing = false;
    return event.preventDefault();
  }
}
// Try again comes first so that pressing Enter never throws writing away. Returns Yes, No or Cancel.
async function askUnsaved() {
  const buttons = { yes: 'Try again', no: 'Close anyway', cancel: 'Keep open' },
    picked = await tauri.dialog.message(
      'Skaldry could not save your latest changes. If you close it now, they will be lost.',
      { title: 'Changes not saved', kind: 'warning', buttons }
    );
  // Some systems answer with the button's own words, others with Yes, No or Cancel.
  return { [buttons.yes]: 'Yes', [buttons.no]: 'No', [buttons.cancel]: 'Cancel' }[picked] || picked;
}
// The record made last by a New command, so its page opens with the name selected (#16).
let namingId = null;
function createRecord(type, extra = {}) {
  const id = type[0] + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  records[id] = {
    id,
    type,
    created: Date.now(),
    name: 'New ' + ({ char: 'character', place: 'location', research: 'document', ideaboard: 'idea board' }[type] || type),
    order: Date.now(),
    text: templateFor(type),
    fmt2: 1,
    fmt3: 1,
    ...extra
  };
  // Records that arrive with a name (imports, mentions, the name generator) keep focus where it is.
  if (!('name' in extra)) namingId = id;
  if (extra.cat) rememberCategory(type, extra.cat);
  if (extra.cat && extra.folder) rememberFolder(type, extra.cat, extra.folder);
  // Filled in once the character has a name: see followName.
  if (type === 'char') records[id].firstAlias = '';
  if (type === 'scene' && !('status' in extra) && firstStatus()) records[id].status = firstStatus();
  if (type === 'plot' && !('color' in extra)) records[id].color = nextPlotColor();
  // A new chapter joins the book on screen and, with acts on, the last act of that book.
  if (type === 'chapter') {
    if (seriesOn() && !('book' in extra) && currentBook()) records[id].book = currentBook().id;
    if (actsOn() && !('act' in extra)) {
      const acts = bookActs();
      if (acts.length) records[id].act = acts[acts.length - 1].id;
    }
  }
  if (type === 'scene' && !('pov' in extra)) {
    const c = records[records[id].parent];
    if (c && c.pov && records[c.pov]) {
      records[id].pov = c.pov;
      records[id].povOwn = false;
      if (!sceneHas(records[id], 'char', c.pov)) {
        records[id].cast = [...(records[id].cast || []), c.pov];
        records[id].povCast = c.pov;
      }
    }
  }
  saveRecord(id);
  return id;
}
function setField(id, key, val) {
  if (key === 'cat' && records[id]) {
    rememberCategory(records[id].type, val);
    // A folder belongs to one category, so changing category takes the entry out of its folder.
    if ((records[id].cat || '') !== (val || '') && records[id].folder) {
      records[id].folder = '';
      saveRecord(id, true);
    }
  }
  if (key === 'folder' && records[id] && val) rememberFolder(records[id].type, records[id].cat, val);
  if (records[id]) {
    records[id][key] = val;
    saveRecord(id, ORG_KEYS.has(key));
    if (
      key === 'parent' &&
      records[id].type === 'scene' &&
      records[val] &&
      records[val].type === 'chapter' &&
      !ownPov(records[id])
    )
      followPov(records[id]);
  }
}
function deleteForever(id) {
  // An idea board takes the notes on it along. Notes that were deleted before it stay in the Trash.
  if (records[id] && records[id].type === 'ideaboard')
    for (const x of recordsOf('idea').filter(x => (x.board || FIRST_IDEA_BOARD) === id)) {
      delete records[x.id];
      saveRecord(x.id);
    }
  delete records[id];
  saveRecord(id);
}
function move(record, dir) {
  const list = recordsOf(record.type).filter(x => x.parent === record.parent),
    o = list[list.findIndex(x => x.id === record.id) + dir];
  if (!o) return;
  const a = record.order;
  setField(record.id, 'order', o.order);
  setField(o.id, 'order', a);
  render();
}
function rename(id, v) {
  setField(id, 'name', v);
  nameWindow();
  const b = $('nav [data-id="' + id + '"]');
  if (b) {
    const s = b.querySelector('.item-name') || b;
    setWords(s, b.dataset.pad + v);
  }
}
function linkRecords(sid, t, id, on) {
  const k = linkField(t),
    rest = (records[sid][k] || []).filter(x => x !== id);
  // Linking or unlinking by hand settles it: the link no longer depends on the point of view.
  if (t === 'char' && records[sid].povCast === id) delete records[sid].povCast;
  setField(sid, k, on ? [...rest, id] : rest);
  if (!on && t === 'char' && records[sid].pov === id) setField(sid, 'pov', '');
}
const checklistItems = (label, t, scene) =>
  h(
    'div',
    {},
    h('small', {}, label),
    recordsOf(t).map(x =>
      h(
        'label',
        {
          className: 'ck'
        },
        h('input', {
          type: 'checkbox',
          checked: sceneHas(scene, t, x.id),
          onchange: e => linkRecords(scene.id, t, x.id, e.target.checked)
        }),
        x.name
      )
    ),
    recordsOf(t).length ? null : h('p', {}, 'Add them in the ' + label + ' tab.')
  );
function upgradeRecords() {
  // Notes from when there was one idea board get a board to be on. The notes themselves aren't changed.
  if (recordsOf('idea').length) startIdeaBoards();
  // Categories in use become saved categories, so they stay when their last record moves out.
  for (const type of SECTION_TYPES) {
    const used = [
      ...new Set(
        recordsOf(type)
          .map(x => x.cat)
          .filter(Boolean)
      )
    ];
    if (used.some(cat => !definedCategories(type).includes(cat)))
      defineCategories(type, [...new Set([...definedCategories(type), ...used])]);
  }
  for (const c of Object.values(records))
    if (c.type === 'char' && (c.role || c.want)) {
      c.text = [
        '## Role',
        c.role || '',
        '',
        '## Wants and fears',
        c.want || '',
        '',
        '## Notes',
        c.text || ''
      ].join('\n');
      delete c.role;
      delete c.want;
      saveRecord(c.id);
    }
  for (const x of Object.values(records))
    if (/^(scene|char|place|plot|note)$/.test(x.type) && !x.fmt2) {
      x.text = legacyText(x.text);
      x.fmt2 = 1;
      x.fmt3 = 1;
      saveRecord(x.id);
    }
  for (const x of Object.values(records))
    if (x.type === 'fact' && !x.fmt2) {
      x.text = (x.text || '')
        .split('\n')
        .map(l => {
          const f = formatLine([
            {
              t: l,
              b: false,
              i: false
            }
          ]);
          return /^#{1,2} /.test(f) ? '\\' + f : f;
        })
        .join('\n');
      x.fmt2 = 1;
      x.fmt3 = 1;
      saveRecord(x.id);
    }
  if (records.templates && !records.templates.fmt2) {
    const T = records.templates;
    ['char', 'place', 'plot', 'note'].forEach(k => {
      if (T[k]) T[k] = legacyText(T[k]);
    });
    T.fmt2 = 1;
    T.fmt3 = 1;
    saveRecord('templates');
  }
  for (const x of Object.values(records))
    if (/^(scene|char|place|plot|note|fact)$/.test(x.type) && x.fmt2 && !x.fmt3) {
      x.text = escape3(x.text);
      x.fmt3 = 1;
      saveRecord(x.id);
    }
  if (records.templates && records.templates.fmt2 && !records.templates.fmt3) {
    const T = records.templates;
    ['char', 'place', 'plot', 'note'].forEach(k => {
      if (T[k]) T[k] = escape3(T[k]);
    });
    T.fmt3 = 1;
    saveRecord('templates');
  }
  for (const s of recordsOf('scene')) {
    const n = (s.plot || '').trim();
    if (!n) continue;
    const id = ('plot-' + Array.from(n.toLowerCase(), c => c.codePointAt(0).toString(36)).join('-')).slice(
      0,
      150
    );
    if (!records[id]) {
      records[id] = {
        id,
        type: 'plot',
        name: n,
        order: Date.now(),
        text: ''
      };
      saveRecord(id);
    }
    s.plots = [...new Set([...(s.plots || []), id])];
    delete s.plot;
    saveRecord(s.id);
  }
}
const saveFile = (filename, data) =>
  canDownload
    .save({
      filename,
      data
    })
    .catch(() => setStatus('Download cancelled or unavailable'));
let versionsAvailable = null;
function saveVersion(id, text, label) {
  if (!text) return Promise.resolve();
  return store
    .addVersion(id, {
      t: Date.now(),
      text,
      w: words(text),
      label: label || '',
      fmt2: 1,
      fmt3: 1
    })
    .catch(() => {});
}
function autoSnapshot(id) {
  const s = records[id];
  if (keepsRecordHistory(s)) return snapshotRecord(id);
  // The free write page keeps text-only versions the same way a scene does.
  if (!s || (s.type !== 'scene' && s.type !== 'freewrite')) return;
  const prev = prevT[id];
  prevT[id] = s.text;
  if (prev && words(prev) > 50 && words(s.text) < words(prev) * 0.8)
    return saveVersion(id, prev, 'Before a large cut');
  if (Date.now() - (lastSnap[id] || 0) > 3e5 && s.text) {
    lastSnap[id] = Date.now();
    saveVersion(id, s.text, '');
  }
}
async function loadVersions(id) {
  return store.listVersions(id);
}

// Version history for every record other than a scene (chapters, characters, plots, locations,
// world notes, facts, events, books, acts and research). The whole record is kept, so its name,
// details, fields and text can all come back. Scenes keep their text-only versions above.
const VERSION_SKIP = new Set(['rev', 'edited', 'firstAlias']);
// Restoring leaves where a record sits as it is now, so nothing moves or loses its place.
// Comments stay too, so going back to earlier text doesn't lose the ones written since.
const RESTORE_KEEP = new Set(['id', 'type', 'trashed', 'created', 'book', 'act', 'comments', ...ORG_KEYS]);
const savedState = {};
const keepsRecordHistory = x => !!(x && x.id && LABEL[x.type] && x.type !== 'scene');
function rememberSavedStates(ids) {
  for (const id of ids || Object.keys(records)) {
    const x = records[id];
    if (keepsRecordHistory(x)) savedState[id] = JSON.stringify(x);
    // Scenes and the free write page: the text as opened, so a large cut made first thing is kept too.
    else if (x && (x.type === 'scene' || x.type === 'freewrite')) prevT[id] = x.text;
  }
}
// What counts as an edit: anything but moving the record, trashing it, or bookkeeping.
function recordContent(x) {
  const o = {};
  for (const k of Object.keys(x).sort())
    if (!VERSION_SKIP.has(k) && !ORG_KEYS.has(k) && !['trashed', 'comments'].includes(k)) o[k] = x[k];
  return JSON.stringify(o);
}
function saveRecordVersion(id, x, label) {
  if (!x) return Promise.resolve();
  const { text, rev, edited, ...rec } = JSON.parse(JSON.stringify(x));
  return store
    .addVersion(id, {
      t: Date.now(),
      text: text || '',
      w: words(text || ''),
      label: label || '',
      full: 1,
      rec
    })
    .catch(() => {});
}
// Called after each save. Keeps the state from before an editing session, then one every five
// minutes while editing goes on, and always the state before a large cut.
function snapshotRecord(id) {
  const x = records[id],
    before = savedState[id];
  savedState[id] = JSON.stringify(x);
  if (!before) return;
  const prev = JSON.parse(before);
  if (recordContent(prev) === recordContent(x)) return;
  const pw = words(prev.text || ''),
    nw = words(x.text || '');
  if (pw > 50 && nw < pw * 0.8) {
    lastSnap[id] = Date.now();
    return saveRecordVersion(id, prev, 'Before a large cut');
  }
  if (Date.now() - (lastSnap[id] || 0) > 3e5) {
    lastSnap[id] = Date.now();
    return saveRecordVersion(id, prev, '');
  }
}
// Links to records that were deleted for good are left out of a restored version.
function dropMissingLinks(k, v) {
  const live = id => !!records[id];
  if (['cast', 'plots', 'scenes'].includes(k) && Array.isArray(v)) return v.filter(live);
  if (['pov', 'loc'].includes(k) && typeof v === 'string') return v && !live(v) ? '' : v;
  if (k === 'known' && v && typeof v === 'object' && !Array.isArray(v))
    return Object.fromEntries(Object.entries(v).filter(([cid]) => live(cid)));
  return v;
}
async function restoreRecordVersion(id, v) {
  const x = records[id];
  if (!x || !v || !v.rec) return false;
  const keep = new Set(RESTORE_KEEP);
  if (x.type === 'chapter') keep.add('pov'); // a chapter's point of view also steers its scenes
  if (x.type === 'event') keep.add('lines'); // which timelines an event sits on is its place, like order
  await saveRecordVersion(id, x, 'Before restore');
  lastSnap[id] = Date.now();
  const r = JSON.parse(JSON.stringify(v.rec));
  for (const k of Object.keys(x))
    if (!keep.has(k) && !VERSION_SKIP.has(k) && k !== 'text' && !(k in r)) delete x[k];
  for (const [k, val] of Object.entries(r)) if (!keep.has(k) && !VERSION_SKIP.has(k)) x[k] = dropMissingLinks(k, val);
  if (x.type !== 'chapter') x.text = v.text || '';
  saveRecord(id);
  return true;
}
function restore(x) {
  delete x.trashed;
  saveRecord(x.id);
  if (x.type === 'scene' && records[x.parent] && records[x.parent].trashed) {
    delete records[x.parent].trashed;
    saveRecord(x.parent);
  }
  // A note comes back on its board, so the board has to be there.
  if (x.type === 'idea') {
    const board = records[boardOfIdea(x)];
    if (board && board.trashed) {
      delete board.trashed;
      saveRecord(board.id);
    } else if (!board) startIdeaBoards();
  }
  render();
}
function trashRecord(id) {
  const x = records[id];
  if (!x) return;
  x.trashed = Date.now();
  saveRecord(id);
  toast((x.name || 'Item') + ' moved to Trash', 'Undo', () => {
    if (records[id]) restore(records[id]);
  });
}
function setStatus(s) {
  status = s;
  const e = $('#st');
  if (e) setWords(e, keyText(s));
  if (!/^(Saving|Saved|Loading|All changes saved)/.test(s)) toast(s);
}
async function syncFromDisk() {
  if (!ready || store.kind !== 'folder') return;
  // Reading a whole project takes a moment. Anything unsaved when it starts, or changed while it runs,
  // is newer in the window than in what was read, so it is left alone.
  const unsaved = { ...dirty, ...writing },
    before = { ...edits },
    newerHere = id => unsaved[id] || dirty[id] || writing[id] || edits[id] !== before[id];
  try {
    const items = await store.load();
    const fresh = [];
    for (const [id, x] of Object.entries(items))
      if (!newerHere(id)) {
        if (!sameRecord(records[id], x)) changedElsewhere.add(id);
        replaceRecord(id, x);
        fresh.push(id);
      }
    rememberSavedStates(fresh);
    for (const id of Object.keys(records))
      if (!items[id] && !newerHere(id) && !['build', 'timeline', 'templates'].includes(id)) {
        delete records[id];
        changedElsewhere.add(id);
      }
    if (!typing()) render();
    else if (changedElsewhere.size) showChanges();
  } catch (e) {}
}

// --- changes from other windows and other programs ---
// Fills in a record from a newer copy, keeping the same object, because the page on screen holds on to it.
function replaceRecord(id, x) {
  const here = records[id];
  if (!here) return (records[id] = x);
  for (const k of Object.keys(here)) if (!(k in x)) delete here[k];
  return Object.assign(here, x);
}
// Whether two copies say the same. A file has no `rev`, and no text at all where there is none to write.
function sameRecord(a, b) {
  if (!a || !b) return a === b;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(
    k => k === 'rev' || a[k] === b[k] || JSON.stringify(a[k] || '') === JSON.stringify(b[k] || '')
  );
}
// Another window saved a record, or deleted it (item is null). Answers whether it was taken over here: a
// change of our own that is still on its way to the disk stands, and the store then keeps the other one as
// a version (keepOverwritten).
function takeChange(id, item) {
  if (!ready || dirty[id] || writing[id]) return false;
  if (item) replaceRecord(id, item);
  else delete records[id];
  rememberSavedStates([id]);
  changedElsewhere.add(id);
  showChangesSoon();
  return true;
}
// Two windows changed the same record within a moment of each other. The later one stands, and what it
// replaces goes into version history.
function keepOverwritten(was, item) {
  if (sameRecord(was, item)) return;
  const label = 'Before a change in another window';
  if (was.type === 'scene' || was.type === 'freewrite') return saveVersion(was.id, was.text, label);
  if (keepsRecordHistory(was)) return saveRecordVersion(was.id, was, label);
}
const changedElsewhere = new Set();
let changesTimer = null,
  changesSince = 0,
  showingChanges = false;
// While someone types in another window, this one follows in short steps: after a pause, and at least every
// two seconds. A window that was just switched to catches up at once.
function showChangesSoon() {
  const now = Date.now();
  changesSince = changesSince || now;
  clearTimeout(changesTimer);
  changesTimer = setTimeout(showChanges, document.hasFocus() ? 0 : Math.max(0, Math.min(400, changesSince + 2000 - now)));
}
function showChanges() {
  clearTimeout(changesTimer);
  const box = document.activeElement || document.body,
    inHand = [box.dataset.sid, box.dataset.rid, uiState[view], uiState.osel, uiState.ev, uiState.task];
  // Someone typing in something else is left to finish first.
  if (document.hasFocus() && typing() && !inHand.some(id => changedElsewhere.has(id)))
    return (changesTimer = setTimeout(showChanges, 1000));
  // A box that takes effect when you leave it, such as a word target, would lose what is in it.
  if (box.matches('main :is(input, select), .sheet :is(input, select)')) box.blur();
  changedElsewhere.clear();
  changesSince = 0;
  showingChanges = true;
  try {
    render();
  } finally {
    showingChanges = false;
  }
}
const escape3 = t =>
  (t || '')
    .split('\n')
    .map(l => {
      let x = l.replace(/\+(?=\+)/g, '\\+').replace(/~(?=~)/g, '\\~');
      if (ESCAPED_LINE_START.test(x) && !/^#{1,2} /.test(x)) x = '\\' + x;
      return x;
    })
    .join('\n');
function ownPov(s) {
  return s.povOwn != null ? !!s.povOwn : !!s.pov;
}
function followPov(s) {
  const c = records[s.parent],
    v = c && c.pov && records[c.pov] && !records[c.pov].trashed ? c.pov : '';
  records[s.id].povOwn = false;
  setPov(s.id, v);
}
// A point-of-view character is linked to the scene as well. povCast remembers a link made this way, so that
// it goes when the point of view does. A character who was linked already stays.
function setPov(sid, v) {
  const s = records[sid],
    made = s.povCast;
  if (made && made !== v) {
    delete s.povCast;
    s.cast = (s.cast || []).filter(x => x !== made);
  }
  if (v && !sceneHas(s, 'char', v)) {
    s.cast = [...(s.cast || []), v];
    s.povCast = v;
  }
  setField(sid, 'pov', v);
}
