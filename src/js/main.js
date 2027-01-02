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
// Where the cursor was before Ctrl+K.
let searchCursor = null;
// The Search screen has a box of its own, which stands in for the one in the header.
function goToSearchBox() {
  const box = (view === 'Search' && document.querySelector('.screen-search')) || searchInput;
  if (box === searchInput && document.activeElement !== searchInput) searchCursor = cursorNow();
  box.focus();
  box.select();
}
document.addEventListener('keydown', e => {
  if (modKey(e) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    goToSearchBox();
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
document.addEventListener('pointerdown', e => inBoxMenu(e.target) || closePops(e.target), true);
document.addEventListener('toggle', e => e.target.matches('details.pop[open]') && keepMenuInside(e.target), true);
addEventListener('blur', () => closePops(null));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape')
    document.querySelectorAll('details.pop[open]').forEach(d => {
      d.open = false;
    });
});
document.addEventListener('keydown', e => {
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
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('.wl');
  // On the idea board a click also selects and moves notes, so it opens links itself (pressOnIdeas).
  if (!c || (c.closest('.idea') && !c.closest('[contenteditable="true"]'))) return;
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
      // A held key repeats, and Linux doesn't mark the repeats. Alt held through a click is not a new press.
      if (e.repeat || altHeld) return;
      altHeld = true;
      altArm = !isMac() && !e.ctrlKey && !e.shiftKey && !e.metaKey;
      if (altArm) showMenuLetters(true);
      return;
    }
    altArm = false;
    if (e.key === 'F10' && !e.shiftKey) {
      e.preventDefault();
      openMenu ? hideMenu() : showMenu('File', true);
      return;
    }
    // Alt and a menu's letter. On a Mac, Option and a letter types a character.
    if (e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey && !isMac() && !windowOpen()) {
      const name = menuFor(e.key);
      if (name) {
        e.preventDefault();
        openMenu === name ? hideMenu() : showMenu(name, true);
        return;
      }
    }
    if (modKey(e) && e.key === ',') {
      e.preventDefault();
      openSettings();
      return;
    }
    if (onMenuBar()) return menuBarKey(e);
    if (!openMenu || submenuKey(e)) return;
    const names = Object.keys(menus()),
      i = names.indexOf(openMenu),
      its = menuCommands(),
      k = its.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      focusItem(k < 0 ? (e.key === 'ArrowDown' ? 0 : -1) : k + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      showMenu(names[(i + (e.key === 'ArrowRight' ? 1 : -1) + names.length) % names.length], true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      hideMenu();
    }
  },
  true
);
document.addEventListener('keyup', e => {
  if (e.key !== 'Alt') return;
  altHeld = false;
  if (altArm) {
    altArm = false;
    e.preventDefault();
    openMenu || onMenuBar() ? hideMenu() : goToMenuBar();
  } else if (!openMenu) showMenuLetters(false);
});
// Alt goes to the menus only when it is pressed and let go alone. Alt with a click, the wheel or another
// window (Alt+Tab) is something else.
const altUsed = () => {
  altArm = false;
  if (!openMenu && !onMenuBar()) showMenuLetters(false);
};
document.addEventListener(
  'pointerdown',
  e => {
    altUsed();
    if (onMenuBar() && !e.target.closest('.menubar')) hideMenu();
  },
  true
);
document.addEventListener('wheel', altUsed, { capture: true, passive: true });
addEventListener('blur', () => {
  altHeld = false;
  altUsed();
  if (onMenuBar()) hideMenu();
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
  } else if (e.key === 'Escape') {
    searchInput.blur();
    putCursor(searchCursor);
    searchCursor = null;
  }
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
store.onChange = takeChange;
store.onOverwrite = keepOverwritten;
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
    // Shift changes what a number key types, and differently on each keyboard, so the lists go by the key itself.
    const format = e.shiftKey && (k === 'x' ? 'strikeThrough' : LIST_KEYS[e.code]);
    if (format && isEditing()) {
      e.preventDefault();
      applyFormat(format);
    }
  },
  true
);
document.addEventListener('contextmenu', e => {
  const link = linkMenu(e.target),
    x = recordFrom(e.target),
    c = categoryFrom(e.target),
    f = folderFrom(e.target);
  if (e.defaultPrevented || (!link && !x && !c && !f)) return;
  e.preventDefault();
  // The menu key on a keyboard may give no position, so the menu opens at the row instead.
  const at = e.target.getBoundingClientRect(),
    byKey = !e.clientX && !e.clientY,
    [mx, my] = byKey ? [at.left + 24, at.bottom] : [e.clientX, e.clientY];
  const items = link || (c
    ? categoryMenu(c)
    : f
      ? folderMenu(f)
      : [
          ['Open', () => goToRecord(x)],
          ['Open in new window', () => openInNewWindow(x)],
          ...(MENTION_KINDS.includes(x.type) ? [['Open in Mind Map', () => openOnMap(x)]] : []),
          ...boardMenuItem(x, mx, my),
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
        ]);
  openContextMenu(items, mx, my);
});
// Draws a menu at a point in the window. Items are [label, action, shortcut, destructive], or '-' for a line.
function openContextMenu(items, x, y) {
  closeContextMenu();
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
  contextMenu.style.left = Math.max(4, Math.min(x, innerWidth - w - 8)) + 'px';
  contextMenu.style.top = Math.max(4, Math.min(y, innerHeight - hh - 8)) + 'px';
  const f = contextMenu.querySelector('button');
  if (f) f.focus();
}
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
    if (contextMenu && contextMenu.box) return boxMenuKey(e);
    if (contextMenu) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeContextMenu();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const bs = [...contextMenu.querySelectorAll('button:not(:disabled)')],
          i = bs.indexOf(document.activeElement);
        bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus();
      }
      return;
    }
    const del = e.key === 'Delete' || (e.key === 'Backspace' && e.metaKey);
    if (!del || typing() || document.querySelector('.scrim') || openMenu) return;
    // On a heading in the list, Delete must never reach the entry that happens to be open.
    const at = document.activeElement,
      c = categoryFrom(at),
      f = folderFrom(at);
    if (c || f) {
      e.preventDefault();
      return c ? confirmCategoryDelete(c.type, c.cat) : confirmFolderDelete(f.type, f.cat, f.folder);
    }
    if (at && at.closest('nav .group-row')) return;
    const x = recordFrom(at) || currentRecord();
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
      if (w._close && !w.contains(e.target) && !inBoxMenu(e.target)) w._close();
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
      commentHere();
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

