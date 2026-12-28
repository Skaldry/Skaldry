// Comments on the page: click a commented passage, or press Ctrl+Shift+M with the cursor in it, to read, change,
// resolve or delete its comment beside the words. Revisit flags open the same way (revisit.js).
'use strict';

// The open card: { el, id, range }, for the first comment in it and where its words are.
let commentEdit = null;
function closeCommentCard() {
  if (commentEdit) commentEdit.el.remove();
  commentEdit = null;
}
// Below the passage, or above it when there is more room there, and under a flag's card on the same words.
function placeCommentCard() {
  if (!commentEdit || !commentEdit.range.getBoundingClientRect) return;
  const { el, range } = commentEdit,
    words = range.getBoundingClientRect(),
    flag = revisitCard && revisitCard.getBoundingClientRect(),
    under = Math.max(words.bottom, flag ? flag.bottom : 0) + 8,
    over = Math.min(words.top, flag ? flag.top : Infinity) - el.offsetHeight - 8,
    lowest = innerHeight - el.offsetHeight - 8;
  el.style.left = Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, words.left)) + 'px';
  el.style.top = Math.max(8, under > lowest && over >= 8 ? over : Math.min(lowest, under)) + 'px';
}
// The page can be redrawn while a comment is being written, when another window saves for one. The card stays as
// long as its words are still on the page.
function keepCommentCard() {
  if (!commentEdit) return;
  const now = commentPassages.find(p => p.comment.id === commentEdit.id);
  if (!now) return closeCommentCard();
  commentEdit.range = now.range;
  // The page has yet to scroll back to where it was.
  requestAnimationFrame(placeCommentCard);
}
// passages: the comments on the words clicked, usually one, as commentPassages lists them.
function openCommentCard(passages, write) {
  closeCommentCard();
  hideSelectionBar();
  if (commentCard) commentCard.remove();
  commentCard = null;
  const cursor = cursorNow(),
    finish = () => {
      closeCommentCard();
      putCursor(cursor);
    },
    change = fn => () => {
      finish();
      fn();
      refreshComments();
    };
  const boxes = passages.map(({ comment, sid }) => {
    // The record has what was typed since the shading was drawn.
    const live = (records[sid].comments || []).find(c => c.id === comment.id) || comment,
      box = commentBox(live.id, live.text, text => {
        updComment(sid, live.id, { text });
        // The panel lists the same comment.
        const listed = [...document.querySelectorAll('main .comment-text')].find(x => x.historyKey === box.historyKey);
        if (listed) listed.innerHTML = commentLines(text);
        placeCommentCard();
      });
    return { box, sid, id: live.id };
  });
  const el = h(
    'div',
    { className: 'comment-card comment-edit', role: 'dialog', 'aria-label': 'Comment' },
    boxes.map(({ box, sid, id }, i) =>
      h(
        'div',
        {},
        box,
        h(
          'div',
          { className: 'comment-actions' },
          makeButton('Delete', change(() => deleteComment(sid, id))),
          makeButton('Resolve', change(() => updComment(sid, id, { done: true }))),
          i === boxes.length - 1 ? makeButton('Done', finish, 'on') : null
        )
      )
    )
  );
  el.addEventListener('keydown', e => {
    if (e.isComposing || !(e.key === 'Escape' || (e.key === 'Enter' && modKey(e)))) return;
    e.preventDefault();
    e.stopPropagation();
    finish();
  });
  document.body.append(el);
  commentEdit = { el, id: passages[0].comment.id, range: passages[0].range };
  placeCommentCard();
  if (!write) return;
  const { box } = boxes[0],
    r = document.createRange(),
    s = getSelection();
  box.focus({ preventScroll: true });
  r.selectNodeContents(box);
  r.collapse(false);
  s.removeAllRanges();
  s.addRange(r);
}
function commentsAtCursor() {
  const s = getSelection();
  if (!s || !s.rangeCount || !s.isCollapsed) return [];
  return commentPassages.filter(p => p.ed.contains(s.anchorNode) && p.range.isPointInRange(s.anchorNode, s.anchorOffset));
}
// Ctrl+Shift+M and Edit > Add comment: opens the comment the cursor is in, or adds a new one.
function commentHere() {
  if (commentEdit && commentEdit.el.contains(document.activeElement)) return;
  const here = commentsAtCursor();
  here.length ? openCommentCard(here, true) : addComment();
}

// Clicking a commented passage opens its card. Typing in the text or clicking anywhere else closes it.
document.addEventListener('click', e => {
  if (!e.target.isConnected || e.target.closest('.comment-edit, .mp')) return;
  const here = e.target.closest('.prose[data-sid]') && !e.target.closest('.wl') ? commentsAtCursor() : [];
  here.length ? openCommentCard(here, false) : closeCommentCard();
});
document.addEventListener(
  'keydown',
  e => {
    if (commentEdit && !commentEdit.el.contains(e.target)) closeCommentCard();
  },
  true
);
// Scrolling closes it too, unless you are writing in it: then it follows its words.
document.addEventListener(
  'scroll',
  e => {
    if (!commentEdit || (e.target.closest && e.target.closest('.comment-edit, .mp'))) return;
    commentEdit.el.contains(document.activeElement) ? placeCommentCard() : closeCommentCard();
  },
  true
);
addEventListener('resize', placeCommentCard);
