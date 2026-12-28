// The manuscript's version number, typed in by the author, and a status for all its scenes at once. In a
// series each book is a manuscript of its own.
'use strict';

// The book's own record in a series, otherwise the project's settings.
const manuscriptRecord = () => (seriesOn() && currentBook()) || projectSettings();
const manuscriptVersion = () => manuscriptRecord().version || '';
function setManuscriptVersion(version) {
  const record = manuscriptRecord();
  if (record.type === 'book') setField(record.id, 'version', version);
  else setProjectSetting('version', version);
}

// "Version 3 · In revision", under the Manuscript heading on Write. It opens the window below.
function manuscriptButton() {
  const list = bookScenes(),
    shared = sharedStatus(list),
    version = manuscriptVersion(),
    status = !list.length ? '' : shared === MIXED ? 'Mixed statuses' : statusLabel(shared),
    text = version ? ['Version ' + version, status].filter(Boolean).join(' \u00b7 ') : 'Version and status\u2026';
  return h(
    'button',
    {
      className: 'small-button manuscript-button',
      title: version ? text : 'Give the manuscript a version number, or set a status for all its scenes',
      onclick: openManuscriptDetails
    },
    text
  );
}

function openManuscriptDetails() {
  const list = bookScenes(),
    version = h('input', { value: manuscriptVersion(), maxLength: 20, placeholder: 'Such as 2 or 2.1' }),
    status = manyStatusField(list),
    save = () => {
      const typed = version.value.trim(),
        chosen = status.querySelector('select').value;
      closeDialog();
      if (typed !== manuscriptVersion()) setManuscriptVersion(typed);
      if (list.length && chosen !== MIXED) setStatuses(list, chosen);
      render();
    };
  version.onkeydown = e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    save();
  };
  openDialog(manuscriptRecord().type === 'book' ? manuscriptRecord().name : 'Manuscript', [
    h('label', {}, 'Version number', version),
    status,
    h(
      'small',
      {},
      list.length
        ? 'A status chosen here goes to every scene in the manuscript (' +
            formatNumber(list.length) +
            '). Unassigned scenes are left out.'
        : 'Once the manuscript has scenes, you can set their status here.'
    ),
    h('div', { className: 'dact' }, makeButton('Cancel', closeDialog), ' ', makeButton('Save', save, 'on'))
  ]);
  version.focus();
  version.select();
}
