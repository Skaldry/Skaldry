// Startup: everything that runs once when the app loads, in the order it must run.
'use strict';

document.addEventListener('visibilitychange', writeAllRecords);
addEventListener('beforeunload', e => {
  if (hasUnsaved() && !closing) {
    writeAllRecords();
    e.preventDefault();
  }
});
try {
  const t = localStorage.getItem('skaldry-theme');
  if (t) document.documentElement.dataset.theme = t;
} catch (e) {}
document.addEventListener('keydown', e => {
  if (modKey(e) && e.key === 'k') {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
});
const DEVICE_ID = Math.random().toString(36).slice(2, 6),
  lastSnap = {},
  prevT = {};
try {
  const o = JSON.parse(localStorage.getItem('skaldry-prefs')) || {};
  if (!o.v2) {
    delete o.font;
    delete o.size;
    o.v2 = 1;
  }
  prefs = {
    ...prefs,
    ...o
  };
} catch (e) {}
const FONT_OPTS = [
    ['times', 'Times New Roman'],
    ['georgia', 'Georgia'],
    ['garamond', 'Garamond'],
    ['serif', 'Literata'],
    ['alegreya', 'Alegreya'],
    ['sans', 'Arial'],
    ['mono', 'Courier']
  ],
  SIZE_OPTS = [10, 11, 12, 13, 14, 16, 18, 20].map(x => [String(x), x + ' pt']);
applyPrefs();
$('#imp').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f || !ready) return;
  try {
    const lines = /\.docx$/i.test(f.name) ? await readDocx(f) : readText(await f.text());
    const [c, s] = importLines(lines);
    view = 'Write';
    render();
    setStatus('Imported ' + c + ' chapters and ' + s + ' scenes');
  } catch (err) {
    setStatus('Could not read that file');
  }
};
document.body.append(
  h(
    'button',
    {
      id: 'unfocus',
      title: 'Leave focus',
      onclick: () => document.body.classList.remove('focus')
    },
    'Esc leaves focus'
  )
);
// Focus mode: only the sheet on the desk, with the scene's count and how to leave in small type below.
function enterFocus() {
  const x = view === 'Write' && records[uiState.Write],
    n = x ? (x.type === 'chapter' ? chapterWords(x.id) : words(x.text)) : 0,
    count = x && countsOn() ? formatNumber(n) + (x.target ? ' of ' + formatNumber(x.target) : ' words') + ' \u00b7 ' : '';
  $('#unfocus').textContent = count + 'Esc leaves focus';
  document.body.classList.add('focus');
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.body.classList.remove('focus');
});
const searchDropdown = h('div', {
    className: 'dd',
    onmousedown: e => e.preventDefault()
  }),
  searchInput = h('input', {
    type: 'search',
    placeholder: 'Search (Ctrl+K)',
    ariaLabel: 'Search project',
    oninput: () => {
      uiState.q = searchInput.value;
      paintSearchDropdown();
    },
    onkeydown: e => {
      if (e.key === 'Enter') {
        view = 'Search';
        render();
      }
      if (e.key === 'Escape') searchInput.blur();
    }
  }),
  searchBox = h(
    'div',
    {
      className: 'qs'
    },
    searchInput,
    searchDropdown
  );
