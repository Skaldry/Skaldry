// Export formatting choices: chapter heading style for every export, and the look of the book: its font, page size,
// chapter titles, openings and scene breaks. Settings can be saved as named presets and reapplied.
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
// How tall a line and a capital letter are in each font, as parts of the type size. Word gives a drop cap no
// height of its own, so both go into working out its size.
const FONT_HEIGHTS = {
  Georgia: [1.136, 0.693],
  Garamond: [1.125, 0.65],
  'Palatino Linotype': [1.349, 0.7],
  'Book Antiqua': [1.25, 0.69],
  'Times New Roman': [1.15, 0.662],
  Cambria: [1.172, 0.667]
};
// What stands in for a book font on a computer that doesn't have it. EB Garamond comes with Skaldry.
const SIMILAR_FONTS = {
  Garamond: ['EB Garamond'],
  'Palatino Linotype': ['Palatino', 'Book Antiqua'],
  'Book Antiqua': ['Palatino Linotype', 'Palatino'],
  'Times New Roman': ['Times'],
  Cambria: ['Caladea']
};
// Each choice with its name, and a shorter one for the menu in Page view.
const DROP_CAPS = [
  ['', 'None', 'None'],
  ['chapters', 'Start of each chapter', 'Chapters'],
  ['scenes', 'Start of each scene', 'Scenes']
];
const OPENING_LINES = [
  ['', 'Regular'],
  ['bold', 'Bold'],
  ['caps', 'Small caps']
];
// The size a chapter title has unless another is chosen, in points.
const TITLE_SIZE = 16;
const TITLE_SIZES = ['12', '14', '16', '18', '20', '24', '28', '32'].map(s => [s, s + ' pt']);
const TITLE_ALIGNMENTS = [
  ['left', 'Left'],
  ['', 'Centered'],
  ['right', 'Right']
];
const TITLE_STYLES = [
  ['', 'Regular'],
  ['italic', 'Italic'],
  ['caps', 'Small caps']
];
const TITLE_POSITIONS = [
  ['top', 'Top of the page'],
  ['quarter', 'A quarter of the way down'],
  ['', 'A third of the way down'],
  ['half', 'Halfway down']
];
const PAGE_HEADERS = [
  ['', 'Author and title'],
  ['none', 'None']
];
const CHAPTER_STARTS = [
  ['', 'The next page'],
  ['right', 'A right-hand page']
];
const BREAK_CHOICES = [
  ['', 'Text'],
  ['blank', 'Blank line']
];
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

