// Revisit flags: mark a passage, a scene or a chapter to come back to, with an optional note.
// Flags are kept beside the text, the way comments are, in the record's "revisit" list, so the
// manuscript itself is never changed and exports are unaffected. A passage flag remembers the first
// and last characters of the passage (spaces left out) and is found again with the same matching
// Free write uses. A flag with no passage covers the whole scene or chapter. Resolved flags are kept
// and listed under the Resolved tab of the Revisit view.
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
  const f = {
    id: 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    note: '',
    t: Date.now(),
    done: false,
    ...flag
  };
  setField(id, 'revisit', [...(records[id].revisit || []), f]);
  return f;
}

// --- flagging ---
// Flags the selected text in a scene. Returns false when there is nothing to flag.
function flagSelection() {
  const sl = getSelection(),
    ed =
      sl && sl.rangeCount && sl.anchorNode && sl.anchorNode.parentElement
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
  if (hit) showRevisitCard(hit, true, true);
  return true;
}
// A flag on a whole scene or chapter, from its ⋯ menu.
function flagWholeDialog(x) {
  const note = h('textarea', {
    className: 'revisit-note',
    rows: 3,
    placeholder: 'Add a note (optional)',
    ariaLabel: 'Note'
  });
  const done = () => {
    addRevisit(x.id, { a: '', z: '', q: '', note: note.value.trim() });
    closeDialog();
    render();
    toast((x.type === 'chapter' ? 'Chapter' : 'Scene') + ' flagged to revisit.');
  };
  openDialog('Flag \u201c' + clip(x.name || '', 40) + '\u201d to revisit', [
    note,
    h('div', { className: 'dact' }, makeButton('Cancel', closeDialog), makeButton('Flag', done, 'on'))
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
  setHL(
    'revisit',
    revisitPassages.map(p => p.range)
  );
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
    } else
      toast('That passage has changed, so it can\u2019t be found. The flag is still listed under Revisit.');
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

// --- the card: the note, with Done and Cancel (#43) ---
let revisitCard = null;
function closeRevisitCard() {
  if (revisitCard) revisitCard.remove();
  revisitCard = null;
}
// Done (or Ctrl+Enter) keeps the note and closes. Cancel puts the note back as it was, and on a flag
// made a moment ago it takes the flag off again. Esc closes and keeps what was typed.
function showRevisitCard(p, focusNote, fresh) {
  closeRevisitCard();
  // Read the flag from its record: a note saved since the shading was drawn lives there, not in p.flag.
  const live = ((records[p.sid] || {}).revisit || []).find(f => f.id === p.flag.id) || p.flag,
    before = live.note || '';
  const note = h('textarea', {
    className: 'revisit-note',
    rows: 2,
    placeholder: 'Add a note',
    ariaLabel: 'Note',
    value: before
  });
  note.oninput = () => updRevisit(p.sid, p.flag.id, { note: note.value });
  const finish = () => {
      closeRevisitCard();
      if (p.ed && p.ed.isConnected) p.ed.focus();
    },
    cancel = () => {
      if (fresh) removeRevisit(p.sid, p.flag.id);
      else if ((note.value || '') !== before) updRevisit(p.sid, p.flag.id, { note: before });
      paintRevisitHL();
      markRevisitNav();
      finish();
    };
  note.onkeydown = e => {
    if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      e.stopPropagation();
      finish();
    }
  };
  revisitCard = h(
    'div',
    {
      className: 'comment-card revisit-card',
      role: 'dialog',
      'aria-label': 'Revisit flag',
      'data-id': p.flag.id
    },
    note,
    h('div', { className: 'revisit-actions' }, makeButton('Cancel', cancel), makeButton('Done', finish, 'on'))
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
document.addEventListener(
  'scroll',
  e => {
    if (revisitCard && !revisitCard.contains(e.target)) closeRevisitCard();
  },
  true
);

// Right-click on a flagged passage, with no text selected, offers the usual edit commands and then
// the flag's options.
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
    textMenu(e, [
      ...editMenuItems(ed),
      '-',
      [p.flag.note ? 'Edit note' : 'Add note', () => showRevisitCard(p, true)],
      [
        'Resolve flag',
        () => (updRevisit(p.sid, p.flag.id, { done: true }), paintRevisitHL(), markRevisitNav())
      ],
      ['Remove flag', () => (removeRevisit(p.sid, p.flag.id), paintRevisitHL(), markRevisitNav())],
      '-',
      ['Make task\u2026', () => taskFromFlag(records[p.sid], p.flag)]
    ]);
  },
  true
);

// Ctrl+Shift+R flags the selected text.
document.addEventListener(
  'keydown',
  e => {
    if (!appKey(e, 'r') || view !== 'Write') return;
    e.preventDefault();
    e.stopPropagation();
    flagSelection();
  },
  true
);

// --- the flag beside flagged scenes and chapters in the Write list ---
const REVISIT_ICON =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.5 17V3.5M5.5 4h8.5l-2 3.25 2 3.25H5.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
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
    // Two views, like the board's tabs: the flags still open, and the ones resolved.
    pick = x => ((x && x.revisit) || []).filter(f => !!f.done === showDone),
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
  // Each flag takes two lines: the flagged passage, then its note. Click one to open it in full.
  // Icons are drawn from path data, in the same thin stroke as the rail icons.
  const NS = 'http://www.w3.org/2000/svg',
    icon = (d, label, fn) => {
      const b = iconBtn('', label, e => (e.stopPropagation(), fn())),
        svg = document.createElementNS(NS, 'svg'),
        path = document.createElementNS(NS, 'path');
      svg.setAttribute('viewBox', '0 0 20 20');
      svg.setAttribute('aria-hidden', 'true');
      path.setAttribute('d', d);
      for (const [k, v] of Object.entries({
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.5',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
      }))
        path.setAttribute(k, v);
      svg.append(path);
      b.append(svg);
      b.classList.add('revisit-icon');
      return b;
    },
    what = (x, f) =>
      f.a ? '\u201c' + f.q + '\u201d' : x.type === 'chapter' ? 'Whole chapter' : 'Whole scene',
    goTo = (x, f) => {
      if (f.a && !f.done) uiState.jumpFlag = f.id;
      openRecord(x.id);
    };
  const row = (x, f) => {
    const open = uiState.revisitOpen === f.id,
      noteLine = h('div', { className: 'revisit-note-line' + (f.note ? '' : ' none') }, f.note || 'No note'),
      toggle = () => {
        uiState.revisitOpen = open ? null : f.id;
        render();
      };
    const line = h(
      'div',
      {
        className: 'revisit-line',
        role: 'button',
        tabIndex: 0,
        'aria-expanded': String(open),
        onclick: toggle,
        onkeydown: e => {
          if ((e.key === 'Enter' || e.key === ' ') && e.target === line) {
            e.preventDefault();
            toggle();
          }
        }
      },
      h(
        'div',
        { className: 'revisit-text' },
        h('div', { className: 'revisit-quote' }, what(x, f)),
        noteLine,
        h(
          'p',
          { className: 'revisit-when' },
          f.t
            ? h(
                'span',
                { className: 'num' },
                'Flagged ' + new Date(f.t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
              )
            : null,
          h(
            'button',
            { className: 'linkish', onclick: e => (e.stopPropagation(), goTo(x, f)) },
            x.type === 'chapter' ? 'Open the chapter' : 'Open in the scene'
          )
        )
      ),
      h(
        'div',
        { className: 'revisit-icons' },
        f.done
          ? [
              icon(
                'M7 6.5h5a4 4 0 010 8H7.5M7 6.5L9.5 4M7 6.5L9.5 9',
                'Reopen',
                () => (updRevisit(x.id, f.id, { done: false }), render())
              ),
              icon('M6 6l8 8M14 6l-8 8', 'Remove flag', () => (removeRevisit(x.id, f.id), render()))
            ]
          : [
              h(
                'button',
                {
                  className: 'revisit-resolve',
                  'aria-label': 'Resolve',
                  title: 'Resolve',
                  onclick: e => (e.stopPropagation(), updRevisit(x.id, f.id, { done: true }), render())
                },
                'Resolve'
              ),
              icon(
                'M5.5 3.5h9a2 2 0 012 2v9a2 2 0 01-2 2h-9a2 2 0 01-2-2v-9a2 2 0 012-2zM7 10.2l2.1 2.1L13.3 8',
                'Make task',
                () => taskFromFlag(x, f)
              )
            ]
      )
    );
    let detail = null;
    if (open) {
      const n = h('textarea', {
        className: 'revisit-note',
        rows: 2,
        placeholder: 'Add a note',
        ariaLabel: 'Note',
        value: f.note || ''
      });
      n.oninput = () => {
        updRevisit(x.id, f.id, { note: n.value });
        noteLine.textContent = n.value || 'No note';
        noteLine.classList.toggle('none', !n.value);
        autoGrow(n);
      };
      detail = h(
        'div',
        { className: 'revisit-detail' },
        f.a ? h('p', { className: 'revisit-full' }, what(x, f)) : null,
        n,
        h(
          'div',
          { className: 'revisit-actions' },
          makeButton(f.a ? 'Show in scene' : 'Open', () => goTo(x, f))
        )
      );
      requestAnimationFrame(() => n.isConnected && autoGrow(n));
    }
    return h(
      'div',
      { className: 'revisit-row' + (f.done ? ' done' : '') + (open ? ' open' : ''), 'data-flag': f.id },
      line,
      detail
    );
  };
  // Where a scene sits: its chapter's number and name. A chapter's own flags say Whole chapter.
  const whereOf = x => {
    if (x.type === 'chapter') return 'Chapter ' + roman(chapters.indexOf(x) + 1) + ' \u00b7 Whole chapter';
    const c = records[x.parent];
    return c && chapters.includes(c)
      ? 'Chapter ' + roman(chapters.indexOf(c) + 1) + ' \u00b7 ' + chapterLabel(c)
      : 'Not in a chapter';
  };
  // Flags sit under their scene (or the chapter itself), and each can be folded away.
  const shut = uiState.revisitShut || (uiState.revisitShut = {});
  const byRecord = rows => {
    const out = [];
    for (const [x, f] of rows) {
      const last = out[out.length - 1];
      if (last && last[0] === x) last[1].push(f);
      else out.push([x, [f]]);
    }
    return out.map(([x, fs]) => {
      const d = h(
        'details',
        { className: 'revisit-scene', open: !shut[x.id] },
        h(
          'summary',
          {},
          h(
            'span',
            { className: 'revisit-scene-name' },
            x.type === 'chapter' ? x.name : x.name || 'Untitled scene'
          ),
          h('span', { className: 'revisit-where' }, whereOf(x)),
          h('span', { className: 'revisit-count num' }, String(fs.length))
        ),
        fs.map(f => row(x, f))
      );
      d.ontoggle = () => (d.open ? delete shut[x.id] : (shut[x.id] = 1));
      return d;
    });
  };
  const page = h(
    'div',
    { className: 'page revisit-page' },
    h(
      'div',
      { className: 'record-header compact page-strip' },
      makeButton(
        '\u2039 Back',
        () => {
          view = uiState.revisitFrom && uiState.revisitFrom !== 'Revisit' ? uiState.revisitFrom : 'Write';
          render();
        },
        'linkish revisit-back'
      ),
      h('h1', { className: 'title view-title' }, 'Revisit'),
      h(
        'div',
        { className: 'wtabs revisit-tabs', role: 'tablist', 'aria-label': 'Revisit' },
        [
          [false, 'Open'],
          [true, 'Resolved']
        ].map(([done, label]) =>
          h(
            'button',
            {
              className: 'wtab' + (showDone === done ? ' on' : ''),
              role: 'tab',
              'aria-selected': String(showDone === done),
              onclick: () => {
                uiState.revisitDone = done;
                render();
              }
            },
            label
          )
        )
      ),
      h('span', { className: 'revisit-counts num' }, all + ' open \u00b7 ' + resolved + ' resolved')
    ),
    groups.length
      ? h(
          'div',
          { className: 'revisit-sheet' },
          groups.map(([c, rows]) =>
            h('div', { className: 'revisit-group', 'data-chapter': c ? c.id : '' }, byRecord(rows))
          )
        )
      : showDone
        ? h('p', { className: 'muted revisit-empty' }, 'Nothing resolved yet.')
        : h(
            'p',
            { className: 'muted revisit-empty' },
            'Nothing to revisit. Select text in a scene and press Ctrl+Shift+R, or right-click it, to flag it. A whole scene or chapter can be flagged from its \u22ef menu.'
          )
  );
  main.append(h('section', {}, page));
  requestAnimationFrame(() => page.querySelectorAll('textarea.revisit-note').forEach(autoGrow));
}
