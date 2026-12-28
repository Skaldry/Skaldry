// Small shared interface pieces: buttons, fields, dialogs, toasts.
'use strict';

function makeButton(label, fn, cls) {
  return h(
    'button',
    {
      className: cls || '',
      onclick: fn
    },
    label
  );
}
// Marks a button as leading to a record, which gives it a right-click menu (linkMenu).
function opensRecord(id, button) {
  button.dataset.open = id;
  return button;
}
function danger(label, fn, cls) {
  return h(
    'button',
    {
      className: cls || '',
      onclick: e => {
        const b = e.target;
        if (b.dataset.arm) fn();
        else {
          b.dataset.arm = 1;
          b.textContent = 'Click again to confirm';
        }
      }
    },
    label
  );
}
function field(record, key, label, tag = 'input', more = {}) {
  return h(
    'label',
    {},
    label,
    h(tag, {
      value: record[key] || '',
      ...more,
      oninput: e => setField(record.id, key, e.target.value)
    })
  );
}
function selectField(label, val, opts, fn) {
  const s = h(
    'select',
    {
      onchange: e => fn(e.target.value)
    },
    opts.map(([v, n]) =>
      h(
        'option',
        {
          value: v
        },
        n
      )
    )
  );
  s.value = val || '';
  return label ? h('label', {}, label, s) : s;
}
function navItem(x, pad, on, fn, n) {
  const b = makeButton('', fn, on ? 'on' : '');
  b.append(
    ...[
      h(
        'span',
        {
          className: 'item-name'
        },
        pad + x.name
      ),
      n == null
        ? null
        : h(
            'small',
            {
              className: 'item-count'
            },
            formatNumber(n)
          )
    ].filter(Boolean)
  );
  b.dataset.id = x.id;
  b.dataset.pad = pad;
  return b;
}
function closePops(t) {
  if (openMenu && !(t && t.closest && t.closest('.menubar'))) {
    hideMenu();
  }
  document.querySelectorAll('details.pop[open]').forEach(d => {
    if (!(t && d.contains(t))) d.open = false;
  });
}
// A menu near the right edge of its page moves left until all of it shows.
function keepMenuInside(menu) {
  const panel = menu.lastElementChild,
    page = menu.closest('section');
  if (!panel || !page) return;
  panel.style.translate = '';
  const over = panel.getBoundingClientRect().right + 8 - page.getBoundingClientRect().right;
  if (over > 0) panel.style.translate = -Math.ceil(over) + 'px';
}
const autoGrow = t => {
  if (t.tagName !== 'TEXTAREA') return;
  // The first line of a purpose starts after its prefix, however wide that is in this font.
  const prefix = t.previousElementSibling;
  if (prefix && prefix.matches('.purpose-prefix')) t.style.textIndent = prefix.offsetWidth + 'px';
  t.style.height = 'auto';
  t.style.height = t.scrollHeight + 'px';
  awaitFont(t);
};
// A box measured while its font is still loading can come out a line too tall or too short, so the boxes in that
// font are measured again once it is in. WebKit gives no short form of a font and may not send loadingdone, so
// this spells the font out and asks for it.
const fontOf = t => {
  const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(t);
  return `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`;
};
const fontsAsked = new Set();
function awaitFont(t) {
  if (!document.fonts || document.fonts.status !== 'loading') return;
  const font = fontOf(t);
  if (fontsAsked.has(font)) return;
  fontsAsked.add(font);
  document.fonts.load(font).then(
    () =>
      document.querySelectorAll('main textarea').forEach(x => {
        if (x.style.height && fontOf(x) === font) autoGrow(x);
      }),
    () => {}
  );
}
const sceneNoteField = (x, key, placeholder, label) =>
  h('textarea', {
    className: 'sum',
    rows: 1,
    value: x[key] || '',
    placeholder,
    ariaLabel: label + ' of ' + x.name,
    draggable: false,
    ondragstart: e => e.stopPropagation(),
    oninput: e => {
      setField(x.id, key, e.target.value);
      autoGrow(e.target);
    }
  });
const SUMMARY_HINTS = { scene: 'What happens in this scene?', chapter: 'What happens in this chapter?' };
const summaryHint = x => SUMMARY_HINTS[x.type] || 'Add a summary';
const summaryField = x => sceneNoteField(x, 'synopsis', summaryHint(x), 'Summary');
// What a scene is there to do. Where no heading names the box, a prefix does. It is only drawn: the record
// holds the author's words alone.
const PURPOSE_PREFIX = 'Purpose:',
  PURPOSE_HINT = 'What is the intent for this scene?';
const purposeField = x => sceneNoteField(x, 'purpose', PURPOSE_HINT, 'Purpose');
const prefixedPurpose = x =>
  h(
    'div',
    { className: 'purpose' },
    h('span', { className: 'purpose-prefix', 'aria-hidden': 'true' }, PURPOSE_PREFIX),
    purposeField(x)
  );
// The same words where they are only read: a table cell, a row of the tree.
const purposeText = (x, tag) =>
  x.purpose
    ? h(tag, { className: 'outline-purpose' }, h('span', { className: 'purpose-prefix' }, PURPOSE_PREFIX), ' ' + x.purpose)
    : null;
