// Changing records, saving them, and version history.
'use strict';

// Changes that only move a record around; they do not count as editing it.
const ORG_KEYS = new Set(['order', 'parent', 'cat', 'folder']);
function saveRecord(id, quiet) {
  if (records[id]) {
    records[id].rev = Date.now().toString(36) + DEVICE_ID;
    if (!quiet) records[id].edited = Date.now();
  }
  dirty[id] = 1;
  setStatus('Saving');
  clearTimeout(timers[id]);
  timers[id] = setTimeout(() => writeRecord(id), 700);
}
function writeRecord(id) {
  clearTimeout(timers[id]);
  chains[id] = (chains[id] || Promise.resolve()).then(async () => {
    if (!dirty[id]) return;
    delete dirty[id];
    try {
      if (records[id]) {
        await store.put(records[id]);
        autoSnapshot(id);
      } else await store.del(id);
      if (!Object.keys(dirty).length) setStatus('Saved');
    } catch (e) {
      dirty[id] = 1;
      setStatus('Not saved. Press Ctrl+S to try again.');
    }
  });
}
const writeAllRecords = () => Object.keys(dirty).forEach(writeRecord);
// The record made last by a New command, so its page opens with the name selected (#16).
let namingId = null;
function createRecord(type, extra = {}) {
  const id = type[0] + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  records[id] = {
    id,
    type,
    created: Date.now(),
    name: 'New ' + (type === 'char' ? 'character' : type === 'place' ? 'location' : type),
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
      records[id].cast = [...new Set([...(records[id].cast || []), c.pov])];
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
  const b = $('nav [data-id="' + id + '"]');
  if (b) {
    const s = b.querySelector('.item-name') || b;
    s.textContent = b.dataset.pad + v;
  }
}
function linkRecords(sid, t, id, on) {
  const k = linkField(t),
    rest = (records[sid][k] || []).filter(x => x !== id);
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
  if (!text) return;
  store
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
const VERSION_SKIP = new Set(['rev', 'edited']);
// Restoring leaves where a record sits as it is now, so nothing moves or loses its place.
const RESTORE_KEEP = new Set(['id', 'type', 'trashed', 'created', 'order', 'parent', 'book', 'act', 'cat', 'folder']);
const savedState = {};
const keepsRecordHistory = x => !!(x && x.id && LABEL[x.type] && x.type !== 'scene');
function rememberSavedStates(ids) {
  for (const id of ids || Object.keys(records))
    if (keepsRecordHistory(records[id])) savedState[id] = JSON.stringify(records[id]);
}
// What counts as an edit: anything but moving the record, trashing it, or bookkeeping.
function recordContent(x) {
  const o = {};
  for (const k of Object.keys(x).sort())
    if (!VERSION_SKIP.has(k) && !ORG_KEYS.has(k) && k !== 'trashed') o[k] = x[k];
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
  if (e) e.textContent = keyText(s);
  if (!/^(Saving|Saved|Loading|All changes saved)/.test(s)) toast(s);
}
async function syncFromDisk() {
  if (!ready || store.kind !== 'folder') return;
  try {
    const items = await store.load();
    const fresh = [];
    for (const [id, x] of Object.entries(items))
      if (!dirty[id]) {
        records[id] = x;
        fresh.push(id);
      }
    rememberSavedStates(fresh);
    for (const id of Object.keys(records))
      if (!items[id] && !dirty[id] && !['build', 'timeline', 'templates'].includes(id)) delete records[id];
    if (!typing()) render();
  } catch (e) {}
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
  setField(s.id, 'pov', v);
  if (v) linkRecords(s.id, 'char', v, true);
}
