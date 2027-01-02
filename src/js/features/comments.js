// Comments on scenes and research documents, kept out of exports.
'use strict';

const openComments = s => (s.comments || []).filter(c => !c.done);
const takesComments = x => !!x && !x.trashed && (x.type === 'scene' || isDocument(x));
// The record on screen, on the two screens that have comments.
const commentPage = () => (view === 'Write' || view === 'Research' ? records[uiState[view]] : null);
const commentEditors = () => (commentPage() ? sceneEditors() : []);
// On selected words, the new comment opens beside them. With nothing selected it is about the whole scene or
// document, and is written in the panel.
function addComment(sid) {
  const page = commentPage(),
    sl = getSelection(),
    chosen = sl && sl.rangeCount && !sl.isCollapsed ? sl.getRangeAt(0).cloneRange() : null,
    ed = chosen && commentEditors().find(x => x.contains(sl.anchorNode)),
    scene = page && records[sid || (ed && ed.dataset.sid) || page.id];
  if (!takesComments(scene)) {
    toast(
      page && page.type === 'chapter'
        ? 'Select text in a scene to comment on it. To comment on a whole scene, open the scene.'
        : 'Open a scene or a research document to add a comment'
    );
    return;
  }
  const q = ed ? sl.toString().trim().replace(/\s+/g, ' ').slice(0, 300) : '';
  const c = {
    id: 'c' + Date.now().toString(36),
    q,
    text: '',
    t: Date.now(),
    done: false,
    ...(q ? whereaboutsOf(ed, chosen, q) : {})
  };
  setField(scene.id, 'comments', [...(scene.comments || []), c]);
  if (q) {
    sl.collapseToEnd();
    refreshComments();
    openCommentCard([{ range: chosen, comment: c, sid: scene.id, ed }], true);
    return;
  }
  uiState.cfocus = c.id;
  if (view === 'Write') setPref('panelOpen', { ...(prefs.panelOpen || {}), comments: true });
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
// Deleting can be taken back from the message that follows it.
function deleteComment(sid, cid) {
  const list = records[sid].comments || [],
    at = list.findIndex(c => c.id === cid);
  if (at < 0) return;
  setField(
    sid,
    'comments',
    list.filter(c => c.id !== cid)
  );
  toast('Comment deleted', 'Undo', () => {
    const now = (records[sid] && records[sid].comments) || [];
    if (!records[sid] || now.some(c => c.id === cid)) return;
    setField(sid, 'comments', [...now.slice(0, at), list[at], ...now.slice(at)]);
    render();
  });
}
// Redraws the list in the panel and the shading, and leaves the page and its cursor alone.
function refreshComments() {
  const list = document.querySelector('main .comments'),
    page = commentPage();
  if (list && takesComments(page)) list.replaceWith(commentsPanel(page));
  paintCommentHL();
}
// --- finding a comment's words again ---
// The same words can come up many times in a scene, so a comment also keeps the letters on either side of them and
// how far in they were. Spaces are left out, since paragraph breaks don't read the same way in every browser.
const AROUND = 40,
  // This many letters beside the words still have to match, or the words are taken to be gone.
  SURE = 12;
const whereabouts = (flat, at, n) => ({
  before: flat.slice(Math.max(0, at - AROUND), at),
  after: flat.slice(at + n, at + n + AROUND),
  at
});
const lowered = s => (s.toLowerCase().length === s.length ? s.toLowerCase() : s);
function whereaboutsOf(ed, range, q) {
  const start = document.createRange();
  start.selectNodeContents(ed);
  start.setEnd(range.startContainer, range.startOffset);
  return whereabouts(freeWriteChars(ed).flat, squash(start.toString()).length, squash(q).length);
}
// Every place the words stand, as numbers of letters from the start.
function placesOf(q, { flat, nodes, offs }) {
  const letters = lowered(squash(q)),
    text = lowered(flat),
    gaps = [],
    out = [];
  if (!letters) return out;
  for (const word of q.trim().split(/\s+/)) gaps.push((gaps[gaps.length - 1] || 0) + word.length);
  // Letters that sit together on the page can't stand for two words.
  const apart = i => nodes[i] !== nodes[i - 1] || offs[i] - offs[i - 1] > 1;
  for (let at = text.indexOf(letters); at >= 0; at = text.indexOf(letters, at + 1))
    if (gaps.slice(0, -1).every(n => apart(at + n))) out.push(at);
  return out;
}
// How many letters on both sides match. Being at the very start or end of the text again counts in full.
function likeness(comment, flat, at, n) {
  const now = whereabouts(flat, at, n),
    { before, after } = comment;
  let a = 0,
    z = 0;
  while (a < before.length && before.at(-1 - a) === now.before.at(-1 - a)) a++;
  while (z < after.length && after[z] === now.after[z]) z++;
  if (a === before.length && a === now.before.length) a = AROUND;
  if (z === after.length && z === now.after.length) z = AROUND;
  return a + z;
}
// Where a comment's words are in an open editor. They can run over several paragraphs or through italics and
// links, and in a longer passage the middle can have been edited since. Comments made before the letters around
// them were kept are on the first place their words come up.
function commentRange(ed, comment, map = freeWriteChars(ed)) {
  const { q } = comment;
  if (!q) return null;
  const known = comment.before !== undefined,
    whole = !known && findRanges([ed], q)[0];
  if (whole) return whole;
  const letters = squash(q),
    { flat, nodes, offs } = map,
    places = placesOf(q, map);
  let at = places[0];
  if (known && places.length) {
    const far = place => Math.abs(place - comment.at),
      [best] = places
        .map(place => ({ place, like: likeness(comment, flat, place, letters.length) }))
        .sort((a, b) => b.like - a.like || far(a.place) - far(b.place));
    // A longer passage that stands in one place only is that passage, whatever is around it now.
    if (best.like < SURE && !(places.length === 1 && letters.length >= REVISIT_SNIP)) return null;
    at = best.place;
  }
  if (at !== undefined) {
    const end = at + letters.length - 1,
      r = document.createRange();
    r.setStart(nodes[at], offs[at]);
    r.setEnd(nodes[end], offs[end] + 1);
    return r;
  }
  return letters.length < REVISIT_SNIP * 2
    ? null
    : movedRange(ed, { a: letters.slice(0, REVISIT_SNIP), z: letters.slice(-REVISIT_SNIP), n: letters.length }, map);
}
// Editing the text around a comment's words changes what is beside them, so that is noted again as you write.
function followComments(ed) {
  const x = records[ed.dataset.sid];
  if (!ed.isConnected || !takesComments(x) || !(x.comments || []).some(c => c.before !== undefined)) return;
  const map = freeWriteChars(ed);
  let changed = false;
  const list = x.comments.map(c => {
    const range = c.before !== undefined && placesOf(c.q, map).length && commentRange(ed, c, map);
    if (!range) return c;
    const at = map.nodes.findIndex((n, i) => n === range.startContainer && map.offs[i] === range.startOffset),
      now = whereabouts(map.flat, at, squash(c.q).length);
    if (now.before === c.before && now.after === c.after && now.at === c.at) return c;
    changed = true;
    return { ...c, ...now };
  });
  if (changed) setField(x.id, 'comments', list);
}
const followSoon = new Map();
document.addEventListener('input', e => {
  const ed = e.target.closest && e.target.closest('.prose[data-sid]');
  if (!ed) return;
  clearTimeout(followSoon.get(ed));
  followSoon.set(
    ed,
    setTimeout(() => {
      followSoon.delete(ed);
      followComments(ed);
    }, 300)
  );
});
function jumpTo(sid, comment) {
  const ed = document.querySelector('.prose[data-sid="' + sid + '"]');
  if (!ed || !comment.q) return;
  const r = commentRange(ed, comment);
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
    spellcheck: systemSpelling(),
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
              onclick: () => jumpTo(scene.id, (records[scene.id].comments || []).find(x => x.id === c.id) || c)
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
            deleteComment(scene.id, c.id);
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
// Highlights each open comment's passage, and remembers where they are for the cards.
let commentPassages = [];
function paintCommentHL() {
  commentPassages = [];
  for (const ed of commentEditors()) {
    const x = records[ed.dataset.sid],
      open = takesComments(x) ? openComments(x).filter(c => c.q) : [];
    if (!open.length) continue;
    const map = freeWriteChars(ed);
    for (const comment of open) {
      const range = commentRange(ed, comment, map);
      if (range) commentPassages.push({ range, comment, sid: x.id, ed });
    }
  }
  setHL(
    'comment',
    commentPassages.map(p => p.range)
  );
}

// Hovering a highlighted passage shows its comment. Clicking it opens the comment (comment-card.js).
let commentCard = null;
function showCommentCard(e) {
  const hit = !commentEdit && commentPassages.find(({ range }) =>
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
  // The record has what was written since the shading was drawn.
  const comment = (records[hit.sid].comments || []).find(c => c.id === hit.comment.id) || hit.comment;
  if (commentCard) commentCard.remove();
  commentCard = h(
    'div',
    { className: 'comment-card', role: 'tooltip', 'data-id': comment.id },
    h('p', {}, commentPlain(comment.text) || 'No comment text yet.'),
    h('small', { className: 'muted' }, new Date(comment.t).toLocaleDateString())
  );
  document.body.append(commentCard);
  const r = hit.range.getBoundingClientRect(),
    w = commentCard.offsetWidth || 260;
  commentCard.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
  commentCard.style.top = r.bottom + 8 + 'px';
}
