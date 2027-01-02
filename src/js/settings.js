// Preferences, themes and the Settings window.
'use strict';

let prefs = {
  font: 'times',
  size: 12,
  width: 68,
  lh: 1.8,
  goal: 0,
  v2: 1
};
const SHOW_HIDE = [
  ['show', 'Show'],
  ['hide', 'Hide']
];
const ON_OFF = [
  ['on', 'On'],
  ['off', 'Off']
];
const OPENINGS = [
  ['flush', 'Flush left'],
  ['indent', 'Indented']
];
const SCENE_BREAKS = [
  ['both', 'Dividers and scene names'],
  ['lines', 'Dividers only'],
  ['names', 'Names only'],
  ['none', 'Neither']
];
const FONTS = {
  times: '"Times New Roman",Times,"Liberation Serif",serif',
  georgia: 'Georgia,"DejaVu Serif",serif',
  garamond: '"EB Garamond",Garamond,serif',
  serif: 'Literata,Georgia,serif',
  alegreya: 'Alegreya,Georgia,serif',
  sans: 'Arial,Helvetica,"Liberation Sans",sans-serif',
  mono: '"Courier Prime","Courier New",monospace'
};
function applyPrefs() {
  const r = document.documentElement.style;
  r.setProperty('--pf', FONTS[prefs.font] || FONTS.serif);
  r.setProperty('--ps', prefs.size + 'pt');
  r.setProperty('--pw', prefs.width + 'ch');
  r.setProperty('--pl', prefs.lh);
  // How scenes are marked on a chapter page: a divider and the scene's name (the default), either one, or neither.
  document.documentElement.dataset.sceneBreaks = SCENE_BREAKS.some(o => o[0] === prefs.sb)
    ? prefs.sb
    : 'both';
}
// Word counts on the writing screens, and the daily goal in the status bar, can each be hidden (#65).
// Hiding counts hides the goal too. Writing statistics, word targets, Page view and Export always count.
const countsOn = () => prefs.wc !== false;
const goalOn = () => countsOn() && prefs.dg !== false;
function showWordCounts(v) {
  setPref('wc', !!v);
  render();
}
function showDailyGoal(v) {
  setPref('dg', !!v);
  render();
}
function setPref(k, v) {
  prefs[k] = v;
  applyPrefs();
  drawDropCap();
  drawOpeningLine();
  drawIndents();
  try {
    // Another window may have changed a different setting since this one opened.
    localStorage.setItem('skaldry-prefs', JSON.stringify({ ...prefs, ...savedPrefs(), [k]: v }));
  } catch (e) {}
}
function savedPrefs() {
  const saved = JSON.parse(localStorage.getItem('skaldry-prefs'));
  // Without v2 they are from before the current fonts, and main.js has already brought them up to date.
  return saved && saved.v2 ? saved : {};
}
// Each window has its own size and layout: what is open at the sides, how wide it is, and the zoom (the
// window's, and the Timeline's in tlz).
const WINDOW_PREFS = new Set(['rcol', 'lhide', 'rhide', 'rnarrow', 'lw', 'rw', 'ui', 'tlz', 'panelOpen']);
// A setting or theme changed in one window changes in all of them.
addEventListener('storage', e => {
  if (e.key === 'skaldry-prefs' && e.newValue) {
    for (const [k, v] of Object.entries(savedPrefs())) if (!WINDOW_PREFS.has(k)) prefs[k] = v;
    applyPrefs();
    showChangesSoon();
  }
  if (e.key === 'skaldry-themes' || e.key === 'skaldry-skin') {
    loadCustomThemes();
    themeId = localStorage.getItem('skaldry-skin') || 'auto';
    settleThemeId();
    applyTheme();
    showChangesSoon();
  }
});
const THEME_KEYS = ['bar', 'side', 'pg', 'ctl', 'ink', 'mut', 'ln', 'hov', 'sel', 'acc', 'accbg', 'trk'];
// The two built-in themes, Vellum (Light) and Nightwatch (Dark). Their colors live in app.css, set by
// data-theme; the values here (in THEME_KEYS order) let Settings draw previews and let a copy start from them.
// "Match system" (themeId 'auto') follows the computer's light or dark setting. There are no preset themes:
// any other look is made with the color picker and saved as one of your own (features/custom-themes.js).
const THEMES = {
  light: {
    n: 'Light',
    v: 'e0d9cd ede7dd e6dfd2 fcfaf5 2a2420 6e6156 d6cdbf e4ddd1 dcd3c4 7a4a30 edd9c8 e4ddd1',
    d: 0,
    builtin: 1
  },
  dark: {
    n: 'Dark',
    v: '141210 1a1815 151311 201d19 ddd4c5 9a8f80 2e2a25 25221e 2f2a24 c99475 3e2b20 2a2622',
    d: 1,
    builtin: 1
  }
};
const systemIsDark = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
// A saved choice that no longer exists (a preset theme from before December 2026, or a deleted theme of
// your own) falls back to Match system.
function settleThemeId() {
  if (themeId !== 'auto' && !THEMES[themeId]) {
    themeId = 'auto';
    try {
      localStorage.setItem('skaldry-skin', 'auto');
    } catch (e) {}
  }
}
function applyTheme() {
  const r = document.documentElement,
    t = THEMES[themeId];
  THEME_KEYS.concat('sh', 'onacc').forEach(k => r.style.removeProperty('--' + k));
  r.style.removeProperty('color-scheme');
  if (!t || t.builtin) {
    // Light, Dark and Match system take their colors from app.css.
    r.dataset.theme = t ? (t.d ? 'dark' : 'light') : systemIsDark() ? 'dark' : 'light';
    return;
  }
  t.v.split(' ').forEach((c, i) => r.style.setProperty('--' + THEME_KEYS[i], '#' + c));
  if (t.oa) r.style.setProperty('--onacc', '#' + t.oa);
  r.style.setProperty(
    '--sh',
    t.d ? '0 1px 2px #0006,0 3px 10px #0004' : '0 1px 2px #0000000f,0 3px 10px #0000000a'
  );
  r.style.colorScheme = t.d ? 'dark' : 'light';
  r.dataset.theme = t.d ? 'dark' : 'light';
}
function chooseTheme(k, after) {
  themeId = k;
  try {
    localStorage.setItem('skaldry-skin', k);
  } catch (e) {}
  applyTheme();
  after();
}
// A small picture of a theme: the bar beside a sheet with three lines of text.
function themePreview(v) {
  const c = v.split(' ').map(x => '#' + x),
    lines = h('span', { className: 'tp-sheet' }, h('i'), h('i'), h('i'));
  lines.style.background = c[3];
  lines.querySelectorAll('i').forEach(i => (i.style.background = c[4]));
  const bar = h('span', { className: 'tp-bar' });
  bar.style.background = c[0];
  return h('span', { className: 'tp', 'aria-hidden': 'true' }, bar, lines);
}
// Match system, Light and Dark, each a small preview with a radio button under it.
function themeCard(k, after) {
  const on = themeId === k || (k === 'auto' && !THEMES[themeId]),
    pic =
      k === 'auto'
        ? h(
            'span',
            { className: 'tp tp-split', 'aria-hidden': 'true' },
            themePreview(THEMES.light.v),
            themePreview(THEMES.dark.v)
          )
        : themePreview(THEMES[k].v);
  return h(
    'label',
    { className: 'theme-card' + (on ? ' on' : '') },
    pic,
    h(
      'span',
      { className: 'theme-card-name' },
      h('input', {
        type: 'radio',
        name: 'theme',
        checked: on,
        onchange: () => chooseTheme(k, after)
      }),
      k === 'auto' ? 'Match system' : THEMES[k].n
    )
  );
}
// One row of a Settings tab: the label and a short note on the left, the controls on the right.
function settingsRow(label, note, ...controls) {
  return h(
    'div',
    { className: 'set-row' },
    h('div', { className: 'set-label' }, label, note ? h('p', {}, note) : null),
    h('div', { className: 'set-ctl' }, controls)
  );
}
function appearanceTab(paint) {
  if (uiState.tedit)
    return [
      themeEditor(uiState.tedit === 'new' ? null : uiState.tedit, () => {
        uiState.tedit = null;
        paint();
      })
    ];
  const mine = Object.entries(THEMES).filter(([, t]) => t.custom),
    own = !!(THEMES[themeId] && THEMES[themeId].custom),
    edit = k => {
      uiState.tedit = k;
      paint();
    };
  return [
    settingsRow(
      'Theme',
      'Match system follows your computer, switching between Light and Dark.',
      h(
        'div',
        { className: 'theme-grid' },
        ['auto', 'light', 'dark'].map(k => themeCard(k, paint))
      )
    ),
    settingsRow(
      'Your own colors',
      'Pick a background, and Skaldry chooses readable text and the other colors.',
      h(
        'label',
        { className: 'ck' },
        h('input', {
          type: 'checkbox',
          className: 'own-colors',
          checked: own,
          onchange: e => {
            if (!e.target.checked) return chooseTheme('auto', paint);
            if (mine.length) return chooseTheme(mine[mine.length - 1][0], paint);
            edit('new');
          }
        }),
        'Use my own colors instead'
      ),
      h(
        'div',
        { className: 'own-themes' },
        mine.map(([k, t]) =>
          h(
            'div',
            { className: 'theme-card-wrap' },
            h(
              'label',
              { className: 'own-theme' + (themeId === k ? ' on' : '') },
              h('input', {
                type: 'radio',
                name: 'own-theme',
                checked: themeId === k,
                onchange: () => chooseTheme(k, paint)
              }),
              h(
                'span',
                { className: 'own-swatch', 'aria-hidden': 'true' },
                ...[2, 9].map(i => {
                  const sw = h('i');
                  sw.style.background = '#' + t.v.split(' ')[i];
                  return sw;
                })
              ),
              t.n
            ),
            h('button', { className: 'small-button edit-theme', onclick: () => edit(k) }, 'Edit')
          )
        ),
        h('button', { className: 'small-button new-theme', onclick: () => edit('new') }, 'New colors\u2026')
      )
    ),
    settingsRow(
      'Zoom',
      null,
      selectField(
        null,
        String(prefs.ui || 1),
        ZOOMS.map(z => [String(z), Math.round(z * 100) + '%']),
        v => {
          setPref('ui', +v);
          applyUiZoom();
        }
      )
    )
  ];
}
function openSettings(tab) {
  uiState.tedit = null;
  if (tab) uiState.st = tab;
  if (!uiState.st) uiState.st = 'Appearance';
  const body = h('div', {
      className: 'setb'
    }),
    tabs = h('div', {
      className: 'seg dialog-tabs',
      role: 'tablist'
    });
  const T = {
    Appearance: () => appearanceTab(paint),
    Writing: () => [
      selectField('Writing font', prefs.font, FONT_OPTS, v => setPref('font', v)),
      selectField('Text size', String(prefs.size), SIZE_OPTS, v => setPref('size', +v)),
      selectField(
        'Page width',
        String(prefs.width),
        [
          ['52', 'Narrow'],
          ['68', 'Medium'],
          ['82', 'Wide'],
          ['100', 'Extra wide']
        ],
        v => setPref('width', +v)
      ),
      selectField(
        'Line spacing',
        String(prefs.lh),
        [
          ['1.5', 'Tight'],
          ['1.8', 'Normal'],
          ['2.1', 'Airy']
        ],
        v => setPref('lh', +v)
      ),
      selectField(
        'First line indent',
        indentOn() ? 'on' : 'off',
        ON_OFF,
        v => (setPref('ind', v === 'on'), paint())
      ),
      h('small', {}, 'Sets in the first line of each paragraph in scenes, chapters and Free write.'),
      indentOn()
        ? [
            selectField('Opening paragraphs', openingsIndented() ? 'indent' : 'flush', OPENINGS, v =>
              setPref('indo', v === 'indent')
            ),
            h(
              'small',
              {},
              'The first paragraph of a scene, and the one after a heading or a break. Printed books set these flush left; manuscripts for agents often indent them. A line with a drop cap is never indented.'
            )
          ]
        : null,
      selectField('Drop caps', dropCapsOn() ? 'show' : 'hide', SHOW_HIDE, v => setPref('cap', v === 'show')),
      h('small', {}, 'The large first letter at the top of a scene.'),
      selectField('Scenes on chapter pages', prefs.sb || 'both', SCENE_BREAKS, v => setPref('sb', v)),
      h('small', {}, 'What sits between scenes when you open a chapter as one page. If you chose an ornament for the book, it is the divider.'),
      selectField(
        'Word counts',
        countsOn() ? 'show' : 'hide',
        SHOW_HIDE,
        v => (showWordCounts(v === 'show'), paint())
      ),
      countsOn()
        ? selectField(
            'Daily goal',
            goalOn() ? 'show' : 'hide',
            SHOW_HIDE,
            v => (showDailyGoal(v === 'show'), paint())
          )
        : null,
      h(
        'small',
        {},
        countsOn()
          ? 'Counts in the sidebar, on chapter pages, the Board and the status bar. The daily goal is the Today count in the status bar.'
          : 'With word counts hidden, the daily goal is hidden too. Writing statistics, word targets and Export still count.'
      ),
      h('small', {}, 'Preview'),
      h(
        'p',
        {
          className: 'prose dprev'
        },
        'She paused at the threshold and listened for the house to settle.'
      ),
      h('small', {}, 'These change how writing looks on this device. Export and Page view are not affected.'),
      ...spellingSettings(paint),
      ...ornamentSettings(paint)
    ],
    // Story structure (acts, series) and how knowledge and mentions are worked out.
    Story: () => [
      ...projectTab(paint),
      h('h3', { className: 'sec' }, 'Knowledge and mentions'),
      selectField(
        'Knowledge follows',
        prefs.kStory ? 'story' : 'ms',
        [
          ['ms', 'Manuscript order'],
          ['story', 'Story time (from the Timeline)']
        ],
        v => setPref('kStory', v === 'story')
      ),
      h('small', {}, 'With Story time, a flashback shows what characters knew at that point in the story.'),
      selectField(
        'Name matching',
        prefs.mci ? 'any' : 'exact',
        [
          ['exact', 'Match capitalization'],
          ['any', 'Ignore capitalization']
        ],
        v => setPref('mci', v === 'any')
      ),
      h(
        'small',
        {},
        'How names of characters and locations are found in scenes and entries. An @ is never needed.'
      )
    ],
    // Custom fields, categories and keywords: how records are organized.
    Organize: () => [
      h('h3', { className: 'sec' }, 'Custom fields'),
      ...fieldsTab(paint),
      h('h3', { className: 'sec' }, 'Categories'),
      ...categoriesTab(paint),
      h('h3', { className: 'sec' }, 'Keywords'),
      ...keywordsTab(paint)
    ]
  };
  function paint() {
    if (!T[uiState.st]) uiState.st = 'Appearance';
    tabs.replaceChildren(
      ...Object.keys(T).map(k =>
        makeButton(
          k,
          () => {
            uiState.st = k;
            paint();
          },
          k === uiState.st ? 'on' : ''
        )
      )
    );
    body.replaceChildren(...settingsGroups(T[uiState.st]().flat().filter(Boolean)));
  }
  openDialog('Settings', [tabs, body, doneBtn()], true);
  paint();
}
// Splits a tab's controls into groups at each section heading, so each topic reads as its own block.
function settingsGroups(nodes) {
  const groups = [];
  for (const n of nodes) {
    if (!groups.length || (n.tagName === 'H3' && n.classList.contains('sec')))
      groups.push(h('section', { className: 'settings-group' }));
    groups[groups.length - 1].append(n);
  }
  return groups;
}
function openGoal() {
  openDialog('Daily word goal', [
    h(
      'label',
      {},
      'Words to write each day',
      h('input', {
        type: 'number',
        min: 0,
        step: 50,
        value: prefs.goal || '',
        placeholder: 'No goal',
        oninput: e => setPref('goal', +e.target.value || 0)
      })
    ),
    h(
      'small',
      {},
      'Progress counts the words this project grew by today and shows in the status bar. The goal itself is kept on this computer.'
    ),
    doneBtn()
  ]);
  const i = document.querySelector('.dialog input');
  if (i) i.focus();
}
const ZOOMS = [0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];

