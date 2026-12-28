// Name generator: suggests character names by origin, with a one-click "Create character".
// The real-world lists live in name-lists.js.
'use strict';

// Invented names are built from syllables, so every one is new.
const SYLLABLES = {
  start: [
    'Ka',
    'Ve',
    'Ser',
    'Al',
    'Tha',
    'Mir',
    'Cae',
    'Ori',
    'Za',
    'El',
    'Bra',
    'Ny',
    'Quil',
    'Ash',
    'Dra',
    'Lio',
    'Bel',
    'Cor',
    'Dae',
    'Eri',
    'Fen',
    'Gal',
    'Hal',
    'Ith',
    'Jor',
    'Kel',
    'Lor',
    'Mae',
    'Nor',
    'Oth',
    'Rhi',
    'Syl'
  ],
  middle: [
    'ra',
    'len',
    'vi',
    'an',
    'or',
    'is',
    'ae',
    'th',
    'ri',
    'on',
    'el',
    'ys',
    'ma',
    'de',
    'lo',
    'ne',
    'ka',
    'sha',
    'mi',
    're',
    'to',
    'va',
    'li',
    'du'
  ],
  end: [
    'n',
    'ra',
    'th',
    'ys',
    'el',
    'is',
    'or',
    'a',
    'en',
    'ix',
    'ar',
    'iel',
    'wyn',
    'as',
    'on',
    'ir',
    'ah',
    'us',
    'eth',
    'ine',
    'ael',
    'ok',
    'ane',
    'und'
  ]
};
const pickOne = list => list[Math.floor(Math.random() * list.length)];
// Short, medium or long: no middle syllable, one, or two.
const inventedName = () => {
  const roll = Math.random(),
    middles = roll < 0.3 ? 0 : roll < 0.8 ? 1 : 2;
  let name = pickOne(SYLLABLES.start);
  for (let i = 0; i < middles; i++) name += pickOne(SYLLABLES.middle);
  return (name + pickOne(SYLLABLES.end)).replace(/(.)\1\1/g, '$1$1');
};

// An origin is a style ("celtic") or one group in it ("celtic.irish").
function nameGroups(origin) {
  const [styleKey, groupKey] = String(origin || '').split('.'),
    style = NAME_STYLES[styleKey] || NAME_STYLES.anglo;
  if (!style.groups) return null;
  return groupKey && style.groups[groupKey] ? [style.groups[groupKey]] : Object.values(style.groups);
}

// First name and surname always come from the same group, so cultures never mix.
function realName(groups, gender) {
  const group = pickOne(groups),
    sex = gender === 'feminine' || gender === 'masculine' ? gender : pickOne(['feminine', 'masculine']),
    first = pickOne(group[sex]),
    // Many Arabic and Hebrew names serve as both, and nobody wants Khalil Khalil or David ben David.
    surname = pickOne(group.surnames.filter(s => s.split(' ').pop() !== first));
  return first + ' ' + (sex === 'feminine' && group.womanSurname ? group.womanSurname(surname) : surname);
}

// `avoid` holds names shown recently, so "More names" brings new ones.
function generateNames(origin, gender, count = 10, avoid = new Set()) {
  const groups = nameGroups(origin),
    names = new Set();
  for (let tries = 0; names.size < count && tries < count * 40; tries++) {
    const name = groups ? realName(groups, gender) : inventedName() + ' ' + inventedName();
    if (!avoid.has(name)) names.add(name);
  }
  return [...names];
}

// The Origin menu: single-group styles as plain choices, the rest as a heading
// with "Any ..." followed by each culture.
function originField(value, onPick) {
  const select = h(
    'select',
    { onchange: e => onPick(e.target.value) },
    Object.entries(NAME_STYLES).map(([key, style]) => {
      const groups = Object.entries(style.groups || {});
      if (groups.length < 2) return h('option', { value: key }, style.label);
      return h(
        'optgroup',
        { label: style.label },
        h('option', { value: key }, 'Any ' + style.label),
        ...groups.map(([g, group]) => h('option', { value: key + '.' + g }, group.label))
      );
    })
  );
  select.value = value;
  if (select.value !== value) select.value = 'anglo';
  return h('label', {}, 'Origin', select);
}

function openNameGenerator() {
  uiState.nameStyle = uiState.nameStyle || 'anglo.british';
  uiState.nameGender = uiState.nameGender || 'any';
  uiState.nameRecent = uiState.nameRecent || [];
  const list = h('div', { className: 'name-list' });
  const fill = () => {
    const names = generateNames(uiState.nameStyle, uiState.nameGender, 10, new Set(uiState.nameRecent));
    // Remember the last five batches.
    uiState.nameRecent = [...uiState.nameRecent, ...names].slice(-50);
    list.replaceChildren(
      ...names.map(name =>
        h(
          'div',
          { className: 'name-line' },
          h('span', {}, name),
          makeButton(
            'Copy',
            () =>
              navigator.clipboard && navigator.clipboard.writeText(name).then(() => toast('Copied ' + name)),
            'small-button'
          ),
          makeButton(
            'Create character',
            () => {
              closeDialog();
              view = 'Characters';
              uiState.Characters = createRecord('char', { name, text: templateFor('char') });
              followName(uiState.Characters);
              render();
            },
            'small-button'
          )
        )
      )
    );
  };
  openDialog('Name generator', [
    h(
      'div',
      { className: 'format-grid' },
      originField(uiState.nameStyle, v => {
        uiState.nameStyle = v;
        fill();
      }),
      selectField(
        'Names',
        uiState.nameGender,
        [
          ['any', 'Any'],
          ['feminine', 'Feminine'],
          ['masculine', 'Masculine']
        ],
        v => {
          uiState.nameGender = v;
          fill();
        }
      )
    ),
    list,
    h('div', { className: 'dact' }, makeButton('More names', fill), makeButton('Done', closeDialog, 'on'))
  ]);
  fill();
}
