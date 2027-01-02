// Text formatting: the stored Markdown-style format, the editor, and the formatting toolbar.
'use strict';

function formatShortcuts(e) {
  if (!modKey(e) || e.shiftKey || e.altKey || e.target.isContentEditable) return;
  const k = e.key.toLowerCase();
  if (k !== 'b' && k !== 'i') return;
  e.preventDefault();
  const t = e.target,
    mk = k === 'b' ? '**' : '*',
    a = t.selectionStart,
    z = t.selectionEnd,
    v = t.value;
  t.value = v.slice(0, a) + mk + v.slice(a, z) + mk + v.slice(z);
  t.setSelectionRange(a + mk.length, z + mk.length);
  t.dispatchEvent(new Event('input'));
}
const unesc = s =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
const LEGACY_MARKUP = /(\*\*[^*\s](?:[^*\n]*[^*\s])?\*\*|\*[^*\s](?:[^*\n]*[^*\s])?\*)/;
function parseInline(t) {
  const out = [];
  let b = false,
    i = false,
    u = false,
    s = false,
    buf = '';
  const push = () => {
    if (buf) {
      out.push({
        t: buf,
        b,
        i,
        u,
        s
      });
      buf = '';
    }
  };
  for (let k = 0; k < t.length; k++) {
    const c = t[k];
    if (c === '\\' && /[*\\#+~<\-]/.test(t[k + 1] || '')) {
      buf += t[++k];
      continue;
    }
    if (c === '*') {
      let n = 1;
      while (t[k + n] === '*' && n < 3) n++;
      push();
      if (n !== 2) i = !i;
      if (n >= 2) b = !b;
      k += n - 1;
      continue;
    }
    if (c === '+' && t[k + 1] === '+') {
      push();
      u = !u;
      k++;
      continue;
    }
    if (c === '~' && t[k + 1] === '~') {
      push();
      s = !s;
      k++;
      continue;
    }
    buf += c;
  }
  push();
  return out;
}
const plainText = t =>
  parseInline(t || '')
    .map(r => r.t)
    .join('');
const FORMAT_FLAGS = ['b', 'i', 'u', 's'],
  NO_FORMATTING = {
    b: false,
    i: false,
    u: false,
    s: false
  };
function formatLine(rs) {
  const same = (a, c) => FORMAT_FLAGS.every(f => !!a[f] === !!c[f]),
    any = r => FORMAT_FLAGS.some(f => r[f]);
  const mg = a => {
    const q = [];
    for (const r of a) {
      if (!r.t) continue;
      const l = q[q.length - 1];
      if (l && same(l, r)) l.t += r.t;
      else
        q.push({
          t: r.t,
          b: !!r.b,
          i: !!r.i,
          u: !!r.u,
          s: !!r.s
        });
    }
    return q;
  };
  const n = [];
  for (const r of mg(rs)) {
    if (!any(r)) {
      n.push(r);
      continue;
    }
    const a = r.t.match(/^\s*/)[0],
      z = r.t.slice(a.length).match(/\s*$/)[0],
      core = r.t.slice(a.length, r.t.length - z.length);
    if (!core) {
      n.push({
        ...NO_FORMATTING,
        t: r.t
      });
      continue;
    }
    if (a)
      n.push({
        ...NO_FORMATTING,
        t: a
      });
    n.push({
      ...r,
      t: core
    });
    if (z)
      n.push({
        ...NO_FORMATTING,
        t: z
      });
  }
  let o = '',
    st = {
      ...NO_FORMATTING
    };
  const to = nx => {
    let main = '';
    const db = nx.b !== st.b,
      di = nx.i !== st.i;
    main += db && di ? '***' : db ? '**' : di ? '*' : '';
    if (nx.u !== st.u) main += '++';
    if (nx.s !== st.s) main += '~~';
    st = {
      b: nx.b,
      i: nx.i,
      u: nx.u,
      s: nx.s
    };
    return main;
  };
  for (const r of mg(n))
    o +=
      to(r) +
      r.t
        .replace(/\\(?=[\\*#+~<\-]|$)/g, '\\\\')
        .replace(/\*/g, '\\*')
        .replace(/\+(?=\+|$)/g, '\\+')
        .replace(/~(?=~|$)/g, '\\~');
  return o + to(NO_FORMATTING);
}
function legacyLine(l) {
  const main = l.match(/^(#{1,2} )?([\s\S]*)$/),
    rs = main[2].split(LEGACY_MARKUP).map((x, k) => {
      const d = k % 2,
        b = !!(d && x[1] === '*'),
        i = !!(d && !b);
      return {
        t: b ? x.slice(2, -2) : i ? x.slice(1, -1) : x,
        b,
        i
      };
    }),
    f = formatLine(rs);
  return (main[1] || '') + (!main[1] && ESCAPED_LINE_START.test(f) ? '\\' + f : f);
}
const legacyText = t => (t || '').split('\n').map(legacyLine).join('\n');
// Plain text in the stored format, with nothing in it read as formatting (old event notes, #45).
const plainToStored = t =>
  (t || '')
    .split('\n')
    .map(l => {
      const f = formatLine([{ t: l, b: false, i: false }]);
      return ESCAPED_LINE_START.test(f) ? '\\' + f : f;
    })
    .join('\n');
// Footnote placeholders from an export become superscript numbers.
const inlineHtml = t =>
  footnoteSuperscripts(
    parseInline(t)
      .map(r => {
        let x = chips(escapeHtml(r.t));
        if (r.s) x = '<s>' + x + '</s>';
        if (r.u) x = '<u>' + x + '</u>';
        if (r.i) x = '<em>' + x + '</em>';
        if (r.b) x = '<strong>' + x + '</strong>';
        return x;
      })
      .join('')
  );
const ESCAPED_LINE_START = /^(#{1,2} |- |\d+\. |<p align=)/,
  ALIGNED_LINE = /^<p align="(center|right|justify)">([\s\S]*)<\/p>$/;
function lineHtml(l) {
  if (/^!\[\]\(asset:[0-9a-f]{32}\)$/.test(l)) return imgHtml(l.slice(10, 42));
  let al = '';
  const main = l.match(ALIGNED_LINE);
  if (main) {
    al = main[1];
    l = main[2];
  }
  const sty = al ? ' style="text-align:' + al + '"' : '';
  if (l[0] === '\\' && ESCAPED_LINE_START.test(l.slice(1)))
    return '<div' + sty + '>' + inlineHtml(l.slice(1)) + '</div>';
  if (/^#{1,2} /.test(l))
    return l[1] === '#'
      ? '<h3' + sty + '>' + (inlineHtml(l.slice(3)) || '<br>') + '</h3>'
      : '<h2' + sty + '>' + (inlineHtml(l.slice(2)) || '<br>') + '</h2>';
  return '<div' + sty + '>' + (l ? inlineHtml(l) : '<br>') + '</div>';
}
const markdownToHtml = md => {
  if (!md) return '';
  const L = md.split('\n');
  let out = '',
    k = 0;
  while (k < L.length) {
    const l = L[k],
      ul = /^- /.test(l),
      ol = /^\d+\. /.test(l);
    if (ul || ol) {
      const tag = ul ? 'ul' : 'ol',
        re = ul ? /^- / : /^\d+\. /;
      out += '<' + tag + '>';
      while (k < L.length && re.test(L[k])) {
        out += '<li>' + (inlineHtml(L[k].replace(re, '')) || '<br>') + '</li>';
        k++;
      }
      out += '</' + tag + '>';
      continue;
    }
    out += lineHtml(l);
    k++;
  }
  return footnoteChips(out);
};
function htmlToMarkdown(root) {
  const lines = [];
  let runs = [],
    pre = '';
  const emit = () => {
    let x = formatLine(
      runs.map(([t, b, i, u, s]) => ({
        t: t.replace(/\u00a0/g, ' '),
        b,
        i,
        u,
        s
      }))
    );
    if (!pre && ESCAPED_LINE_START.test(x)) x = '\\' + x;
    lines.push(pre + x);
    runs = [];
  };
  const alignOf = c => {
    const a = (
      (c.style && c.style.textAlign) ||
      (c.getAttribute && c.getAttribute('align')) ||
      ''
    ).toLowerCase();
    return /^(center|right|justify)$/.test(a) ? a : '';
  };
  const walk = (n, b, i, u, s) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) {
        runs.push([c.nodeValue, b, i, u, s]);
        continue;
      }
      if (c.nodeType !== 1) continue;
      const tg = c.tagName;
      if (tg === 'BR') {
        if (c !== n.lastChild) emit();
        continue;
      }
      if (c.dataset && c.dataset.img) {
        if (runs.length) emit();
        lines.push('![](asset:' + c.dataset.img + ')');
        continue;
      }
      if (c.classList && c.classList.contains('footnote-ref')) {
        runs.push(['[^' + c.dataset.fn + ']', b, i, u, s]);
        continue;
      }
      if (c.classList && c.classList.contains('wl')) {
        runs.push(['[[' + (c.dataset.link || c.textContent.replace(/^@/, '')) + ']]', b, i, u, s]);
        continue;
      }
      const st = c.style || {},
        dec = (st.textDecoration || '') + ' ' + (st.textDecorationLine || ''),
        bb = b || tg === 'B' || tg === 'STRONG' || /^(bold|[6-9]00)$/.test(st.fontWeight),
        ii = i || tg === 'I' || tg === 'EM' || st.fontStyle === 'italic',
        uu = u || tg === 'U' || /underline/.test(dec),
        ss = s || /^(S|STRIKE|DEL)$/.test(tg) || /line-through/.test(dec);
      if (tg === 'UL' || tg === 'OL') {
        if (runs.length) emit();
        let k = 0;
        for (const li of c.children) {
          k++;
          const op = pre,
            n0 = lines.length;
          pre = tg === 'UL' ? '- ' : k + '. ';
          walk(li, bb, ii, uu, ss);
          if (runs.length || lines.length === n0) emit();
          pre = op;
        }
        continue;
      }
      if (/^(DIV|P|LI|H[1-6]|BLOCKQUOTE|PRE)$/.test(tg)) {
        if (runs.length) emit();
        const n0 = lines.length,
          op = pre,
          al = alignOf(c);
        if (/^H/.test(tg)) pre = /^H[12]$/.test(tg) ? '# ' : '## ';
        walk(c, bb, ii, uu, ss);
        if (runs.length || lines.length === n0) emit();
        pre = op;
        if (al)
          for (let j = n0; j < lines.length; j++)
            if (lines[j] && !/^!\[\]\(asset:/.test(lines[j]) && !ALIGNED_LINE.test(lines[j]))
              lines[j] = '<p align="' + al + '">' + lines[j] + '</p>';
      } else walk(c, bb, ii, uu, ss);
    }
  };
  walk(root, false, false, false, false);
  if (runs.length) emit();
  return lines.join('\n');
}
function editor(id, text, ph, after) {
  const el = h('div', {
    className: 'prose',
    contentEditable: 'true',
    spellcheck: systemSpelling(),
    'data-sid': id,
    'data-ph': ph,
    role: 'textbox',
    'aria-multiline': 'true'
  });
  el.innerHTML = markdownToHtml(text || '');
  if (id) trackEdits(el, id, text || '');
  el.oninput = () => {
    const v = htmlToMarkdown(el);
    if (records[id]) {
      records[id].fmt2 = 1;
      records[id].fmt3 = 1;
    }
    setField(id, 'text', v);
    if (after) after(v);
  };
  el.onpaste = e => {
    e.preventDefault();
    pasteInto(el, e.clipboardData.getData('text/plain'), passageIn(e.clipboardData));
  };
  return el;
}
function textEdges(el) {
  const s = getSelection();
  if (!s.rangeCount || !s.isCollapsed) return {};
  const r = s.getRangeAt(0),
    a = document.createRange(),
    b = document.createRange();
  a.selectNodeContents(el);
  a.setEnd(r.startContainer, r.startOffset);
  b.selectNodeContents(el);
  b.setStart(r.endContainer, r.endOffset);
  return {
    start: !a.toString(),
    end: !b.toString()
  };
}
function caret(el, atEnd) {
  el.focus();
  const r = document.createRange();
  r.selectNodeContents(el);
  r.collapse(!atEnd);
  const s = getSelection();
  s.removeAllRanges();
  s.addRange(r);
}
let lastSelection = null,
  lastEditor = null;
const isEditing = () => {
  const a = document.activeElement;
  return !!(a && a.isContentEditable);
};
// Comments are kept as plain text, so there is nothing to format in them.
const isPlain = el => !!el && el.classList.contains('comment-text');
const canFormat = () =>
  !isPlain(isEditing() ? document.activeElement : lastEditor) &&
  (isEditing() || !!(lastEditor && lastEditor.isConnected));
function restoreSelection() {
  if (!lastEditor || !lastEditor.isConnected) return false;
  lastEditor.focus();
  if (lastSelection) {
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(lastSelection);
  }
  return true;
}
function applyFormat(c, arg) {
  if (canFormat() && (isEditing() || restoreSelection())) {
    editStarts(lastEditor);
    document.execCommand(c, false, arg);
  }
  syncFormatToolbar();
}
// The line styles, for the bar over selected text and the right-click menus. Stored headings are # and ##,
// shown as h2 and h3 because a page's title is its h1.
const LINE_STYLES = [
  ['Heading 1', 'H1', () => applyFormat('formatBlock', 'h2')],
  ['Heading 2', 'H2', () => applyFormat('formatBlock', 'h3')],
  ['Body text', 'Body', () => applyFormat('formatBlock', 'div')]
];
const lineStyleItems = () => LINE_STYLES.map(([name, , fn]) => [name, fn]);
function fontPick() {
  const s = h(
    'select',
    {
      className: 'ffont',
      ariaLabel: 'Editor font',
      title: 'Editor font',
      onchange: e => {
        setPref('font', e.target.value);
        document.querySelectorAll('.ffont').forEach(x => (x.value = prefs.font));
      }
    },
    FONT_OPTS.map(([v, n]) =>
      h(
        'option',
        {
          value: v
        },
        n
      )
    )
  );
  s.value = prefs.font;
  return s;
}
function sizePick() {
  const s = h(
    'select',
    {
      className: 'size-select',
      ariaLabel: 'Text size',
      title: 'Text size',
      onchange: e => {
        setPref('size', +e.target.value);
        document.querySelectorAll('.size-select').forEach(x => (x.value = String(prefs.size)));
      }
    },
    SIZE_OPTS.map(([v, n]) =>
      h(
        'option',
        {
          value: v
        },
        n
      )
    )
  );
  s.value = String(prefs.size);
  return s;
}
function clearFormatting() {
  if (canFormat() && (isEditing() || restoreSelection())) {
    editStarts(lastEditor);
    document.execCommand('removeFormat');
    document.execCommand('formatBlock', false, 'div');
    document.execCommand('justifyLeft');
  }
  syncFormatToolbar();
}
const ALIGN_SHORTCUTS = {
  l: 'justifyLeft',
  e: 'justifyCenter',
  r: 'justifyRight',
  j: 'justifyFull'
};
// The number keys that make lists with Ctrl+Shift, as in Google Docs.
const LIST_KEYS = { Digit7: 'insertOrderedList', Digit8: 'insertUnorderedList' };
function formatToolbar() {
  const keep = e => e.preventDefault(),
    fb = (label, title, fn, html) => {
      const b = h('button', {
        className: 'format-button',
        title,
        'aria-label': title,
        'aria-pressed': 'false',
        onmousedown: keep,
        onclick: fn
      });
      if (html) b.innerHTML = html;
      else b.textContent = label;
      return b;
    };
  const sel = h(
    'select',
    {
      ariaLabel: 'Text style',
      onchange: e =>
        applyFormat(
          'formatBlock',
          {
            h1: 'h2',
            h2: 'h3'
          }[e.target.value] || 'div'
        )
    },
    h(
      'option',
      {
        value: 'p'
      },
      'Body text'
    ),
    h(
      'option',
      {
        value: 'h1'
      },
      'Heading 1'
    ),
    h(
      'option',
      {
        value: 'h2'
      },
      'Heading 2'
    )
  );
  const al = h(
    'select',
    {
      className: 'align-select',
      ariaLabel: 'Alignment',
      title: 'Alignment',
      onchange: e => applyFormat(e.target.value)
    },
    [
      ['justifyLeft', 'Left'],
      ['justifyCenter', 'Center'],
      ['justifyRight', 'Right'],
      ['justifyFull', 'Justify']
    ].map(([v, n]) =>
      h(
        'option',
        {
          value: v
        },
        n
      )
    )
  );
  const b = fb('', 'Bold (Ctrl+B)', () => applyFormat('bold'), '<strong>B</strong>'),
    i = fb('', 'Italic (Ctrl+I)', () => applyFormat('italic'), '<em>I</em>'),
    u = fb('', 'Underline (Ctrl+U)', () => applyFormat('underline'), '<u>U</u>'),
    s = fb('', 'Strikethrough (Ctrl+Shift+X)', () => applyFormat('strikeThrough'), '<s>S</s>');
  const ul = fb('\u2022', 'Bulleted list (Ctrl+Shift+8)', () => applyFormat('insertUnorderedList')),
    ol = fb('1.', 'Numbered list (Ctrl+Shift+7)', () => applyFormat('insertOrderedList'));
  const bar = h(
    'div',
    {
      className: 'fmtbar' + (prefs.tb ? ' open' : ''),
      role: 'toolbar',
      'aria-label': 'Formatting'
    },
    sel,
    fontPick(),
    sizePick(),
    h('span', {
      className: 'toolbar-separator'
    }),
    b,
    i,
    u,
    s,
    h('span', {
      className: 'toolbar-separator'
    }),
    al,
    ul,
    ol,
    h('span', {
      className: 'toolbar-separator'
    }),
    fb('Clear', 'Clear formatting (Ctrl+\\)', clearFormatting)
  );
  bar._u = {
    sel,
    b,
    i,
    u,
    s,
    al
  };
  requestAnimationFrame(syncFormatToolbar);
  return bar;
}
function syncFormatToolbar() {
  const on = isEditing(),
    q = c => {
      try {
        return on && document.queryCommandState(c);
      } catch (e) {
        return false;
      }
    };
  const st = {
    b: q('bold'),
    i: q('italic'),
    u: q('underline'),
    s: q('strikeThrough')
  };
  const sl = getSelection(),
    n = sl && sl.rangeCount && sl.anchorNode,
    el = n && (n.nodeType === 1 ? n : n.parentElement),
    blk = el && el.closest && el.closest('h2,h3,div,li,p'),
    hd = on && el && el.closest && el.closest('h2,h3');
  const al =
    on && blk
      ? ['center', 'right', 'justify'].find(a => (blk.style.textAlign || '') === a) || 'left'
      : 'left';
  document.querySelectorAll('.fmtbar').forEach(bar => {
    const u = bar._u;
    if (!u) return;
    for (const k of FORMAT_FLAGS) {
      u[k].classList.toggle('on', !!st[k]);
      u[k].setAttribute('aria-pressed', String(!!st[k]));
    }
    if (document.activeElement !== u.sel) u.sel.value = hd ? (hd.tagName === 'H2' ? 'h1' : 'h2') : 'p';
    if (document.activeElement !== u.al)
      u.al.value = {
        left: 'justifyLeft',
        center: 'justifyCenter',
        right: 'justifyRight',
        justify: 'justifyFull'
      }[al];
  });
}
