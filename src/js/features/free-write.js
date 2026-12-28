// Free write: one long page for writing without a scene or chapter, and a way to turn any part of it
// into a scene. Select text, or mark a start and an end, then choose the chapter and place.
// The page is a single record of type "freewrite", saved as freewrite/Free write.md and created the
// first time something is typed. Text made into a scene is copied, never removed: it stays on the
// page, shaded, with a note saying which scene it went to. Those notes are kept in the record's
// "moved" list as the first and last characters of the passage, so they can be found again.
'use strict';

const FREE_WRITE_SNIP = 60; // characters kept from each end of a moved passage
const freeWriteRecord = () => recordsOf('freewrite')[0] || null;
function ensureFreeWrite() {
  return freeWriteRecord() || records[createRecord('freewrite', { name: 'Free write', text: '', moved: [] })];
}
const squash = s => (s || '').replace(/\s+/g, '');

// --- finding text across paragraphs ---
// Every non-space character of the editor, with where it sits, so a passage that spans paragraphs
// or formatting can be turned back into a range. Spaces are skipped because paragraph breaks do not
// read the same way in every browser.
function freeWriteChars(root) {
  const nodes = [],
    offs = [];
  let flat = '';
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode()))
    for (let i = 0; i < n.data.length; i++)
      if (!/\s/.test(n.data[i])) {
        flat += n.data[i];
        nodes.push(n);
        offs.push(i);
      }
  return { flat, nodes, offs };
}
function movedRange(root, m, map) {
  const { flat, nodes, offs } = map || freeWriteChars(root);
  const a = flat.indexOf(m.a);
  if (a < 0) return null;
  const z = flat.indexOf(m.z, Math.max(a, a + (m.n || 0) - m.z.length - 2000));
  const zz = z >= a ? z : flat.indexOf(m.z, a);
  if (zz < a) return null;
  const end = zz + m.z.length - 1,
    r = document.createRange();
  r.setStart(nodes[a], offs[a]);
  r.setEnd(nodes[end], offs[end] + 1);
  return r;
}

// --- the moved highlight and its note ---
let movedPassages = [];
function paintMovedHL() {
  movedPassages = [];
  const ed = document.querySelector('.prose.free-write'),
    fw = freeWriteRecord();
  if (view !== 'Free write' || !ed || !fw || !(fw.moved || []).length) {
    setHL('moved', null);
    paintFreeWriteMarks();
    return;
  }
  const map = freeWriteChars(ed);
  for (const m of fw.moved) {
    const range = movedRange(ed, m, map);
    if (range) movedPassages.push({ range, moved: m });
  }
  setHL(
    'moved',
    movedPassages.map(p => p.range)
  );
  paintFreeWriteMarks();
}
const movedAt = (x, y) =>
  movedPassages.find(({ range }) =>
    [...range.getClientRects()].some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)
  );
const movedNote = m => {
  const s = records[m.sid];
  return s && !s.trashed
    ? 'Moved to \u201c' + s.name + '\u201d' + (records[s.parent] ? ' in ' + records[s.parent].name : '')
    : s
      ? 'Moved to \u201c' + s.name + '\u201d, which is now in the Trash'
      : 'Moved to a scene that was deleted';
};
let movedCard = null;
function showMovedCard(e) {
  const hit = movedAt(e.clientX, e.clientY);
  if (!hit) {
    if (movedCard) movedCard.remove();
    movedCard = null;
    return;
  }
  if (movedCard && movedCard.dataset.id === hit.moved.id) return;
  if (movedCard) movedCard.remove();
  movedCard = h(
    'div',
    { className: 'comment-card moved-card', role: 'tooltip', 'data-id': hit.moved.id },
    h('p', {}, movedNote(hit.moved)),
    h(
      'small',
      { className: 'muted' },
      new Date(hit.moved.t).toLocaleDateString() + '. Right-click for options.'
    )
  );
  document.body.append(movedCard);
  const r = hit.range.getBoundingClientRect(),
    w = movedCard.offsetWidth || 260;
  movedCard.style.left = Math.max(8, Math.min(innerWidth - w - 8, e.clientX - 20)) + 'px';
  movedCard.style.top = Math.min(innerHeight - 60, e.clientY + 18) + 'px';
}
document.addEventListener('mousemove', e => {
  if (movedPassages.length && e.target.closest && e.target.closest('.prose.free-write')) showMovedCard(e);
  else if (movedCard) showMovedCard({ clientX: -1, clientY: -1 });
});
function removeMoved(id) {
  const fw = freeWriteRecord();
  if (!fw) return;
  setField(
    fw.id,
    'moved',
    (fw.moved || []).filter(m => m.id !== id)
  );
  render();
}

