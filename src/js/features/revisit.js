// Revisit flags: mark a passage, a scene or a chapter to come back to, with an optional note.
// Flags are kept beside the text, the way comments are, in the record's "revisit" list, so the
// manuscript itself is never changed and exports are unaffected. A passage flag remembers the first
// and last characters of the passage (spaces left out) and is found again with the same matching
// Free write uses. A flag with no passage covers the whole scene or chapter. Resolved flags are kept
// and shown only when "Show resolved" is on in the Revisit view.
'use strict';

const REVISIT_SNIP = 30; // characters kept from each end of a flagged passage
const openFlags = x => ((x && x.revisit) || []).filter(f => !f.done);
const wholeFlag = x => openFlags(x).find(f => !f.a);
function updRevisit(id, fid, patch) {
  setField(
    id,
    'revisit',
    (records[id].revisit || []).map(f => (f.id === fid ? { ...f, ...patch } : f))
  );
}
function removeRevisit(id, fid) {
  setField(
    id,
    'revisit',
    (records[id].revisit || []).filter(f => f.id !== fid)
  );
}
function addRevisit(id, flag) {
  const f = { id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), note: '', t: Date.now(), done: false, ...flag };
  setField(id, 'revisit', [...(records[id].revisit || []), f]);
  return f;
}

// --- flagging ---
// Flags the selected text in a scene. Returns false when there is nothing to flag.
function flagSelection() {
  const sl = getSelection(),
    ed = sl && sl.rangeCount && sl.anchorNode && sl.anchorNode.parentElement
      ? sl.anchorNode.parentElement.closest('.prose[data-sid]')
      : null,
    scene = ed && records[ed.dataset.sid];
  if (view !== 'Write' || !scene || scene.type !== 'scene' || ed.classList.contains('free-write')) {
    toast('Select text in a scene to flag it.');
    return false;
  }
  if (sl.isCollapsed || !ed.contains(sl.focusNode)) {
    toast('Select the text to flag first. To flag the whole scene, use its \u22ef menu.');
    return false;
  }
  const range = sl.getRangeAt(0),
    plain = squash(range.toString());
  if (!plain) return false;
  const f = addRevisit(scene.id, {
    a: plain.slice(0, REVISIT_SNIP),
    z: plain.slice(-REVISIT_SNIP),
    n: plain.length,
    q: clip(range.toString().replace(/\s+/g, ' ').trim(), 120)
  });
  sl.collapseToEnd();
  paintRevisitHL();
  markRevisitNav();
  const hit = revisitPassages.find(p => p.flag.id === f.id);
  if (hit) showRevisitCard(hit, true);
  return true;
}
// A flag on a whole scene or chapter, from its ⋯ menu.
function flagWholeDialog(x) {
  const note = h('textarea', { className: 'revisit-note', rows: 3, placeholder: 'Add a note (optional)', ariaLabel: 'Note' });
  const done = () => {
    addRevisit(x.id, { a: '', z: '', q: '', note: note.value.trim() });
    closeDialog();
    render();
    toast((x.type === 'chapter' ? 'Chapter' : 'Scene') + ' flagged to revisit.');
  };
  openDialog('Flag \u201c' + clip(x.name || '', 40) + '\u201d to revisit', [
    note,
    h(
      'div',
      { className: 'dact' },
      makeButton('Cancel', closeDialog),
      makeButton('Flag', done, 'on')
    )
  ]);
  requestAnimationFrame(() => note.focus());
}
// The ⋯ menu item for a scene or chapter page.
function revisitMenuItem(x) {
  const w = wholeFlag(x),
    kind = x.type === 'chapter' ? 'chapter' : 'scene';
  return w
    ? ['Resolve ' + kind + ' flag', () => (updRevisit(x.id, w.id, { done: true }), render())]
    : ['Flag ' + kind + ' to revisit\u2026', () => flagWholeDialog(x)];
}

// --- the highlight ---
let revisitPassages = [];
function paintRevisitHL() {
  revisitPassages = [];
  if (view === 'Write')
    document.querySelectorAll('main .prose[data-sid]:not(.free-write)').forEach(ed => {
      const x = records[ed.dataset.sid],
        flags = openFlags(x).filter(f => f.a);
      if (!flags.length) return;
      const map = freeWriteChars(ed);
      for (const flag of flags) {
        const range = movedRange(ed, flag, map);
        if (range) revisitPassages.push({ range, flag, sid: x.id, ed });
      }
    });
  setHL('revisit', revisitPassages.map(p => p.range));
  if (uiState.jumpFlag) {
    const p = revisitPassages.find(q => q.flag.id === uiState.jumpFlag);
    uiState.jumpFlag = null;
    if (p) {
      p.ed.focus();
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(p.range.cloneRange());
      const el = p.range.startContainer.parentElement;
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' });
    } else toast('That passage has changed, so it can\u2019t be found. The flag is still listed under Revisit.');
  }
}
const revisitAtCaret = (node, offset) =>
  revisitPassages.find(p => {
    try {
      return p.range.isPointInRange(node, offset);
    } catch (e) {
      return false;
    }
  });

