// Export (manuscript, book, EPUB, Markdown) and importing drafts.
'use strict';

// Exported files hold no entries for their folders, which some upload services refuse.
JSZip.defaults.createFolders = false;

async function readDocx(file) {
  const z = await JSZip.loadAsync(await file.arrayBuffer()),
    x = await z.file('word/document.xml').async('string'),
    out = [];
  // Word keeps a drop cap in a paragraph of its own, ahead of the rest of its word.
  let cap = [];
  for (const p of x.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []) {
    const st = ((p.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, ''),
      parts = cap;
    cap = [];
    for (const r of p.match(/<w:r[ >][\s\S]*?<\/w:r>/g) || []) {
      const txt = unesc(
        (r.match(/<w:tab ?\/>|<w:t(?: [^>]*)?>[\s\S]*?<\/w:t>/g) || [])
          .map(s => (/^<w:tab/.test(s) ? '\t' : s.replace(/<[^>]+>/g, '')))
          .join('')
      );
      if (!txt) continue;
      const b = /<w:b\/>|<w:b w:val="(1|true)"\/>/.test(r),
        i = /<w:i\/>|<w:i w:val="(1|true)"\/>/.test(r),
        last = parts[parts.length - 1];
      if (last && last.b === b && last.i === i) last.t += txt;
      else
        parts.push({
          t: txt,
          b,
          i
        });
    }
    if (/<w:framePr [^>]*w:dropCap="(drop|margin)"/.test(p)) {
      cap = parts;
      continue;
    }
    const t = formatLine(parts).trim();
    // A scene break can be a picture or an empty line, which only its style tells apart.
    if (st === 'scenebreak') out.push(['p', '* * *']);
    if (!t || st === 'title' || st === 'scenebreak') continue;
    out.push([st === 'heading1' ? 'h1' : st === 'chaptersubtitle' ? 'sub' : st === 'heading2' ? 'h2' : 'p', t]);
  }
  return out;
}
const readText = s =>
  s
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean)
    .map(l =>
      /^# /.test(l) ? ['h1', l.slice(2)] : /^## /.test(l) ? ['h2', l.slice(3)] : ['p', legacyLine(l)]
    );
function importLines(lines) {
  let ch = null,
    scene = null,
    nc = 0,
    ns = 0,
    n = Date.now();
  const isSep = t => /^(\*\s*){3,}$|^-{3,}$|^#$/.test(plainText(t));
  const newCh = name => {
      ch = createRecord('chapter', {
        name,
        order: n++
      });
      scene = null;
      nc++;
    },
    newSc = name => {
      if (!ch) newCh('Imported draft');
      ns++;
      scene = createRecord('scene', {
        name: name || 'Scene ' + ns,
        parent: ch,
        order: n++,
        cast: []
      });
    };
  for (const [k, t] of lines) {
    if (k === 'h1') newCh(plainText(t));
    else if (k === 'sub' && ch) records[ch].subtitle = plainText(t);
    else if (k === 'h2') newSc(plainText(t));
    else if (isSep(t)) scene = null;
    else {
      if (!scene) newSc();
      records[scene].text += (records[scene].text ? '\n\n' : '') + t;
    }
  }
  return [nc, ns];
}
// inItalics is for text whose style is italic already, where words the author set in italic turn upright.
// The opening line of a chapter has a Word style of its own, so it can be changed in one place there, and importing
// the file again brings back plain text.
const docxRuns = (t, st, inItalics) => wordRuns(/^(Body|List|Sub)$/.test(st) ? parseInline(t) : [{ t }], inItalics);
// A tab gets a run to itself, since footnotes are looked for in runs that hold nothing but text.
const wordRuns = (runs, inItalics) =>
  runs
    .map(r => {
      const look =
        r.b || r.i || r.u || r.s || r.opening
          ? '<w:rPr>' +
            (r.opening ? '<w:rStyle w:val="OpeningLine"/>' : '') +
            (r.b ? '<w:b/>' : '') +
            (r.i ? (inItalics ? '<w:i w:val="0"/>' : '<w:i/>') : '') +
            (r.u ? '<w:u w:val="single"/>' : '') +
            (r.s ? '<w:strike/>' : '') +
            '</w:rPr>'
          : '';
      return r.t
        .split(/(\t)/)
        .filter(Boolean)
        .map(t => '<w:r>' + look + (t === '\t' ? '<w:tab/>' : '<w:t xml:space="preserve">' + escapeXml(t) + '</w:t>') + '</w:r>')
        .join('');
    })
    .join('');
const exportOptions = () =>
  records.build || {
    id: 'build',
    type: 'build',
    chapters: true,
    scenes: false,
    synopsis: false,
    sep: '* * *',
    skip: []
  };
function setExportOption(k, v) {
  records.build = {
    ...exportOptions(),
    [k]: v
  };
  saveRecord('build');
}
// A line of stored text as [style, text, alignment]. Styles are Body, List and Sub, a heading inside the text.
function lineParts(x) {
  let al = '',
    st = 'Body';
  const main = x.match(ALIGNED_LINE);
  if (main) {
    al = main[1];
    x = main[2];
  }
  if (x[0] === '\\' && ESCAPED_LINE_START.test(x.slice(1))) x = x.slice(1);
  else if (/^#{1,2} /.test(x)) {
    st = 'Sub';
    x = x.replace(/^#{1,2} /, '');
  } else if (/^- /.test(x)) {
    st = 'List';
    x = '\u2022 ' + x.slice(2);
  } else if (/^\d+\. /.test(x)) st = 'List';
  return [st, x.trim(), al];
}
// The first ordinary paragraph of a chapter or scene, which can have a drop cap and an opening line of its own.
const opensText = (style, words, al) => style === 'Body' && !/center|right/.test(al) && !!splitDropCap(words);
// The story as a list of [style, text, starts a page, alignment, opening]. The opening of a chapter or scene says what it
// is set with: { cap } for a drop cap, { line } for a bold or small caps opening line. A Break is where one scene ends and
// the next begins, and each export has its own way to show it. The pages before and after the story are in
// features/book-pages.js. Footnotes are numbered on from the ones collected so far.
function blocks(wholeBook, notesSoFar = []) {
  const o = exportOptions(),
    out = [];
  exportNotes = notesSoFar;
  let brk = false,
    capDue = false,
    lineDue = false;
  const put = (style, t) =>
    String(t || '')
      .split('\n')
      .filter(x => x.trim())
      .forEach(x => {
        out.push([style, x.trim(), brk]);
        brk = false;
      });
  const putBody = t =>
    String(t || '')
      .split('\n')
      .filter(x => x.trim())
      .forEach(x => {
        const [st, words, al] = lineParts(x),
          opens = (capDue || lineDue) && opensText(st, words, al) && { cap: capDue, line: lineDue };
        out.push([st, words, brk, al, opens]);
        brk = false;
        if (opens) capDue = lineDue = false;
      });
  bookChapters()
    .filter(c => wholeBook || !(o.skip || []).includes(c.id))
    .forEach(c => {
      brk = true;
      capDue = !!o.dropCaps;
      lineDue = !!o.openingLine;
      if (o.chapters) {
        put('Heading1', chapterHeading(c, chapterNumber(c)));
        put('ChapterSubtitle', c.subtitle);
      }
      recordsOf('scene')
        .filter(s => s.parent === c.id)
        .forEach((s, i) => {
          if (i && !brk) out.push(['Break', '', false]);
          if (o.dropCaps === 'scenes') capDue = true;
          if (o.scenes) put('Heading2', s.name);
          if (o.synopsis) put('Synopsis', s.synopsis);
          if (o.purpose && s.purpose) put('Synopsis', PURPOSE_PREFIX + ' ' + s.purpose);
          putBody(numberFootnotes((s.text || '').replace(/\[\[([^\]\n]+)\]\]/g, '$1'), s));
        });
    });
  return out;
}
const fileName = ext =>
  ((exportOptions().title || 'manuscript').replace(/[^\w -]/g, '').trim() || 'manuscript') + ext;