// --- start and end marks ---
// A mark is a live range in the editor, so it follows the text as you type. It is not saved: it
// lasts until the scene is made, the mark is cleared, or the page is redrawn.
const freeWriteMarks = { start: null, end: null };
const markAlive = r => r && r.startContainer.isConnected && document.querySelector('.prose.free-write');
function clearFreeWriteMarks() {
  freeWriteMarks.start = freeWriteMarks.end = null;
  paintFreeWriteMarks();
}
// The mark is shown by shading the word next to it.
function paintFreeWriteMarks() {
  const out = [];
  for (const k of ['start', 'end']) {
    const r = freeWriteMarks[k];
    if (!markAlive(r)) {
      freeWriteMarks[k] = null;
      continue;
    }
    const n = r.startContainer,
      o = r.startOffset;
    if (n.nodeType !== 3) continue;
    const word = document.createRange();
    if (k === 'start') {
      const m = /^\s*\S+/.exec(n.data.slice(o));
      if (!m) continue;
      word.setStart(n, o);
      word.setEnd(n, o + m[0].length);
    } else {
      const m = /\S+\s*$/.exec(n.data.slice(0, o));
      if (!m) continue;
      word.setStart(n, o - m[0].length);
      word.setEnd(n, o);
    }
    out.push(word);
  }
  setHL('fwmark', out);
}
function caretAt(x, y) {
  if (document.caretRangeFromPoint) {
    const r = document.caretRangeFromPoint(x, y);
    if (r) return r;
  }
  const s = getSelection();
  return s && s.rangeCount ? s.getRangeAt(0).cloneRange() : null;
}
function placeMark(kind, at) {
  const r = at.cloneRange();
  r.collapse(true);
  freeWriteMarks[kind] = r;
  const other = freeWriteMarks[kind === 'start' ? 'end' : 'start'];
  if (markAlive(other)) {
    const range = document.createRange(),
      [a, b] = kind === 'start' ? [r, other] : [other, r];
    if (a.compareBoundaryPoints(Range.START_TO_START, b) >= 0) {
      paintFreeWriteMarks();
      return toast('The end of a scene has to come after its start.');
    }
    range.setStart(a.startContainer, a.startOffset);
    range.setEnd(b.startContainer, b.startOffset);
    paintFreeWriteMarks();
    return makeSceneDialog(range);
  }
  paintFreeWriteMarks();
  toast(
    kind === 'start'
      ? 'Scene start marked. Now mark where it ends (Ctrl+Shift+E, or right-click).'
      : 'Scene end marked. Now mark where it starts (Ctrl+Shift+B, or right-click).'
  );
}

