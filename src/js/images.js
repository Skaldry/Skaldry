// Images and character photos.
'use strict';

function loadAssets() {
  return Promise.resolve(
    ready && store.canAssets
      ? {
          upload: f => store.putAsset(f)
        }
      : null
  );
}
const imgHtml = id =>
  '<div class="img" contenteditable="false" data-img="' +
  id +
  '"><img src="' +
  assetUrl(id) +
  '" alt=""></div>';
async function uploadImage(f) {
  if (!f || !/^image\//.test(f.type)) {
    toast('That file is not an image');
    return null;
  }
  const a = await loadAssets();
  if (!a) {
    toast('Open a project to add images');
    return null;
  }
  try {
    setStatus('Saving');
    const r = await a.upload(f);
    setStatus('Saved');
    return r.id;
  } catch (e) {
    setStatus('Saved');
    toast((e && e.message) || 'The upload failed. Try again.');
    return null;
  }
}
function pickFile(fn) {
  const i = h('input', {
    type: 'file',
    accept: 'image/*',
    onchange: () => {
      const f = i.files && i.files[0];
      if (f) fn(f);
    }
  });
  i.click();
}
async function placeImage(f, ed, ev) {
  let r = null;
  try {
    if (ev && document.caretRangeFromPoint) r = document.caretRangeFromPoint(ev.clientX, ev.clientY);
    else if (lastEditor === ed && lastSelection) r = lastSelection.cloneRange();
  } catch (e) {}
  const id = await uploadImage(f);
  if (!id || !ed.isConnected) return;
  ed.focus();
  const s = getSelection();
  if (r && ed.contains(r.startContainer)) {
    s.removeAllRanges();
    s.addRange(r);
  } else {
    const e = document.createRange();
    e.selectNodeContents(ed);
    e.collapse(false);
    s.removeAllRanges();
    s.addRange(e);
  }
  editStarts(ed);
  document.execCommand('insertHTML', false, imgHtml(id) + '<div><br></div>');
  ed.dispatchEvent(
    new Event('input', {
      bubbles: true
    })
  );
}
const canInsertImage = () => !!(lastEditor && lastEditor.isConnected && lastEditor.dataset.images === '1');
function insertImageMenu() {
  const ed = lastEditor;
  if (ed && ed.dataset.images === '1') pickFile(f => placeImage(f, ed));
}
const IMAGE_PLACEHOLDER =
  'Images can go in character, plot, location, note, fact and template pages. Scenes and chapters stay text only.';
const assetUrl = id => store.assetUrl(id);