// Zooms the whole window: through the desktop webview when available, otherwise with CSS.
function applyUiZoom() {
  const z = prefs.ui || 1,
    wv = window.__TAURI__ && window.__TAURI__.webview;
  if (wv && wv.getCurrentWebview) {
    document.documentElement.style.zoom = '';
    wv.getCurrentWebview()
      .setZoom(z)
      .catch(() => (document.documentElement.style.zoom = z));
  } else document.documentElement.style.zoom = z === 1 ? '' : z;
}
function uiZoom(d) {
  const i = ZOOMS.indexOf(prefs.ui || 1);
  setPref('ui', d === 0 ? 1 : ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (i < 0 ? 4 : i) + d))]);
  applyUiZoom();
  toast('Zoom ' + Math.round((prefs.ui || 1) * 100) + '%');
}

// The Timeline's calendar settings, opened from the Calendar menu on the Timeline toolbar.
function openCalendarDialog() {
  const paint = () => {
    closeDialog();
    openCalendarDialog();
    render();
  };
  const content = (() => {
    const c = timelineConfig();
    return [
      selectField(
        'Time format',
        c.mode,
        [
          ['count', 'Plain counting'],
          ['real', 'Real calendar dates'],
          ['custom', 'Invented calendar']
        ],
        v => {
          setTimelineConfig('mode', v);
          paint();
        }
      ),
      c.mode === 'count'
        ? h(
            'label',
            {},
            'Unit name',
            h('input', {
              value: c.unit,
              oninput: e => setTimelineConfig('unit', e.target.value)
            })
          )
        : null,
      c.mode === 'custom'
        ? [
            h(
              'label',
              {},
              'Months, one per line as Name: days',
              h('textarea', {
                rows: 5,
                value: c.months,
                placeholder: 'Frost: 30\nBloom: 28',
                oninput: e => setTimelineConfig('months', e.target.value)
              })
            ),
            h(
              'label',
              {},
              'Era label (optional)',
              h('input', {
                value: c.era,
                oninput: e => setTimelineConfig('era', e.target.value)
              })
            )
          ]
        : null,
      h('small', {}, 'Switching formats keeps each event\u2019s day number and changes how it reads.')
    ];
  })();
  openDialog(
    'Calendar',
    [
      content,
      h(
        'div',
        { className: 'dact' },
        makeButton('Done', () => (closeDialog(), render()), 'on')
      )
    ],
    true
  );
}