// --- making the scene ---
function selectionMarkdown(range) {
  const box = document.createElement('div');
  box.append(range.cloneContents());
  return htmlToMarkdown(box).replace(/^\n+|\n+$/g, '');
}
function suggestedSceneName(md) {
  const words = plainText(md)
    .replace(/\[\[([^\]\n]+)\]\]/g, '$1')
    .trim()
    .split(/\s+/)
    .slice(0, 6)
    .join(' ');
  return (words.length > 48 ? words.slice(0, 48).trim() + '\u2026' : words) || 'New scene';
}
function makeSceneDialog(range) {
  const md = selectionMarkdown(range),
    plain = squash(plainText(md)),
    { notes } = passageFrom(document.querySelector('.prose.free-write'), range);
  if (!plain) return toast('There is no text there to make a scene from.');
  const NEW = '__new',
    chapters = bookChapters(),
    name = h('input', { value: suggestedSceneName(md), ariaLabel: 'Scene name' }),
    chapterPick = h(
      'select',
      { ariaLabel: 'Chapter' },
      chapters.map(c => h('option', { value: c.id }, chapterLabel(c))),
      h('option', { value: NEW }, 'New chapter\u2026')
    ),
    placePick = h('select', { ariaLabel: 'Place in chapter' }),
    chapterName = h('input', { value: 'Chapter ' + (chapters.length + 1), ariaLabel: 'New chapter name' }),
    chapterPlace = h('select', { ariaLabel: 'Place the new chapter' }),
    actPick = actsOn()
      ? h(
          'select',
          { ariaLabel: 'Act' },
          bookActs().map(a => h('option', { value: a.id }, a.name))
        )
      : null,
    newBox = h(
      'div',
      { className: 'fw-new-chapter' },
      h('label', {}, 'Chapter name', chapterName),
      actPick ? h('label', {}, 'Act', actPick) : null,
      h('label', {}, 'Place the chapter', chapterPlace)
    ),
    placeLabel = h('label', {}, 'Place in chapter', placePick);
  const last = records[uiState.Write],
    lastChapter = last && (last.type === 'chapter' ? last.id : last.parent);
  chapterPick.value = chapters.some(c => c.id === lastChapter)
    ? lastChapter
    : chapters.length
      ? chapters[chapters.length - 1].id
      : NEW;
  if (actPick && bookActs().length) actPick.value = bookActs()[bookActs().length - 1].id;
  const fillPlaces = () => {
    const isNew = chapterPick.value === NEW;
    newBox.hidden = !isNew;
    placeLabel.hidden = isNew;
    if (isNew) {
      const act = actPick && actPick.value,
        group = chapters.filter(c => !actsOn() || !act || c.act === act);
      chapterPlace.replaceChildren(
        h('option', { value: '' }, actsOn() ? 'At the end of the act' : 'At the end of the book'),
        ...group.map(c => h('option', { value: c.id }, 'Before ' + c.name))
      );
      return;
    }
    placePick.replaceChildren(
      h('option', { value: '' }, 'At the end'),
      ...chapterScenes(chapterPick.value).map(s =>
        h('option', { value: s.id }, 'Before \u201c' + s.name + '\u201d')
      )
    );
  };
  chapterPick.onchange = fillPlaces;
  if (actPick) actPick.onchange = fillPlaces;
  fillPlaces();
  const make = () => {
    let chapterId = chapterPick.value;
    if (chapterId === NEW) {
      const extra = { name: chapterName.value.trim() || 'New chapter' };
      if (actPick && actPick.value) extra.act = actPick.value;
      chapterId = createRecord('chapter', extra);
      const before = chapterPlace.value,
        group = chapterGroup(records[chapterId]).filter(c => c.id !== chapterId);
      if (before && records[before]) placeChapter(chapterId, before, false);
      else if (group.length) placeChapter(chapterId, group[group.length - 1].id, true);
      else setField(chapterId, 'order', 1);
    }
    const sceneId = createRecord('scene', {
      name: name.value.trim() || 'New scene',
      parent: chapterId,
      cast: [],
      text: md,
      ...(Object.keys(notes).length ? { footnotes: notes } : {})
    });
    placeScene(sceneId, chapterId, placePick.value || null);
    const fw = ensureFreeWrite();
    setField(fw.id, 'moved', [
      ...(fw.moved || []),
      {
        id: 'm' + Date.now().toString(36),
        sid: sceneId,
        a: plain.slice(0, FREE_WRITE_SNIP),
        z: plain.slice(-FREE_WRITE_SNIP),
        n: plain.length,
        q: clip(
          plainText(md)
            .replace(/\[\[([^\]\n]+)\]\]/g, '$1')
            .replace(/\s+/g, ' ')
            .trim(),
          80
        ),
        t: Date.now()
      }
    ]);
    clearFreeWriteMarks();
    closeDialog();
    render();
    const s = records[sceneId];
    toast('Scene \u201c' + s.name + '\u201d added to ' + records[s.parent].name + '.', 'Open', () =>
      openRecord(sceneId)
    );
  };
  name.onkeydown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      make();
    }
  };
  openDialog('Make a scene', [
    h(
      'p',
      { className: 'muted fw-quote' },
      '\u201c' + clip(plainText(md).replace(/\s+/g, ' '), 140) + '\u201d'
    ),
    h('label', {}, 'Scene name', name),
    h('label', {}, 'Chapter', chapterPick),
    placeLabel,
    newBox,
    h(
      'p',
      { className: 'muted' },
      'The text is copied into the new scene and stays here, shaded, with a note.'
    ),
    h(
      'div',
      { className: 'dact' },
      makeButton('Cancel', () => {
        closeDialog();
        render();
      }),
      makeButton('Make scene', make, 'on')
    )
  ]);
  requestAnimationFrame(() => {
    name.focus();
    name.select();
  });
}
const clip = (t, n) => (t.length > n ? t.slice(0, n).trim() + '\u2026' : t);
function chapterLabel(c) {
  const a = actOf(c);
  return (a ? a.name + ': ' : '') + c.name;
}

