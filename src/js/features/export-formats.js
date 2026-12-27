// Export formatting choices: chapter heading style for every export, and the book interior's font,
// size, line spacing and page size. Settings can be saved as named presets and reapplied.
'use strict';

const HEADING_STYLES = [
  ['title', 'Chapter title (Low Tide)'],
  ['number', 'Number (Chapter 1)'],
  ['number-title', 'Number and title (Chapter 1: Low Tide)'],
  ['word', 'Number in words (Chapter One)'],
  ['word-title', 'Words and title (Chapter One: Low Tide)'],
  ['numeral', 'Numeral only (1)']
];
const BOOK_FONTS = ['Georgia', 'Garamond', 'Palatino Linotype', 'Book Antiqua', 'Times New Roman', 'Cambria'];
// Page sizes in inches, with margins that suit each trim size.
const PAGE_SIZES = {
  '6x9': { name: '6 \u00d7 9 in (trade paperback)', w: 6, h: 9 },
  '5.5x8.5': { name: '5.5 \u00d7 8.5 in (digest)', w: 5.5, h: 8.5 },
  '5x8': { name: '5 \u00d7 8 in (small paperback)', w: 5, h: 8 },
  '5.25x8': { name: '5.25 \u00d7 8 in', w: 5.25, h: 8 },
  a5: { name: 'A5 (148 \u00d7 210 mm)', w: 5.83, h: 8.27 }
};

const ONES = [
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
  TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function numberInWords(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  return String(n);
}

function chapterHeading(chapter, number) {
  const style = exportOptions().headingStyle || 'title',
    kind = chapterKind(chapter);
  // A prologue or epilogue takes no number: it's headed by its name, or by Prologue or Epilogue.
  if (kind !== 'chapter') {
    const word = kind === 'prologue' ? 'Prologue' : 'Epilogue',
      named = chapter.name && chapter.name.trim().toLowerCase() !== kind;
    return style === 'title' ? chapter.name || word : named && /title/.test(style) ? word + ': ' + chapter.name : word;
  }
  return {
    title: chapter.name,
    number: 'Chapter ' + number,
    'number-title': 'Chapter ' + number + ': ' + chapter.name,
    word: 'Chapter ' + numberInWords(number),
    'word-title': 'Chapter ' + numberInWords(number) + ': ' + chapter.name,
    numeral: String(number)
  }[style];
}

// Word page setup for the book interior, in twentieths of a point (1440 per inch).
function bookPageSetup() {
  const size = PAGE_SIZES[exportOptions().pageSize || '6x9'] || PAGE_SIZES['6x9'],
    tw = inches => Math.round(inches * 1440),
    outer = size.w <= 5.25 ? 0.6 : 0.6,
    inner = 0.75;
  return (
    '<w:pgSz w:w="' +
    tw(size.w) +
    '" w:h="' +
    tw(size.h) +
    '"/><w:pgMar w:top="' +
    tw(0.75) +
    '" w:right="' +
    tw(outer) +
    '" w:bottom="' +
    tw(0.75) +
    '" w:left="' +
    tw(inner) +
    '" w:header="540" w:footer="540" w:gutter="0"/>'
  );
}

// --- presets ---
const PRESET_KEYS = [
  'headingStyle',
  'bookFont',
  'bookSize',
  'bookSpacing',
  'pageSize',
  'sep',
  'chapters',
  'scenes',
  'synopsis',
  'purpose'
];
const exportPresets = () => projectSettings().exportPresets || {};
function saveExportPreset(name) {
  const o = exportOptions(),
    p = projectSettings();
  p.exportPresets = {
    ...exportPresets(),
    [name]: Object.fromEntries(PRESET_KEYS.filter(k => k in o).map(k => [k, o[k]]))
  };
  saveRecord('project');
}
function applyExportPreset(name) {
  for (const [k, v] of Object.entries(exportPresets()[name] || {})) setExportOption(k, v);
  render();
}

// The Export screen's formatting section.
function exportFormatControls(isManuscript) {
  const o = exportOptions(),
    presets = Object.keys(exportPresets());
  return [
    h('h3', { className: 'sec' }, 'Formatting'),
    selectField('Chapter headings', o.headingStyle || 'title', HEADING_STYLES, v => {
      setExportOption('headingStyle', v);
      render();
    }),
    isManuscript
      ? null
      : h(
          'div',
          { className: 'format-grid' },
          selectField(
            'Font',
            o.bookFont || 'Georgia',
            BOOK_FONTS.map(f => [f, f]),
            v => setExportOption('bookFont', v)
          ),
          selectField(
            'Size',
            String(o.bookSize || 11.5),
            ['10', '10.5', '11', '11.5', '12', '12.5', '13'].map(s => [s, s + ' pt']),
            v => setExportOption('bookSize', +v)
          ),
          selectField(
            'Line spacing',
            String(o.bookSpacing || 1.35),
            ['1.15', '1.25', '1.35', '1.5'].map(s => [s, s]),
            v => setExportOption('bookSpacing', +v)
          ),
          selectField(
            'Page size',
            o.pageSize || '6x9',
            Object.entries(PAGE_SIZES).map(([k, s]) => [k, s.name]),
            v => setExportOption('pageSize', v)
          )
        ),
    h(
      'div',
      { className: 'preset-row' },
      presets.length
        ? selectField(
            'Presets',
            '',
            [['', 'Apply a preset\u2026'], ...presets.map(n => [n, n])],
            v => v && applyExportPreset(v)
          )
        : null,
      makeButton('Save as preset\u2026', () => {
        const name = h('input', { placeholder: 'Preset name', ariaLabel: 'Preset name' });
        openDialog('Save export preset', [
          name,
          h(
            'div',
            { className: 'dact' },
            makeButton('Cancel', closeDialog),
            makeButton(
              'Save',
              () => {
                if (!name.value.trim()) return;
                saveExportPreset(name.value.trim());
                closeDialog();
                render();
              },
              'on'
            )
          )
        ]);
        requestAnimationFrame(() => name.focus());
      })
    )
  ];
}