addEventListener('hashchange', route);
document.addEventListener('pointerdown', e => closePops(e.target), true);
addEventListener('blur', () => closePops(null));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape')
    document.querySelectorAll('details.pop[open]').forEach(d => {
      d.open = false;
    });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && openMenu) {
    openMenu = null;
    drawHeader();
  }
  if (!modKey(e)) return;
  const k = e.key.toLowerCase();
  if (k === 's') {
    e.preventDefault();
    saveNow();
  }
  // Option changes the letter a Mac reports, so this goes by the key itself.
  if (isMac() ? e.altKey && !e.shiftKey && e.code === 'KeyF' : k === 'h') {
    e.preventDefault();
    view = 'Search';
    render();
  }
});
let pvMode = (() => {
  try {
    return localStorage.getItem('skaldry-pv') || 'book';
  } catch (e) {
    return 'book';
  }
})();
try {
  document.execCommand('defaultParagraphSeparator', false, 'div');
} catch (e) {}
let themeId = (() => {
  try {
    const s = localStorage.getItem('skaldry-skin');
    if (s) return s;
    const t = localStorage.getItem('skaldry-theme');
    return t === 'dark' || t === 'light' ? t : 'auto';
  } catch (e) {
    return 'auto';
  }
})();
loadCustomThemes();
settleThemeId();
applyTheme();
document.addEventListener('focusout', e => {
  if (mentionPicker && mentionPicker.field === e.target) closeMentionPicker();
});
document.addEventListener('selectionchange', () => {
  const s = getSelection();
  if (s && s.rangeCount) {
    const n = s.anchorNode,
      e = n && (n.nodeType === 1 ? n : n.parentElement),
      ed = e && e.closest && e.closest('[contenteditable="true"]');
    if (ed) {
      lastEditor = ed;
      lastSelection = s.getRangeAt(0).cloneRange();
    }
  }
  syncFormatToolbar();
});
document.addEventListener('keyup', () => syncFormatToolbar());
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.querySelector('.scrim')) {
    closeDialog();
    render();
  }
});
const MENU_SCREENS = new Set(['Templates', 'Build', 'Trash', 'Search', 'Pages', 'Help', 'Stats']);
document.addEventListener(
  'keydown',
  e => {
    if (
      e.key !== 'Escape' ||
      !MENU_SCREENS.has(view) ||
      openMenu ||
      document.querySelector('.scrim') ||
      document.body.classList.contains('focus') ||
      typing()
    )
      return;
    e.preventDefault();
    closeSheet();
  },
  true
);
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('.wl');
  if (!c) return;
  e.preventDefault();
  openLink(c.dataset.link);
});
const mentionPopup = h('div', {
  className: 'mp',
  role: 'listbox',
  onmousedown: e => e.preventDefault()
});
document.addEventListener(
  'input',
  e => {
    const t = e.target;
    if (t && mentionField(t)) {
      // Titles and other plain boxes: @ suggests names and types the one picked as plain text (#45).
      if (e.data === '@') {
        const at = t.selectionStart - 1;
        if (at >= 0 && startsMention(t.value[at - 1])) mentionPicker = { field: t, at, sel: 0 };
      }
      if (mentionPicker) paintMentionPicker();
      return;
    }
    if (!t || !t.isContentEditable) return;
    if (e.data === '@') {
      const s = getSelection();
      if (s.rangeCount) {
        const n = s.anchorNode,
          o = s.anchorOffset;
        if (n && n.nodeType === 3 && o && startsMention(n.data[o - 2])) {
          if (linkAhead(n, o - 1)) return;
          mentionPicker = {
            node: n,
            at: o - 1,
            sel: 0
          };
        }
      }
    }
    if (mentionPicker) paintMentionPicker();
  },
  true
);
document.addEventListener(
  'keydown',
  e => {
    if (!mentionPicker || !mentionPicker.opts) return;
    const k = e.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') {
      mentionPicker.sel =
        (mentionPicker.sel + (k === 'ArrowDown' ? 1 : -1) + mentionPicker.opts.length) %
        mentionPicker.opts.length;
      paintMentionPicker();
    } else if (k === 'Enter' || k === 'Tab') chooseMention(mentionPicker.sel);
    else if (k === 'Escape') closeMentionPicker();
    else return;
    e.preventDefault();
    e.stopPropagation();
  },
  true
);
document.addEventListener('selectionchange', () => {
  if (mentionPicker)
    requestAnimationFrame(() => {
      if (mentionPicker) paintMentionPicker();
    });
});
const footer = h('footer');
$('main').after(footer);
document.addEventListener(
  'keydown',
  e => {
    if (e.key === 'Alt') {
      // Option on a Mac types accents and dashes. It has no menus to open.
      altArm = !isMac() && !e.ctrlKey && !e.shiftKey && !e.metaKey;
      return;
    }
    altArm = false;
    if (e.key === 'F10' && !e.shiftKey) {
      e.preventDefault();
      openMenu = openMenu ? null : 'File';
      drawHeader();
      if (openMenu) focusItem(0);
      return;
    }
    if (modKey(e) && e.key === ',') {
      e.preventDefault();
      openSettings();
      return;
    }
    if (!openMenu) return;
    const names = Object.keys(menus()),
      i = names.indexOf(openMenu),
      its = [...document.querySelectorAll('.menu-list>button:not(:disabled)')],
      k = its.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      focusItem(k < 0 ? (e.key === 'ArrowDown' ? 0 : -1) : k + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      openMenu = names[(i + (e.key === 'ArrowRight' ? 1 : -1) + names.length) % names.length];
      drawHeader();
      focusItem(0);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      openMenu = null;
      drawHeader();
    }
  },
  true
);
document.addEventListener('keyup', e => {
  if (e.key === 'Alt' && altArm) {
    altArm = false;
    e.preventDefault();
    openMenu = openMenu ? null : 'File';
    drawHeader();
    if (openMenu) focusItem(0);
  }
});
searchInput.oninput = () => {
  uiState.q = searchInput.value;
  searchHighlight = -1;
  paintSearchDropdown();
};
searchInput.onkeydown = e => {
  const n = searchResultButtons().length;
  if (e.key === 'ArrowDown' && n) {
    e.preventDefault();
    searchHighlight = (searchHighlight + 1) % n;
    highlightSearchResult();
  } else if (e.key === 'ArrowUp' && n) {
    e.preventDefault();
    searchHighlight = searchHighlight <= 0 ? n - 1 : searchHighlight - 1;
    highlightSearchResult();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const b = searchResultButtons()[searchHighlight];
    if (b) b.click();
    else {
      searchInput.blur();
      view = 'Search';
      render();
    }
  } else if (e.key === 'Escape') searchInput.blur();
};
document.addEventListener(
  'drop',
  e => {
    const ed = e.target.closest && e.target.closest('[contenteditable="true"]');
    if (!ed || !e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
    e.preventDefault();
    e.stopPropagation();
    if (ed.dataset.images !== '1') return toast(IMAGE_PLACEHOLDER);
    [...e.dataTransfer.files].forEach(f => placeImage(f, ed, e));
  },
  true
);
document.addEventListener(
  'paste',
  e => {
    const ed = e.target.closest && e.target.closest('[contenteditable="true"]'),
      fs = [...((e.clipboardData && e.clipboardData.files) || [])].filter(f => /^image\//.test(f.type));
    if (!ed || !fs.length) return;
    const txt = e.clipboardData.getData('text/plain');
    if (ed.dataset.images !== '1') {
      if (!txt) {
        e.preventDefault();
        e.stopPropagation();
        toast(IMAGE_PLACEHOLDER);
      }
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    fs.forEach(f => placeImage(f, ed));
  },
  true
);
const store = SkaldryStore.create();
addEventListener('focus', syncFromDisk);
addEventListener('blur', () => writeAllRecords());
if (tauri && tauri.window) tauri.window.getCurrentWindow().onCloseRequested(saveBeforeClosing);
document.addEventListener(
  'keydown',
  e => {
    if (!modKey(e) || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'o' && !e.shiftKey && store.projects !== false) {
      e.preventDefault();
      switchProject();
      return;
    }
    if (ALIGN_SHORTCUTS[k] && !e.shiftKey && isEditing()) {
      e.preventDefault();
      applyFormat(ALIGN_SHORTCUTS[k]);
    }
  },
  true
);
document.addEventListener('contextmenu', e => {
  const x = recordFrom(e.target);
  if (!x) return;
  e.preventDefault();
  closeContextMenu();
  const items = [
    ['Open', () => goToRecord(x)],
    ['Open in new window', () => openInNewWindow(x)],
    ['Version history\u2026', () => openHistoryFor(x)],
    ...(x.type === 'scene'
      ? [
          '-',
          ['Add to chapter\u2026', () => openAddToChapter(x.id)],
          ...(inChapter(x) ? [['Unassign scene', () => unassignScene(x.id), keyText('Ctrl+Shift+U')]] : [])
        ]
      : []),
    '-',
    ['Delete\u2026', () => confirmDelete(x), 'Del', true]
  ];
  contextMenu = h(
    'div',
    {
      className: 'menu-list ctx',
      role: 'menu'
    },
    items.map(record =>
      record === '-'
        ? h('hr')
        : h(
            'button',
            {
              role: 'menuitem',
              className: record[3] ? 'dangerItem' : '',
              onclick: () => {
                closeContextMenu();
                record[1]();
              }
            },
            h('span', {}, record[0]),
            h('kbd', {}, record[2] || '')
          )
    )
  );
  document.body.append(contextMenu);
  const w = contextMenu.offsetWidth || 200,
    hh = contextMenu.offsetHeight || 110;
  contextMenu.style.left = Math.max(4, Math.min(e.clientX, innerWidth - w - 8)) + 'px';
  contextMenu.style.top = Math.max(4, Math.min(e.clientY, innerHeight - hh - 8)) + 'px';
  const f = contextMenu.querySelector('button');
  if (f) f.focus();
});
document.addEventListener(
  'pointerdown',
  e => {
    if (contextMenu && !contextMenu.contains(e.target)) closeContextMenu();
  },
  true
);
addEventListener('blur', closeContextMenu);
document.addEventListener('scroll', closeContextMenu, true);
document.addEventListener(
  'keydown',
  e => {
    if (contextMenu) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeContextMenu();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const bs = [...contextMenu.querySelectorAll('button')],
          i = bs.indexOf(document.activeElement);
        bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus();
      }
      return;
    }
    const del = e.key === 'Delete' || (e.key === 'Backspace' && e.metaKey);
    if (!del || typing() || document.querySelector('.scrim') || openMenu) return;
    const x = recordFrom(document.activeElement) || currentRecord();
    if (x) {
      e.preventDefault();
      confirmDelete(x);
    }
  },
  true
);
document.addEventListener('keydown', e => {
  if (
    e.key !== 'Enter' ||
    e.defaultPrevented ||
    e.isComposing ||
    e.shiftKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  const t = e.target;
  if (
    !t ||
    t.tagName !== 'INPUT' ||
    !/^(text|search|)$/.test(t.type || 'text') ||
    t === searchInput ||
    t.closest('.dialog,.chip.add,.dd') ||
    t.classList.contains('add')
  )
    return;
  e.preventDefault();
  t.blur();
});
const SEARCH_TYPE_NAMES = Object.fromEntries(SEARCH_TYPES.filter(([k]) => k));
document.addEventListener(
  'pointerdown',
  e => {
    document.querySelectorAll('.filter').forEach(w => {
      if (w._close && !w.contains(e.target)) w._close();
    });
  },
  true
);
document.addEventListener(
  'keydown',
  e => {
    if (e.target === searchInput && e.key === 'Tab' && searchInput.value.trim()) {
      e.preventDefault();
      e.stopPropagation();
      const ks = SEARCH_TYPES.map(([k]) => k),
        c = (uiState.qks || []).length === 1 ? uiState.qks[0] : '',
        i = ks.indexOf(c);
      const n = ks[(i + (e.shiftKey ? -1 : 1) + ks.length) % ks.length];
      uiState.qks = n ? [n] : [];
      paintSearchDropdown();
    }
  },
  true
);
searchInput.placeholder = keyText('Search (Ctrl+K)');
const HIGHLIGHTS_SUPPORTED = typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight !== 'undefined';
document.addEventListener(
  'keydown',
  e => {
    const k = e.key.toLowerCase();
    if (modKey(e) && !e.shiftKey && !e.altKey && k === 'f') {
      e.preventDefault();
      openFind();
    }
    if (appKey(e, 'm')) {
      e.preventDefault();
      addComment();
    }
    if (appKey(e, 'u')) {
      e.preventDefault();
      const x = sceneToUnassign();
      x ? unassignScene(x.id) : toast('Select a scene that is in a chapter first');
    }
  },
  true
);
(async () => {
  render();
  try {
    if (!(await store.init())) return showStart();
    Object.assign(records, await store.load());
    rememberSavedStates();
    versionsAvailable = true;
    canDownload = {
      save: ({ filename, data }) =>
        store.saveFile(filename, data).then(ok => {
          if (!ok) throw new Error('cancelled');
          return {
            status: 'saved'
          };
        })
    };
    ready = true;
    status = 'Saved';
    upgradeRecords();
    document.title = store.title() + ' \u00b7 Skaldry';
    render();
  } catch (e) {
    console.error(e);
    showStart(
      'Skaldry could not open the last project (' +
        ((e && e.message) || e) +
        '). Open it again or choose another.'
    );
  }
})();

// Double-click a name in a sidebar tree or the outline to rename it.
document.addEventListener('dblclick', e => {
  // Sidebars, the Outline (tree and table) and the plot grid's labels all rename on double-click.
  const hit =
      e.target.closest &&
      e.target.closest(
        'main nav [data-id], .outline-row[data-id], .outline-table-row[data-id] .outline-link, .grid-plot[data-id], .grid-scene[data-id]'
      ),
    el = hit && (hit.matches('[data-id]') ? hit : hit.closest('[data-id]'));
  if (el && !e.target.closest('.tree-toggle,.caret,input')) {
    e.preventDefault();
    startRename(el);
  }
});

// Every text menu Skaldry draws opens with Cut, Copy, Paste and Select all, in the order Windows,
// macOS and Ubuntu use. Cut and Copy are grayed out when nothing is selected.
function editMenuItems(ed) {
  const sl = getSelection(),
    none = !sl || !sl.rangeCount || sl.isCollapsed || !ed.contains(sl.anchorNode);
  return [
    ['Cut', cutFromMenu, 'Ctrl+X', none],
    ['Copy', copyFromMenu, 'Ctrl+C', none],
    ['Paste', () => pasteFromMenu(ed), 'Ctrl+V'],
    ['Select all', () => selectAllIn(ed), 'Ctrl+A']
  ];
}
// A web page can't paste on its own, so the app reads the clipboard's text (clipboard plugin) and puts
// it in where the cursor is. Text last copied in this window keeps its formatting, as with Ctrl+V.
// With wordsOnly the text goes in plain. A title or another plain box takes it at its cursor.
async function pasteFromMenu(ed, wordsOnly) {
  const sl = getSelection(),
    range = sl && sl.rangeCount && ed.contains(sl.anchorNode) ? sl.getRangeAt(0).cloneRange() : null;
  let txt = null;
  try {
    const t = window.__TAURI__;
    txt = t && t.core ? await t.core.invoke('plugin:clipboard-manager|read_text') : await navigator.clipboard.readText();
  } catch (err) {
    txt = null;
  }
  if (typeof txt !== 'string') return toast("Skaldry couldn't read text from the clipboard. Try Ctrl+V.");
  if (!txt || !ed.isConnected) return;
  ed.focus();
  if (range) {
    sl.removeAllRanges();
    sl.addRange(range);
  }
  pasteInto(ed, txt, wordsOnly ? null : copiedAs(txt));
}
// Web views on Windows and Linux paste plain words with Ctrl+Shift+V by themselves. A Mac's has no such key.
document.addEventListener('keydown', e => {
  if (!isMac() || !appKey(e, 'v') || !typing()) return;
  e.preventDefault();
  pasteFromMenu(document.activeElement, true);
});
function selectAllIn(ed) {
  const r = document.createRange(),
    sl = getSelection();
  ed.focus();
  r.selectNodeContents(ed);
  sl.removeAllRanges();
  sl.addRange(r);
}

// Right-click selected text in a scene to comment on it or flag it.
document.addEventListener(
  'contextmenu',
  e => {
    const ed = e.target.closest && e.target.closest('.prose[data-sid]'),
      sl = getSelection();
    if (!ed || !sl || sl.isCollapsed || !ed.contains(sl.anchorNode) || view !== 'Write') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const sid = ed.dataset.sid;
    textMenu(e, [
      ...editMenuItems(ed),
      '-',
      ['Add comment', () => addComment(sid), 'Ctrl+Shift+M'],
      ['Flag for revisit', flagSelection, 'Ctrl+Shift+R']
    ]);
  },
  true
);

// Window zoom: Ctrl+= or Ctrl++ zooms in, Ctrl+- zooms out, Ctrl+0 resets.
document.addEventListener(
  'keydown',
  e => {
    if (!modKey(e) || e.altKey) return;
    const d = {
      '=': 1,
      '+': 1,
      '-': -1,
      _: -1,
      0: 0
    }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    uiZoom(d);
  },
  true
);
applyUiZoom();

// Keys the web view would act on by itself. Reloading would drop undo history and anything open in a window.
// tauri.conf.json turns them off on Windows as well, so this is the second guard there.
document.addEventListener(
  'keydown',
  e => {
    const k = e.key.toLowerCase(),
      cmd = modKey(e) && !e.altKey,
      free = ready && !document.querySelector('.scrim');
    if (k === 'f5' || k === 'f7' || k === 'browserrefresh' || (cmd && (k === 'r' || k === 'j')))
      e.preventDefault();
    if (k === 'f3' || (cmd && k === 'g')) {
      e.preventDefault();
      if (free) findNext(e.shiftKey ? -1 : 1);
    }
    if (cmd && k === 'p' && !e.shiftKey) {
      e.preventDefault();
      if (free) openPageView();
    }
  },
  true
);

// Ctrl+1 to Ctrl+9 open the views in rail order.
document.addEventListener(
  'keydown',
  e => {
    if (!modKey(e) || e.altKey || e.shiftKey || !ready) return;
    const i = '123456789'.indexOf(e.key);
    if (i < 0) return;
    e.preventDefault();
    goView(RAIL_SHORTCUTS[i]);
  },
  true
);

// Ctrl+[ and Ctrl+] hide or show the left sidebar and right panel.
document.addEventListener(
  'keydown',
  e => {
    if (!modKey(e) || e.altKey || !ready) return;
    if (e.key === '[' || e.key === ']') {
      e.preventDefault();
      if (e.key === '[') toggleRail();
      else togglePane('r');
    }
  },
  true
);

// Ctrl+[ used to hide the left list; it now collapses the rail. Carry a collapsed choice over once.
if (prefs.rcol == null) {
  setPref('rcol', !!prefs.lhide);
  if (prefs.lhide) setPref('lhide', false);
}
// The right panel used to have its own on/off setting; carry it over once.
try {
  if (prefs.rhide == null && localStorage.getItem('skaldry-side') === '0') setPref('rhide', true);
} catch (e) {}

// With "Match system", follow the system when it switches between light and dark.
{
  const systemDark = matchMedia('(prefers-color-scheme: dark)'),
    follow = () => {
      if (!THEMES[themeId]) applyTheme();
    };
  if (systemDark.addEventListener) systemDark.addEventListener('change', follow);
  else if (systemDark.addListener) systemDark.addListener(follow);
}

// The floating toolbar follows the text selection in editors.
document.addEventListener('selectionchange', () => {
  clearTimeout(document.selectionTimer);
  document.selectionTimer = setTimeout(showSelectionBar, 120);
});
document.addEventListener('mousedown', e => {
  if (!e.target.closest('.selection-bar')) hideSelectionBar();
});

// Hovering a commented passage shows its comment.
document.addEventListener('mousemove', e => {
  if (commentPassages.length && e.target.closest && e.target.closest('.prose')) showCommentCard(e);
  else if (commentCard) showCommentCard({ clientX: -1, clientY: -1 });
});

// Ctrl+Shift+F inserts a footnote at the cursor.
document.addEventListener('keydown', e => {
  if (appKey(e, 'f')) {
    const editorEl =
      document.activeElement &&
      document.activeElement.closest &&
      document.activeElement.closest('.prose[data-sid]');
    if (editorEl && records[editorEl.dataset.sid] && records[editorEl.dataset.sid].type === 'scene') {
      e.preventDefault();
      insertFootnote(editorEl);
    }
  }
});
