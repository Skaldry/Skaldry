// Name generator: suggests character names in a few styles, with a one-click "Create character".
'use strict';

const NAME_STYLES = {
  anglo: {
    label: 'English',
    feminine: [
      'Alice',
      'Beatrice',
      'Clara',
      'Edith',
      'Eleanor',
      'Florence',
      'Grace',
      'Harriet',
      'Ivy',
      'Josephine',
      'Margaret',
      'Matilda',
      'Rose',
      'Ruth',
      'Violet',
      'Winifred'
    ],
    masculine: [
      'Albert',
      'Arthur',
      'Edmund',
      'Frederick',
      'George',
      'Harold',
      'Henry',
      'Hugh',
      'Jasper',
      'Leonard',
      'Oliver',
      'Rupert',
      'Thomas',
      'Walter',
      'William',
      'Edwin'
    ],
    surnames: [
      'Ashford',
      'Blackwood',
      'Carrow',
      'Dunmore',
      'Ellery',
      'Fairfax',
      'Hale',
      'Hollis',
      'Lockwood',
      'Marsh',
      'Pemberton',
      'Radcliffe',
      'Thorne',
      'Wren',
      'Whitlock',
      'Yardley'
    ]
  },
  celtic: {
    label: 'Celtic',
    feminine: [
      'Aoife',
      'Brigid',
      'Caoimhe',
      'Deirdre',
      'Eilidh',
      'Fionnuala',
      'Isla',
      'Maeve',
      'Niamh',
      'Orla',
      'Rhiannon',
      'Saoirse',
      'Siobhan',
      'Una'
    ],
    masculine: [
      'Aodhan',
      'Bran',
      'Cathal',
      'Cormac',
      'Declan',
      'Eamon',
      'Fergus',
      'Lorcan',
      'Niall',
      'Oisin',
      'Ronan',
      'Tadhg',
      'Calum',
      'Ewan'
    ],
    surnames: [
      'Byrne',
      'Callaghan',
      'Doyle',
      'Fitzgerald',
      'Gallagher',
      'Kerrigan',
      'MacLeod',
      'Mulroney',
      'Nolan',
      'Quinlan',
      'Sheridan',
      'Tierney'
    ]
  },
  norse: {
    label: 'Norse',
    feminine: [
      'Astrid',
      'Brynja',
      'Dagny',
      'Freydis',
      'Gudrun',
      'Helga',
      'Ingrid',
      'Liv',
      'Ragna',
      'Sigrid',
      'Solveig',
      'Thora',
      'Ylva'
    ],
    masculine: [
      'Arne',
      'Bjorn',
      'Einar',
      'Erik',
      'Gunnar',
      'Halvard',
      'Ivar',
      'Leif',
      'Ragnar',
      'Sigurd',
      'Torvald',
      'Ulf',
      'Vidar'
    ],
    surnames: [
      'Arnesen',
      'Berg',
      'Dahl',
      'Eriksson',
      'Haugen',
      'Lindqvist',
      'Nyberg',
      'Solberg',
      'Strand',
      'Vik',
      'Holm',
      'Lund'
    ]
  },
  mediterranean: {
    label: 'Mediterranean',
    feminine: [
      'Alessia',
      'Beatriz',
      'Chiara',
      'Daria',
      'Elena',
      'Giulia',
      'Ines',
      'Livia',
      'Lucia',
      'Marisol',
      'Paola',
      'Serena',
      'Valentina'
    ],
    masculine: [
      'Alessandro',
      'Cosimo',
      'Dario',
      'Emilio',
      'Fabio',
      'Joaquin',
      'Lorenzo',
      'Matteo',
      'Nico',
      'Rafael',
      'Stefano',
      'Tomas'
    ],
    surnames: [
      'Albero',
      'Bellini',
      'Costa',
      'Ferrante',
      'Galvan',
      'Lombardi',
      'Marino',
      'Navarro',
      'Ortega',
      'Rinaldi',
      'Serrano',
      'Vidal'
    ]
  },
  invented: { label: 'Invented (fantasy and science fiction)' }
};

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
    'Lio'
  ],
  middle: ['ra', 'len', 'vi', 'an', 'or', 'is', 'ae', 'th', 'ri', 'on', 'el', 'ys'],
  end: ['n', 'ra', 'th', 'ys', 'el', 'is', 'or', 'a', 'en', 'ix', 'ar', 'iel']
};
const pickOne = list => list[Math.floor(Math.random() * list.length)];
const inventedName = () =>
  pickOne(SYLLABLES.start) + (Math.random() < 0.55 ? pickOne(SYLLABLES.middle) : '') + pickOne(SYLLABLES.end);

function generateNames(styleKey, gender, count = 10) {
  const style = NAME_STYLES[styleKey] || NAME_STYLES.anglo,
    names = new Set();
  for (let tries = 0; names.size < count && tries < count * 20; tries++) {
    if (styleKey === 'invented') {
      names.add(inventedName() + ' ' + inventedName());
      continue;
    }
    const pool =
      gender === 'feminine'
        ? style.feminine
        : gender === 'masculine'
          ? style.masculine
          : [...style.feminine, ...style.masculine];
    names.add(pickOne(pool) + ' ' + pickOne(style.surnames));
  }
  return [...names];
}

function openNameGenerator() {
  uiState.nameStyle = uiState.nameStyle || 'anglo';
  uiState.nameGender = uiState.nameGender || 'any';
  const list = h('div', { className: 'name-list' });
  const fill = () =>
    list.replaceChildren(
      ...generateNames(uiState.nameStyle, uiState.nameGender).map(name =>
        h(
          'div',
          { className: 'name-line' },
          h('span', {}, name),
          makeButton(
            'Copy',
            () =>
              navigator.clipboard && navigator.clipboard.writeText(name).then(() => toast('Copied ' + name)),
            'linkish'
          ),
          makeButton(
            'Create character',
            () => {
              closeDialog();
              view = 'Characters';
              uiState.Characters = createRecord('char', { name, text: templateFor('char') });
              render();
            },
            'linkish'
          )
        )
      )
    );
  openDialog('Name generator', [
    h(
      'div',
      { className: 'format-grid' },
      selectField(
        'Style',
        uiState.nameStyle,
        Object.entries(NAME_STYLES).map(([k, s]) => [k, s.label]),
        v => {
          uiState.nameStyle = v;
          fill();
        }
      ),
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