// --- right-click menu ---
// Shared by every text menu Skaldry draws (Write, Free write, Revisit flags). An item is
// [label, action, keys, disabled]; '-' is a separator.
function textMenu(e, items) {
  closeContextMenu();
  contextMenu = h(
    'div',
    // The cursor stays in the text, even when the press lands on a line or a grayed out choice.
    { className: 'menu-list ctx', role: 'menu', onmousedown: ev => ev.preventDefault() },
    items.map(item =>
      item === '-'
        ? h('hr')
        : h(
            'button',
            {
              role: 'menuitem',
              disabled: !!item[3],
              onclick: () => {
                closeContextMenu();
                item[1]();
              }
            },
            h('span', {}, item[0]),
            h('kbd', {}, item[2] || '')
          )
    )
  );
  document.body.append(contextMenu);
  const w = contextMenu.offsetWidth || 220,
    hh = contextMenu.offsetHeight || 120;
  contextMenu.style.left = Math.max(4, Math.min(e.clientX, innerWidth - w - 8)) + 'px';
  contextMenu.style.top = Math.max(4, Math.min(e.clientY, innerHeight - hh - 8)) + 'px';
}
// The menu opens with the usual Cut, Copy, Paste and Select all. What follows depends on what is
// under the pointer: selected text offers to make a scene from it, a bare click offers the start and
// end marks, and a shaded passage offers its scene.
function freeWriteMenuItems(ed, x, y) {
  const sl = getSelection(),
    selected =
      sl && sl.rangeCount && !sl.isCollapsed && ed.contains(sl.anchorNode) && ed.contains(sl.focusNode),
    items = [];
  if (selected) {
    const range = sl.getRangeAt(0).cloneRange();
    items.push(...lineStyleItems(), '-', [
      'Make scene from selection\u2026',
      () => makeSceneDialog(range),
      'Ctrl+Shift+S'
    ]);
    items.push(['Send to idea board', sendToIdeas, 'Ctrl+Shift+P']);
  } else {
    const at = caretAt(x, y);
    if (at && ed.contains(at.startContainer)) {
      const hasStart = markAlive(freeWriteMarks.start),
        hasEnd = markAlive(freeWriteMarks.end);
      items.push(
        [
          hasEnd && !hasStart
            ? 'Mark scene start here and make scene\u2026'
            : hasStart
              ? 'Move scene start here'
              : 'Mark scene start here',
          () => placeMark('start', at),
          'Ctrl+Shift+B'
        ],
        [
          hasStart && !hasEnd
            ? 'Mark scene end here and make scene\u2026'
            : hasEnd
              ? 'Move scene end here'
              : 'Mark scene end here',
          () => placeMark('end', at),
          'Ctrl+Shift+E'
        ]
      );
      if (hasStart || hasEnd) items.push(['Clear scene marks', clearFreeWriteMarks]);
    }
  }
  const hit = movedAt(x, y);
  if (hit) {
    const s = records[hit.moved.sid];
    if (items.length) items.push('-');
    if (s && !s.trashed) items.push(['Open \u201c' + clip(s.name, 40) + '\u201d', () => openRecord(s.id)]);
    items.push(['Remove moved note', () => removeMoved(hit.moved.id)]);
  }
  return [...editMenuItems(ed), ...(items.length ? ['-', ...items] : [])];
}
document.addEventListener(
  'contextmenu',
  e => {
    const ed = e.target.closest && e.target.closest('.prose.free-write');
    if (!ed || view !== 'Free write') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    textMenu(e, freeWriteMenuItems(ed, e.clientX, e.clientY));
  },
  true
);

