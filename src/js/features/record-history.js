// Version history for every kind of record: a dialog that lists saved versions, previews one
// and restores it. Scenes use the History panel in the Write view instead.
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
// The fields a version has that differ from the record as it is now.
function versionDifferences(x, v) {
  const now = { ...x },
    then = { ...(v.rec || {}), text: v.text || '' };
  if (x.type === 'chapter') delete then.text;
  const keys = new Set([...Object.keys(now), ...Object.keys(then)]),
    out = [];
  for (const k of keys) {
    if (RESTORE_KEEP.has(k) || VERSION_SKIP.has(k) || /^fmt\d$/.test(k)) continue;
    if (k === 'text' && x.type === 'chapter') continue;
    const a = JSON.stringify(now[k] == null ? '' : now[k]),
      b = JSON.stringify(then[k] == null ? '' : then[k]);
    if (a !== b) out.push(HISTORY_FIELD_NAMES[k] || k.charAt(0).toUpperCase() + k.slice(1));
  }
  return [...new Set(out)];
}
// The record open on screen, for Edit > Version history. Research items count here too.
function historyTarget() {
  const x = currentRecord() || (view === CONCEPT_VIEW && storyConcept()) || (view === BOOK_PAGES_VIEW && records[uiState[view]]);
  if (x) return x;
  // On the idea board, the selected note. A card has nothing of its own to go back to.
  const note = view === IDEA_VIEW && ideaState().sel.length === 1 && records[ideaState().sel[0]],
    r = view === 'Research' ? records[uiState.Research] : note && !ideaEntry(note) && note;
  return r && !r.trashed ? r : null;
}
function openHistoryFor(x) {
  if (!x) return;
  if (x.type === 'scene') {
    openRecord(x.id);
    uiState.hist = x.id;
    return render();
  }
  openRecordHistory(x.id);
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
  loadVersions(id)
    .then(all => {
      // Older versions of a record kept only text; they are listed but cannot be restored whole.
      const l = all.filter(v => v.full);
      list.replaceChildren(
        ...l.map(v => {
          const when = new Date(v.t).toLocaleString(),
            diff = versionDifferences(x, v),
            named = v.rec && v.rec.name && v.rec.name !== x.name ? 'Named \u201c' + v.rec.name + '\u201d. ' : '';
          return h(
            'div',
            { className: 'row' },
            h(
              'div',
              {},
              h(
                'small',
                {},
                when + (x.type === 'chapter' ? '' : ', ' + v.w + ' words') + (v.label ? ', ' + v.label : '')
              ),
              h('p', {}, named + (diff.length ? 'Differs in: ' + diff.join(', ') + '.' : 'Same as now.'))
            ),
            makeButton('Preview', () => previewRecordVersion(x, v)),
            ' ',
            danger('Restore', async () => {
              if (await restoreRecordVersion(id, v)) {
                closeDialog();
                render();
                toast('Restored the version from ' + when);
              }
            })
          );
        }),
        ...(l.length ? [] : [h('small', {}, 'No earlier versions yet. One is kept when you start editing, then every few minutes.')])
      );
    })
    .catch(() => list.replaceChildren(h('small', {}, 'Could not load history.')));
}
function previewRecordVersion(x, v) {
  const r = v.rec || {},
    d = h('div', { className: 'refdoc vprev' }),
    diff = versionDifferences(x, v);
  const kids = [h('h3', {}, r.name || 'Untitled')];
  if (r.subtitle) kids.push(h('p', {}, h('em', {}, r.subtitle)));
  if (r.synopsis) kids.push(h('p', {}, r.synopsis));
  if (r.aliases && r.aliases.length) kids.push(h('p', {}, 'Other names: ' + [].concat(r.aliases).join(', ')));
  if (diff.length) kids.push(h('p', {}, h('small', {}, 'Differs from now in: ' + diff.join(', '))));
  d.append(...kids);
  if (x.type !== 'chapter' && v.text) {
    const body = h('div', {});
    body.innerHTML = markdownToHtml(
      x.type === 'idea' || (x.type === 'event' && !r.rich) ? plainToStored(v.text) : r.fmt3 ? v.text : escape3(r.fmt2 ? v.text : legacyText(v.text))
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