// --- the card: just the note and Resolve ---
let revisitCard = null;
function closeRevisitCard() {
  if (revisitCard) revisitCard.remove();
  revisitCard = null;
}
function showRevisitCard(p, focusNote) {
  closeRevisitCard();
  const note = h('textarea', {
    className: 'revisit-note',
    rows: 2,
    placeholder: 'Add a note',
    ariaLabel: 'Note',
    value: p.flag.note || ''
  });
  note.oninput = () => updRevisit(p.sid, p.flag.id, { note: note.value });
  note.onkeydown = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeRevisitCard();
      p.ed.focus();
    }
  };
  revisitCard = h(
    'div',
    { className: 'comment-card revisit-card', role: 'dialog', 'aria-label': 'Revisit flag', 'data-id': p.flag.id },
    note,
    h(
      'div',
      { className: 'revisit-actions' },
      makeButton('Resolve', () => {
        updRevisit(p.sid, p.flag.id, { done: true });
        closeRevisitCard();
        paintRevisitHL();
        markRevisitNav();
      })
    )
  );
  document.body.append(revisitCard);
  const r = p.range.getBoundingClientRect ? p.range.getBoundingClientRect() : { left: 0, bottom: 0 },
    w = revisitCard.offsetWidth || 280;
  revisitCard.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
  revisitCard.style.top = Math.min(innerHeight - 120, r.bottom + 8) + 'px';
  if (focusNote) requestAnimationFrame(() => note.focus({ preventScroll: true }));
}
// Clicking inside a flagged passage opens its card; typing, scrolling or clicking elsewhere closes it.
document.addEventListener('click', e => {
  if (!e.target.isConnected || (revisitCard && revisitCard.contains(e.target))) return;
  const ed = e.target.closest && e.target.closest('.prose[data-sid]');
  const sl = getSelection();
  if (!ed || !revisitPassages.length || !sl || !sl.isCollapsed || !sl.rangeCount) return closeRevisitCard();
  const p = revisitAtCaret(sl.anchorNode, sl.anchorOffset);
  if (!p) return closeRevisitCard();
  if (!revisitCard || revisitCard.dataset.id !== p.flag.id) showRevisitCard(p, false);
});
document.addEventListener(
  'keydown',
  e => {
    if (revisitCard && !revisitCard.contains(e.target)) closeRevisitCard();
  },
  true
);
document.addEventListener('scroll', e => {
  if (revisitCard && !revisitCard.contains(e.target)) closeRevisitCard();
}, true);

// Right-click on a flagged passage, with no text selected, offers the flag's options.
document.addEventListener(
  'contextmenu',
  e => {
    const ed = e.target.closest && e.target.closest('.prose[data-sid]'),
      sl = getSelection();
    if (!ed || view !== 'Write' || !revisitPassages.length || (sl && !sl.isCollapsed)) return;
    const at = caretAt(e.clientX, e.clientY),
      p = at && revisitAtCaret(at.startContainer, at.startOffset);
    if (!p) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    freeWriteMenu(e, [
      [p.flag.note ? 'Edit note' : 'Add note', () => showRevisitCard(p, true)],
      ['Resolve flag', () => (updRevisit(p.sid, p.flag.id, { done: true }), paintRevisitHL(), markRevisitNav())],
      ['Remove flag', () => (removeRevisit(p.sid, p.flag.id), paintRevisitHL(), markRevisitNav())],
      '-',
      ['Make task\u2026', () => taskFromFlag(records[p.sid], p.flag)]
    ]);
  },
  true
);

// Ctrl+Alt+R flags the selected text.
document.addEventListener(
  'keydown',
  e => {
    if (!(e.ctrlKey || e.metaKey) || !e.altKey || e.shiftKey || e.key.toLowerCase() !== 'r' || view !== 'Write') return;
    e.preventDefault();
    e.stopPropagation();
    flagSelection();
  },
  true
);