function markdown() {
  exportNotes = [];
  const line = (t, al) => (al ? '<p align="' + al + '">' + t + '</p>' : t),
    pages = side =>
      pagesIn('text', side).flatMap(p => [
        ...(p.heading ? ['# ' + p.heading] : []),
        ...p.lines.map(l => line((l.role === 'title' ? '# ' : l.st === 'Sub' ? '### ' : '') + l.t, l.al))
      ]);
  return markdownFootnotes(
    [
      ...pages('front'),
      ...blocks(false, exportNotes).map(([s, t, pb, al]) =>
        s === 'Break'
          ? breakText() || '* * *'
          : s === 'ChapterSubtitle'
            ? formatLine([{ t, i: true }])
            : line((s === 'Heading1' ? '# ' : s === 'Heading2' ? '## ' : s === 'Sub' ? '### ' : '') + t, al)
      ),
      ...pages('back')
    ].join('\n\n')
  );
}
const escapeXml = t =>
  t
    .replace(/[\x00-\x08\x0B-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
// Some of the book's chapters are left out of the export.
const partOfBook = () => bookChapters().some(c => (exportOptions().skip || []).includes(c.id));
// Words for the manuscript's title page: the whole book, unless the author asked to count only what is included.
// This builds the blocks again, which resets exportNotes, so call it before the blocks being exported.
const titlePageWords = () => {
  const n = blocks(exportOptions().countIncluded !== true)
      .filter(b => /^(Body|List|Sub)$/.test(b[0]))
      .reduce((sum, b) => sum + words(plainText(b[1])), 0),
    nearest = n >= 1e4 ? 1000 : 100;
  return 'about ' + formatNumber(Math.max(nearest, Math.round(n / nearest) * nearest)) + ' words';
};
// THE END belongs in a file only if the book's last chapter is in it.
const endsTheBook = () => {
  const last = bookChapters().pop();
  return !last || !(exportOptions().skip || []).includes(last.id);
};
// --- the pages before and after the story, in Word ---
// Points of a line, in Word's twentieths, for the type a paragraph is set in.
const lineHeight = (points, spacing) => Math.round(points * 1.25 * spacing * 20);
// Word has no simple way to put text at the middle or foot of a page, so the space above it is worked out. The
// text is taken to be a little longer than it is, since too much space would push its end onto the next page.
function textHeight(text, points, spacing) {
  const across = Math.max(1, Math.floor(bookTextSize().w / (points * 20 * 0.5)));
  return Math.max(1, Math.ceil(plainText(text).length / across)) * lineHeight(points, spacing);
}
function wordPage(page, P, heading, pb) {
  const o = exportOptions(),
    out = [],
    deep = bookTextSize().h,
    spacing = o.bookSpacing || 1.35,
    small = page.look === 'small',
    type = small ? 9 : o.bookSize || 11.5,
    leading = small ? 1.1 : spacing,
    gapped = page.align !== 'justify',
    lineSpace = lineHeight(type, leading),
    // [style, points, space above] of the parts a title page is made of.
    parts = {
      half: ['HalfTitle', 16, 0],
      title: ['Title', 24, 0],
      subtitle: ['Subtitle', 15, 0],
      author: ['PageText', type, 720],
      series: ['PageText', type, 240],
      publisher: ['PageText', type, 720],
      source: ['PageText', type, 240]
    },
    high = l => {
      const [, points, above] = parts[l.role] || ['', type, l.gap && gapped ? lineSpace : 0];
      return textHeight(l.t, points, l.role ? spacing : leading) + above + (l.role === 'title' ? 240 : 0);
    },
    tall = page.lines.reduce((n, l) => n + high(l), page.heading ? textHeight(page.heading, titleSize(), spacing) + 600 : 0),
    // A third of the way down is where chapter titles are unless they were moved.
    sink = {
      top: 0,
      third: 2880,
      middle: Math.max(0, Math.round((deep - tall) / 2)),
      foot: Math.max(0, deep - tall - lineSpace)
    }[page.at];
  if (page.kind === 'contents') {
    if (page.heading) out.push(P('ContentsHeading', page.heading, { plain: 1, pb, before: sink }));
    return [...out, ...wordContents(page.lines, out.length ? {} : { pb, before: sink })];
  }
  if (page.heading) out.push(heading(page.heading, { nopb: !pb, before: sink }));
  let prose = false,
    used = sink;
  for (const l of page.lines) {
    const role = parts[l.role],
      flows = !gapped && !role && l.st === 'Body',
      al = l.al || (page.align === 'left' ? '' : page.align),
      start = out.length ? {} : { pb };
    let above = role ? role[2] : l.gap && gapped ? lineSpace : 0;
    used += high(l);
    // The publisher's name goes at the foot of the title page.
    if (l.role === 'publisher' && page.at !== 'foot') above = Math.max(720, 720 + deep - used - lineSpace);
    if (!out.length) above += sink;
    out.push(
      P(
        role
          ? role[0]
          : l.st === 'Sub'
            ? 'Heading2'
            : small
              ? 'Small'
              : page.look === 'italic'
                ? 'PageItalic'
                : !flows
                  ? 'PageText'
                  : prose
                    ? 'Body'
                    : 'First',
        l.t,
        {
          ...start,
          ...(above || !out.length ? { before: above } : {}),
          al: role || l.st !== 'Sub' || l.al ? al || (role ? 'left' : '') : '',
          italic: page.look === 'italic' && !role && l.st !== 'Sub',
          indent: flows && prose && page.look !== 'regular'
        }
      )
    );
    prose = flows;
  }
  return out;
}
// Word's own table of contents, already filled in with the headings. Word looks up the page numbers when it opens
// the file, or with Update Field on the right-click menu.
function wordContents(entries, start) {
  const field = (code, inside) =>
    '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ' +
    code +
    ' </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>' +
    inside +
    '<w:r><w:fldChar w:fldCharType="end"/></w:r>';
  const [before, after] = field('TOC \\o "1-1" \\h \\z', '|').split('|');
  return entries.map(
    (l, i) =>
      '<w:p><w:pPr><w:pStyle w:val="TOC1"/>' +
      (i || !start.pb ? '' : '<w:pageBreakBefore/>') +
      (i || start.before == null ? '' : '<w:spacing w:before="' + start.before + '"/>') +
      '</w:pPr>' +
      (i ? '' : before) +
      '<w:hyperlink w:anchor="_Toc' +
      (i + 1) +
      '" w:history="1"><w:r><w:t xml:space="preserve">' +
      escapeXml(plainText(l.t)) +
      '</w:t></w:r><w:r><w:tab/></w:r>' +
      field('PAGEREF _Toc' + (i + 1) + ' \\h', '') +
      '</w:hyperlink>' +
      (i < entries.length - 1 ? '' : after) +
      '</w:p>'
  );
}
// Groups pages into Word sections. A section is what can start on a right-hand page, leaving the page before it
// blank, and what can have page numbers of its own or a first page without a header. The other pages follow with a
// page break.
function wordSections(pages, P, heading, afterStory) {
  const out = [];
  for (const page of pages) {
    const last = out[out.length - 1],
      number = afterStory ? 'page' : page.roman ? 'roman' : '',
      fresh = !last || afterStory || page.recto || last.number !== number,
      into = fresh ? { recto: page.recto, number, front: !afterStory, paras: [] } : last;
    if (fresh) out.push(into);
    into.paras.push(...wordPage(page, P, heading, !fresh));
    into.contents = into.contents || page.kind === 'contents';
  }
  return out;
}
// A section's settings go in its last paragraph, and the last section's at the end of the document. With headers, the
// story and the pages after it have the author on left-hand pages and the title on right-hand ones, and none on the page
// a chapter opens on.
function joinSections(sections, pageSetup, headers) {
  const part = (kind, type, id) => '<w:' + kind + 'Reference w:type="' + type + '" r:id="' + id + '"/>';
  return sections
    .map((x, i) => {
      const number = x.number ? 'rId3' : 'rId5',
        headed = headers && !x.front,
        settings =
        '<w:sectPr>' +
        (headed ? part('header', 'even', 'rId6') + part('header', 'default', 'rId7') + part('header', 'first', 'rId8') : '') +
        (headers ? part('footer', 'even', number) : '') +
        part('footer', 'default', number) +
        (headed ? part('footer', 'first', number) : '') +
        (i ? '<w:type w:val="' + (x.recto ? 'oddPage' : 'nextPage') + '"/>' : '') +
        pageSetup +
        (x.start ? '<w:pgNumType w:start="1"/>' : x.front ? '<w:pgNumType w:fmt="lowerRoman"/>' : '') +
        (headed ? '<w:titlePg/>' : '') +
        '</w:sectPr>';
      if (i === sections.length - 1) return x.paras.join('') + settings;
      const last = x.paras[x.paras.length - 1];
      return x.paras.slice(0, -1).join('') + last.replace('</w:pPr>', () => settings + '</w:pPr>');
    })
    .join('');
}
// An ornament in a line of text. Word measures pictures in English Metric Units, 12,700 to the point.
function wordPicture(art, rel, id) {
  const points = exportOptions().bookSize || 11.5,
    size = [art.wide, art.high].map(n => Math.round(n * points * 12700)),
    extent = '="' + size[0] + '" cy="' + size[1] + '"/>';
  return (
    '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx' +
    extent +
    '<wp:docPr id="' +
    id +
    '" name="Ornament ' +
    id +
    '" descr="Ornament"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' +
    id +
    '" name="Ornament"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' +
    rel +
    '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx' +
    extent +
    '</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'
  );
}
// `art` is the ornaments, from exportOrnaments, which takes a moment to draw them. Without one, scenes are parted by text.
function docxPackage(preset, art = {}) {
  const o = exportOptions(),
    ms = preset === 'ms',
    z = new JSZip(),
    W =
      'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
    DRAWING =
      ' xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"',
    R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    T = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  const font = ms ? 'Times New Roman' : o.bookFont || 'Georgia',
    C = '<w:jc w:val="center"/>',
    // How chapter titles and the headings of the other pages are set in the book.
    titled = ms ? C : '<w:jc w:val="' + titleAlign() + '"/>',
    titleType = ms
      ? ''
      : (o.titleStyle === 'italic' ? '<w:i/>' : o.titleStyle === 'caps' ? '<w:smallCaps/>' : '') + '<w:sz w:val="' + titleSize() * 2 + '"/>',
    headers = ms ? null : pageHeaders();
  const st = (id, name, p, r) =>
    '<w:style w:type="paragraph" w:styleId="' +
    id +
    '"><w:name w:val="' +
    name +
    '"/>' +
    (id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>') +
    '<w:pPr>' +
    p +
    '</w:pPr><w:rPr>' +
    r +
    '</w:rPr></w:style>';
  // Word's file format fixes the order of paragraph settings: keepNext, pageBreakBefore, framePr, tabs, spacing, ind,
  // jc, textAlignment, outlineLvl. Strict readers reject any other order.
  const leading =
    !ms && o.dropCaps ? '<w:spacing w:line="' + exactLeading() + '" w:lineRule="exact"/>' : '';
  const styles =
    '<w:styles ' +
    W +
    '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' +
    font +
    '" w:hAnsi="' +
    font +
    '" w:cs="' +
    font +
    '"/><w:sz w:val="' +
    (ms ? 24 : Math.round((o.bookSize || 11.5) * 2)) +
    '"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault></w:docDefaults>' +
    st(
      'Normal',
      'Normal',
      '<w:spacing w:after="0" w:line="' +
        (ms ? 480 : Math.round(240 * (o.bookSpacing || 1.35))) +
        '" w:lineRule="auto"/>',
      ''
    ) +
    st(
      'Body',
      'Body Text',
      leading + '<w:ind w:firstLine="' + (ms ? 720 : 432) + '"/>' + (ms ? '' : '<w:jc w:val="both"/>'),
      ''
    ) +
    st('First', 'First Paragraph', ms ? '<w:ind w:firstLine="720"/>' : leading + '<w:jc w:val="both"/>', '') +
    st('Center', 'Centered', C, '') +
    st(
      'Contact',
      'Contact',
      '<w:tabs><w:tab w:val="right" w:pos="9360"/></w:tabs><w:spacing w:line="240" w:lineRule="auto"/>',
      ''
    ) +
    st(
      'Title',
      'Title',
      '<w:spacing w:before="' + (ms ? 3600 : 2880) + '" w:after="240"/>' + C,
      ms ? '' : '<w:sz w:val="48"/>'
    ) +
    st('Subtitle', 'Subtitle', C, '<w:i/>' + (ms ? '' : '<w:sz w:val="30"/>')) +
    st(
      'Heading1',
      'heading 1',
      '<w:keepNext/><w:pageBreakBefore/><w:spacing w:before="' +
        (ms ? 2880 : titleDrop()) +
        '" w:after="' +
        (ms ? 480 : 600) +
        '"/>' +
        titled +
        '<w:outlineLvl w:val="0"/>',
      titleType
    ) +
    st(
      'Heading2',
      'heading 2',
      '<w:keepNext/><w:spacing w:before="240" w:after="240"/>' + C + '<w:outlineLvl w:val="1"/>',
      ms ? '' : '<w:smallCaps/>'
    ) +
    st(
      'ChapterSubtitle',
      'Chapter Subtitle',
      '<w:keepNext/><w:spacing w:after="' + (ms ? 480 : 600) + '"/>' + titled,
      '<w:i/>' + (ms ? '' : '<w:sz w:val="' + subtitleSize() * 2 + '"/>')
    ) +
    (ms
      ? ''
      : st('HalfTitle', 'Half Title', '<w:spacing w:before="2880"/>' + C, '<w:sz w:val="32"/>') +
        st('PageText', 'Page Text', '', '') +
        st('PageItalic', 'Page Text Italic', '', '<w:i/>') +
        st('ContentsHeading', 'Contents Heading', '<w:spacing w:before="2880" w:after="600"/>' + titled, titleType) +
        st('SceneBreak', 'Scene Break', '<w:spacing w:before="216" w:after="216"' + (art.scene ? ' w:line="240" w:lineRule="auto"' : '') + '/>' + C, '') +
        (art.title ? st('TitleOrnament', 'Title Ornament', '<w:keepNext/><w:spacing w:after="600" w:line="240" w:lineRule="auto"/>' + titled, '') : '') +
        st('Header', 'header', '<w:spacing w:line="240" w:lineRule="auto"/>' + C, '<w:caps/><w:spacing w:val="24"/><w:sz w:val="17"/>') +
        st('Footer', 'footer', '<w:spacing w:line="240" w:lineRule="auto"/>' + C, '<w:sz w:val="19"/>') +
        st(
          'TOC1',
          'toc 1',
          '<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="' + bookTextSize().w + '"/></w:tabs><w:spacing w:after="60"/>',
          ''
        )) +
    st(
      'Small',
      'Small Print',
      '<w:spacing w:line="' + (ms ? 480 : 264) + '" w:lineRule="auto"/>',
      ms ? '' : '<w:sz w:val="18"/>'
    ) +
    st('Synopsis', 'Synopsis', '', '<w:i/>') +
    (!ms && o.openingLine
      ? '<w:style w:type="character" w:customStyle="1" w:styleId="OpeningLine"><w:name w:val="Opening Line"/><w:rPr>' +
        (o.openingLine === 'caps' ? '<w:smallCaps/>' : '<w:b/>') +
        '</w:rPr></w:style>'
      : '') +
    '</w:styles>';
  const run = t => '<w:r><w:t xml:space="preserve">' + escapeXml(t) + '</w:t></w:r>';
  const P = (style, t, x = {}) =>
    '<w:p><w:pPr><w:pStyle w:val="' +
    style +
    '"/>' +
    (x.pb ? '<w:pageBreakBefore/>' : x.nopb ? '<w:pageBreakBefore w:val="0"/>' : '') +
    (x.frame ? '<w:framePr w:dropCap="drop" w:lines="2" w:wrap="around" w:vAnchor="text" w:hAnchor="text"/>' : '') +
    (x.before != null || x.after != null || x.line
      ? '<w:spacing' +
        (x.before != null ? ' w:before="' + x.before + '"' : '') +
        (x.after != null ? ' w:after="' + x.after + '"' : '') +
        (x.line ? ' w:line="' + x.line + '" w:lineRule="exact"' : '') +
        '/>'
      : '') +
    (x.indent ? '<w:ind w:firstLine="432"/>' : '') +
    (x.al ? '<w:jc w:val="' + (x.al === 'justify' ? 'both' : x.al) + '"/>' : '') +
    (x.frame ? '<w:textAlignment w:val="baseline"/>' : '') +
    '</w:pPr>' +
    (x.mark ? '<w:bookmarkStart w:id="' + x.mark + '" w:name="_Toc' + x.mark + '"/>' : '') +
    (x.raw || (x.plain ? run(t) : docxRuns(t, 'Body', x.italic))) +
    (x.mark ? '<w:bookmarkEnd w:id="' + x.mark + '"/>' : '') +
    '</w:p>';
  const pg = ms
    ? '<w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>'
    : bookPageSetup();
  const front = [];
  // Headings are bookmarked in the order they come, which is how the contents page points to them.
  let marks = 0;
  const heading = (t, more) => P('Heading1', t, { plain: 1, mark: ms ? 0 : ++marks, ...more });
  if (ms) {
    const wc = titlePageWords(),
      name = o.legal || o.author || 'Author Name';
    front.push(
      P('Contact', '', {
        raw: run(name) + '<w:r><w:tab/></w:r>' + run(wc)
      })
    );
    lines(o.address)
      .concat(lines(o.phone), lines(o.email))
      .forEach(l =>
        front.push(
          P('Contact', l, {
            plain: 1
          })
        )
      );
    front.push(
      P('Title', (o.title || 'Untitled').toUpperCase(), {
        plain: 1
      }),
      P('Center', 'by ' + (o.author || name), {
        plain: 1
      })
    );
  }
  exportNotes = [];
  const sections = ms ? [] : wordSections(pagesIn('print', 'front'), P, heading);
  let first = true,
    firstHead = true,
    body = [],
    pictures = 0;
  // In the book each chapter is a section: it can start on a right-hand page, and the page it opens on has no header.
  // Chapter One is page 1, on a right-hand page.
  const chapterStarts = titled => {
    if (ms) return;
    body = [];
    sections.push({ recto: firstHead || chaptersStartRight(), number: 'page', start: firstHead, paras: body });
    // Text without a title over it starts where the title would.
    firstHead = false;
    if (!titled && titleDrop()) body.push(P('PageText', '', { line: titleDrop() }));
  };
  const story = blocks(false, exportNotes);
  for (const [i, [s, t, starts, al, opens]] of story.entries()) {
    if (starts || !(ms || sections.some(x => x.start))) chapterStarts(s === 'Heading1');
    const pb = ms && starts;
    if (s === 'Heading1' || s === 'ChapterSubtitle') {
      // The subtitle goes between the title and the ornament.
      const over = s === 'Heading1' && !!story[i + 1] && story[i + 1][0] === 'ChapterSubtitle',
        ornate = art.title && !ms && !over,
        after = over ? (ms ? 0 : 120) : ornate ? 160 : null;
      body.push(
        s === 'Heading1'
          ? heading(t, { nopb: !ms || firstHead, after })
          : P(s, t, { plain: 1, pb: pb && !firstHead, after })
      );
      if (ornate) body.push(P('TitleOrnament', '', { raw: wordPicture(art.title, 'rId10', ++pictures) }));
      firstHead = false;
      first = true;
      continue;
    }
    if (s === 'Heading2') {
      body.push(
        P('Heading2', t, {
          plain: 1
        })
      );
      first = true;
      continue;
    }
    if (s === 'Break') {
      body.push(
        ms
          ? P('Center', '#', { plain: 1 })
          : art.scene
            ? P('SceneBreak', '', { raw: wordPicture(art.scene, 'rId9', ++pictures) })
            : P('SceneBreak', breakText(), breakText() ? { plain: 1 } : { before: 0, after: 0 })
      );
      first = true;
      continue;
    }
    if (s === 'Synopsis') {
      body.push(P('Synopsis', t));
      continue;
    }
    if (opens && opens.cap && !ms) {
      const { cap, rest } = splitDropCap(opens.line ? openingRuns(t, wordOpeningEnd(t, true)) : t),
        shape = wordDropCap(cap.t),
        next = story[i + 1],
        short = shape.oneLine(rest.map(r => r.t).join(''), opens.line && o.openingLine),
        // After an opening of one line, the next paragraph starts beside the letter and needs no indent.
        beside = !!next && next[0] === 'Body' && !next[2];
      body.push(
        P('First', '', {
          frame: true,
          before: 0,
          line: shape.leading * 2 - 1,
          raw:
            '<w:r><w:rPr>' +
            (cap.opening ? '<w:rStyle w:val="OpeningLine"/>' : '') +
            (cap.b ? '<w:b/>' : '') +
            (cap.i ? '<w:i/>' : '') +
            '<w:position w:val="-' +
            shape.lower +
            '"/><w:sz w:val="' +
            shape.points * 2 +
            '"/></w:rPr><w:t xml:space="preserve">' +
            escapeXml(cap.t) +
            '</w:t></w:r>'
        }),
        P('First', '', {
          al,
          pb: pb && !firstHead,
          after: short && !beside ? shape.leading : null,
          raw: wordRuns(rest)
        })
      );
      if (pb) firstHead = false;
      first = short && beside;
      continue;
    }
    body.push(
      P(s === 'Sub' ? 'Heading2' : s === 'List' ? 'Body' : first ? 'First' : 'Body', t, {
        al,
        pb: pb && !firstHead,
        raw: opens && !ms ? wordRuns(openingRuns(t, wordOpeningEnd(t))) : ''
      })
    );
    if (pb) firstHead = false;
    first = false;
  }
  if (ms && o.theEnd !== false && endsTheBook())
    body.push(
      P('Center', 'THE END', {
        plain: 1,
        before: 480
      })
    );
  if (!ms) {
    sections.push(...wordSections(pagesIn('print', 'back'), P, heading, true));
    if (!sections.length) sections.push({ paras: [P('PageText', '')] });
  }
  const contents = sections.some(x => x.contents);
  // The byline, not the legal name: the header matches the name the book goes out under.
  const surname = (o.author || o.legal || 'Author').trim().split(/\s+/).pop(),
    key = (o.title || 'Untitled').toUpperCase().split(/\s+/).slice(0, 3).join(' ');
  const hf = ms
    ? '<w:hdr ' +
      W +
      '><w:p><w:pPr><w:spacing w:line="240" w:lineRule="auto"/><w:jc w:val="right"/></w:pPr>' +
      run(surname + ' / ' + key + ' / ') +
      '<w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:hdr>'
    : '<w:ftr ' +
      W +
      '><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr><w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>';
  const part = ms ? 'header1.xml' : 'footer1.xml',
    // The book's headers: left-hand pages, right-hand pages, and the empty one of a page a chapter opens on.
    headerParts = headers ? [headers.left, headers.right, ''] : [],
    media = ['scene', 'title'].filter(place => art[place] && !ms);
  z.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      (media.length ? '<Default Extension="png" ContentType="image/png"/>' : '') +
      '<Override PartName="/word/document.xml" ContentType="' +
      T +
      'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' +
      T +
      'styles+xml"/><Override PartName="/word/settings.xml" ContentType="' +
      T +
      'settings+xml"/><Override PartName="/word/' +
      part +
      '" ContentType="' +
      T +
      (ms ? 'header' : 'footer') +
      '+xml"/>' +
      (ms ? '' : '<Override PartName="/word/footer2.xml" ContentType="' + T + 'footer+xml"/>') +
      headerParts.map((x, i) => '<Override PartName="/word/header' + (i + 1) + '.xml" ContentType="' + T + 'header+xml"/>').join('') +
      (exportNotes.length
        ? '<Override PartName="/word/footnotes.xml" ContentType="' + T + 'footnotes+xml"/>'
        : '') +
      '</Types>'
  );
  z.file(
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' +
      R +
      '/officeDocument" Target="word/document.xml"/></Relationships>'
  );
  z.file(
    'word/_rels/document.xml.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' +
      R +
      '/styles" Target="styles.xml"/><Relationship Id="rId2" Type="' +
      R +
      '/settings" Target="settings.xml"/><Relationship Id="rId3" Type="' +
      R +
      '/' +
      (ms ? 'header' : 'footer') +
      '" Target="' +
      part +
      '"/>' +
      (ms ? '' : '<Relationship Id="rId5" Type="' + R + '/footer" Target="footer2.xml"/>') +
      headerParts.map((x, i) => '<Relationship Id="rId' + (i + 6) + '" Type="' + R + '/header" Target="header' + (i + 1) + '.xml"/>').join('') +
      media.map(place => '<Relationship Id="' + (place === 'scene' ? 'rId9' : 'rId10') + '" Type="' + R + '/image" Target="media/' + place + '.png"/>').join('') +
      (exportNotes.length
        ? '<Relationship Id="rId4" Type="' + R + '/footnotes" Target="footnotes.xml"/>'
        : '') +
      '</Relationships>'
  );
  z.file('word/styles.xml', styles);
  if (exportNotes.length) z.file('word/footnotes.xml', wordFootnotesPart(W));
  // With a contents page, Word offers to fill in the page numbers when it opens the file.
  z.file(
    'word/settings.xml',
    '<w:settings ' +
      W +
      '>' +
      (ms ? '' : '<w:mirrorMargins/>') +
      (headers ? '<w:evenAndOddHeaders/>' : '') +
      (contents ? '<w:updateFields w:val="true"/>' : '') +
      '</w:settings>'
  );
  z.file('word/' + part, hf);
  // Pages without a number have a footer with nothing in it.
  if (!ms) z.file('word/footer2.xml', '<w:ftr ' + W + '><w:p/></w:ftr>');
  headerParts.forEach((t, i) =>
    z.file('word/header' + (i + 1) + '.xml', '<w:hdr ' + W + '><w:p><w:pPr><w:pStyle w:val="Header"/></w:pPr>' + (t ? run(t) : '') + '</w:p></w:hdr>')
  );
  media.forEach(place => z.file('word/media/' + place + '.png', art[place].png, { base64: true }));
  z.file(
    'word/document.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' +
      W +
      (media.length ? DRAWING : '') +
      '><w:body>' +
      (ms
        ? front.join('') +
          '<w:p><w:pPr><w:sectPr>' +
          pg +
          '</w:sectPr></w:pPr></w:p>' +
          wordFootnoteReferences(body.join('')) +
          '<w:sectPr><w:headerReference w:type="default" r:id="rId3"/>' +
          pg +
          '<w:pgNumType w:start="1"/></w:sectPr>'
        : wordFootnoteReferences(joinSections(sections, pg, headers))) +
      '</w:body></w:document>'
  );
  return z;
}
async function epubPackage() {
  const o = exportOptions(),
    z = new JSZip(),
    art = await exportOrnaments('ebook'),
    media = Object.keys(art),
    // Beside the text, a width in ems grows and shrinks with the size the reader chooses.
    picture = (place, alt) => '<img src="' + place + '.png" alt="' + alt + '" style="width:' + inEms(art[place].wide) + '"/>';
  if (!o.uid)
    setExportOption(
      'uid',
      crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString(16) + '-' + Math.random().toString(16).slice(2)
    );
  z.file('mimetype', 'application/epub+zip', {
    compression: 'STORE'
  });
  z.file(
    'META-INF/container.xml',
    '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'
  );
  const X = t => escapeXml(String(t)).replace(/"/g, '&quot;'),
    inline = t => inlineRuns(parseInline(t)),
    inlineRuns = runs =>
      runs
        .map(r => {
          let x = X(r.t);
          if (r.s) x = '<s>' + x + '</s>';
          if (r.u) x = '<u>' + x + '</u>';
          if (r.i) x = '<em>' + x + '</em>';
          if (r.b) x = '<strong>' + x + '</strong>';
          if (r.past) x = '<span class="text">' + x + '</span>';
          return x;
        })
        .join('')
        .replace(FOOTNOTE_PLACEHOLDER, (mark, k) => {
          noteHome[k] = curDoc.id;
          return (
            '<a epub:type="noteref" role="doc-noteref" href="notes.xhtml#note-' +
            k +
            '" id="ref-' +
            k +
            '"><sup>' +
            k +
            '</sup></a>'
          );
        });
  const page = (title, b) =>
    '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en"><head><meta charset="utf-8"/><title>' +
    X(title) +
    '</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>' +
    b +
    '</body></html>';
  const docs = [],
    noteHome = {}, // the page each footnote number is on, by note number
    X1 = t => X(plainText(t));
  let curDoc = null,
    n = 0,
    first = true;
  // The pages before and after the story. Each is a file of its own, named after what it is.
  const addPages = side => {
    for (const p of pagesIn('ebook', side)) {
      const id = startingPage(p.id) ? p.kind : p.id,
        head = p.heading ? '<h2>' + X(p.heading) + '</h2>' : '';
      // The contents page is the file that every EPUB has for its contents, put in with the other pages.
      if (p.kind === 'contents') {
        docs.push({ id: 'nav', title: p.heading || 'Contents', head });
        continue;
      }
      curDoc = { id };
      let prose = false;
      const body = p.lines
        .map(l => {
          if (l.role === 'title') return '<h1>' + X1(l.t) + '</h1>';
          const flows = p.align === 'justify' && !l.role && l.st === 'Body',
            cls = l.role || (l.st === 'Sub' ? '' : flows ? (prose ? '' : 'first') : l.st === 'List' ? 'list' : 'line'),
            tag = l.st === 'Sub' ? 'h3' : 'p';
          prose = flows;
          return (
            '<' +
            tag +
            (cls || (l.gap && !flows) ? ' class="' + (cls + (l.gap && !flows ? ' gap' : '')).trim() + '"' : '') +
            (l.al ? ' style="text-align:' + l.al + '"' : '') +
            '>' +
            inline(l.t) +
            '</' +
            tag +
            '>'
          );
        })
        .join('');
      docs.push({
        id,
        title: p.heading || pageName(p.id),
        b:
          '<section' +
          (PAGE_KINDS[p.kind].epub ? ' epub:type="' + PAGE_KINDS[p.kind].epub + '"' : '') +
          ' class="' +
          [p.heading ? 'headed' : 'page', 'at-' + p.at, 'al-' + p.align, p.look].join(' ') +
          '">' +
          head +
          body +
          '</section>',
        toc: p.heading ? 1 : 0
      });
    }
    curDoc = null;
    first = true;
  };
  const start = title => {
    n++;
    const d = {
      id: 'ch' + n,
      title: title || 'Chapter ' + n,
      h: title || '',
      parts: [],
      toc: 1
    };
    Object.defineProperty(d, 'b', {
      get() {
        return (
          '<section epub:type="chapter" class="chapter">' +
          (d.h ? '<h2' + (d.sub || art.title ? ' class="over"' : '') + '>' + X(d.h) + '</h2>' : '') +
          (d.sub ? '<p class="chapter-subtitle' + (art.title ? ' over' : '') + '">' + X(d.sub) + '</p>' : '') +
          ((d.h || d.sub) && art.title ? '<p class="under">' + picture('title', '') + '</p>' : '') +
          d.parts.join('') +
          '</section>'
        );
      }
    });
    docs.push(d);
    curDoc = d;
    first = true;
  };
  exportNotes = [];
  addPages('front');
  for (const [s, t, pb, al, opens] of blocks(false, exportNotes)) {
    if (s === 'Heading1') {
      start(t);
      continue;
    }
    if (!curDoc || pb) start('');
    if (s === 'ChapterSubtitle') {
      curDoc.sub = t;
      continue;
    }
    const st = al ? ' style="text-align:' + al + '"' : '';
    if (s === 'Heading2') {
      curDoc.parts.push('<h3>' + X(t) + '</h3>');
      first = true;
    } else if (s === 'Break') {
      curDoc.parts.push('<p class="sep">' + (art.scene ? picture('scene', 'Scene break') : X(breakText()) || '\u00a0') + '</p>');
      first = true;
    } else if (s === 'Synopsis') curDoc.parts.push('<p class="syn">' + inline(t) + '</p>');
    else if (s === 'Sub') {
      curDoc.parts.push('<h3' + st + '>' + inline(t) + '</h3>');
      first = true;
    } else if (opens && opens.cap) {
      const { cap, rest } = splitDropCap(opens.line ? openingRuns(t) : t);
      curDoc.parts.push(
        '<p class="first' +
          (opens.line ? ' opens' : '') +
          '"' +
          st +
          '><span class="cap">' +
          inlineRuns([cap]) +
          '</span>' +
          // The space after a word of one letter would be lost beside the large letter.
          inlineRuns(rest).replace(/^(<[^>]+>)*\s/, '$1\u00a0') +
          '</p>'
      );
      // A paragraph beside the letter has no indent. This one is short enough to leave room for it on any screen.
      first = plainText(t).length < 30;
    } else {
      curDoc.parts.push(
        '<p class="' + (s === 'List' ? 'list' : first ? 'first' : '') + (opens ? ' opens' : '') + '"' + st + '>' + (opens ? inlineRuns(openingRuns(t)) : inline(t)) + '</p>'
      );
      first = false;
    }
  }
  addPages('back');
  // Titles were one and a half times the size of the text before their size could be chosen.
  const em = n => Math.round(n * 100) / 100 + 'em',
    heading =
      'font-size:' +
      em((1.5 * titleSize()) / TITLE_SIZE) +
      ';margin:' +
      em((3 * titleDrop()) / 2880) +
      ' 0 1.5em;text-align:' +
      titleAlign() +
      (o.titleStyle === 'italic' ? ';font-style:italic' : o.titleStyle === 'caps' ? ';font-variant:small-caps' : ''),
    look = o.openingLine === 'caps' ? ['font-variant:small-caps', 'font-variant:normal'] : ['font-weight:bold', 'font-weight:normal'];
  const css = [
    'body{font-family:serif;line-height:1.5;margin:0 5%}p{margin:0;text-indent:1.4em}',
    'p.first,p.sep,p.under,p.list,p.syn,p.line,p.note,.al-center p,.al-left p,.al-right p{text-indent:0}',
    'p.sep{text-align:center;margin:1em 0}h1,h2{font-weight:normal;text-align:center}h1{font-size:2em;margin:0 0 .4em}h2{' + heading + '}h3{text-align:center;font-variant:small-caps;font-weight:normal;margin:1.5em 0 1em}',
    '.cap{float:left;font-size:3.2em;line-height:.8;margin:.08em .06em -.1em 0}p.sep,h3{clear:left}.opens::first-line,.opens .cap{' + look[0] + '}.opens .text{' + look[1] + '}',
    'h2.over{margin-bottom:.5em}p.chapter-subtitle{text-indent:0;text-align:' +
      titleAlign() +
      ';font-style:italic;font-size:' +
      em(Math.max(1, titleSize() / TITLE_SIZE)) +
      ';margin:0 0 2em}p.chapter-subtitle.over{margin-bottom:.8em}',
    ...(media.length ? ['p img{max-width:100%;height:auto}p.under{text-align:' + titleAlign() + ';margin:0 0 2em}'] : []),
    '.syn{font-style:italic}.list{margin-left:1.5em}p.note{margin-bottom:.6em}sup{line-height:0}',
    // Pages before and after the story.
    '.page.at-third{margin-top:30%}.page.at-middle{margin-top:40%}.page.at-foot{margin-top:50%}.headed.at-top h2{margin-top:0}.headed.at-middle h2{margin-top:6em}.headed.at-foot h2{margin-top:9em}',
    '.al-center p,.al-center h1{text-align:center}.al-left p,.al-left h1{text-align:left}.al-right p,.al-right h1{text-align:right}.al-center p.list,.al-right p.list{margin-left:0}',
    '.italic p{font-style:italic}.italic p em{font-style:normal}.italic p.source{font-style:normal}.small p{font-size:.8em}p.gap,p.source{margin-top:1em}',
    '.half{font-size:1.3em}.subtitle{font-style:italic;font-size:1.2em}.author{margin-top:2.5em}.series{margin-top:1em}.publisher{margin-top:4em}',
    'nav ol{list-style:none;padding:0;margin:0}nav li{margin:0 0 .5em}'
  ].join('');
  z.file('OEBPS/style.css', css);
  media.forEach(place => z.file('OEBPS/' + place + '.png', art[place].png, { base64: true }));
  // Footnotes become endnotes on a Notes page at the end of the ebook.
  if (exportNotes.length)
    docs.push({
      id: 'notes',
      title: 'Notes',
      b:
        '<section epub:type="endnotes" role="doc-endnotes" class="chapter"><h2>Notes</h2>' +
        exportNotes
          .map((t, i) => {
            const k = i + 1,
              number = noteHome[k] ? '<a href="' + noteHome[k] + '.xhtml#ref-' + k + '">' + k + '.</a>' : k + '.';
            return '<p class="note" id="note-' + k + '">' + number + ' ' + lines(t).map(X).join('<br/>') + '</p>';
          })
          .join('') +
        '</section>',
      toc: 1
    });
  const contents = docs.find(d => d.id === 'nav');
  docs.forEach(d => d === contents || z.file('OEBPS/' + d.id + '.xhtml', page(d.title, d.b)));
  z.file(
    'OEBPS/nav.xhtml',
    page(
      contents ? contents.title : 'Contents',
      '<nav epub:type="toc" id="toc">' +
        (contents ? contents.head : '<h2>Contents</h2>') +
        '<ol>' +
        docs
          .filter(d => d.toc)
          .map(d => '<li><a href="' + d.id + '.xhtml">' + X(d.title) + '</a></li>')
          .join('') +
        '</ol></nav>'
    )
  );
  const mod = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  z.file(
    'OEBPS/content.opf',
    '<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="en"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">urn:uuid:' +
      X(exportOptions().uid) +
      '</dc:identifier><dc:title>' +
      X(o.title || 'Untitled') +
      '</dc:title>' +
      (o.author ? '<dc:creator>' + X(o.author) + '</dc:creator>' : '') +
      ((o.publisher || '').trim() ? '<dc:publisher>' + X(o.publisher.trim()) + '</dc:publisher>' : '') +
      '<dc:language>en</dc:language><meta property="dcterms:modified">' +
      mod +
      '</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="style.css" media-type="text/css"/>' +
      media.map(place => '<item id="' + place + '-ornament" href="' + place + '.png" media-type="image/png"/>').join('') +
      docs
        .filter(d => d !== contents)
        .map(d => '<item id="' + d.id + '" href="' + d.id + '.xhtml" media-type="application/xhtml+xml"/>')
        .join('') +
      '</manifest><spine>' +
      docs.map(d => '<itemref idref="' + d.id + '"/>').join('') +
      '</spine></package>'
  );
  return z;
}
async function downloadPackage(ext, make) {
  try {
    const z = await make();
    await saveFile(
      fileName(ext),
      await z.generateAsync(
        ext === '.epub'
          ? {
              type: 'blob',
              mimeType: 'application/epub+zip'
            }
          : {
              type: 'blob'
            }
      )
    );
  } catch (e) {
    toast('Export failed: ' + ((e && e.message) || e));
  }
}
function buildView(main) {
  const o = exportOptions(),
    ms = (o.preset || 'ms') === 'ms',
    page = h('div', {
      className: 'page'
    });
  const text = (k, label, tag = 'input', ph) =>
    h(
      'label',
      {},
      label,
      h(tag, {
        value: o[k] || '',
        placeholder: ph || '',
        rows: tag === 'textarea' ? 3 : undefined,
        oninput: e => setExportOption(k, e.target.value)
      })
    );
  const tick = (label, on, fn) =>
    h(
      'label',
      {
        className: 'ck'
      },
      h('input', {
        type: 'checkbox',
        checked: on,
        onchange: e => fn(e.target.checked)
      }),
      label
    );
  const tabs = barTabs(
    [
      ['ms', 'Manuscript for agents and publishers'],
      ['book', 'Book for self-publishing'],
      ['outline', 'Outline']
    ],
    o.preset || 'ms',
    k => {
      setExportOption('preset', k);
      render();
    }
  );
  drawScreen(main, screenBar(bookPicker(), tabs), page);
  // Redrawn by themselves when a chapter is ticked, so the keyboard stays where it is.
  const countLine = h('p', { className: 'muted' }),
    countChoice = tick('Count only the chapters included', o.countIncluded === true, v => {
      setExportOption('countIncluded', v);
      drawCount();
    }),
    drawCount = () => {
      countLine.textContent = 'Word count on the title page: ' + titlePageWords() + '.';
      countChoice.style.display = partOfBook() ? '' : 'none';
    };
  if (ms) drawCount();
  page.append(
    h(
      'p',
      {
        className: 'muted'
      },
      o.preset === 'outline'
        ? 'A synopsis of the book: each chapter with its scenes and their summaries, for planning or for a query package.'
        : ms
          ? 'Standard manuscript format: Times New Roman 12 pt, double-spaced, 1-inch margins, a title page with your contact details and word count, a Surname / TITLE / page header, chapters starting a third of the way down a new page, # for scene breaks.'
          : 'A print interior in Word at the page size you choose, plus an EPUB ebook, with the pages before and after the story and numbered pages from Chapter 1.'
    )
  );
  if (o.preset === 'outline') {
    page.append(...outlineExportControls());
    return;
  }
  if (ms)
    page.append(
      h(
        'h3',
        {
          className: 'sec'
        },
        'Title page'
      ),
      text('title', 'Title'),
      text('author', 'Byline (the name the book is published under)'),
      text('legal', 'Legal name, if different'),
      text('address', 'Mailing address', 'textarea'),
      text('phone', 'Phone'),
      text('email', 'Email'),
      countLine,
      countChoice
    );
  else {
    const list = format =>
      ['front', 'back']
        .flatMap(side => pagesIn(format, side, true))
        .map(p => pageName(p.id))
        .join(', ') || 'none';
    page.append(
      h('h3', { className: 'sec' }, 'Front and back matter'),
      h('p', {}, h('strong', {}, 'Print: '), list('print') + '.', h('br'), h('strong', {}, 'Ebook: '), list('ebook') + '.'),
      h('div', {}, makeButton('Set up the pages\u2026', () => openBookPages()))
    );
  }
  page.append(
    h(
      'h3',
      {
        className: 'sec'
      },
      'Body'
    ),
    tick('Chapter titles', o.chapters, v => setExportOption('chapters', v)),
    tick('Scene titles', o.scenes, v => setExportOption('scenes', v)),
    tick('Scene summaries', o.synopsis, v => setExportOption('synopsis', v)),
    tick('Scene purposes', o.purpose, v => setExportOption('purpose', v)),
    ...(ms ? [tick('End with THE END', o.theEnd !== false, v => setExportOption('theEnd', v))] : []),
    h(
      'h3',
      {
        className: 'sec'
      },
      'Chapters to include'
    ),
    ...bookChapters().map(c =>
      tick(c.name, !(o.skip || []).includes(c.id), v => {
        const rest = (exportOptions().skip || []).filter(x => x !== c.id);
        setExportOption('skip', v ? rest : [...rest, c.id]);
        if (ms) drawCount();
      })
    ),
    ...exportFormatControls(ms),
    h(
      'div',
      {
        className: 'dact'
      },
      makeButton('Preview in Page view', () => {
        pvMode = ms ? 'ms' : 'book';
        view = 'Pages';
        render();
      }),
      ...(canDownload
        ? (ms
            ? [
                makeButton(
                  'Download manuscript (.docx)',
                  () => downloadPackage('.docx', () => docxPackage('ms')),
                  'on'
                )
              ]
            : [
                makeButton('Download EPUB ebook', () => downloadPackage('.epub', epubPackage)),
                makeButton(
                  'Download print interior (.docx)',
                  () => downloadPackage('.docx', async () => docxPackage('book', await exportOrnaments('print'))),
                  'on'
                )
              ]
          ).concat([makeButton('Download Markdown', () => saveFile(fileName('.md'), markdown()))])
        : [h('p', {}, 'Downloads are unavailable here.')])
    )
  );
}