document.addEventListener('mouseover', e => {
  const name = e.target.closest && e.target.closest('main nav .item-name, .board-entry .item-name, .outline-row .outline-name, .outline-row .outline-summary, .outline-row .outline-purpose, .outline-gist > div');
  if (name) fullNameTip(name);
});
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
    // A number box doesn't say what is selected in it.
    none = ed.select
      ? !ed.value || (ed.selectionStart !== null && ed.selectionStart === ed.selectionEnd)
      : !sl || !sl.rangeCount || sl.isCollapsed || !ed.contains(sl.anchorNode);
  return [
    ['Cut', cutFromMenu, 'Ctrl+X', none],
    ['Copy', copyFromMenu, 'Ctrl+C', none],
    ['Paste', () => pasteFromMenu(ed), 'Ctrl+V'],
    ['Select all', () => selectAllIn(ed), 'Ctrl+A']
  ];
}
// The same four for the Edit menu, for wherever the cursor was when the menu opened.
function editCommands() {
  const c = menuCursor,
    field = c && (c.key || c.from != null) ? fieldOf(c) : null,
    none = !field || (c.key ? !c.spots || sameSpot([c.spots[0]], [c.spots[1]]) : c.from === c.to);
  return [
    ['Cut', 'Ctrl+X', cutFromMenu, none && 'Select some text first'],
    ['Copy', 'Ctrl+C', copyFromMenu, none && 'Select some text first'],
    ['Paste', 'Ctrl+V', () => pasteFromMenu(field), !field],
    ['Select all', 'Ctrl+A', () => selectAllIn(field), !field]
  ];
}
// Everything you can type in.
const TEXT_BOXES =
  '[contenteditable="true"],textarea,input:not([type=checkbox],[type=radio],[type=range],[type=color])';
// The ones that hold a title, a name or a few words on one line.
const SHORT_BOXES =
  'textarea[data-one-line],input:not([type=checkbox],[type=radio],[type=range],[type=color])';