// --- the flag beside flagged scenes and chapters in the Write list ---
const REVISIT_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 17V3.5M5.5 4h8.5l-2 3.25 2 3.25H5.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
function markRevisitNav() {
  const m = $('main');
  if (!m || view !== 'Write') return;
  m.querySelectorAll('nav [data-id]').forEach(b => {
    const n = openFlags(records[b.dataset.id]).length,
      old = b.querySelector('.revisit-mark');
    if (!n) return old && old.remove();
    const tip = n === 1 ? '1 flag to revisit' : n + ' flags to revisit';
    if (old) return (old.title = tip);
    const s = h('span', { className: 'revisit-mark', title: tip, 'aria-label': tip });
    s.innerHTML = REVISIT_ICON;
    const count = b.querySelector('.item-count');
    count ? count.before(s) : b.append(s);
  });
}
function decorateRevisit() {
  if (revisitCard && !revisitCard.isConnected) revisitCard = null;
  closeRevisitCard();
  paintRevisitHL();
  markRevisitNav();
}

// --- the Revisit view ---
// Everything flagged to revisit, in book order.
function revisitView(main) {
  const showDone = !!uiState.revisitDone,
    pick = x => ((x && x.revisit) || []).filter(f => showDone || !f.done),
    chapters = bookChapters(),
    groups = [];
  for (const c of chapters) {
    const rows = [...pick(c).map(f => [c, f]), ...chapterScenes(c.id).flatMap(s => pick(s).map(f => [s, f]))];
    if (rows.length) groups.push([c, rows]);
  }
  const loose = unassignedScenes(),
    looseRows = loose.flatMap(s => pick(s).map(f => [s, f]));
  if (looseRows.length) groups.push([null, looseRows]);
  // Counts cover what this page can show: the open book's chapters and scenes, and scenes with no chapter.
  const shown = [...chapters, ...chapters.flatMap(c => chapterScenes(c.id)), ...loose],
    all = shown.reduce((n, x) => n + openFlags(x).length, 0),
    resolved = shown.reduce((n, x) => n + (x.revisit || []).filter(f => f.done).length, 0);
  const row = (x, f) =>
    h(
      'div',
      { className: 'revisit-row' + (f.done ? ' done' : '') },
      h(
        'button',
        {
          className: 'linkish revisit-where',
          title: f.a ? 'Show this passage' : 'Open',
          onclick: () => {
            if (f.a && !f.done) uiState.jumpFlag = f.id;
            openRecord(x.id);
          }
        },
        x.type === 'chapter' ? 'Whole chapter' : x.name || 'Untitled scene'
      ),
      f.a
        ? h('div', { className: 'revisit-quote muted' }, '\u201c' + f.q + '\u201d')
        : x.type === 'scene'
          ? h('div', { className: 'revisit-quote muted' }, 'Whole scene')
          : null,
      (() => {
        const n = h('textarea', {
          className: 'revisit-note',
          rows: 1,
          placeholder: 'Add a note',
          ariaLabel: 'Note',
          value: f.note || ''
        });
        n.oninput = () => {
          updRevisit(x.id, f.id, { note: n.value });
          autoGrow(n);
        };
        return n;
      })(),
      h(
        'div',
        { className: 'revisit-actions' },
        makeButton(f.done ? 'Reopen' : 'Resolve', () => (updRevisit(x.id, f.id, { done: !f.done }), render())),
        f.done ? null : makeButton('Make task', () => taskFromFlag(x, f)),
        f.done ? makeButton('Remove', () => (removeRevisit(x.id, f.id), render())) : null
      )
    );
  const page = h(
    'div',
    { className: 'page revisit-page' },
    h(
      'div',
      { className: 'record-header compact' },
      h('h1', { className: 'title' }, 'Revisit'),
      h(
        'div',
        { className: 'stats' },
        h('span', {}, h('strong', {}, String(all)), all === 1 ? ' flag to revisit' : ' flags to revisit'),
        resolved
          ? h(
              'label',
              { className: 'ck revisit-switch' },
              h('input', {
                type: 'checkbox',
                checked: showDone,
                onchange: e => {
                  uiState.revisitDone = e.target.checked;
                  render();
                }
              }),
              'Show resolved (' + resolved + ')'
            )
          : null
      )
    ),
    groups.length
      ? groups.map(([c, rows]) =>
          h(
            'div',
            { className: 'revisit-group' },
            h('h3', { className: 'sec' }, c ? chapterLabel(c) : 'Not in a chapter'),
            rows.map(([x, f]) => row(x, f))
          )
        )
      : h(
          'p',
          { className: 'muted revisit-empty' },
          'Nothing to revisit. Select text in a scene and press Ctrl+Alt+R, or right-click it, to flag it. A whole scene or chapter can be flagged from its \u22ef menu.'
        )
  );
  main.append(h('section', {}, page));
  requestAnimationFrame(() => page.querySelectorAll('textarea.revisit-note').forEach(autoGrow));
}
