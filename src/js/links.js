// Wiki links between entries and the @ picker.
'use strict';

const linksIn = x =>
  [...((x.want || '') + '\n' + (x.text || '')).matchAll(/\[\[([^\]\n]+)\]\]/g)].map(main => main[1].trim());
function linksBox(record, box) {
  const list = entries(),
    find = n => list.find(x => x.name.toLowerCase() === n.toLowerCase());
  const out = [...new Set(linksIn(record))],
    back = list.filter(
      x => x.id !== record.id && linksIn(x).some(n => n.toLowerCase() === record.name.toLowerCase())
    );
  const sig = JSON.stringify([out, back.map(x => x.id)]);
  if (box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  box.replaceChildren(
    ...[
      out.length &&
        h(
          'div',
          {},
          h('small', {}, 'Links to '),
          out.map(n => {
            const x = find(n);
            return x
              ? makeButton(x.name, () => goToRecord(x))
              : makeButton('Create ' + n, () =>
                  goToRecord(
                    records[
                      createRecord('note', {
                        name: n
                      })
                    ]
                  )
                );
          })
        ),
      back.length &&
        h(
          'div',
          {},
          h('small', {}, 'Linked from '),
          back.map(x => makeButton(x.name, () => goToRecord(x)))
        )
    ].filter(Boolean)
  );
}
// When an entry is renamed, every [[mention]] of it follows the new name: in the manuscript,
// in other entries and in comments. Nothing else in the text changes. A scene gets a saved
// version first, and other entries keep theirs through record history, so the old text can
// always come back.
const linkPattern = n => new RegExp('\\[\\[\\s*' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\]\\]', 'gi');
function relink(from, to) {
  from = (from || '').trim();
  to = (to || '').trim();
  if (!from || !to || from === to || /[\[\]\n]/.test(to)) return 0;
  const same = n => entries().filter(v => v.name.trim().toLowerCase() === n.toLowerCase());
  const caseOnly = from.toLowerCase() === to.toLowerCase();
  // Another entry still has the old name, so those mentions may be its own: leave them.
  if (same(from).length > (caseOnly ? 1 : 0)) return 0;
  // Another entry already has the new name: rewriting would point old mentions at both.
  if (!caseOnly && same(to).length > 1) {
    toast('Mentions of \u201c' + from + '\u201d were left as they are, because another entry is also called \u201c' + to + '\u201d.');
    return 0;
  }
  const re = linkPattern(from),
    has = t => typeof t === 'string' && new RegExp(re.source, 'i').test(t),
    swap = t => t.replace(re, () => '[[' + to + ']]');
  let n = 0;
  for (const x of Object.values(records)) {
    for (const k of ['text', 'want']) {
      const v = x[k];
      if (!has(v)) continue;
      if (x.type === 'scene' && k === 'text') saveVersion(x.id, v, 'Before \u201c' + from + '\u201d was renamed');
      setField(x.id, k, swap(v));
      n++;
    }
    if (Array.isArray(x.comments) && x.comments.some(c => has(c.text))) {
      setField(
        x.id,
        'comments',
        x.comments.map(c => (has(c.text) ? { ...c, text: swap(c.text) } : c))
      );
      n++;
    }
  }
  // Open editors still hold the old name, and would save it back on the next keystroke.
  for (const c of document.querySelectorAll('.wl'))
    if ((c.dataset.link || '').trim().toLowerCase() === from.toLowerCase()) {
      c.dataset.link = to;
      c.textContent = to;
      c.classList.remove('miss');
      c.title = 'Open ' + to + ' in a new tab';
    }
  return n;
}
const chips = s =>
  s.replace(/\[\[([^\]\n]+)\]\]/g, (main, n) => {
    const raw = n.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'),
      ok = entries().some(v => v.name.toLowerCase() === raw.toLowerCase());
    return (
      '<span class="wl' +
      (ok ? '' : ' miss') +
      '" contenteditable="false" data-link="' +
      n.replace(/"/g, '&quot;') +
      '" title="' +
      (ok ? 'Open ' : 'Create ') +
      n.replace(/"/g, '&quot;') +
      ' in a new tab">' +
      n +
      '</span>'
    );
  });
function openLink(n) {
  const x = entries().find(v => v.name.toLowerCase() === n.toLowerCase());
  if (x) return openInNewWindow(x);
  const id = createRecord('note', {
    name: n
  });
  writeRecord(id);
  openInNewWindow(records[id]);
}
let mentionPicker = null;
function closeMentionPicker() {
  mentionPicker = null;
  mentionPopup.remove();
}
function mentionOptions(q) {
  q = q.toLowerCase();
  const out = [];
  for (const x of entries()) {
    const al = (x.aliases || []).find(a => a.toLowerCase().includes(q)),
      hit = x.name.toLowerCase().includes(q);
    if (hit || al)
      out.push({
        x,
        al: !hit ? al : null
      });
  }
  out.sort(
    (a, b) =>
      (a.x.name.toLowerCase().startsWith(q) ? 0 : 1) - (b.x.name.toLowerCase().startsWith(q) ? 0 : 1) ||
      a.x.name.localeCompare(b.x.name)
  );
  return out.slice(0, 8);
}
// An @ can go in front of words that are already on the page (#83).
const WORD_CHAR = /[\p{L}\p{N}_]/u;
// An @ inside a word, as in an email address, is left alone.
const startsMention = before => !before || !WORD_CHAR.test(before);
// The text from a point to the end of its line. It stops at a link, footnote or picture.
// range(n) covers the first n characters, starting back by that many characters if asked.
function lineAhead(node, at) {
  const parts = [{ node, from: at, start: 0 }];
  let text = node.data.slice(at);
  const line = node.parentElement.closest('div,p,li,h1,h2,h3,h4,h5,h6,[contenteditable="true"]'),
    walk = document.createTreeWalker(line, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  walk.currentNode = node;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (n.nodeType === 3) {
      parts.push({ node: n, from: 0, start: text.length });
      text += n.data;
    } else if (/^(BR|DIV|P|LI|UL|OL|H[1-6])$/.test(n.tagName) || n.getAttribute('contenteditable') === 'false') break;
  }
  return {
    text: text.replace(/\u00a0/g, ' '),
    range(n) {
      const first = parts.find((p, k) => k === parts.length - 1 || parts[k + 1].start > 0),
        last = parts.filter(p => p.start < n).pop() || first,
        r = document.createRange();
      r.setStart(first.node, first.from);
      r.setEnd(last.node, last.from + n - last.start);
      return r;
    }
  };
}
const comesNext = (text, name) =>
  !!name.trim() &&
  text.slice(0, name.length).toLowerCase() === name.toLowerCase() &&
  !WORD_CHAR.test(text.charAt(name.length));
// The entry whose whole name comes next in the text. The longest name wins.
const entryAhead = text =>
  entries()
    .filter(x => comesNext(text, x.name) && !/[\[\]\n]/.test(x.name))
    .sort((a, b) => b.name.length - a.name.length)[0];
// Entries the next words could mean: another name they go by, or part of the full name.
// `over` is how much of the text the full name would replace.
const LITTLE_WORDS = new Set(['a', 'an', 'and', 'at', 'in', 'of', 'on', 'the', 'to']);
function optionsAhead(text) {
  const wordsOf = s => [...s.matchAll(/[\p{L}\p{N}_]+/gu)],
    next = wordsOf(text.slice(0, 120)),
    out = [];
  if (!next.length || next[0].index) return out;
  for (const x of entries()) {
    const al = (x.aliases || []).filter(a => comesNext(text, a)).sort((a, b) => b.length - a.length)[0],
      own = new Set(wordsOf(x.name.toLowerCase()).map(w => w[0]));
    let over = comesNext(text, x.name) ? x.name.length : 0,
      end = 0;
    if (!over)
      for (const w of next) {
        const word = w[0].toLowerCase();
        if (!own.has(word) || /[^\s'\u2019-]/.test(text.slice(end, w.index))) break;
        end = w.index + word.length;
        // "The" on its own says nothing about which entry is meant.
        if (!LITTLE_WORDS.has(word)) over = end;
      }
    if (al && al.length > over) out.push({ x, al, over: al.length });
    else if (over) out.push({ x, al: null, over });
  }
  return out.sort((a, b) => b.over - a.over).slice(0, 8);
}
// --- Putting links in, and undoing them (#79) ---
// Undo only knows about edits made with the browser's own commands, so a link goes in as two of
// them: the name is typed, then wrapped in the link. Undo and redo treat the pair as one step.
const newLinks = [];
let quietEdit = null;
// Runs editing commands without the page hearing about each one, and returns the boxes they changed.
function editQuietly(fn) {
  const changed = (quietEdit = new Set());
  try {
    fn();
  } finally {
    quietEdit = null;
  }
  return changed;
}
const editorOf = node =>
  (node.nodeType === 1 ? node : node.parentElement).closest('[contenteditable="true"]');
const spaces = t => t.replace(/\u00a0/g, ' ');
function selectRange(start, startAt, end = start, endAt = startAt) {
  const r = document.createRange(),
    s = getSelection();
  r.setStart(start, startAt);
  r.setEnd(end, endAt);
  s.removeAllRanges();
  s.addRange(r);
  return r;
}
const makeChip = name => {
  const tmp = document.createElement('span');
  tmp.innerHTML = chips(escapeHtml('[[' + name + ']]'));
  return tmp.firstChild;
};
// Replaces the range with a link and puts the caret after it. Options:
//   spaced  a space follows the link
//   words   a range right after the first one that already holds the name; those words become the link
//   typed   how much of the replaced text the writer had typed, where the caret returns on undo
function placeLink(r, name, { spaced, words, typed } = {}) {
  const at = [r.startContainer, r.startOffset, r.endContainer, r.endOffset],
    wordsAt = words && [words.startContainer, words.startOffset, words.endContainer, words.endOffset],
    ed = editorOf(r.startContainer),
    before = ed.innerHTML;
  let chip = null;
  editQuietly(() => {
    chip = typeLink(selectRange(...at), name, spaced, words, typed);
    // Something unexpected: take the commands back and edit the page directly instead.
    for (let k = 0; !chip && k < 2 && ed.innerHTML !== before; k++) document.execCommand('undo');
  });
  if (chip) return chip;
  if (words) {
    r.setStart(at[0], at[1]);
    r.setEnd(at[2], at[3]);
    words.setStart(wordsAt[0], wordsAt[1]);
    words.setEnd(wordsAt[2], wordsAt[3]);
    chip = insertChip(words, name);
    r.deleteContents();
    return chip;
  }
  return insertChip(selectRange(...at), name, spaced);
}
function typeLink(r, name, spaced, words, typed) {
  const s = getSelection(),
    ed = editorOf(r.startContainer);
  let end, endAt;
  if (words) {
    document.execCommand('delete');
    s.removeAllRanges();
    s.addRange(words);
    end = words.endContainer;
    endAt = words.endOffset;
  } else {
    document.execCommand('insertText', false, name + (spaced ? '\u00a0' : ''));
    end = s.anchorNode;
    endAt = s.anchorOffset - (spaced ? 1 : 0);
    if (!end || end.nodeType !== 3 || endAt < name.length) return null;
    selectRange(end, endAt - name.length, end, endAt);
  }
  if (spaces(s.toString()) !== spaces(name) || (words && ed.contains(r.startContainer) && !r.collapsed)) return null;
  const typedText = end.data;
  document.execCommand('createLink', false, '#new-link');
  const made = ed.querySelectorAll('a[href="#new-link"]'),
    chip = made[0];
  if (made.length !== 1 || spaces(chip.textContent) !== spaces(name)) return null;
  for (const a of makeChip(name).attributes) chip.setAttribute(a.name, a.value);
  chip.removeAttribute('href');
  for (let k = newLinks.length; k--; ) if (!newLinks[k].ed.isConnected) newLinks.splice(k, 1);
  newLinks.push({ chip, ed, typed, node: end, text: typedText });
  const next = chip.nextSibling;
  if (spaced && next && next.nodeType === 3 && next.data) selectRange(next, 1);
  else {
    const c = document.createRange();
    c.setStartAfter(chip);
    selectRange(c.startContainer, c.startOffset);
  }
  return chip;
}
function insertChip(r, name, spaced) {
  const chip = makeChip(name),
    sp = document.createTextNode('\u00a0'),
    c = document.createRange();
  r.deleteContents();
  if (spaced) r.insertNode(sp);
  r.insertNode(chip);
  c.setStartAfter(spaced ? sp : chip);
  selectRange(c.startContainer, c.startOffset);
  return chip;
}
// Undo or redo, for Ctrl+Z, Ctrl+Y and the Edit menu.
function undoRedo(way) {
  const links = newLinks.filter(l => l.ed.isConnected),
    halfway = l => !l.chip.isConnected && l.node.isConnected && l.node.data === l.text;
  const changed = editQuietly(() => {
    // The browser won't put a name back into a link that is locked against typing.
    links.forEach(l => l.chip.removeAttribute('contenteditable'));
    stepHistory(way);
    const half = links.find(halfway);
    if (half) {
      document.execCommand(way);
      const s = getSelection();
      if (way === 'undo' && half.typed && s.rangeCount) {
        const { startContainer: n, startOffset: o } = s.getRangeAt(0);
        if (n.nodeType === 3 && o + half.typed <= n.data.length) selectRange(n, o + half.typed);
      }
    }
    for (const { chip } of links) {
      // An entry renamed since then keeps its new name.
      if (chip.isConnected && spaces(chip.textContent) !== spaces(chip.dataset.link)) chip.textContent = chip.dataset.link;
      chip.setAttribute('contenteditable', 'false');
    }
  });
  for (const el of changed) if (el.isConnected) el.dispatchEvent(new Event('input', { bubbles: true }));
}
// @ typed right before an entry's full name links the words already there, just as they are written.
function linkAhead(node, at) {
  const ahead = lineAhead(node, at + 1),
    x = entryAhead(ahead.text);
  if (!x) return false;
  const words = ahead.range(x.name.length),
    mark = document.createRange();
  // A name that is only partly bold or italic would lose that, so it is left for the list.
  if (words.startContainer.parentNode !== words.endContainer.parentNode) return false;
  mark.setStart(node, at);
  mark.setEnd(node, at + 1);
  placeLink(mark, ahead.text.slice(0, x.name.length), { words, typed: 1 });
  return true;
}
// Plain text boxes where @ offers names: titles, notes fields and other text inputs, but not
// search boxes or anything marked data-nomention.
const mentionField = el =>
  !!el &&
  !el.readOnly &&
  !el.closest('[data-nomention]') &&
  (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && (el.type === 'text' || !el.getAttribute('type'))));
function paintMentionPicker() {
  const s = getSelection(),
    f = mentionPicker && mentionPicker.field;
  if (
    !mentionPicker ||
    (f
      ? document.activeElement !== f || f.selectionStart !== f.selectionEnd || f.selectionStart <= mentionPicker.at
      : !s.rangeCount || s.anchorNode !== mentionPicker.node || s.anchorOffset <= mentionPicker.at)
  ) {
    closeMentionPicker();
    return;
  }
  const q = f
    ? f.value.slice(mentionPicker.at + 1, f.selectionStart)
    : mentionPicker.node.data.slice(mentionPicker.at + 1, s.anchorOffset);
  if (q.length > 40 || /\s\s/.test(q)) {
    closeMentionPicker();
    return;
  }
  // Nothing typed after the @ yet: start with what the words already there could mean.
  const text = q ? '' : f ? f.value.slice(f.selectionStart) : lineAhead(mentionPicker.node, s.anchorOffset).text,
    ahead = optionsAhead(text),
    record = ahead.length ? ahead : mentionOptions(q),
    t = q.trim(),
    opts = [
      ...record.map(o => ({
        lab: o.x.name,
        sub:
          LABEL[o.x.type] +
          (o.al ? ', alias ' + o.al : '') +
          (o.over && text.slice(0, o.over) !== o.x.name ? ', replaces \u201c' + text.slice(0, o.over) + '\u201d' : ''),
        name: o.x.name,
        over: o.over || 0
      })),
      ...(t && !f && !record.some(o => o.x.name.toLowerCase() === t.toLowerCase())
        ? [
            {
              lab: 'Create \u201c' + t + '\u201d',
              sub: 'New world note',
              name: t,
              over: 0,
              make: 1
            }
          ]
        : [])
    ];
  if (!opts.length) {
    closeMentionPicker();
    return;
  }
  mentionPicker.opts = opts;
  if (!(mentionPicker.sel < opts.length)) mentionPicker.sel = 0;
  mentionPopup.replaceChildren(
    ...opts.map((o, k) =>
      h(
        'button',
        {
          className: k === mentionPicker.sel ? 'on' : '',
          role: 'option',
          'aria-selected': String(k === mentionPicker.sel),
          onclick: () => chooseMention(k)
        },
        h('span', {}, o.lab),
        h('small', {}, o.sub)
      )
    )
  );
  let r = null;
  try {
    r = f ? f.getBoundingClientRect() : s.getRangeAt(0).getBoundingClientRect();
  } catch (e) {}
  mentionPopup.style.left = Math.max(8, Math.min(r ? r.left : 20, innerWidth - 270)) + 'px';
  if (!mentionPopup.isConnected) document.body.append(mentionPopup);
  // Near the foot of the window the list opens above the line, so no name falls out of view.
  const below = (r ? r.bottom : 60) + 6,
    tall = mentionPopup.offsetHeight,
    above = r ? r.top - 6 - tall : below;
  mentionPopup.style.top = (below + tall > innerHeight - 8 && above >= 8 ? above : below) + 'px';
  const on = mentionPopup.querySelector('.on');
  if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
}
function chooseMention(k) {
  const o = mentionPicker && mentionPicker.opts && mentionPicker.opts[k];
  if (!o) return closeMentionPicker();
  const f = mentionPicker.field;
  if (f) {
    // A plain box can't hold a link, so the name goes in as text.
    // A space goes after the name only when a word follows it, so a title never ends in a space.
    const at = mentionPicker.at,
      end = f.selectionStart + o.over,
      next = f.value.slice(end, end + 1),
      ins = o.name + (next && !/\s/.test(next) ? ' ' : ''),
      want = f.value.slice(0, at) + ins + f.value.slice(end);
    closeMentionPicker();
    // Typed in with the browser's own command so Ctrl+Z can take it back (#79).
    f.setSelectionRange(at, end);
    document.execCommand('insertText', false, ins);
    if (f.value === want) return;
    f.setRangeText(ins, at, end, 'end');
    f.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const s = getSelection(),
    node = mentionPicker.node,
    end = s.anchorNode === node ? s.anchorOffset : node.data.length,
    r = document.createRange();
  r.setStart(node, mentionPicker.at);
  r.setEnd(node, end);
  if (o.over) {
    const old = lineAhead(node, end).range(o.over);
    r.setEnd(old.endContainer, old.endOffset);
  }
  if (o.make) {
    const id = createRecord('note', {
      name: o.name
    });
    writeRecord(id);
  }
  // Words that were already there have their own spacing.
  const chip = placeLink(r, o.name, { spaced: !o.over, typed: end - mentionPicker.at });
  const ed = chip.parentElement && chip.parentElement.closest('[contenteditable="true"]');
  closeMentionPicker();
  if (ed)
    ed.dispatchEvent(
      new Event('input', {
        bubbles: true
      })
    );
}
function pickEntry(title, fn) {
  const list = Object.keys(VIEWS).flatMap(t => recordsOf(t)),
    res = h('div', {
      className: 'plist'
    }),
    inp = h('input', {
      type: 'search',
      placeholder: 'Type to filter',
      ariaLabel: 'Filter',
      oninput: () => paint(),
      onkeydown: e => {
        if (e.key === 'Enter') {
          // Picking puts the cursor back in the page, where this same Enter would start a new line.
          e.preventDefault();
          const b = res.querySelector('button');
          if (b) b.click();
        }
      }
    });
  function paint() {
    const q = inp.value.toLowerCase();
    res.replaceChildren(
      ...list
        .filter(
          x => x.name.toLowerCase().includes(q) || (x.aliases || []).some(a => a.toLowerCase().includes(q))
        )
        .slice(0, 30)
        .map(x =>
          h(
            'button',
            {
              onclick: () => {
                closeDialog();
                fn(x);
              }
            },
            h('span', {}, x.name),
            h('small', {}, LABEL[x.type])
          )
        )
    );
  }
  openDialog(title, [inp, res]);
  paint();
  inp.focus();
}
function insertLink() {
  const r = lastSelection ? lastSelection.cloneRange() : null,
    ed = lastEditor;
  pickEntry('Link to an entry', x => {
    if (!ed || !ed.isConnected) return;
    ed.focus();
    if (r) {
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
    }
    const s = getSelection();
    if (!s.rangeCount || !ed.contains(s.anchorNode)) return;
    placeLink(s.getRangeAt(0), x.name, { spaced: true });
    ed.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
