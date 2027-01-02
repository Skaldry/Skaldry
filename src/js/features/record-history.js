// Version history for every kind of record: a window that lists the saved versions, each with its date and the first
// thing that changed in it, previews one and restores it.
'use strict';

const HISTORY_FIELD_NAMES = {
  name: 'Name',
  title: 'Name',
  subtitle: 'Subtitle',
  synopsis: 'Summary',
  text: 'Text',
  aliases: 'Other names',
  fields: 'Custom fields',
  tags: 'Keywords',
  color: 'Color',
  photo: 'Photo',
  footnotes: 'Footnotes',
  pov: 'Point of view',
  target: 'Word target',
  known: 'Who knows it',
  scenes: 'Scenes',
  url: 'Web address',
  end: 'End date',
  heading: 'Heading',
  source: 'Source',
  own: 'Wording',
  at: 'Position',
  align: 'Alignment',
  look: 'Text style',
  recto: 'Starting page'
};
// The fields that differ between two states of a record, by name.
function differingFields(type, one, two) {
  const out = [];
  for (const k of new Set([...Object.keys(one), ...Object.keys(two)])) {
    if (RESTORE_KEEP.has(k) || VERSION_SKIP.has(k) || /^fmt\d$/.test(k)) continue;
    if (k === 'text' && type === 'chapter') continue;
    const a = JSON.stringify(one[k] == null ? '' : one[k]),
      b = JSON.stringify(two[k] == null ? '' : two[k]);
    if (a !== b) out.push(k);
  }
  return out;
}
const fieldNames = keys => [...new Set(keys.map(k => HISTORY_FIELD_NAMES[k] || k.charAt(0).toUpperCase() + k.slice(1)))];
// Scenes and the free write page keep their text and nothing else.
const keepsTextOnly = x => x.type === 'scene' || x.type === 'freewrite';
const stateOf = (x, v) => (keepsTextOnly(x) ? { text: currentFormat(v) || '' } : { ...(v.rec || {}), text: v.text || '' });
const stateNow = x => (keepsTextOnly(x) ? { text: x.text || '' } : x);
const versionDifferences = (x, v) => fieldNames(differingFields(x.type, stateNow(x), stateOf(x, v)));

// --- the first change between two texts ---
const WORDS_AROUND = 6,
  WORDS_SHOWN = 24,
  // How many words on to look for the place where the two texts run alike again.
  CHANGE_REACH = 400;
