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
  document.documentElement.dataset.sceneBreaks = SCENE_BREAKS.some(o => o[0] === prefs.sb) ? prefs.sb : 'both';
}
// Word counts on the writing screens, and the daily goal in the status bar, can each be hidden (#65).
// Hiding counts hides the goal too. Writing statistics, word targets, Page view and Export always count.
const countsOn = () => prefs.wc !== false;
const goalOn = () => countsOn() && prefs.dg !== false;
function showWordCounts(v) {
  setPref('wc', !!v);
  // The Outline's Words column comes and goes, so a sort by column position would point at another.
  uiState.os = { k: -1, d: 1 };
  render();
}
function showDailyGoal(v) {
  setPref('dg', !!v);
  render();
}
function setPref(k, v) {
  prefs[k] = v;
  applyPrefs();
  try {
    localStorage.setItem('skaldry-prefs', JSON.stringify(prefs));
  } catch (e) {}
}
const THEME_KEYS = ['bar', 'side', 'pg', 'ctl', 'ink', 'mut', 'ln', 'hov', 'sel', 'acc', 'accbg', 'trk'];
// The built-in themes, each defined by its background (p), accent (s) and text color (ink).
// The other nine colors are worked out by derivePalette() in features/custom-themes.js, the same
// rules custom themes use, so a copy of a built-in theme matches it exactly.
const THEMES = {
  // Parchment and Raven take their colors from the app icon: parchment, espresso brown and the
  // rust of the raven's beak. They are what "Match system" uses.
  parchment: {
    n: 'Parchment',
    p: '#efe7da',
    s: '#7a4a30',
    ink: '#2e231d'
  },
  paper: {
    n: 'Paper',
    p: '#f7f4ee',
    s: '#4f6378',
    ink: '#2b2925'
  },
  stone: {
    n: 'Stone',
    p: '#f4f4f3',
    s: '#555555',
    ink: '#262626'
  },
  sage: {
    n: 'Sage',
    p: '#f2f4f0',
    s: '#5c6e58',
    ink: '#262b25'
  },
  mist: {
    n: 'Mist',
    p: '#f2f4f6',
    s: '#52677d',
    ink: '#242a31'
  },
  blush: {
    n: 'Blush',
    p: '#f6f2f1',
    s: '#7d5f66',
    ink: '#2d2726'
  },
  raven: {
    n: 'Raven',
    p: '#1e1814',
    s: '#c4977a',
    ink: '#eadfcf'
  },
  charcoal: {
    n: 'Charcoal',
    p: '#1b1c1d',
    s: '#9db4cc',
    ink: '#e6e6e3'
  },
  graphite: {
    n: 'Graphite',
    p: '#1c1c1c',
    s: '#bdbdbd',
    ink: '#e4e4e4'
  },
  ink: {
    n: 'Ink',
    p: '#161b22',
    s: '#9fb4cc',
    ink: '#dfe5ec'
  },
  forest: {
    n: 'Forest',
    p: '#171c18',
    s: '#a6bc9f',
    ink: '#e0e7df'
  },
  espresso: {
    n: 'Espresso',
    p: '#1d1a17',
    s: '#c9b393',
    ink: '#ebe4da'
  }
};
function applyTheme() {
  const r = document.documentElement,
    // "Match system" uses Parchment or Raven, whichever matches the system's light or dark setting.
    t = THEMES[themeId] || THEMES[matchMedia('(prefers-color-scheme: dark)').matches ? 'raven' : 'parchment'];
  THEME_KEYS.concat('sh', 'onacc').forEach(k => r.style.removeProperty('--' + k));
  r.style.removeProperty('color-scheme');
  if (!t) {
    delete r.dataset.theme;
    return;
  }
  t.v.split(' ').forEach((c, i) => r.style.setProperty('--' + THEME_KEYS[i], '#' + c));
  if (t.oa) r.style.setProperty('--onacc', '#' + t.oa);
  r.style.setProperty(
    '--sh',
    t.d ? '0 1px 2px #0006,0 2px 8px #0004' : '0 1px 2px #0000000f,0 2px 8px #0000000a'
  );
  r.style.colorScheme = t.d ? 'dark' : 'light';
  r.dataset.theme = t.d ? 'dark' : 'light';
}
function themesView(main) {
  const page = h('div', {
    className: 'page'
  });
  main.append(h('section', {}, page));
  const card = (k, t) => {
    const sw = h(
        'div',
        {
          className: 'swatch'
        },
        h('i', {
          className: 's1'
        }),
        h('i', {
          className: 's2'
        }),
        h('i', {
          className: 's3'
        }),
        h('i', {
          className: 's4'
        })
      ),
      c = (t || THEMES.parchment).v.split(' ').map(x => '#' + x),
      dk = THEMES.raven.v.split(' ').map(x => '#' + x);
    sw.style.background = t ? c[2] : 'linear-gradient(135deg,' + c[2] + ' 50%,' + dk[2] + ' 50%)';
    [
      [1, c[1]],
      [2, c[4]],
      [3, c[5]],
      [4, c[9]]
    ].forEach(([i, col]) => {
      sw.children[i - 1].style.background = col;
    });
    return h(
      'button',
      {
        className: 'theme-card' + (themeId === k ? ' on' : ''),
        'aria-pressed': String(themeId === k),
        onclick: () => {
          themeId = k;
          try {
            localStorage.setItem('skaldry-skin', k);
          } catch (e) {}
          applyTheme();
          render();
        }
      },
      sw,
      h('span', {}, t ? t.n : 'Match system')
    );
  };
  const grp = d =>
    h(
      'div',
      {
        className: 'theme-grid'
      },
      Object.entries(THEMES)
        .filter(([, t]) => !!t.d === d)
        .map(([k, t]) => card(k, t))
    );
  page.append(
    h('h3', {}, 'Theme'),
    h('p', {}, 'Saved on this device. Page view always shows white paper.'),
    h(
      'div',
      {
        className: 'theme-grid'
      },
      card('auto', null)
    ),
    h('h3', {}, 'Light'),
    grp(false),
    h('h3', {}, 'Dark'),
    grp(true)
  );
}
function themeCard(k, t, after) {
  const sw = h(
      'div',
      {
        className: 'swatch'
      },
      h('i', {
        className: 's1'
      }),
      h('i', {
        className: 's2'
      }),
      h('i', {
        className: 's3'
      }),
      h('i', {
        className: 's4'
      })
    ),
    c = (t || THEMES.parchment).v.split(' ').map(x => '#' + x),
    dk = THEMES.raven.v.split(' ').map(x => '#' + x);
  sw.style.background = t ? c[2] : 'linear-gradient(135deg,' + c[2] + ' 50%,' + dk[2] + ' 50%)';
  [
    [1, c[1]],
    [2, c[4]],
    [3, c[5]],
    [4, c[9]]
  ].forEach(([i, col]) => {
    sw.children[i - 1].style.background = col;
  });
  return h(
    'button',
    {
      className: 'theme-card' + (themeId === k ? ' on' : ''),
      'aria-pressed': String(themeId === k),
      onclick: () => {
        themeId = k;
        try {
          localStorage.setItem('skaldry-skin', k);
        } catch (e) {}
        applyTheme();
        after();
      }
    },
    sw,
    h('span', {}, t ? t.n : 'Match system')
  );
}
function openSettings(tab) {
  uiState.tedit = null;
  if (tab) uiState.st = tab;
  if (!uiState.st) uiState.st = 'Appearance';
  const body = h('div', {
      className: 'setb'
    }),
    tabs = h('div', {
      className: 'seg'
    });
  const T = {
    Appearance: () =>
      uiState.tedit
        ? [
            themeEditor(uiState.tedit === 'new' ? null : uiState.tedit, () => {
              uiState.tedit = null;
              paint();
            })
          ]
        : [
            h(
              'div',
              {
                className: 'theme-grid'
              },
              themeCard('auto', null, paint),
              Object.entries(THEMES)
                .filter(([, t]) => !t.custom)
                .map(([k, t]) => themeCard(k, t, paint))
            ),
            h(
              'h3',
              {
                className: 'sec'
              },
              'Your themes'
            ),
            h(
              'div',
              {
                className: 'theme-grid'
              },
              Object.entries(THEMES)
                .filter(([, t]) => t.custom)
                .map(([k, t]) =>
                  h(
                    'div',
                    {
                      className: 'theme-card-wrap'
                    },
                    themeCard(k, t, paint),
                    h(
                      'button',
                      {
                        className: 'linkish edit-theme',
                        onclick: () => {
                          uiState.tedit = k;
                          paint();
                        }
                      },
                      'Edit'
                    )
                  )
                ),
              h(
                'button',
                {
                  className: 'theme-card new-theme',
                  onclick: () => {
                    uiState.tedit = 'new';
                    paint();
                  }
                },
                h(
                  'span',
                  {
                    className: 'plus-sign',
                    'aria-hidden': 'true'
                  },
                  '+'
                ),
                h('span', {}, 'New theme')
              )
            )
          ],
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
      selectField('Scenes on chapter pages', prefs.sb || 'both', SCENE_BREAKS, v => setPref('sb', v)),
      h('small', {}, 'What sits between scenes when you open a chapter as one page.'),
      selectField('Word counts', countsOn() ? 'show' : 'hide', SHOW_HIDE, v => (showWordCounts(v === 'show'), paint())),
      countsOn()
        ? selectField('Daily goal', goalOn() ? 'show' : 'hide', SHOW_HIDE, v => (showDailyGoal(v === 'show'), paint()))
        : null,
      h(
        'small',
        {},
        countsOn()
          ? 'Counts in the sidebar, on chapter pages, the Board, the Outline and the status bar. The daily goal is the Today count in the status bar.'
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
      h('small', {}, 'These change how writing looks on this device. Export and Page view are not affected.')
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
      h('small', {}, 'How character pages count mentions of a name.')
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
