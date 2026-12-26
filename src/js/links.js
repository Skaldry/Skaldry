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
  const record = mentionOptions(q),
    t = q.trim(),
    opts = [
      ...record.map(o => ({
        lab: o.x.name,
        sub: LABEL[o.x.type] + (o.al ? ', alias ' + o.al : ''),
        name: o.x.name
      })),
      ...(t && !f && !record.some(o => o.x.name.toLowerCase() === t.toLowerCase())
        ? [
            {
              lab: 'Create \u201c' + t + '\u201d',
              sub: 'New world note',
              name: t,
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
    const end = f.selectionStart,
      next = f.value.slice(end, end + 1),
      ins = o.name + (next && !/\s/.test(next) ? ' ' : '');
    f.setRangeText(ins, mentionPicker.at, end, 'end');
    closeMentionPicker();
    f.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const s = getSelection(),
    node = mentionPicker.node,
    end = s.anchorNode === node ? s.anchorOffset : node.data.length,
    r = document.createRange();
  r.setStart(node, mentionPicker.at);
  r.setEnd(node, end);
  r.deleteContents();
  if (o.make) {
    const id = createRecord('note', {
      name: o.name
    });
    writeRecord(id);
  }
  const tmp = document.createElement('span');
  tmp.innerHTML = chips(escapeHtml('[[' + o.name + ']]'));
  const chip = tmp.firstChild,
    sp = document.createTextNode('\u00a0');
  r.insertNode(sp);
  r.insertNode(chip);
  const c = document.createRange();
  c.setStartAfter(sp);
  c.collapse(true);
  s.removeAllRanges();
  s.addRange(c);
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
    document.execCommand('insertHTML', false, chips(escapeHtml('[[' + x.name + ']]')) + '&nbsp;');
  });
}