// Outside text, Ctrl+A would select the whole window, menus and buttons included.
document.addEventListener('keydown', e => {
  if (!modKey(e) || e.altKey || e.shiftKey || e.key.toLowerCase() !== 'a') return;
  const el = document.activeElement;
  if (!el.closest(TEXT_BOXES))
    e.preventDefault();
});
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
  if (ed.select) {
    ed.focus();
    return ed.select();
  }
  const r = document.createRange(),
    sl = getSelection();
  ed.focus();
  r.selectNodeContents(ed);
  sl.removeAllRanges();
  sl.addRange(r);
}

// Right-click selected text to make it a heading or body text. In a scene or a
// research document, also to comment on it, and in a scene to flag it.
document.addEventListener(
  'contextmenu',
  e => {
    const ed = e.target.closest && e.target.closest('.prose[contenteditable="true"]'),
      sl = getSelection();
    if (!ed || !sl || sl.isCollapsed || !ed.contains(sl.anchorNode) || nothingSelected) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const sid = ed.dataset.sid;
    textMenu(e, [
      ...editMenuItems(ed),
      '-',
      ...lineStyleItems(),
      ...(view === 'Write' && sid
        ? [
            '-',
            ['Add comment', () => addComment(sid), 'Ctrl+Shift+M'],
            ['Flag for revisit', flagSelection, 'Ctrl+Shift+R'],
            ['Send to idea board', sendToIdeas, 'Ctrl+Shift+P'],
            ['Read aloud', readSelection, 'Ctrl+Shift+L']
          ]
        : takesComments(commentPage()) && sid === commentPage().id
          ? ['-', ['Add comment', () => addComment(sid), 'Ctrl+Shift+M']]
          : [])
    ]);
  },
  true
);
// A right-click on a Mac selects the word under it. That word gets the system menu, with its spelling
// suggestions, and only text selected beforehand gets ours.
// The system menu can also leave the misspelled word selected when it closes, so the next right-click on that
// word gets it again.
let nothingSelected = false,
  wordFromMenu = false;
document.addEventListener(
  'pointerdown',
  e => {
    const sl = getSelection();
    if (e.button !== 2) wordFromMenu = false;
    nothingSelected = sl.isCollapsed || (wordFromMenu && !/\s/.test(sl.toString().trim()));
  },
  true
);
document.addEventListener('keydown', () => (nothingSelected = wordFromMenu = false), true);