// Where the cursor was when a window opened.
let cursorBefore = null;
function closeDialog() {
  document.querySelectorAll('.scrim').forEach(x => x.remove());
  const back = cursorBefore;
  cursorBefore = null;
  putCursor(back);
}
// A window takes the cursor, so typing can't reach the page behind it.
function focusDialog(d, from) {
  cursorBefore = from;
  if (from && from.key) getSelection().removeAllRanges();
  d.focus({ preventScroll: true });
}
// Any window over the page: Settings and the other dialogs, a task, Help, Search and the rest.
const windowOpen = () => !!document.querySelector('.scrim, .sheet-scrim');
function toast(msg, act, fn) {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const t = h(
    'div',
    {
      className: 'toast',
      role: 'status'
    },
    h('span', {}, msg),
    act
      ? makeButton(act, () => {
          t.remove();
          fn();
        })
      : null
  );
  document.body.append(t);
  setTimeout(() => t.remove(), 7000);
}
function openDialog(title, kids, wide) {
  closeDialog();
  const from = cursorNow();
  const d = h(
    'div',
    {
      className: 'dialog' + (wide ? ' wide' : ''),
      role: 'dialog',
      tabindex: '-1',
      'aria-modal': 'true',
      'aria-label': title
    },
    h('h3', {}, title),
    kids
  );
  const bg = h(
    'div',
    {
      className: 'scrim',
      onpointerdown: e => {
        if (e.target === bg) {
          closeDialog();
          render();
        }
      }
    },
    d
  );
  document.body.append(bg);
  focusDialog(d, from);
  return d;
}
const doneBtn = () =>
  h(
    'div',
    {
      className: 'dact'
    },
    makeButton(
      'Done',
      () => {
        closeDialog();
        render();
      },
      'on'
    )
  );
// A chapter's number in words, as a book sets it: Chapter One, Chapter Twelve. Past 99, figures.
const NUMBER_WORDS = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen'
  ],
  TENS_WORDS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function numberWord(n) {
  if (n < 1 || n > 99) return String(n);
  if (n < 20) return NUMBER_WORDS[n];
  return TENS_WORDS[Math.floor(n / 10)] + (n % 10 ? '-' + NUMBER_WORDS[n % 10].toLowerCase() : '');
}
// Roman numerals for chapter numbers on the Board's columns.
function roman(n) {
  if (n < 1 || n > 3999) return String(n);
  const R = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I']
  ];
  let out = '';
  for (const [v, r] of R) while (n >= v) ((out += r), (n -= v));
  return out;
}
// The quiet divider under a title on the sheet: two short hairlines and a small open diamond.
const sheetOrnament = () =>
  h('div', { className: 'sheet-ornament', 'aria-hidden': 'true' }, h('span'), h('i'), h('span'));
// The writing sheet: every place you write puts its text on this bordered page, set apart from the
// header and fields around it (a scene sets its title on the sheet too). Codex entries, scenes, chapters, events, Free write and tasks all use it.
function writingSheet(...kids) {
  return h('div', { className: 'writing-sheet' }, ...kids);
}
// What a page says when it has nothing to show. It gets a button only where the screen has no other
// control for the same thing (#80).
function emptyState(title, label, fn, sub) {
  return h(
    'div',
    {
      className: 'empty'
    },
    h('h3', {}, title),
    sub ? h('p', {}, sub) : null,
    fn ? makeButton(label, fn) : null
  );
}
function moreMenu(items) {
  return h(
    'details',
    {
      className: 'pop more'
    },
    h(
      'summary',
      {
        'aria-label': 'More actions',
        title: 'More actions'
      },
      '\u22ef'
    ),
    h(
      'div',
      {},
      items.map(([l, f]) => makeButton(l, f))
    )
  );
}
const statItem = (n, t, cls) => h('span', { className: cls || '' }, h('strong', {}, String(n)), ' ' + t);
const subtitleSummary = x => {
  const t = summaryField(x);
  t.classList.add('sub');
  return t;
};
const ICONS = {
  panel:
    '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12.5 3.5v13" stroke="currentColor" stroke-width="1.5"/></svg>',
  ref: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 5.5C8.5 4.3 6 4 3 4.5v11c3-.5 5.5-.2 7 1 1.5-1.2 4-1.5 7-1v-11c-3-.5-5.5-.2-7 1zm0 0v11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
};
function iconBtn(svg, label, fn, on) {
  const b = h('button', {
    className: 'ib' + (on ? ' on' : ''),
    title: label,
    'aria-label': label,
    'aria-pressed': String(!!on),
    onclick: fn
  });
  b.innerHTML = svg;
  return b;
}
const iconText = (t, label, fn) =>
  h(
    'button',
    {
      className: 'format-button',
      title: label,
      'aria-label': label,
      onclick: fn
    },
    t
  );

// A record's title field. A one-line <input> cuts long names off, so this is a textarea that
// grows to fit and wraps (#20). It still behaves like a single line: Enter leaves the field
// (like other title inputs) and pasted line breaks become spaces.
function titleField({ rid, ...props }) {
  const onInput = props.oninput;
  const el = h('textarea', {
    ...props,
    rows: 1,
    oninput: e => {
      if (/[\r\n]/.test(el.value)) {
        const at = el.selectionStart;
        el.value = el.value.replace(/\s*[\r\n]+\s*/g, ' ');
        el.setSelectionRange(at, at);
      }
      fit();
      if (onInput) onInput(e);
    }
  });
  el.dataset.oneLine = '';
  if (rid) el.dataset.rid = rid;
  const fit = () => el.isConnected && autoGrow(el);
  el.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      el.blur();
    }
  });
  // Re-fit when the field is first shown and whenever its width changes (sidebars, window size).
  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(el);
  requestAnimationFrame(fit);
  return el;
}
