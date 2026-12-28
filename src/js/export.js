// Export (manuscript, book, EPUB, Markdown) and importing drafts.
'use strict';

// Exported files hold no entries for their folders, which some upload services refuse.
JSZip.defaults.createFolders = false;

async function readDocx(file) {
  const z = await JSZip.loadAsync(await file.arrayBuffer()),
    x = await z.file('word/document.xml').async('string'),
    out = [];
  for (const p of x.match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []) {
    const st = ((p.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, ''),
      parts = [];
    for (const r of p.match(/<w:r[ >][\s\S]*?<\/w:r>/g) || []) {
      const txt = unesc(
        (r.match(/<w:t[^>]*>[\s\S]*?<\/w:t>/g) || []).map(s => s.replace(/<[^>]+>/g, '')).join('')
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
    const t = formatLine(parts).trim();
    if (!t || st === 'title') continue;
    out.push([st === 'heading1' ? 'h1' : st === 'heading2' ? 'h2' : 'p', t]);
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
    else if (k === 'h2') newSc(plainText(t));
    else if (isSep(t)) scene = null;
    else {
      if (!scene) newSc();
      records[scene].text += (records[scene].text ? '\n\n' : '') + t;
    }
  }
  return [nc, ns];
}
const docxRuns = (t, st) =>
  (/^(Body|List|Sub)$/.test(st)
    ? parseInline(t)
    : [
        {
          t
        }
      ]
  )
    .map(
      r =>
        '<w:r>' +
        (r.b || r.i || r.u || r.s
          ? '<w:rPr>' +
            (r.b ? '<w:b/>' : '') +
            (r.i ? '<w:i/>' : '') +
            (r.u ? '<w:u w:val="single"/>' : '') +
            (r.s ? '<w:strike/>' : '') +
            '</w:rPr>'
          : '') +
        '<w:t xml:space="preserve">' +
        escapeXml(r.t) +
        '</w:t></w:r>'
    )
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
function blocks(wholeBook) {
  const o = exportOptions(),
    out = [];
  exportNotes = [];
  let brk = false;
  const put = (style, t) =>
    String(t || '')
      .split('\n')
      .filter(x => x.trim())
      .forEach(x => {
        out.push([style, x.trim(), brk && out.length > 0]);
        brk = false;
      });
  const putBody = t =>
    String(t || '')
      .split('\n')
      .filter(x => x.trim())
      .forEach(x => {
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
        out.push([st, x.trim(), brk && out.length > 0, al]);
        brk = false;
      });
  put('Title', o.title);
  put('Center', o.author);
  brk = true;
  put('Center', o.rights);
  brk = true;
  put('Center', o.dedication);
  bookChapters()
    .filter(c => wholeBook || !(o.skip || []).includes(c.id))
    .forEach(c => {
      brk = true;
      if (o.chapters) put('Heading1', chapterHeading(c, chapterNumber(c)));
      recordsOf('scene')
        .filter(s => s.parent === c.id)
        .forEach((s, i) => {
          if (i) put('Center', o.sep);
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
const markdown = () =>
  markdownFootnotes(
    blocks()
      .map(([s, t, pb, al]) => {
        const x =
          (s === 'Title' || s === 'Heading1' ? '# ' : s === 'Heading2' ? '## ' : s === 'Sub' ? '### ' : '') +
          t;
        return al ? '<p align="' + al + '">' + x + '</p>' : x;
      })
      .join('\n\n')
  );
const escapeXml = t =>
  t
    .replace(/[\x00-\x08\x0B-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
function bodyBlocks(wholeBook) {
  const bl = blocks(wholeBook);
  let i = 0;
  while (i < bl.length && (bl[i][0] === 'Title' || bl[i][0] === 'Center')) i++;
  return bl.slice(i);
}
// Some of the book's chapters are left out of the export.
const partOfBook = () => bookChapters().some(c => (exportOptions().skip || []).includes(c.id));
// Words for the manuscript's title page: the whole book, unless the author asked to count only what is included.
// This builds the blocks again, which resets exportNotes, so call it before the blocks being exported.
const titlePageWords = () => {
  const n = bodyBlocks(exportOptions().countIncluded !== true)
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
const COPYRIGHT_TEMPLATE = o =>
  'Copyright \u00a9 ' +
  new Date().getFullYear() +
  ' ' +
  (o.author || 'Author Name') +
  '\nAll rights reserved.\n\nThis is a work of fiction. Names, characters, places and incidents are products of the author\u2019s imagination or are used fictitiously. Any resemblance to actual persons, living or dead, or to events or locales is coincidental.\n\nNo part of this book may be reproduced in any form without written permission from the author, except for brief quotations in a review.\n\nISBN \n\nFirst edition';
function docxPackage(preset) {
  const o = exportOptions(),
    ms = preset === 'ms',
    z = new JSZip(),
    W =
      'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
    R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    T = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  const font = ms ? 'Times New Roman' : o.bookFont || 'Georgia',
    C = '<w:jc w:val="center"/>';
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
  // Word's file format fixes the order of paragraph settings: keepNext, pageBreakBefore, tabs, spacing, ind, jc,
  // outlineLvl. Strict readers reject any other order.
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
      '<w:ind w:firstLine="' + (ms ? 720 : 432) + '"/>' + (ms ? '' : '<w:jc w:val="both"/>'),
      ''
    ) +
    st('First', 'First Paragraph', ms ? '<w:ind w:firstLine="720"/>' : '<w:jc w:val="both"/>', '') +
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
      '<w:keepNext/><w:pageBreakBefore/><w:spacing w:before="2880" w:after="' +
        (ms ? 480 : 600) +
        '"/>' +
        C +
        '<w:outlineLvl w:val="0"/>',
      ms ? '' : '<w:sz w:val="32"/>'
    ) +
    st(
      'Heading2',
      'heading 2',
      '<w:keepNext/><w:spacing w:before="240" w:after="240"/>' + C + '<w:outlineLvl w:val="1"/>',
      ms ? '' : '<w:smallCaps/>'
    ) +
    st('Front', 'Front Matter', '<w:pageBreakBefore/><w:spacing w:before="2880"/>' + C, '') +
    st(
      'Small',
      'Small Print',
      '<w:spacing w:line="' + (ms ? 480 : 264) + '" w:lineRule="auto"/>',
      ms ? '' : '<w:sz w:val="18"/>'
    ) +
    st('Synopsis', 'Synopsis', '', '<w:i/>') +
    '</w:styles>';
  const run = t => '<w:r><w:t xml:space="preserve">' + escapeXml(t) + '</w:t></w:r>';
  const P = (style, t, x = {}) =>
    '<w:p><w:pPr><w:pStyle w:val="' +
    style +
    '"/>' +
    (x.pb ? '<w:pageBreakBefore/>' : x.nopb ? '<w:pageBreakBefore w:val="0"/>' : '') +
    (x.before ? '<w:spacing w:before="' + x.before + '"/>' : '') +
    (x.al ? '<w:jc w:val="' + (x.al === 'justify' ? 'both' : x.al) + '"/>' : '') +
    '</w:pPr>' +
    (x.raw || (x.plain ? run(t) : docxRuns(t, 'Body'))) +
    '</w:p>';
  const pg = ms
    ? '<w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>'
    : bookPageSetup();
  const brk = '<w:p><w:pPr><w:sectPr>' + pg + '</w:sectPr></w:pPr></w:p>',
    front = [],
    body = [];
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
  } else {
    front.push(
      P('Title', o.title || 'Untitled', {
        plain: 1
      })
    );
    if (o.subtitle)
      front.push(
        P('Subtitle', o.subtitle, {
          plain: 1
        })
      );
    front.push(
      P('Center', o.author || '', {
        plain: 1,
        before: 720
      })
    );
    const pageOf = (text, style) =>
      lines(text).forEach((l, k) =>
        front.push(
          P(
            style,
            l,
            k
              ? {}
              : {
                  pb: 1,
                  before: style === 'Small' ? 5600 : 2880
                }
          )
        )
      );
    if (o.rights) pageOf(o.rights, 'Small');
    if (o.dedication) pageOf(o.dedication, 'Center');
    if (o.epigraph) {
      pageOf(o.epigraph, 'Subtitle');
      if (o.epiAttr)
        front.push(
          P('Center', o.epiAttr, {
            plain: 1,
            before: 240
          })
        );
    }
  }
  let first = true,
    firstHead = true;
  for (const [s, t, pb, al] of bodyBlocks()) {
    if (s === 'Heading1') {
      body.push(
        P('Heading1', t, {
          plain: 1,
          nopb: firstHead
        })
      );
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
    if (s === 'Center') {
      const sep = t === o.sep;
      body.push(
        P('Center', sep && ms ? '#' : t, {
          plain: 1
        })
      );
      first = true;
      continue;
    }
    if (s === 'Synopsis') {
      body.push(P('Synopsis', t));
      continue;
    }
    body.push(
      P(s === 'Sub' ? 'Heading2' : s === 'List' ? 'Body' : first ? 'First' : 'Body', t, {
        al,
        pb: pb && !firstHead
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
  if (!ms)
    [
      ['Acknowledgments', o.ack],
      ['About the Author', o.about],
      ['Also by ' + (o.author || 'the author'), o.alsoBy]
    ].forEach(([hd, tx]) => {
      if (!lines(tx).length) return;
      body.push(
        P('Heading1', hd, {
          plain: 1
        })
      );
      lines(tx).forEach((l, k) => body.push(P(k ? 'Body' : 'First', l)));
    });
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
      '><w:p><w:pPr><w:spacing w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr><w:fldSimple w:instr=" PAGE "><w:r><w:t>1</w:t></w:r></w:fldSimple></w:p></w:ftr>';
  const part = ms ? 'header1.xml' : 'footer1.xml';
  z.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' +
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
      (exportNotes.length
        ? '<Relationship Id="rId4" Type="' + R + '/footnotes" Target="footnotes.xml"/>'
        : '') +
      '</Relationships>'
  );
  z.file('word/styles.xml', styles);
  if (exportNotes.length) z.file('word/footnotes.xml', wordFootnotesPart(W));
  z.file('word/settings.xml', '<w:settings ' + W + '>' + (ms ? '' : '<w:mirrorMargins/>') + '</w:settings>');
  z.file('word/' + part, hf);
  z.file(
    'word/document.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' +
      W +
      '><w:body>' +
      front.join('') +
      brk +
      wordFootnoteReferences(body.join('')) +
      '<w:sectPr><w:' +
      (ms ? 'header' : 'footer') +
      'Reference w:type="default" r:id="rId3"/>' +
      pg +
      '<w:pgNumType w:start="1"/></w:sectPr></w:body></w:document>'
  );
  return z;
}
async function epubPackage() {
  const o = exportOptions(),
    z = new JSZip();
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
    inline = t =>
      parseInline(t)
        .map(r => {
          let x = X(r.t);
          if (r.s) x = '<s>' + x + '</s>';
          if (r.u) x = '<u>' + x + '</u>';
          if (r.i) x = '<em>' + x + '</em>';
          if (r.b) x = '<strong>' + x + '</strong>';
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
    add = (id, title, b, toc, type) =>
      docs.push({
        id,
        title,
        b,
        toc,
        type
      }),
    ps = (t, c) =>
      lines(t)
        .map(l => '<p' + (c ? ' class="' + c + '"' : '') + '>' + X(l) + '</p>')
        .join('');
  add(
    'title',
    'Title page',
    '<section epub:type="titlepage" class="tp"><h1>' +
      X(o.title || 'Untitled') +
      '</h1>' +
      (o.subtitle ? '<p class="sub">' + X(o.subtitle) + '</p>' : '') +
      '<p class="au">' +
      X(o.author || '') +
      '</p></section>',
    0,
    'titlepage'
  );
  if (o.rights)
    add(
      'copyright',
      'Copyright',
      '<section epub:type="copyright-page" class="small">' + ps(o.rights) + '</section>',
      0
    );
  if (o.dedication)
    add(
      'dedication',
      'Dedication',
      '<section epub:type="dedication" class="ded">' + ps(o.dedication) + '</section>',
      0
    );
  if (o.epigraph)
    add(
      'epigraph',
      'Epigraph',
      '<section epub:type="epigraph" class="epi">' +
        ps(o.epigraph) +
        (o.epiAttr ? '<p class="attr">' + X(o.epiAttr) + '</p>' : '') +
        '</section>',
      0
    );
  let curDoc = null,
    n = 0,
    first = true;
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
          (d.h ? '<h2>' + X(d.h) + '</h2>' : '') +
          d.parts.join('') +
          '</section>'
        );
      }
    });
    docs.push(d);
    curDoc = d;
    first = true;
  };
  for (const [s, t, pb, al] of bodyBlocks()) {
    if (s === 'Heading1') {
      start(t);
      continue;
    }
    if (!curDoc || pb) start('');
    const st = al ? ' style="text-align:' + al + '"' : '';
    if (s === 'Heading2') {
      curDoc.parts.push('<h3>' + X(t) + '</h3>');
      first = true;
    } else if (s === 'Center') {
      curDoc.parts.push('<p class="' + (t === o.sep ? 'sep' : 'center') + '">' + X(t) + '</p>');
      first = true;
    } else if (s === 'Synopsis') curDoc.parts.push('<p class="syn">' + inline(t) + '</p>');
    else if (s === 'Sub') {
      curDoc.parts.push('<h3' + st + '>' + inline(t) + '</h3>');
      first = true;
    } else {
      curDoc.parts.push(
        '<p class="' + (s === 'List' ? 'list' : first ? 'first' : '') + '"' + st + '>' + inline(t) + '</p>'
      );
      first = false;
    }
  }
  [
    ['ack', 'Acknowledgments', o.ack],
    ['about', 'About the Author', o.about],
    ['also', 'Also by ' + (o.author || 'the author'), o.alsoBy]
  ].forEach(([id, hd, tx]) => {
    if (lines(tx).length)
      add(
        id,
        hd,
        '<section epub:type="' +
          (id === 'ack' ? 'acknowledgments' : 'backmatter') +
          '" class="chapter"><h2>' +
          X(hd) +
          '</h2>' +
          ps(tx) +
          '</section>',
        1
      );
  });
  const css =
    'body{font-family:serif;line-height:1.5;margin:0 5%}p{margin:0;text-indent:1.4em}p.first,p.sep,p.center,p.list,p.syn,.tp p,.small p,.ded p,.epi p{text-indent:0}p.sep,p.center{text-align:center;margin:1em 0}h1,h2{font-weight:normal;text-align:center}h2{margin:3em 0 1.5em}h3{text-align:center;font-variant:small-caps;font-weight:normal;margin:1.5em 0 1em}.tp{text-align:center;margin-top:25%}.tp h1{font-size:2em}.sub{font-style:italic}.au{margin-top:3em}.small{font-size:.8em;margin-top:40%}.small p{margin-bottom:.6em}.ded,.epi{text-align:center;margin-top:30%;font-style:italic}.attr{font-style:normal;margin-top:1em}.syn{font-style:italic}.list{margin-left:1.5em}p.note{text-indent:0;margin-bottom:.6em}sup{line-height:0}';
  z.file('OEBPS/style.css', css);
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
  docs.forEach(d => z.file('OEBPS/' + d.id + '.xhtml', page(d.title, d.b)));
  z.file(
    'OEBPS/nav.xhtml',
    page(
      'Contents',
      '<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>' +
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
      '</dc:title><dc:creator>' +
      X(o.author || '') +
      '</dc:creator><dc:language>en</dc:language><meta property="dcterms:modified">' +
      mod +
      '</meta></metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="style.css" media-type="text/css"/>' +
      docs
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
          : 'A 6 \u00d7 9 in print interior in Word, plus an EPUB ebook: title page, copyright, dedication and epigraph up front, numbered pages from Chapter 1, and acknowledgments and author pages at the back.'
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
  else
    page.append(
      h(
        'h3',
        {
          className: 'sec'
        },
        'Title page'
      ),
      text('title', 'Title'),
      text('subtitle', 'Subtitle'),
      text('author', 'Author'),
      h(
        'h3',
        {
          className: 'sec'
        },
        'Front matter'
      ),
      h(
        'label',
        {},
        'Copyright page',
        h('textarea', {
          rows: 6,
          value: o.rights || '',
          oninput: e => setExportOption('rights', e.target.value)
        })
      ),
      h(
        'div',
        {},
        makeButton('Fill in a standard copyright page', () => {
          setExportOption('rights', COPYRIGHT_TEMPLATE(exportOptions()));
          render();
        })
      ),
      h(
        'small',
        {
          className: 'muted'
        },
        'A common starting point, not legal advice. Add your ISBN and check the wording for your situation.'
      ),
      text('dedication', 'Dedication', 'textarea'),
      text('epigraph', 'Epigraph', 'textarea'),
      text('epiAttr', 'Epigraph source'),
      h(
        'h3',
        {
          className: 'sec'
        },
        'Back matter'
      ),
      text('ack', 'Acknowledgments', 'textarea'),
      text('about', 'About the author', 'textarea'),
      text('alsoBy', 'Also by this author, one title per line', 'textarea')
    );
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
    ms
      ? tick('End with THE END', o.theEnd !== false, v => setExportOption('theEnd', v))
      : text('sep', 'Scene separator'),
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
                  () => downloadPackage('.docx', () => docxPackage('book')),
                  'on'
                )
              ]
          ).concat([makeButton('Download Markdown', () => saveFile(fileName('.md'), markdown()))])
        : [h('p', {}, 'Downloads are unavailable here.')])
    )
  );
}
