// Comments on scenes and research documents, kept out of exports.
'use strict';

const openComments = s => (s.comments || []).filter(c => !c.done);
const takesComments = x => !!x && !x.trashed && (x.type === 'scene' || isDocument(x));
// The record on screen, on the two screens that have comments.
const commentPage = () => (view === 'Write' || view === 'Research' ? records[uiState[view]] : null);
function addComment(sid) {
  const page = commentPage(),
    scene = page && sid ? records[sid] : page;
  if (!takesComments(scene)) {
    toast('Open a scene or a research document to add a comment');
    return;
  }
  const sl = getSelection(),
    ed = document.querySelector('.prose[data-sid="' + scene.id + '"]');
  let q = '';
  if (sl && sl.rangeCount && !sl.isCollapsed && ed && ed.contains(sl.anchorNode))
    q = sl.toString().trim().replace(/\s+/g, ' ').slice(0, 300);
  const c = {
    id: 'c' + Date.now().toString(36),
    q,
    text: '',
    t: Date.now(),
    done: false
  };
  setField(scene.id, 'comments', [...(scene.comments || []), c]);
  if (scene !== page) {
    toast('Comment added to \u201c' + scene.name + '\u201d. Open the scene to read it.');
    return;
  }
  uiState.cfocus = c.id;
  // Drawing the page twice would lose the new comment's cursor.
  view === 'Research' || sideOpen() ? render() : setSide(true);
}
function updComment(sid, cid, patch) {
  setField(
    sid,
    'comments',
    (records[sid].comments || []).map(c =>
      c.id === cid
        ? {
            ...c,
            ...patch
          }
        : c
    )
  );
}
function jumpTo(sid, q) {
  const ed = document.querySelector('.prose[data-sid="' + sid + '"]');
  if (!ed || !q) return;
  const r = findRanges([ed], q)[0];
  if (!r) {
    toast('That passage is no longer in the text');
    return;
  }
  ed.focus();
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
  const el = r.startContainer.parentElement;
  if (el && el.scrollIntoView)
    el.scrollIntoView({
      block: 'center',
      behavior: 'smooth'
    });
}
// Comment text is kept as plain text, with [[Name]] for an @ link to an entry, the same way
// links are kept in the manuscript. Older comments without links open exactly as before.
function commentHtml(t) {
  return chips(escapeHtml(t || '')).replace(/\n/g, '<br>');
}
// For writing in, each line is a block of its own, which is what the Enter key makes too. Undo finds the cursor's
// place by counting lines, so the two have to match.
function commentLines(t) {
  const lines = (t || '').split('\n').map(l => chips(escapeHtml(l)));
  return lines.length < 2 ? lines[0] : lines.map(l => '<div>' + (l || '<br>') + '</div>').join('');
}
function commentText(el) {
  let out = '';
  const walk = n => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) out += c.data.replace(/\u00a0/g, ' ');
      else if (c.nodeType !== 1) continue;
      else if (c.classList.contains('wl')) out += '[[' + (c.dataset.link || c.textContent) + ']]';
      else if (c.tagName === 'BR') out += '\n';
      else {
        const block = /^(DIV|P)$/.test(c.tagName);
        if (block && out && !out.endsWith('\n')) out += '\n';
        walk(c);
      }
    }
  };
  walk(el);
  return out.replace(/\n$/, '');
}
const commentPlain = t => (t || '').replace(/\[\[([^\]\n]+)\]\]/g, '$1');
function commentBox(id, text, save) {
  const el = h('div', {
    className: 'comment-text',
    contentEditable: 'true',
    spellcheck: true,
    role: 'textbox',
    'aria-multiline': 'true',
    'aria-label': 'Comment',
    'data-ph': 'Write a comment. Type @ to link an entry.'
  });
  el.innerHTML = commentLines(text);
  trackEdits(el, 'comment ' + id, text || '');
  el.oninput = () => {
    const v = commentText(el);
    // An emptied box keeps a stray <br>; clear it so the hint shows again.
    if (!v && el.innerHTML) el.innerHTML = '';
    save(v);
  };
  // Ctrl+B, Ctrl+I and Ctrl+U would show formatting that a comment can't keep.
  el.addEventListener('beforeinput', e => /^format/.test(e.inputType) && e.preventDefault());
  el.onpaste = e => {
    e.preventDefault();
    pasteInto(el, (e.clipboardData || window.clipboardData).getData('text/plain'));
  };
  return el;
}
function commentsPanel(scene) {
  const list = scene.comments || [],
    open = list.filter(c => !c.done),
    done = list.filter(c => c.done),
    show = uiState.cdone === scene.id;
  const card = c => {
    const ta = commentBox(c.id, c.text, text => updComment(scene.id, c.id, { text }));
    if (uiState.cfocus === c.id) {
      uiState.cfocus = null;
      requestAnimationFrame(() => ta.focus());
    }
    return h(
      'div',
      {
        className: 'comment' + (c.done ? ' done' : '')
      },
      c.q
        ? h(
            'button',
            {
              className: 'comment-quote',
              title: 'Show this passage',
              onclick: () => jumpTo(scene.id, c.q)
            },
            '\u201c' + (c.q.length > 90 ? c.q.slice(0, 90) + '\u2026' : c.q) + '\u201d'
          )
        : h(
            'small',
            {
              className: 'muted'
            },
            scene.type === 'scene' ? 'On the whole scene' : 'On the whole document'
          ),
      ta,
      h(
        'div',
        {
          className: 'comment-actions'
        },
        h(
          'small',
          {
            className: 'muted'
          },
          new Date(c.t).toLocaleDateString()
        ),
        h(
          'span',
          {
            className: 'tools-end'
          },
          makeButton(c.done ? 'Reopen' : 'Resolve', () => {
            updComment(scene.id, c.id, {
              done: !c.done
            });
            render();
          }),
          makeButton('Delete', () => {
            setField(
              scene.id,
              'comments',
              (records[scene.id].comments || []).filter(x => x.id !== c.id)
            );
            render();
          })
        )
      )
    );
  };
  return h(
    'div',
    {
      className: 'comments'
    },
    h(
      'h3',
      {
        className: 'sec'
      },
      'Comments',
      open.length
        ? h(
            'small',
            {
              className: 'cnt'
            },
            ' ' + open.length
          )
        : null
    ),
    h(
      'button',
      {
        className: 'newb',
        onmousedown: e => e.preventDefault(),
        onclick: () => addComment(),
        title: 'Select text first to comment on it (Ctrl+Shift+M)'
      },
      'Add comment'
    ),
    open.map(card),
    done.length
      ? h(
          'button',
          {
            className: 'small-button',
            onclick: () => {
              uiState.cdone = show ? null : scene.id;
              render();
            }
          },
          (show ? 'Hide ' : 'Show ') + done.length + ' resolved'
        )
      : null,
    show ? done.map(card) : null
  );
}
// Highlights each open comment's passage, and remembers where they are for the hover card.
let commentPassages = [];
function paintCommentHL() {
  const scene = commentPage();
  commentPassages = [];
  if (!takesComments(scene)) {
    setHL('comment', null);
    return;
  }
  const editorEl = document.querySelector('.prose[data-sid="' + scene.id + '"]');
  if (!editorEl) return setHL('comment', null);
  for (const comment of openComments(scene)) {
    const range = findRanges([editorEl], comment.q)[0];
    if (range) commentPassages.push({ range, comment });
  }
  setHL(
    'comment',
    commentPassages.map(p => p.range)
  );
}

// Hovering a highlighted passage shows its comment.
let commentCard = null;
function showCommentCard(e) {
  const hit = commentPassages.find(({ range }) =>
    [...range.getClientRects()].some(
      r => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
    )
  );
  if (!hit) {
    if (commentCard) commentCard.remove();
    commentCard = null;
    return;
  }
  if (commentCard && commentCard.dataset.id === hit.comment.id) return;
  if (commentCard) commentCard.remove();
  commentCard = h(
    'div',
    { className: 'comment-card', role: 'tooltip', 'data-id': hit.comment.id },
    h('p', {}, commentPlain(hit.comment.text) || 'No comment text yet.'),
    h('small', { className: 'muted' }, new Date(hit.comment.t).toLocaleDateString())
  );
  document.body.append(commentCard);
  const r = hit.range.getBoundingClientRect(),
    w = commentCard.offsetWidth || 260;
  commentCard.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
  commentCard.style.top = r.bottom + 8 + 'px';
}
