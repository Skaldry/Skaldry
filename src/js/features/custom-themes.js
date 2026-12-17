// Custom themes: pick a background and an accent color, and Skaldry derives the rest of the palette.
// Saved on this computer alongside the built-in themes.
'use strict';

// --- color math ---
const hexRgb = h => {
  const x = h.replace('#', '');
  return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16));
};
const rgbHex = c =>
  '#' +
  c
    .map(v =>
      Math.round(Math.max(0, Math.min(255, v)))
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
const mixHex = (a, b, t) => {
  const x = hexRgb(a),
    y = hexRgb(b);
  return rgbHex(x.map((v, i) => v + (y[i] - v) * t));
};
function luminance(hex) {
  const c = hexRgb(hex).map(v => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
function rgbHsl([r, g, b]) {
  r /= 255;
  g /= 255;
  b /= 255;
  const mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn,
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [hh * 60, s, l];
}
function hslHex(hh, s, l) {
  const k = n => (n + hh / 30) % 12,
    a = s * Math.min(l, 1 - l),
    f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}
const TEXT_BLACK = '#1f1d1b',
  TEXT_WHITE = '#f3f1ee';

// The accent a background suggests: the opposite hue, muted, light or dark enough to stand out.
function complementOf(bg) {
  const [hh, s] = rgbHsl(hexRgb(bg)),
    dark = luminance(bg) < 0.3,
    hue = s < 0.06 ? 210 : (hh + 180) % 360,
    sat = s < 0.06 ? 0.22 : Math.max(0.22, Math.min(0.42, s * 1.1 + 0.12));
  let l = dark ? 0.72 : 0.4,
    c = hslHex(hue, sat, l);
  for (let i = 0; i < 12 && contrast(c, bg) < 3.2; i++) c = hslHex(hue, sat, (l += dark ? 0.03 : -0.03));
  return c;
}

// The same hue as the background, darker on light backgrounds and lighter on dark ones.
function monoOf(bg) {
  const [hh, s] = rgbHsl(hexRgb(bg)),
    dark = luminance(bg) < 0.3,
    sat = s < 0.06 ? s : Math.max(0.18, Math.min(0.5, s * 1.1 + 0.08));
  let l = dark ? 0.72 : 0.38,
    c = hslHex(hh, sat, l);
  for (let i = 0; i < 12 && contrast(c, bg) < 3.2; i++) c = hslHex(hh, sat, (l += dark ? 0.03 : -0.03));
  return c;
}
const matchAccent = (bg, mode) => (mode === 'mono' ? monoOf(bg) : complementOf(bg));
const autoText = bg => (contrast(TEXT_BLACK, bg) >= contrast(TEXT_WHITE, bg) ? TEXT_BLACK : TEXT_WHITE);
const greyOn = bg => (luminance(bg) < 0.3 ? '#a9a49c' : '#6b6660');

// How far each derived color moves from the background toward the text color and toward the
// accent: [toward text, toward accent]. Fitted to the original ten built-in themes, which were designed by
// hand, so derived palettes keep their character.
const MIX_LIGHT = {
  side: [0.046, -0.006],
  mut: [0.665, 0.106],
  ln: [0.126, -0.001],
  hov: [0.066, 0.007],
  sel: [0.039, 0.078],
  accbg: [-0.174, 0.358],
  trk: [0.066, 0.007]
};
const MIX_DARK = {
  side: [0.01, 0.025],
  mut: [0.503, 0.167],
  ln: [0.054, 0.101],
  hov: [0.029, 0.091],
  sel: [-0.013, 0.206],
  accbg: [-0.162, 0.402],
  trk: [0.008, 0.053]
};

// All twelve theme colors from a background, an accent and a text color.
function derivePalette(t) {
  const p = t.p,
    s = t.auto || !t.s ? matchAccent(p, t.mode) : t.s,
    dark = luminance(p) < 0.3,
    ink =
      {
        black: TEXT_BLACK,
        white: TEXT_WHITE,
        grey: greyOn(p),
        custom: t.tcv
      }[t.tc] || autoText(p),
    mixes = dark ? MIX_DARK : MIX_LIGHT,
    [P, I, A] = [p, ink, s].map(hexRgb),
    blend = ([towardText, towardAccent]) =>
      rgbHex(P.map((v, i) => v + towardText * (I[i] - v) + towardAccent * (A[i] - v)));
  // Muted text must stay readable: move it toward the text color until it is.
  let mut = blend(mixes.mut);
  for (let k = 0; k < 20 && contrast(mut, p) < 4.5; k++) mut = mixHex(mut, ink, 0.12);
  const c = {
    bar: p,
    side: blend(mixes.side),
    pg: p,
    ctl: mixHex(p, '#ffffff', dark ? 0.064 : 0.5),
    ink,
    mut,
    ln: blend(mixes.ln),
    hov: blend(mixes.hov),
    sel: blend(mixes.sel),
    acc: s,
    accbg: blend(mixes.accbg),
    trk: blend(mixes.trk)
  };
  return {
    c,
    s,
    v: THEME_KEYS.map(k => c[k].slice(1)).join(' '),
    d: dark ? 1 : 0,
    oa: autoText(s).slice(1),
    ratio: contrast(ink, p)
  };
}

// --- saving ---
let CUSTOM = {};
function loadCustomThemes() {
  try {
    CUSTOM = JSON.parse(localStorage.getItem('skaldry-themes')) || {};
  } catch (e) {
    CUSTOM = {};
  }
  for (const [id, t] of Object.entries(CUSTOM)) {
    const pal = derivePalette(t);
    THEMES[id] = {
      n: t.n,
      v: pal.v,
      d: pal.d,
      oa: pal.oa,
      custom: 1
    };
  }
}
function saveCustomThemes() {
  try {
    localStorage.setItem('skaldry-themes', JSON.stringify(CUSTOM));
  } catch (e) {}
}

// --- the editor, shown inside Settings > Appearance ---
// A new theme starts from the colors on screen right now, so small tweaks are easy.
function currentThemeSeed() {
  const cs = getComputedStyle(document.documentElement),
    v = k => {
      const x = cs.getPropertyValue('--' + k).trim();
      return /^#[0-9a-f]{6}$/i.test(x) ? x.toLowerCase() : null;
    },
    p = v('pg') || '#f7f4ee',
    s = v('acc') || complementOf(p),
    ink = v('ink') || autoText(p),
    t = THEMES[themeId],
    name = t ? t.n : matchMedia('(prefers-color-scheme: dark)').matches ? 'Dark' : 'Light';
  return {
    n: name + ' (custom)',
    p,
    s,
    auto: false,
    tc: ink === autoText(p) ? 'auto' : 'custom',
    tcv: ink,
    seeded: true
  };
}
function themeEditor(id, done) {
  const st = {
    ...(CUSTOM[id] || currentThemeSeed())
  };
  const preview = h(
      'div',
      {
        className: 'theme-preview',
        'aria-hidden': 'true'
      },
      h(
        'div',
        {
          className: 'preview-sidebar'
        },
        h('i'),
        h('i'),
        h('i')
      ),
      h(
        'div',
        {
          className: 'preview-page'
        },
        h('b', {}, 'Ferry crossing'),
        h('p', {}, 'Era pressed her palm to the cold rail and watched the Lower Ring rise out of the fog.'),
        h('small', {}, 'Muted text, such as word counts'),
        h(
          'span',
          {
            className: 'preview-button'
          },
          'Button'
        )
      )
    ),
    note = h('small', {
      className: 'contrast-note'
    });
  const colorField = (label, key) => {
    const pick = h('input', {
        type: 'color',
        value: st[key] || '#888888',
        ariaLabel: label
      }),
      hex = h('input', {
        value: st[key] || '',
        ariaLabel: label + ' code',
        className: 'hex-input',
        maxLength: 7
      });
    pick.oninput = () => {
      st[key] = pick.value;
      hex.value = pick.value;
      if (key === 's') {
        st.auto = false;
        autoBox.checked = false;
      }
      update();
    };
    hex.onchange = () => {
      const v = hex.value.trim().replace(/^#?/, '#');
      if (/^#[0-9a-f]{6}$/i.test(v)) {
        st[key] = v.toLowerCase();
        pick.value = st[key];
        if (key === 's') {
          st.auto = false;
          autoBox.checked = false;
        }
        update();
      } else hex.value = st[key];
    };
    return {
      el: h(
        'div',
        {
          className: 'color-field'
        },
        h('span', {}, label),
        pick,
        hex
      ),
      pick,
      hex
    };
  };
  const name = h('input', {
    value: st.n,
    ariaLabel: 'Theme name',
    oninput: e => (st.n = e.target.value)
  });
  const primary = colorField('Background', 'p'),
    secondary = colorField('Accent', 's');
  const autoBox = h('input', {
    type: 'checkbox',
    checked: !!st.auto,
    onchange: e => {
      st.auto = e.target.checked;
      update();
    }
  });
  // Complementary or monochromatic, shown while the accent follows the background.
  const modeBtn = (k, label) =>
    h(
      'button',
      {
        type: 'button',
        'data-mode': k,
        onclick: () => {
          st.mode = k;
          update();
        }
      },
      label
    );
  const modeSeg = h(
    'div',
    {
      className: 'seg accent-mode',
      role: 'group',
      'aria-label': 'How the accent matches'
    },
    modeBtn('comp', 'Complementary'),
    modeBtn('mono', 'Monochromatic')
  );
  const textPick = h('input', {
    type: 'color',
    value: st.tcv,
    ariaLabel: 'Custom text color'
  });
  textPick.oninput = () => {
    st.seeded = false;
    st.tcv = textPick.value;
    update();
  };
  const textSel = h(
    'select',
    {
      ariaLabel: 'Text color',
      onchange: e => {
        st.tc = e.target.value;
        st.seeded = false;
        update();
      }
    },
    [
      ['auto', 'Automatic'],
      ['black', 'Black'],
      ['grey', 'Grey'],
      ['white', 'White'],
      ['custom', 'Custom']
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
  textSel.value = st.tc;
  function update() {
    if (st.seeded && st.tc === 'custom' && contrast(st.tcv, st.p) < 4.5) {
      st.tc = 'auto';
      textSel.value = 'auto';
    }
    const pal = derivePalette(st),
      c = pal.c;
    if (st.auto) {
      secondary.pick.value = pal.s;
      secondary.hex.value = pal.s;
    }
    textPick.style.display = st.tc === 'custom' ? '' : 'none';
    modeSeg.style.display = st.auto ? '' : 'none';
    modeSeg.querySelectorAll('button').forEach(b => {
      const on = b.dataset.mode === (st.mode || 'comp');
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    textSel.options[0].textContent =
      'Automatic (' + (autoText(st.p) === TEXT_BLACK ? 'black' : 'white') + ')';
    Object.assign(preview.style, {
      background: c.pg,
      borderColor: c.ln
    });
    preview.querySelector('.preview-sidebar').style.background = c.side;
    preview
      .querySelectorAll('.preview-sidebar i')
      .forEach((x, i) => (x.style.background = i === 0 ? c.sel : c.ln));
    preview.querySelector('.preview-page').style.color = c.ink;
    preview.querySelector('small').style.color = c.mut;
    Object.assign(preview.querySelector('.preview-button').style, {
      background: c.acc,
      color: '#' + pal.oa
    });
    note.textContent =
      pal.ratio < 4.5
        ? 'This text color is hard to read on this background (contrast ' +
          pal.ratio.toFixed(1) +
          ' to 1; 4.5 or more reads comfortably).'
        : 'Text contrast ' + pal.ratio.toFixed(1) + ' to 1, comfortable to read.';
    note.classList.toggle('warn', pal.ratio < 4.5);
  }
  const save = () => {
    const key = id || 'c' + Date.now().toString(36),
      pal = derivePalette(st);
    CUSTOM[key] = {
      n: st.n.trim() || 'My theme',
      p: st.p,
      s: pal.s,
      auto: st.auto,
      mode: st.mode || 'comp',
      tc: st.tc,
      tcv: st.tcv
    };
    saveCustomThemes();
    THEMES[key] = {
      n: CUSTOM[key].n,
      v: pal.v,
      d: pal.d,
      oa: pal.oa,
      custom: 1
    };
    themeId = key;
    try {
      localStorage.setItem('skaldry-skin', key);
    } catch (e) {}
    applyTheme();
    done();
  };
  const remove = () => {
    delete CUSTOM[id];
    delete THEMES[id];
    saveCustomThemes();
    if (themeId === id) {
      themeId = 'auto';
      try {
        localStorage.setItem('skaldry-skin', 'auto');
      } catch (e) {}
      applyTheme();
    }
    done();
  };
  const el = h(
    'div',
    {
      className: 'theme-editor'
    },
    h(
      'h3',
      {
        className: 'sec'
      },
      id ? 'Edit theme' : 'New theme'
    ),
    h(
      'div',
      {
        className: 'theme-editor-columns'
      },
      h(
        'div',
        {
          className: 'theme-form'
        },
        h('label', {}, 'Name', name),
        primary.el,
        secondary.el,
        h(
          'label',
          {
            className: 'ck'
          },
          autoBox,
          'Match the background automatically'
        ),
        modeSeg,
        h(
          'label',
          {},
          'Text',
          h(
            'div',
            {
              className: 'text-color-row'
            },
            textSel,
            textPick
          )
        )
      ),
      h('div', {}, preview, note)
    ),
    h(
      'div',
      {
        className: 'dact'
      },
      id ? danger('Delete theme', remove) : null,
      h('span', {
        className: 'tools-end'
      }),
      makeButton('Cancel', done),
      makeButton('Save theme', save, 'on')
    )
  );
  update();
  return el;
}

// Works out the full palette of every built-in theme from its three colors, at startup.
function deriveBuiltInThemes() {
  for (const t of Object.values(THEMES)) {
    if (t.custom || !t.p) continue;
    const pal = derivePalette({
      p: t.p,
      s: t.s,
      auto: false,
      tc: t.ink === autoText(t.p) ? 'auto' : 'custom',
      tcv: t.ink
    });
    Object.assign(t, {
      v: pal.v,
      d: pal.d,
      oa: pal.oa
    });
  }
}