// The words as they read, without alignment, list and heading marks, footnotes or pictures.
const wordsFor = text =>
  plainText(
    (text || '')
      .split('\n')
      .map(l => (l.match(ALIGNED_LINE) || [, , l])[2].replace(/^(#{1,2} |- |\d+\. )/, ''))
      .join('\n')
      .replace(FOOTNOTE_MARKER, '')
      .replace(/!\[\]\(asset:[0-9a-f]{32}\)/g, '')
  )
    .split(/\s+/)
    .filter(Boolean);
// Word by word: what was taken out, what was put in, and a few words on either side. Null if the words are the same.
function firstVariation(older, newer) {
  const a = wordsFor(older),
    b = wordsFor(newer);
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (i === a.length && i === b.length) return null;
  const alike = (x, y) => [0, 1, 2].every(k => a[i + x + k] === b[i + y + k]);
  let gone = a.length - i,
    added = b.length - i;
  search: for (let far = 1; far <= CHANGE_REACH; far++)
    for (let x = 0; x <= far; x++)
      if (i + x <= a.length && i + far - x <= b.length && alike(x, far - x)) {
        gone = x;
        added = far - x;
        break search;
      }
  const end = i + added;
  return {
    before: (i > WORDS_AROUND ? '\u2026' : '') + b.slice(Math.max(0, i - WORDS_AROUND), i).join(' '),
    gone: a.slice(i, i + gone).join(' '),
    added: b.slice(i, end).join(' '),
    after: b.slice(end, end + WORDS_AROUND).join(' ') + (b.length > end + WORDS_AROUND ? '\u2026' : '')
  };
}
const shortened = text => {
  const list = text.split(' ');
  return list.length > WORDS_SHOWN ? list.slice(0, WORDS_SHOWN).join(' ') + '\u2026' : text;
};
// The first change as a line to read, with the words taken out struck through and the new ones marked.
function variationLine(change, label) {
  const parts = [
    label ? h('strong', {}, label + ':') : null,
    change.before,
    change.gone ? h('del', {}, shortened(change.gone)) : null,
    change.added ? h('ins', {}, shortened(change.added)) : null,
    change.after
  ].filter(Boolean);
  return h('p', { className: 'variation' }, parts.flatMap((p, i) => (i ? [' ', p] : [p])));
}
// What is new in one state of a record beside the one before it: the first change in its text, or else in the first
// field made of words, and then the names of anything else that changed.
function whatChanged(x, before, after) {
  const keys = differingFields(x.type, before, after),
    written = ['text', ...keys.filter(k => k !== 'text')].find(
      k => keys.includes(k) && [before[k], after[k]].every(t => t == null || typeof t === 'string') && firstVariation(before[k], after[k])
    ),
    others = fieldNames(keys.filter(k => k !== written && k !== 'text'));
  return [
    written
      ? variationLine(firstVariation(before[written], after[written]), written === 'text' ? '' : fieldNames([written])[0])
      : keys.includes('text')
        ? h('p', {}, 'The same words, with different formatting, paragraphs, footnotes or pictures.')
        : others.length
          ? null
          : h('p', {}, 'The same as the version before it.'),
    others.length ? h('p', {}, (written ? 'Also changed: ' : 'Changed: ') + others.join(', ') + '.') : null
  ];
}

// The record open on screen, for Edit > Version history. Research items count here too.
function historyTarget() {
  const x = currentRecord() || (view === 'Free write' && freeWriteRecord()) || (view === CONCEPT_VIEW && storyConcept()) || (view === BOOK_PAGES_VIEW && records[uiState[view]]);
  if (x) return x;
  // On the idea board, the selected note. A card has nothing of its own to go back to.
  const note = view === IDEA_VIEW && ideaState().sel.length === 1 && records[ideaState().sel[0]],
    r = view === 'Research' ? records[uiState.Research] : note && !ideaEntry(note) && note;
  return r && !r.trashed ? r : null;
}
const openHistoryFor = x => x && openRecordHistory(x.id);
// One line of the list: when, how long, what changed, and what can be done with it.
function historyRow(when, about, changed, buttons) {
  return h(
    'div',
    { className: 'row' },
    h('div', {}, h('p', { className: 'version-date' }, when, about ? h('small', {}, about) : null), changed),
    buttons ? h('div', { className: 'version-buttons' }, buttons) : null
  );
}
function openRecordHistory(id) {
  const x = records[id];
  if (!x) return;
  const title = 'Version history: ' + (nameOf(x) || LABEL[x.type] || 'Item'),
    list = h('div', { className: 'hist rhist' }, h('small', {}, 'Loading'));
  if (!versionsAvailable) list.replaceChildren(h('small', {}, 'History needs your saved project and is unavailable in offline mode.'));
  openDialog(title, [list, doneBtn()], true);
  if (!versionsAvailable) return;
  if (x.type === 'ideaboard')
    list.before(h('p', { className: 'muted' }, 'A board\u2019s history holds its name. Every note has a history of its own: right-click the note.'));
  const counts = x.type !== 'chapter';
  loadVersions(id)
    .then(all => {
      // Older versions of a record kept only text; they are listed but cannot be restored whole.
      const l = keepsTextOnly(x) ? all : all.filter(v => v.full),
        now = stateNow(x);
      list.replaceChildren(
        ...(l.length && differingFields(x.type, stateOf(x, l[0]), now).length
          ? [historyRow('Now', counts ? words(x.text) + ' words' : '', whatChanged(x, stateOf(x, l[0]), now))]
          : []),
        ...l.map((v, i) => {
          const when = new Date(v.t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }),
            older = l[i + 1];
          return historyRow(
            when,
            [counts ? v.w + ' words' : '', v.label].filter(Boolean).join(', '),
            older
              ? whatChanged(x, stateOf(x, older), stateOf(x, v))
              : h('p', {}, 'The earliest version kept.' + (v.text && counts ? ' It begins: ' + shortened(wordsFor(v.text).join(' ')) : '')),
            [
              makeButton('Preview', () => previewRecordVersion(x, v), 'small-button'),
              danger('Restore', async () => {
                if (await restoreVersion(id, v)) {
                  closeDialog();
                  render();
                  toast('Restored the version from ' + when);
                }
              }, 'small-button')
            ]
          );
        }),
        ...(l.length ? [] : [h('small', {}, 'No earlier versions yet. One is kept when you start editing, then every few minutes.')])
      );
    })
    .catch(() => list.replaceChildren(h('small', {}, 'Could not load history.')));
}
const currentFormat = (v, marks = v) => (marks.fmt3 ? v.text : escape3(marks.fmt2 ? v.text : legacyText(v.text)));
async function restoreVersion(id, v) {
  const x = records[id];
  if (!x) return false;
  if (!keepsTextOnly(x)) return restoreRecordVersion(id, v);
  await saveVersion(id, x.text, 'Before restore');
  setField(id, 'text', currentFormat(v));
  return true;
}
function previewRecordVersion(x, v) {
  const r = v.rec || {},
    d = h('div', { className: 'refdoc vprev' }),
    diff = versionDifferences(x, v);
  const kids = keepsTextOnly(x) ? [] : [h('h3', {}, r.name || 'Untitled')];
  if (r.subtitle) kids.push(h('p', {}, h('em', {}, r.subtitle)));
  if (r.synopsis) kids.push(h('p', {}, r.synopsis));
  if (r.aliases && r.aliases.length) kids.push(h('p', {}, 'Other names: ' + [].concat(r.aliases).join(', ')));
  if (diff.length && !keepsTextOnly(x)) kids.push(h('p', {}, h('small', {}, 'Differs from now in: ' + diff.join(', '))));
  d.append(...kids);
  if (x.type !== 'chapter' && v.text) {
    const body = h('div', {});
    body.innerHTML = markdownToHtml(
      x.type === 'idea' || (x.type === 'event' && !r.rich) ? plainToStored(v.text) : currentFormat(v, keepsTextOnly(x) ? v : r)
    );
    d.append(body);
  }
  openDialog(
    'Version from ' + new Date(v.t).toLocaleString(),
    [
      d,
      h(
        'div',
        { className: 'dact' },
        makeButton('Back', () => openRecordHistory(x.id)),
        makeButton(
          'Done',
          () => {
            closeDialog();
            render();
          },
          'on'
        )
      )
    ],
    true
  );
}