// Keyboard: Ctrl+Shift+S makes a scene from the selection; Ctrl+Shift+B and Ctrl+Shift+E mark the scene's
// start (beginning) and end at the cursor. Like the right-click menu, each works only in the state it
// belongs to: with text selected for S, with no selection for B and E.
function freeWriteKey(e) {
  if (view !== 'Free write') return;
  const k = ['s', 'b', 'e'].find(x => appKey(e, x));
  if (!k) return;
  const ed = document.querySelector('.prose.free-write'),
    sl = getSelection();
  if (!ed || !sl || !sl.rangeCount || !ed.contains(sl.anchorNode)) return;
  e.preventDefault();
  e.stopPropagation();
  const range = sl.getRangeAt(0).cloneRange();
  if (k === 's') {
    if (sl.isCollapsed) return toast('Select the text for the scene first.');
    return makeSceneDialog(range);
  }
  if (!sl.isCollapsed)
    return toast(
      'Text is selected. Press Ctrl+Shift+S to make a scene from it, or click once to place the cursor.'
    );
  placeMark(k === 'b' ? 'start' : 'end', range);
}
document.addEventListener('keydown', freeWriteKey, true);

// --- the view ---
function freeWriteView(main) {
  const fw = freeWriteRecord(),
    count = h('strong', {}, formatNumber(words(fw && fw.text))),
    ed = editor(
      fw ? fw.id : '',
      fw ? fw.text : '',
      'Write anything. Turn any part of it into a scene later.'
    );
  ed.classList.add('free-write');
  // The page has no id until something is written on it, so its undo history goes by name.
  trackEdits(ed, 'free-write', (fw && fw.text) || '');
  ed.setAttribute('aria-label', 'Free write');
  // The page is saved the first time something is typed, so just looking at it changes nothing.
  ed.oninput = () => {
    const r = ensureFreeWrite();
    ed.dataset.sid = r.id;
    r.fmt2 = r.fmt3 = 1;
    setField(r.id, 'text', htmlToMarkdown(ed));
    count.textContent = formatNumber(words(r.text));
  };
  const so = sideOpen(),
    side = h('aside'),
    page = h('div', { className: 'page' });
  side.classList.toggle('hide', !so);
  page.append(
    h(
      'div',
      { className: 'page-tools' + (prefs.tb ? ' with-toolbar' : '') },
      formatToolbar(),
      h(
        'div',
        { className: 'tools-end' },
        iconBtn(
          ICONS.ref,
          records[uiState.ref] ? 'Close the reference panel' : 'Open an entry beside your writing',
          refToggle,
          !!records[uiState.ref]
        ),
        iconBtn(ICONS.panel, so ? 'Hide the side panel' : 'Show the side panel', () => setSide(!so), so)
      )
    ),
    // Only the text on the sheet: the tab above and the binder already name the page and give its count.
    writingSheet(
      fw
        ? h(
            'div',
            { className: 'record-header compact page-head' },
            moreMenu([
              [
                'Version history',
                () => {
                  uiState.hist = uiState.hist === fw.id ? null : fw.id;
                  render();
                }
              ]
            ])
          )
        : null,
      ed
    )
  );
  if (fw && uiState.hist === fw.id) page.append(historyPanel(fw));
  const moved = ((fw && fw.moved) || []).slice().sort((a, b) => b.t - a.t);
  side.append(
    panelSection('fw-how', 'Make a scene', [
      h(
        'p',
        {},
        'Select a passage, or mark where a scene starts and ends, and make it a scene. The text stays here, shaded.'
      ),
      h(
        'dl',
        { className: 'fw-keys' },
        [
          ['Selection to scene', 'Ctrl+Shift+S'],
          ['Mark the start', 'Ctrl+Shift+B'],
          ['Mark the end', 'Ctrl+Shift+E']
        ].map(([d, k]) => [h('dt', {}, d), h('dd', {}, k)])
      )
    ]),
    panelSection(
      'fw-moved',
      'Made into scenes',
      moved.length
        ? h(
            'div',
            { className: 'fw-moved' },
            moved.map(m => {
              const s = records[m.sid];
              return h(
                'div',
                { className: 'fw-moved-row' },
                h('small', { className: 'muted' }, new Date(m.t).toLocaleDateString()),
                s && !s.trashed
                  ? h('button', { className: 'linkish', 'data-open': s.id, onclick: () => openRecord(s.id) }, s.name)
                  : h('span', { className: 'muted' }, movedNote(m)),
                m.q ? h('small', { className: 'muted fw-moved-quote' }, '\u201c' + m.q + '\u201d') : null,
                makeButton('Remove note', () => removeMoved(m.id))
              );
            })
          )
        : h(
            'p',
            { className: 'muted' },
            'Nothing yet. Text you make into a scene is listed here and shaded on the page.'
          )
    )
  );
  // The reference panel sits between the page and the side panel, as in Write.
  main.append(...[h('section', {}, page), refPanel(null), side].filter(Boolean));
}
