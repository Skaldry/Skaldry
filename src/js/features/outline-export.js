// Outline export: a synopsis of the book on screen, chapter by chapter, with each scene's summary
// and, if chosen, its purpose, point of view, plots, word count and custom fields. Word or Markdown.
'use strict';

function outlineEntries() {
  const o = exportOptions(),
    chapters = bookChapters().filter(c => !(o.skip || []).includes(c.id)),
    out = [];
  chapters.forEach((c, i) => {
    if (actsOn()) {
      const a = actOf(c);
      if (!i || a !== actOf(chapters[i - 1]))
        out.push({
          kind: 'act',
          title: a ? a.name : 'No act'
        });
    }
    out.push({
      kind: 'chapter',
      title: i + 1 + '. ' + c.name,
      summary: c.synopsis || ''
    });
    recordsOf('scene')
      .filter(s => s.parent === c.id)
      .forEach(s => {
        const meta = [];
        if (o.oPov !== false && records[s.pov]) meta.push('Point of view: ' + records[s.pov].name);
        if (o.oPlots !== false && scenePlots(s).length)
          meta.push(
            'Plots: ' +
              scenePlots(s)
                .map(p => p.name)
                .join(', ')
          );
        if (o.oWords) meta.push(formatNumber(words(s.text)) + ' words');
        if (o.oFields)
          for (const f of fieldsFor('scene')) {
            const v = (s.fields || {})[f.id];
            if (v !== undefined && v !== '' && v !== false)
              meta.push(f.name + ': ' + (v === true ? 'Yes' : v));
          }
        out.push({
          kind: 'scene',
          title: s.name,
          summary: s.synopsis || '',
          purpose: (o.oPurpose && s.purpose) || '',
          meta: meta.join(' \u00b7 ')
        });
      });
  });
  return out;
}
function outlineMarkdown() {
  const o = exportOptions(),
    lines = ['# ' + (o.title || (currentBook() && seriesOn() ? currentBook().name : 'Outline')), ''];
  for (const e of outlineEntries()) {
    if (e.kind === 'act') lines.push('## ' + e.title, '');
    else if (e.kind === 'chapter') lines.push('### ' + e.title, '', ...(e.summary ? [e.summary, ''] : []));
    else
      lines.push(
        '**' + e.title + '.** ' + (e.summary || ''),
        ...(e.purpose ? ['', '**' + PURPOSE_PREFIX + '** ' + e.purpose] : []),
        ...(e.meta ? ['', '*' + e.meta + '*'] : []),
        ''
      );
  }
  return lines.join('\n');
}
function outlineDocx() {
  const o = exportOptions(),
    z = new JSZip(),
    W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',
    R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    T = 'application/vnd.openxmlformats-officedocument.wordprocessingml.',
    para = (style, text, extra = '') =>
      '<w:p><w:pPr><w:pStyle w:val="' +
      style +
      '"/></w:pPr><w:r>' +
      extra +
      '<w:t xml:space="preserve">' +
      escapeXml(text) +
      '</w:t></w:r></w:p>',
    style = (id, name, p, r) =>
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
  // A scene's title or the word Purpose in bold, with its text after it.
  const led = (lead, text) =>
    '<w:p><w:pPr><w:pStyle w:val="Normal"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">' +
    escapeXml(lead + ' ') +
    '</w:t></w:r><w:r><w:t xml:space="preserve">' +
    escapeXml(text) +
    '</w:t></w:r></w:p>';
  const body = [para('Title', o.title || (currentBook() && seriesOn() ? currentBook().name : 'Outline'))];
  for (const e of outlineEntries()) {
    if (e.kind === 'act') body.push(para('Heading1', e.title));
    else if (e.kind === 'chapter') {
      body.push(para('Heading2', e.title));
      if (e.summary) body.push(para('Normal', e.summary));
    } else {
      body.push(led(e.title + '.', e.summary));
      if (e.purpose) body.push(led(PURPOSE_PREFIX, e.purpose));
      if (e.meta) body.push(para('Meta', e.meta));
    }
  }
  const styles =
    '<w:styles ' +
    W +
    '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>' +
    style('Normal', 'Normal', '<w:spacing w:after="120" w:line="276" w:lineRule="auto"/>', '') +
    style('Title', 'Title', '<w:spacing w:after="360"/>', '<w:sz w:val="40"/>') +
    style(
      'Heading1',
      'heading 1',
      '<w:spacing w:before="360" w:after="160"/><w:outlineLvl w:val="0"/>',
      '<w:b/><w:sz w:val="30"/>'
    ) +
    style(
      'Heading2',
      'heading 2',
      '<w:keepNext/><w:spacing w:before="280" w:after="100"/><w:outlineLvl w:val="1"/>',
      '<w:b/><w:sz w:val="25"/>'
    ) +
    style(
      'Meta',
      'Scene details',
      '<w:spacing w:after="160"/>',
      '<w:i/><w:color w:val="666666"/><w:sz w:val="19"/>'
    ) +
    '</w:styles>';
  z.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="' +
      T +
      'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' +
      T +
      'styles+xml"/></Types>'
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
      '/styles" Target="styles.xml"/></Relationships>'
  );
  z.file('word/styles.xml', styles);
  z.file(
    'word/document.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' +
      W +
      '><w:body>' +
      body.join('') +
      '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>'
  );
  return z;
}

// The Export screen's controls when Outline is chosen.
function outlineExportControls() {
  const o = exportOptions(),
    tick = (label, key, def) =>
      h(
        'label',
        {
          className: 'ck'
        },
        h('input', {
          type: 'checkbox',
          checked: o[key] === undefined ? def : !!o[key],
          onchange: e => setExportOption(key, e.target.checked)
        }),
        label
      );
  return [
    h(
      'h3',
      {
        className: 'sec'
      },
      'Include for each scene'
    ),
    tick('Purpose', 'oPurpose', false),
    tick('Point of view', 'oPov', true),
    tick('Plots', 'oPlots', true),
    tick('Word count', 'oWords', false),
    fieldsFor('scene').length ? tick('Custom fields', 'oFields', false) : null,
    h(
      'div',
      {
        className: 'dact'
      },
      makeButton('Download outline (.docx)', () => downloadPackage('.docx', outlineDocx), 'on'),
      makeButton('Download outline (.md)', () => saveFile(fileName('.md'), outlineMarkdown()))
    )
  ];
}
