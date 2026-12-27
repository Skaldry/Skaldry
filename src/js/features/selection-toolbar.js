// A small toolbar that appears above selected text in an editor, for quick formatting and comments.
// The full toolbar is in View > Formatting toolbar for people who want it always visible.
'use strict';

let selectionBar = null;
function hideSelectionBar() {
  if (selectionBar) {
    selectionBar.remove();
    selectionBar = null;
  }
}
function showSelectionBar() {
  const sel = getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return hideSelectionBar();
  const editorEl =
    sel.anchorNode &&
    (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement).closest('.prose');
  if (!editorEl || !editorEl.isContentEditable) return hideSelectionBar();
  const keep = e => e.preventDefault(),
    tool = (html, label, fn) => {
      const b = h('button', {
        className: 'format-button',
        title: label,
        'aria-label': label,
        onmousedown: keep,
        onclick: fn
      });
      b.innerHTML = html;
      return b;
    },
    sceneId = editorEl.dataset.sid;
  hideSelectionBar();
  selectionBar = h(
    'div',
    {
      className: 'selection-bar',
      role: 'toolbar',
      'aria-label': 'Format selection'
    },
    tool('<strong>B</strong>', 'Bold (Ctrl+B)', () => applyFormat('bold')),
    tool('<em>I</em>', 'Italic (Ctrl+I)', () => applyFormat('italic')),
    tool('<u>U</u>', 'Underline (Ctrl+U)', () => applyFormat('underline')),
    tool('<s>S</s>', 'Strikethrough', () => applyFormat('strikeThrough')),
    h('span', {
      className: 'toolbar-separator'
    }),
    LINE_STYLES.map(([name, short, fn]) => tool(short, name, fn)),
    sceneId && records[sceneId] && records[sceneId].type === 'scene'
      ? [
          h('span', {
            className: 'toolbar-separator'
          }),
          tool('Comment', 'Add comment (Ctrl+Shift+M)', () => {
            hideSelectionBar();
            addComment(sceneId);
          }),
          view === 'Write'
            ? tool('Revisit', 'Flag for revisit (Ctrl+Shift+R)', () => {
                hideSelectionBar();
                flagSelection();
              })
            : null
        ]
      : editorEl.classList.contains('free-write')
        ? [
            h('span', {
              className: 'toolbar-separator'
            }),
            tool('Make scene', 'Make a scene from the selected text', () => {
              const range = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
              hideSelectionBar();
              if (range) makeSceneDialog(range);
            })
          ]
        : null,
    canSendToIdeas()
      ? tool(
          'Idea board',
          'Send to idea board (Ctrl+Shift+P)',
          sendToIdeas
        )
      : null
  );
  document.body.append(selectionBar);
  const r = sel.getRangeAt(0).getBoundingClientRect(),
    w = selectionBar.offsetWidth || 260;
  selectionBar.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  selectionBar.style.top = Math.max(8, r.top - (selectionBar.offsetHeight || 36) - 8) + 'px';
}