const bookTrim = () => PAGE_SIZES[exportOptions().pageSize || '6x9'] || PAGE_SIZES['6x9'];
// The width and height of the text on a page, inside the margins below.
const bookTextSize = () => ({
  w: Math.round((bookTrim().w - 1.35) * 1440),
  h: Math.round((bookTrim().h - 1.5) * 1440)
});
// Word page setup for the book interior, in twentieths of a point (1440 per inch).
function bookPageSetup() {
  const size = bookTrim(),
    tw = inches => Math.round(inches * 1440),
    outer = 0.6,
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

// --- chapters, headers and scene breaks ---
const titleSize = () => exportOptions().titleSize || TITLE_SIZE;
// A chapter's subtitle is two thirds the size of its title, and never smaller than the text.
const subtitleSize = () => Math.max(exportOptions().bookSize || 11.5, Math.round((titleSize() * 4) / 3) / 2);
const titleAlign = () => exportOptions().titleAlign || 'center';
// How far chapter titles are below the top margin, in Word's twentieths of a point. A third is two inches on every
// page size, as it always was.
function titleDrop() {
  const at = exportOptions().titlePosition || '';
  if (at === 'top') return 0;
  if (at === 'quarter' || at === 'half') return Math.round((bookTrim().h * (at === 'half' ? 0.5 : 0.25) - 0.75) * 1440);
  return 2880;
}
// Whether every chapter starts on a right-hand page. It used to be a choice for Page view alone, kept on the computer.
const chaptersStartRight = () => {
  const { recto } = exportOptions();
  return typeof recto === 'boolean' ? recto : !!prefs.recto;
};
// The lines at the top of the book's pages: the author on the left-hand ones and the title on the right-hand ones, or
// the same on both while one of them is missing.
function pageHeaders() {
  const o = exportOptions(),
    author = (o.author || '').trim(),
    title = (o.title || '').trim();
  return o.headers === 'none' || !(author || title) ? null : { left: author || title, right: title || author };
}
// The text between scenes. An empty box is an empty line.
const breakText = () => {
  const { sceneBreak, sep } = exportOptions();
  return sceneBreak === 'blank' ? '' : sceneBreak || sep === undefined ? '* * *' : sep.trim();
};

// --- the book's look on screen ---
const bookFontStack = (name = exportOptions().bookFont || 'Georgia') =>
  [name, ...(SIMILAR_FONTS[name] || []), 'Georgia'].map(f => '"' + f + '"').join(', ') + ', serif';
// Text comes out as wide as in both fallback fonts only when the font itself is there.
function hasFont(name) {
  const pen = document.createElement('canvas').getContext('2d');
  if (!pen) return true;
  const wide = font => ((pen.font = '40px ' + font), pen.measureText('Handgloves 1928, quietly').width);
  return ['monospace', 'sans-serif'].some(f => wide('"' + name + '", ' + f) !== wide(f));
}
// Sets a sheet in the export's font, size, line spacing and page size, for the .bk rules in app.css. Word counts line
// spacing from the font's own line height.
function dressAsBook(sheet) {
  const o = exportOptions(),
    [natural, usual] = FONT_HEIGHTS[o.bookFont || 'Georgia'] || FONT_HEIGHTS.Georgia,
    line = natural * (o.bookSpacing || 1.35),
    pen = document.createElement('canvas').getContext('2d');
  // The height of a capital, and how far the font reaches above and below the line, as parts of the type size.
  let capital = usual,
    reach = 0.7;
  if (pen) {
    pen.font = '100px ' + bookFontStack();
    const seen = pen.measureText('H');
    capital = seen.actualBoundingBoxAscent / 100 || usual;
    if (seen.fontBoundingBoxAscent) reach = (seen.fontBoundingBoxAscent - seen.fontBoundingBoxDescent) / 100;
  }
  // A drop cap reaches from the top of the capitals on the first line down to the second line.
  const cap = (line + capital) / capital;
  for (const [name, value] of Object.entries({
    'trim-w': bookTrim().w + 'in',
    'trim-h': bookTrim().h + 'in',
    'book-font': bookFontStack(),
    'book-size': (o.bookSize || 11.5) + 'pt',
    'book-natural': natural,
    'book-line': line,
    'cap-size': cap + 'em',
    'cap-line': (3 * line + reach * (1 - cap)) / cap,
    'cap-height': (2 * line) / cap + 'em',
    'title-size': titleSize() + 'pt',
    'subtitle-size': subtitleSize() + 'pt',
    'title-align': titleAlign(),
    'title-style': o.titleStyle === 'italic' ? 'italic' : 'normal',
    'title-caps': o.titleStyle === 'caps' ? 'small-caps' : 'normal',
    'title-drop': titleDrop() / 1440 + 'in'
  }))
    sheet.style.setProperty('--' + name, value);
}

// --- drop caps ---
// The large letter that opens a paragraph and the text after it, as runs of formatted text. The letter is the one
// the editor makes large, with any quotation mark in front of it.
// It takes a paragraph as text or as runs.
function splitDropCap(text) {
  const runs = typeof text === 'string' ? parseInline(text) : text,
    opening = runs.map(r => r.t).join('').match(FIRST_LETTER);
  if (!opening) return null;
  const rest = [];
  let left = opening[0].length,
    cap = null;
  for (const r of runs) {
    if (left > 0) cap = { ...r, t: opening[1], u: false, s: false };
    if (r.t.length > left) rest.push({ ...r, t: r.t.slice(Math.max(0, left)) });
    left -= r.t.length;
  }
  return rest.some(r => r.t.trim()) ? { cap, rest } : null;
}
// In Word, a book with drop caps has an exact line height, so that the letter and the lines beside it take the same
// room in any font. It is in twentieths of a point, as Word has it.
const exactLeading = () => {
  const o = exportOptions(),
    [line] = FONT_HEIGHTS[o.bookFont || 'Georgia'] || FONT_HEIGHTS.Georgia;
  return Math.round((o.bookSize || 11.5) * line * (o.bookSpacing || 1.35) * 20);
};
// A drop cap in Word, two lines tall. Word sets text four fifths of the way down a line of exact height, and the
// letter is lowered from there to stand on the second line.
function wordDropCap(letters) {
  const o = exportOptions(),
    size = o.bookSize || 11.5,
    [, capital] = FONT_HEIGHTS[o.bookFont || 'Georgia'] || FONT_HEIGHTS.Georgia,
    leading = exactLeading(),
    points = Math.round(((leading / 20 + capital * size) / capital) * 2) / 2;
  return {
    leading,
    points,
    lower: Math.round(leading / 50),
    // Whether text that follows is short enough to fit on one line beside the letter.
    oneLine: (text, look) => plainText(text).length * size * (look === 'caps' ? 0.6 : look ? 0.5 : 0.45) + letters.length * points * 0.7 < bookTextSize().w / 20
  };
}

// --- presets ---
const PRESET_KEYS = [
  'headingStyle',
  'bookFont',
  'bookSize',
  'bookSpacing',
  'pageSize',
  'headers',
  'recto',
  'titleSize',
  'titleAlign',
  'titleStyle',
  'titlePosition',
  'titleOrnament',
  'titleOrnamentSize',
  'dropCaps',
  'openingLine',
  'sceneBreak',
  'sceneBreakSize',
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
// Puts the book's look back to how a new project has it. What goes in the book, the presets and the author's own
// ornaments stay as they are. `done` draws the screen again.
const LOOK_KEYS = PRESET_KEYS.filter(k => !['chapters', 'scenes', 'synopsis', 'purpose'].includes(k));
function resetBookLook(done) {
  const was = exportOptions(),
    put = look => {
      const o = { ...exportOptions() };
      for (const k of LOOK_KEYS) delete o[k];
      records.build = { ...o, ...look };
      saveRecord('build');
    };
  // Without a choice of its own, the page that chapters start on follows an older setting.
  put({ sep: '* * *', recto: false });
  done();
  toast('Formatting reset to default', 'Undo', () => {
    put(Object.fromEntries(LOOK_KEYS.filter(k => k in was).map(k => [k, was[k]])));
    render();
  });
}

// How the book looks, on the Export screen and beside the pages in Page view. `changed` is called after each choice.
function bookLookControls(changed) {
  const box = h('div', { className: 'book-look' }),
    draw = () => {
      const o = exportOptions(),
        // Some choices bring up another one, so the controls are drawn again, with the keyboard where it was.
        set = (key, value) => {
          setExportOption(key, value);
          redraw(key);
          changed();
        },
        choose = (label, key, options, value = o[key] || '', read = v => v) => {
          const field = selectField(label, String(value), options, v => set(key, read(v)));
          field.dataset.look = key;
          return field;
        },
        ornament = (label, key, none) => {
          const field = ornamentField(label, key, none, () => {
            redraw(key);
            changed();
          });
          field.dataset.look = key;
          return field;
        },
        size = (place, key) =>
          ornamentFor(place)
            ? choose(
                'Ornament size',
                key,
                ORNAMENT_SIZES.map(([k, name]) => [k, name])
              )
            : null,
        warning = place => {
          const text = ornamentWarning(place);
          return text ? h('p', { className: 'muted look-note' }, text) : null;
        },
        group = (title, ...fields) => h('div', { role: 'group', 'aria-label': title }, h('h4', {}, title), h('div', { className: 'format-grid' }, fields));
      box.replaceChildren(
        group(
          'Pages',
          choose(
            'Font',
            'bookFont',
            BOOK_FONTS.map(f => [f, f]),
            o.bookFont || 'Georgia'
          ),
          choose(
            'Size',
            'bookSize',
            ['10', '10.5', '11', '11.5', '12', '12.5', '13'].map(s => [s, s + ' pt']),
            o.bookSize || 11.5,
            Number
          ),
          choose(
            'Line spacing',
            'bookSpacing',
            ['1.15', '1.25', '1.35', '1.5'].map(s => [s, s]),
            o.bookSpacing || 1.35,
            Number
          ),
          choose(
            'Page size',
            'pageSize',
            Object.entries(PAGE_SIZES).map(([k, s]) => [k, s.name]),
            o.pageSize || '6x9'
          ),
          choose('Page headers', 'headers', PAGE_HEADERS)
        ),
        group(
          'Chapter titles',
          choose('Wording', 'headingStyle', HEADING_STYLES, o.headingStyle || 'title'),
          choose('Size', 'titleSize', TITLE_SIZES, titleSize(), Number),
          choose('Style', 'titleStyle', TITLE_STYLES),
          choose('Alignment', 'titleAlign', TITLE_ALIGNMENTS),
          choose('Position', 'titlePosition', TITLE_POSITIONS),
          choose('Chapters start on', 'recto', CHAPTER_STARTS, chaptersStartRight() ? 'right' : '', v => v === 'right'),
          ornament('Ornament under the title', 'titleOrnament', [['', 'None']]),
          size('title', 'titleOrnamentSize'),
          warning('title')
        ),
        group(
          'Openings',
          choose('Drop caps', 'dropCaps', DROP_CAPS),
          choose('Opening line of a chapter', 'openingLine', OPENING_LINES)
        ),
        group(
          'Between scenes',
          ornament('Scene break', 'sceneBreak', BREAK_CHOICES),
          o.sceneBreak
            ? size('scene', 'sceneBreakSize')
            : h(
                'label',
                {},
                'Text',
                h('input', {
                  value: o.sep === undefined ? '* * *' : o.sep,
                  oninput: e => {
                    setExportOption('sep', e.target.value);
                    changed();
                  }
                })
              ),
          warning('scene')
        )
      );
    },
    redraw = key => {
      const inside = box.contains(document.activeElement),
        at = box.parentElement && box.parentElement.scrollTop;
      draw();
      if (box.parentElement) box.parentElement.scrollTop = at;
      const field = box.querySelector('[data-look="' + key + '"] :is(select, button)');
      if (inside && field) field.focus({ preventScroll: true });
    };
  draw();
  return box;
}

// The Export screen's formatting section.
function exportFormatControls(isManuscript) {
  const o = exportOptions(),
    presets = Object.keys(exportPresets());
  return [
    h('h3', { className: 'sec' }, 'Formatting'),
    isManuscript
      ? selectField('Chapter headings', o.headingStyle || 'title', HEADING_STYLES, v => {
          setExportOption('headingStyle', v);
          render();
        })
      : bookLookControls(() => {}),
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
      }),
      isManuscript ? null : makeButton('Reset to default', () => resetBookLook(render))
    )
  ];
}
