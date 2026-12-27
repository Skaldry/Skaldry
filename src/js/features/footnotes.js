// Footnotes. In the text a footnote is a marker such as [^n4k2]; its wording is kept on the record in
// record.footnotes. The editor shows each marker as a small superscript number you can click to edit.
// On export the markers become numbered placeholders (see FOOTNOTE_OPEN), which each format turns into
// its own kind of note: real footnotes in Word, endnotes in EPUB and Page view, [^1] in Markdown.
'use strict';

const FOOTNOTE_MARKER = /\[\^([a-z0-9]+)\]/g;
// Private-use characters survive escaping and formatting, so they can carry a note number through export.
const FOOTNOTE_OPEN = '\ue000',
  FOOTNOTE_CLOSE = '\ue001',
  FOOTNOTE_PLACEHOLDER = /\ue000(\d+)\ue001/g;

// The notes of the export being built, in order: exportNotes[0] is note 1.
let exportNotes = [];

// Editor HTML: each marker becomes a superscript chip numbered in order of appearance.
function footnoteChips(html) {
  let n = 0;
  return html.replace(FOOTNOTE_MARKER, (marker, id) => {
    n++;
    return (
      '<sup class="footnote-ref" contenteditable="false" data-fn="' +
      id +
      '" title="Footnote ' +
      n +
      ' (click to edit)">' +
      n +
      '</sup>'
    );
  });
}

// Export: replaces a record's markers with numbered placeholders and collects their wording.
function numberFootnotes(text, record) {
  return String(text || '').replace(FOOTNOTE_MARKER, (marker, id) => {
    const wording = ((record && record.footnotes) || {})[id];
    if (wording == null) return '';
    exportNotes.push(wording);
    return FOOTNOTE_OPEN + exportNotes.length + FOOTNOTE_CLOSE;
  });
}

const footnoteSuperscripts = html => html.replace(FOOTNOTE_PLACEHOLDER, '<sup class="footnote">$1</sup>');

function markdownFootnotes(text) {
  const body = text.replace(FOOTNOTE_PLACEHOLDER, '[^$1]');
  return exportNotes.length
    ? body + '\n\n' + exportNotes.map((t, i) => '[^' + (i + 1) + ']: ' + t).join('\n')
    : body;
}

// Word: turns placeholders inside runs into footnote references, keeping the run's formatting.
function wordFootnoteReferences(documentXml) {
  return documentXml.replace(
    /<w:r>(<w:rPr>(?:(?!<\/w:rPr>).)*<\/w:rPr>)?<w:t xml:space="preserve">([^<]*)<\/w:t><\/w:r>/g,
    (run, props, text) => {
      if (!/\ue000\d+\ue001/.test(text)) return run;
      const plain = t =>
        t ? '<w:r>' + (props || '') + '<w:t xml:space="preserve">' + t + '</w:t></w:r>' : '';
      return text
        .split(/(\ue000\d+\ue001)/)
        .map(part => {
          const m = part.match(/^\ue000(\d+)\ue001$/);
          return m
            ? '<w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteReference w:id="' +
                m[1] +
                '"/></w:r>'
            : plain(part);
        })
        .join('');
    }
  );
}
function wordFootnotesPart(W) {
  const note = (id, inner) => '<w:footnote w:id="' + id + '">' + inner + '</w:footnote>';
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:footnotes ' +
    W +
    '>' +
    '<w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote>' +
    '<w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>' +
    exportNotes
      .map((t, i) =>
        note(
          i + 1,
          '<w:p><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:footnoteRef/></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve"> ' +
            escapeXml(t) +
            '</w:t></w:r></w:p>'
        )
      )
      .join('') +
    '</w:footnotes>'
  );
}

// --- editing ---
const newFootnoteId = () => 'n' + Math.random().toString(36).slice(2, 7);
function insertFootnote(editorEl) {
  const scene = records[editorEl.dataset.sid];
  if (!scene) return;
  const sl = getSelection(),
    kept = lastSelection && editorEl.contains(lastSelection.endContainer) ? lastSelection : null,
    picked = sl.rangeCount && editorEl.contains(sl.focusNode) ? sl.getRangeAt(0) : kept;
  if (!picked) return toast('Click where the footnote should go first.');
  // Selected words stay as they are, and the number goes right after the last one.
  const at = intoLines(editorEl, picked),
    end = at.endContainer;
  while (!at.collapsed && end.nodeType === 3 && at.endOffset > 0 && /\s/.test(end.data[at.endOffset - 1]))
    at.setEnd(end, at.endOffset - 1);
  at.collapse(false);
  editorEl.focus();
  const id = newFootnoteId();
  setField(scene.id, 'footnotes', { ...(scene.footnotes || {}), [id]: '' });
  replacePassage(editorEl, at, '[^' + id + ']');
  editFootnote(scene, id);
}

function editFootnote(record, id) {
  const box = h('textarea', {
    rows: 4,
    value: (record.footnotes || {})[id] || '',
    ariaLabel: 'Footnote text'
  });
  const save = () => {
    setField(record.id, 'footnotes', { ...(records[record.id].footnotes || {}), [id]: box.value.trim() });
    closeDialog();
    render();
  };
  openDialog('Footnote', [
    box,
    h(
      'div',
      { className: 'dact' },
      makeButton('Remove footnote', () => {
        const r = records[record.id],
          notes = { ...(r.footnotes || {}) };
        delete notes[id];
        setField(r.id, 'text', (r.text || '').split('[^' + id + ']').join(''));
        setField(r.id, 'footnotes', notes);
        closeDialog();
        render();
      }),
      makeButton('Cancel', closeDialog),
      makeButton('Save', save, 'on')
    )
  ]);
  requestAnimationFrame(() => box.focus());
}

// Clicking a footnote number in the editor opens it.
document.addEventListener('click', e => {
  const ref = e.target.closest && e.target.closest('.footnote-ref');
  if (!ref) return;
  const editorEl = ref.closest('[data-sid]'),
    record = editorEl && records[editorEl.dataset.sid];
  if (record) editFootnote(record, ref.dataset.fn);
});
