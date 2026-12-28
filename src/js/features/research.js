// Research: documents, PDFs, images, audio, video and web links kept with the project. A document is a
// page to write on and nothing else. Files are copied into the project's assets folder, links store their
// address, and both have a page for notes. Any research item can sit beside a scene in the reference panel.
'use strict';

const RESEARCH_FILE_TYPES = 'image/*,application/pdf,audio/*,video/*';

// A research item with no file and no address. Items made with a category's + have always been saved this way.
const isDocument = record =>
  record.type === 'research' && record.kind !== 'link' && !record.asset && !record.mime && !record.fileName;

function researchKind(record) {
  if (record.kind === 'link') return 'link';
  if (isDocument(record)) return 'document';
  const mime = record.mime || '';
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  return 'file';
}

function openExternalLink(url) {
  if (!/^https?:\/\//i.test(url))
    return toast('Only web addresses starting with http or https can be opened');
  if (tauri && tauri.opener && tauri.opener.openUrl) tauri.opener.openUrl(url);
  else window.open(url, '_blank', 'noopener');
}

function revealResearchFile(record) {
  const path = store.assetPath && store.assetPath(record.asset);
  if (path && tauri && tauri.opener && tauri.opener.revealItemInDir) tauri.opener.revealItemInDir(path);
  else toast('Showing files in their folder works in the desktop app');
}

// Opens a record in the reference panel on Write.
function openBeside(record) {
  uiState.ref = record.id;
  view = 'Write';
  render();
}
const besideButton = (record, className) =>
  makeButton('Open beside a scene', () => openBeside(record), className);

// The file or link at the top of a research item's page.
function researchPreview(record) {
  const kind = researchKind(record),
    src = record.asset ? store.assetUrl(record.asset) : '';
  let view;
  if (kind === 'link')
    view = h(
      'div',
      { className: 'research-link' },
      h('span', { className: 'research-url' }, record.url || 'No address'),
      makeButton('Open in browser', () => openExternalLink(record.url || ''), 'on')
    );
  else if (!src)
    view = h('p', { className: 'muted' }, 'This file is missing from the project\u2019s assets folder.');
  else if (kind === 'image') view = h('img', { className: 'research-image', src, alt: record.name });
  else if (kind === 'pdf') view = h('iframe', { className: 'research-pdf', src, title: record.name });
  else if (kind === 'audio') view = h('audio', { controls: true, src, className: 'research-media' });
  else if (kind === 'video') view = h('video', { controls: true, src, className: 'research-media' });
  else view = h('p', {}, record.fileName || record.name);
  return h(
    'div',
    { className: 'research-preview research-' + kind },
    // Above the file: its name, Show in folder, and Open beside a scene (the reference panel).
    h(
      'div',
      { className: 'research-actions' },
      kind !== 'link' && record.asset ? h('small', { className: 'research-file-name' }, record.fileName || '') : null,
      h('span', { className: 'research-actions-gap' }),
      kind !== 'link' && record.asset ? makeButton('Show in folder', () => revealResearchFile(record), 'small-button') : null,
      besideButton(record, 'small-button')
    ),
    view
  );
}

async function addResearchFiles(choose) {
  const input = h('input', { type: 'file', accept: RESEARCH_FILE_TYPES, multiple: true });
  input.onchange = async () => {
    let last = null;
    for (const file of [...(input.files || [])]) {
      try {
        const { id } = await store.putAsset(file);
        last = createRecord('research', {
          name: file.name.replace(/\.[^.]+$/, ''),
          kind: 'file',
          asset: id,
          mime: file.type,
          fileName: file.name,
          cat: uiState.researchCategory || ''
        });
      } catch (e) {
        toast('Could not add ' + file.name + ': ' + (e.message || e));
      }
    }
    if (last) choose(last);
  };
  input.click();
}

function addResearchLink(choose) {
  const url = h('input', { type: 'url', placeholder: 'https://', ariaLabel: 'Web address' }),
    name = h('input', { placeholder: 'Title (optional)', ariaLabel: 'Title' });
  const add = () => {
    const address = url.value.trim();
    if (!/^https?:\/\/\S+$/i.test(address))
      return toast('Enter a web address starting with http:// or https://');
    let title = name.value.trim();
    if (!title) {
      try {
        title = new URL(address).hostname.replace(/^www\./, '');
      } catch (e) {
        title = address;
      }
    }
    closeDialog();
    choose(createRecord('research', { name: title, kind: 'link', url: address }));
  };
  url.onkeydown = name.onkeydown = e => {
    if (e.key === 'Enter') add();
  };
  openDialog('Add a web link', [
    h('label', {}, 'Address', url),
    h('label', {}, 'Title', name),
    h('div', { className: 'dact' }, makeButton('Cancel', closeDialog), makeButton('Add link', add, 'on'))
  ]);
  requestAnimationFrame(() => url.focus());
}