// Titles, names and other short boxes. Many of them save and close once the cursor leaves, so it stays in
// the box for as long as the menu is up.
function openBoxMenu(e, box) {
  // Dates and times are picked, not written.
  if (/^(date|time)$/.test(box.type)) return;
  if (document.activeElement !== box) box.focus();
  // The menu key on a keyboard may give no position.
  const at = box.getBoundingClientRect(),
    byKey = !e.clientX && !e.clientY;
  textMenu(byKey ? { clientX: at.left + 24, clientY: at.bottom } : e, editMenuItems(box));
  contextMenu.box = box;
}
const inBoxMenu = el => !!contextMenu && !!contextMenu.box && contextMenu.contains(el);
// The arrow keys mark a choice and Enter takes it. Any other key closes the menu and goes to the box.
function boxMenuKey(e) {
  if (/^(Shift|Control|Alt|Meta)$/.test(e.key)) return;
  const choices = [...contextMenu.querySelectorAll('button:not(:disabled)')],
    i = choices.findIndex(b => b.classList.contains('marked')),
    step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (step || e.key === 'Enter' || e.key === 'Escape') {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  if (!step) {
    if (e.key === 'Enter' && i >= 0) choices[i].click();
    return closeContextMenu();
  }
  if (i >= 0) choices[i].classList.remove('marked');
  choices[i < 0 && step < 0 ? choices.length - 1 : (i + step + choices.length) % choices.length].classList.add('marked');
}

// Whatever nothing above has answered would get the web view's own menu, with Refresh, Print and Save as. Longer
// writing that Skaldry checks for spelling gets Skaldry's. Where the web view does the checking, its menu stays, for
// the suggestions in it. Leave that menu whole: on Windows, trimming it can cost them (WebView2Feedback #3142).
// Selected text elsewhere can be copied.
addEventListener('contextmenu', e => {
  if (e.defaultPrevented) return;
  const el = e.target.closest ? e.target : document.body;
  const box = el.closest(SHORT_BOXES);
  const text = ownSpelling() && el.closest(SPELLED_TEXT);
  if (!box && !text && el.closest(TEXT_BOXES)) return void (wordFromMenu = true);
  e.preventDefault();
  if (text) return textMenu(e, editMenuItems(text));
  if (box) return openBoxMenu(e, box);
  const sl = getSelection();
  if (sl.rangeCount && !sl.isCollapsed && sl.getRangeAt(0).intersectsNode(el))
    textMenu(e, [['Copy', () => document.execCommand('copy'), 'Ctrl+C']]);
});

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
// A pinch, or Ctrl with the wheel, belongs to the mind map, idea boards and the Timeline. Anywhere else it would enlarge the whole window past its
// edges, now that Windows passes it on (see lib.rs).
addEventListener('wheel', e => e.ctrlKey && e.preventDefault(), { passive: false });

// npm run dev serves the page from a local address, where F5 reloads it to show changes to the code.
// An installed Skaldry always runs from tauri.localhost or tauri://localhost, and there F5 does nothing.
const inDevelopment = () => /^https?:$/.test(location.protocol) && location.hostname !== 'tauri.localhost';
async function reloadWindow() {
  if (ready && !(await finishSaving().catch(() => false)))
    return toast('Not reloaded: your latest changes are not saved yet.');
  await leaveProject();
  location.reload();
}

// Keys the web view would act on by itself. Reloading would drop undo history and anything open in a window.
// tauri.conf.json turns them off on Windows as well, so this is the second guard there.
document.addEventListener(
  'keydown',
  e => {
    const k = e.key.toLowerCase(),
      cmd = modKey(e) && !e.altKey;
    if (k === 'f5' || k === 'f7' || k === 'browserrefresh' || (cmd && (k === 'r' || k === 'j')))
      e.preventDefault();
    if (k === 'f5' && !e.repeat && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey && inDevelopment())
      reloadWindow();
    // Word checks a document with F7 too.
    if (k === 'f7' && ready && !e.repeat && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) openPolish();
    if (k === 'f1') {
      e.preventDefault();
      if (ready && !e.repeat && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey) openHelp();
    }
    if (k === 'f3' || (cmd && k === 'g')) {
      e.preventDefault();
      if (ready) findNext(e.shiftKey ? -1 : 1);
    }
    if (cmd && k === 'p' && !e.shiftKey) {
      e.preventDefault();
      if (ready) openPageView();
    }
  },
  true
);

// Ctrl+1 to Ctrl+9 open the views in RAIL_SHORTCUTS, whether or not the rail shows them.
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
// Alt+1 to Alt+8 open the rest, by the key itself, since Option changes what a number types on a Mac.
document.addEventListener(
  'keydown',
  e => {
    const held = isMac() ? modKey(e) && e.altKey : e.altKey && !e.ctrlKey && !e.metaKey,
      screen = ALT_SHORTCUTS[(/^Digit([1-9])$/.exec(e.code) || [])[1] - 1];
    if (!held || e.shiftKey || !screen || !ready || windowOpen()) return;
    e.preventDefault();
    if (openMenu) hideMenu();
    if (!e.repeat) goView(screen);
  },
  true
);
// Focus mode, the reference panel, version history, clear formatting and the list of shortcuts.
document.addEventListener(
  'keydown',
  e => {
    if (!ready || e.repeat || windowOpen()) return;
    const plain = modKey(e) && !e.shiftKey && !e.altKey,
      run = (isMac() ? modKey(e) && e.shiftKey && !e.altKey && e.key === 'Enter' : e.key === 'F11')
        ? () => (menusHidden() ? document.body.classList.remove('focus') : enterFocus())
        : appKey(e, 'd')
          ? refToggle
          : appKey(e, 'y')
            ? () => historyTarget() && openHistoryFor(historyTarget())
            : plain && e.key === '/'
              ? showKeys
              : plain && e.key === '\\'
                ? clearFormatting
                : null;
    if (!run) return;
    e.preventDefault();
    e.stopPropagation();
    run();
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
