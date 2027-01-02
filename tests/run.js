// Run with: npm test
// Each test boots the app in a simulated browser. They check behavior, not appearance:
// layout, real mouse drags and real typing still need a person in a real window.
const assert = require('assert'),
  {
    boot,
    project,
    newApp
  } = require('./harness.js');
const tests = [];
const test = (name, fn) => tests.push({
  name,
  fn
});
test('a new project is created as a folder with skaldry.json', async () => {
  const t = boot({
    files: {
      '/home': {
        dir: 1
      },
      '/home/u': {
        dir: 1
      },
      '/home/u/Books': {
        dir: 1
      }
    }
  });
  await t.ready();
  assert.match(t.q('main h3')[0].textContent, /Welcome to Skaldry/, 'with no recent books the start screen welcomes you');
  assert.equal(t.q('main .start-title')[0].textContent, 'Skaldry');
  const p = await t.ev("store.createProject('My Novel')");
  assert.ok(t.files['/home/u/Books/My Novel/skaldry.json'], 'project file written');
  assert.equal(t.w.localStorage.getItem('skaldry-project'), p);
});
test('a project made under the old name Quire is adopted and renamed', async () => {
  const files = {
    '/home': {
      dir: 1
    },
    '/home/u': {
      dir: 1
    },
    '/home/u/Old': {
      dir: 1
    },
    '/home/u/Old/quire.json': JSON.stringify({
      format: 1,
      name: 'Old',
      items: {}
    })
  };
  const t = boot({
    files,
    project: '/home/u/Old'
  });
  await t.ready();
  assert.ok(t.ev('ready'), 'opened');
  assert.ok(files['/home/u/Old/skaldry.json'] && !files['/home/u/Old/quire.json']);
});
test('scenes and records are written as Markdown files and read back identically', async () => {
  const files = project();
  let t = boot({
    files,
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'Low Tide'});const s=createRecord('scene',{parent:c,name:'Harbor',cast:[]});records[s].text='Nora walked in. **Bold** and *italic*.';saveRecord(s);createRecord('char',{name:'Nora'});writeAllRecords()");
  await t.wait(300);
  assert.ok(Object.keys(files).some(f => /manuscript\/01 Low Tide\/01 Harbor\.md$/.test(f)));
  const before = JSON.stringify(t.ev("records"), Object.keys(t.ev("records")).sort());
  t = boot({
    files,
    project: '/home/u/Book'
  });
  await t.ready();
  assert.equal(t.ev("recordsOf('scene')[0].text"), 'Nora walked in. **Bold** and *italic*.');
  assert.equal(t.ev("recordsOf('char')[0].name"), 'Nora');
});
test('formatting survives a round trip through the editor', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  const rt = html => {
    const d = t.w.document.createElement('div');
    d.innerHTML = html;
    const md = t.ev("htmlToMarkdown")(d);
    const d2 = t.w.document.createElement('div');
    d2.innerHTML = t.ev("markdownToHtml")(md);
    return [md, t.ev("htmlToMarkdown")(d2), d2.textContent === d.textContent];
  };
  for (const html of ['<div>a <u>under</u> <strike>gone</strike></div>', '<div><b><i><u>x</u></i></b></div>', '<div style="text-align: center;">Centered <b>title</b></div>', '<ul><li>one</li></ul><ol><li>first</li></ol>', '<div>C++ and ~~x~~</div><div>- not a list</div>']) {
    const [md, again, same] = rt(html);
    assert.equal(again, md, 'stable: ' + html);
    assert.ok(same, 'same text: ' + html);
  }
});
test('Enter in a title saves it and leaves the field', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.__s=createRecord('scene',{parent:c,name:'S',cast:[]});openRecord(__s)");
  const el = t.q('textarea.title')[0];
  el.focus();
  t.type(el, 'Harbor');
  el.dispatchEvent(new t.w.KeyboardEvent('keydown', {
    key: 'Enter',
    bubbles: true,
    cancelable: true
  }));
  assert.equal(t.ev("records[__s].name"), 'Harbor');
  assert.notEqual(t.w.document.activeElement, el);
});
test('deleting asks first and moves the item to the Trash', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("window.__h=createRecord('char',{name:'Nora'});view='Characters';uiState.Characters=__h;render()");
  t.q('nav [data-id="' + t.w.__h + '"]')[0].dispatchEvent(new t.w.MouseEvent('contextmenu', {
    bubbles: true,
    cancelable: true
  }));
  t.q('.ctx button').pop().click();
  assert.match(t.q(".dialog h3")[0].textContent, /Delete .Nora./);
  t.q(".dialog .danger-btn")[0].click();
  assert.ok(t.ev("records[__h].trashed"));
});
test('chapter point of view fills its scenes and respects overrides', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("window.E=createRecord('char',{name:'Nora'});window.M=createRecord('char',{name:'Tomas'});window.C=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:C,name:'A',cast:[]});window.B=createRecord('scene',{parent:C,name:'B',cast:[],pov:M})");
  t.ev("openRecord(C)");
  t.choose(t.q('.cpov select')[0], t.w.E);
  assert.equal(t.ev("records[A].pov"), t.w.E);
  assert.equal(t.ev("records[B].pov"), t.w.M);
  t.ev("window.D=createRecord('scene',{parent:C,name:'D',cast:[]})");
  assert.equal(t.ev("records[D].pov"), t.w.E);
});
test('the outline tree and table both render', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});createRecord('scene',{parent:c,name:'A',cast:[]});view='Outline';uiState.om='tree';render()");
  assert.equal(t.q(".outline-row.ch").length, 1);
  assert.equal(t.q(".outline-row.sc").length, 1);
  t.ev("uiState.om='table';render()");
  assert.equal(t.q('tbody tr.outline-table-row')[0].children.length, t.q('thead th').length);
  assert.equal(t.q('tbody tr.outline-group').length, 1, 'scenes are grouped under their chapter');
});
// Three scenes in two chapters, with a second plot on one of them.
const OUTLINE_SAMPLE = `(() => {
  const n=createRecord('char',{name:'Nora Bell'}),t=createRecord('char',{name:'Tomas Reed'}),
    a=createRecord('plot',{name:'The light goes out'}),b=createRecord('plot',{name:'The missing keeper'}),
    g=createRecord('place',{name:'Gull Point'}),
    c=createRecord('chapter',{name:'Arrival'}),d=createRecord('chapter',{name:'Low Tide'});
  createRecord('scene',{parent:c,name:'Harbor',pov:n,loc:g,plots:[a],status:'final',text:'one two three'});
  createRecord('scene',{parent:c,name:'Stairs',pov:t,loc:g,plots:[a,b],status:'draft',text:'one two'});
  createRecord('scene',{parent:d,name:'Boat',pov:n,plots:[b],text:'one'});
  uiState.osel=c; prefs.ohide=[]; view='Outline'; uiState.om='table'; uiState.og='chapter'; render();
})()`;
test('the Outline shows no scene or word counts, in the table, the tree or its panel (#29)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(OUTLINE_SAMPLE);
  assert.ok(!t.q('.otab th').some(x => /words/i.test(x.textContent)), 'no Words column');
  t.ev("uiState.om='tree';render()");
  assert.ok(!t.q('.outline-meta').length);
  assert.ok(!/\d\s*(scenes?|words?)\b/.test(t.q('.otree')[0].textContent), 'no counts for a chapter');
  assert.ok(!/\d\s*words?\b/.test(t.q('.outline-panel')[0].textContent));
  t.ev("uiState.osel=recordsOf('scene')[0].id;setField(uiState.osel,'target',10);render()");
  assert.equal(t.q('.outline-panel .stats').length, 0);
  assert.equal(t.q('.outline-row .progress').length, 1, 'a word target still shows its bar');
});
test('Outline table rows leave out what their group heading says (#29)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(OUTLINE_SAMPLE);
  const heads = () => t.q('.otab thead th').map(x => x.textContent),
    row = name => t.q('.outline-table-row').find(r => r.querySelector('.outline-link').textContent === name),
    all = ['Chapter', 'Scene', 'Status', 'Summary', 'Point of view', 'Characters', 'Plots', 'Location', 'Story time'],
    group = g => t.ev(`uiState.og='${g}';render()`);
  for (const [g, gone] of [['chapter', 'Chapter'], ['pov', 'Point of view'], ['status', 'Status'], ['place', 'Location']]) {
    group(g);
    assert.deepEqual(heads(), all.filter(x => x !== gone), 'grouped by ' + g);
    assert.ok(t.q('.outline-table-row').every(r => r.children.length === all.length - 1));
  }
  group('none');
  assert.deepEqual(heads(), all);
  // A scene's other plots would be lost with the column, so it lists those alone.
  group('plot');
  assert.deepEqual(heads(), all.map(x => (x === 'Plots' ? 'Other plots' : x)));
  assert.ok(!/The light goes out/.test(row('Stairs').textContent) && /The missing keeper/.test(row('Stairs').textContent));
  assert.ok(!/The light goes out/.test(row('Harbor').textContent));
});
test('an Outline sort stays with its column when the grouping changes (#29)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(OUTLINE_SAMPLE + ";uiState.og='none';render()");
  const sort = name => t.q('.otab .thb').find(b => b.textContent.replace(/ [\u2191\u2193]$/, '') === name).click(),
    order = () => t.q('.outline-link').map(b => b.textContent),
    marked = () => t.q('.otab .thb').map(b => b.textContent).filter(x => /[\u2191\u2193]/.test(x));
  sort('Scene');
  assert.deepEqual(order(), ['Boat', 'Harbor', 'Stairs']);
  assert.ok(!t.q('.outline-table-row').some(r => r.draggable), 'sorted rows do not drag');
  t.ev("uiState.og='chapter';render()");
  assert.deepEqual(marked(), ['Scene \u2191'], 'still sorted by Scene with the Chapter column gone');
  sort('Scene');
  assert.deepEqual(marked(), ['Scene \u2193']);
  sort('Scene');
  assert.deepEqual(marked(), []);
  // A sort by the grouped column waits until that column is back.
  t.ev("uiState.og='none';render()"); sort('Chapter'); sort('Chapter');
  assert.deepEqual(order(), ['Boat', 'Harbor', 'Stairs']);
  t.ev("uiState.og='chapter';render()");
  assert.deepEqual(order(), ['Harbor', 'Stairs', 'Boat']);
  assert.ok(t.q('.outline-table-row').every(r => r.draggable), 'book order, so rows drag');
  t.ev("uiState.og='none';render()");
  assert.deepEqual(marked(), ['Chapter \u2193']);
});
test('Outline columns can be sized, and keep their widths (#29)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(OUTLINE_SAMPLE);
  const before = JSON.stringify(t.ev("Object.values(records)"));
  // jsdom has no layout: a heading is as wide as its column says, or 100.
  t.w.HTMLTableCellElement.prototype.getBoundingClientRect = function () {
    const col = [...this.closest('table').querySelectorAll('col')].find(c => c.dataset.column === this.dataset.column);
    return { width: parseInt(col.style.width, 10) || 100 };
  };
  const grip = k => t.q(`th[data-column="${k}"] .column-handle`)[0],
    width = k => t.q(`col[data-column="${k}"]`)[0].style.width,
    fire = (el, type, x) => el.dispatchEvent(new t.w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x })),
    drag = (k, dx) => { const g = grip(k); fire(g, 'pointerdown', 500); fire(g, 'pointermove', 500 + dx); fire(g, 'pointerup', 500 + dx); },
    saved = () => JSON.parse(t.w.localStorage.getItem('skaldry-prefs') || '{}').ocw;
  drag('scene', 0);
  assert.equal(saved(), undefined, 'a click on the line changes nothing');
  drag('summary', 150);
  assert.equal(width('summary'), '250px');
  assert.equal(width('scene'), '150px', 'the other columns stay as they were');
  assert.equal(saved().summary, 250);
  assert.ok(!t.ev('uiState.os'), 'dragging does not sort');
  drag('status', -400);
  assert.equal(width('status'), '60px', 'no narrower than 60');
  const button = t.q('th[data-column="pov"] .thb')[0];
  button.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
  assert.equal(width('pov'), '140px', 'Shift+Right widens');
  // Regrouping and leaving the screen keep them, and a column that comes back gets its own width.
  t.ev("uiState.og='pov';render();view='Board';render();view='Outline';render()");
  assert.equal(width('summary'), '250px');
  assert.equal(width('chapter'), '140px', 'a column not sized yet starts at 140');
  t.ev("uiState.og='chapter';render()");
  assert.equal(width('pov'), '140px');
  assert.equal(JSON.stringify(t.ev("Object.values(records)")), before, 'no record changes');
  t.q('.toolbar-menu button').find(b => b.textContent === 'Reset column widths').click();
  assert.equal(width('summary'), '');
  assert.ok(!t.q('.toolbar-menu button').some(b => b.textContent === 'Reset column widths'));
});
test('the Outline table opens with six columns, and Columns shows or hides the rest (#29)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(OUTLINE_SAMPLE + ';delete prefs.ohide;render()');
  const heads = () => t.q('.otab thead th').map(x => x.textContent),
    choice = name => t.q('.toolbar-menu .menu-choice[role=menuitemcheckbox]').find(b => b.textContent.replace('\u2713', '') === name),
    first = ['Scene', 'Status', 'Summary', 'Point of view', 'Plots', 'Location'];
  assert.deepEqual(heads(), first);
  assert.ok(!choice('Scene') && !choice('Chapter'), 'nothing to choose for the name or the grouped column');
  const before = JSON.stringify(t.ev('Object.values(records)'));
  choice('Characters').click();
  assert.deepEqual(heads(), ['Scene', 'Status', 'Summary', 'Point of view', 'Characters', 'Plots', 'Location']);
  assert.equal(choice('Characters').getAttribute('aria-checked'), 'true');
  choice('Location').click(); choice('Characters').click();
  assert.deepEqual(heads(), first.filter(x => x !== 'Location'));
  assert.deepEqual(JSON.parse(t.w.localStorage.getItem('skaldry-prefs')).ohide, ['time', 'place', 'characters'], 'kept on this computer');
  assert.equal(JSON.stringify(t.ev('Object.values(records)')), before, 'no record changes');
});
test('Outline tree scenes leave out initials and keep a place for the status mark (#29)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(OUTLINE_SAMPLE + ";recordsOf('scene').find(s=>s.name==='Boat').status='';uiState.om='tree';render()");
  const rows = t.q('.outline-row.sc');
  assert.equal(rows.length, 3);
  assert.ok(rows.every(r => r.querySelectorAll('.outline-mark').length === 1));
  assert.deepEqual(rows.map(r => r.querySelectorAll('.status-dot').length), [1, 1, 0]);
  assert.deepEqual(rows.map(r => r.textContent.replace(/^[\u25b8\u25be]/, '')), ['Harbor', 'Stairs', 'Boat'], 'no initials');
  assert.ok(rows.every(r => r.querySelector('.plot-dots')), 'plot dots stay');
});
test('the type filter narrows search results', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'Docks chapter'});createRecord('scene',{parent:c,name:'The docks',cast:[]});view='Search';uiState.q='docks';render()");
  const rows = () => t.q('section .row>button').filter(b => !b.closest('details')).length;
  assert.equal(rows(), 2);
  const box = t.q('.view-toolbar .menu-check input')[0];
  box.checked = true;
  box.dispatchEvent(new t.w.Event('change', {
    bubbles: true
  }));
  assert.equal(rows(), 1);
  assert.match(t.q('.view-toolbar summary')[0].textContent, /Type \(1\)/, 'the menu shows how many types are chosen');
});
test('status, word targets, comments and find', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:c,name:'Harbor',cast:[]});records[A].text='Nora walked the docks. The docks were quiet.';window.B=createRecord('scene',{parent:c,name:'Market',cast:[]});openRecord(A)");
  t.choose(t.q('aside select').find(s => [...s.options].some(o => o.value === 'final')), 'final');
  assert.ok(t.q('nav [data-id="' + t.w.A + "\"] .status-dot[title='Status: Final']").length);
  t.ev('wordTargetDialog(records[A])');
  const tin = t.q('.dialog input[type=number]')[0];
  tin.value = '16';
  t.q('.dialog button').find(b => b.textContent === 'Set target').click();
  assert.match(t.q("aside .progress small")[0].textContent, /8 of 16 words/);
  t.key('M', {
    ctrlKey: true,
    shiftKey: true
  });
  assert.equal(t.q(".comment").length, 1);
  const cb = t.q(".comment .comment-text")[0];
  cb.textContent = 'Slow here';
  cb.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  assert.equal(t.ev("records[A].comments[0].text"), 'Slow here');
  assert.ok(!/Slow here/.test(t.ev('markdown()')), 'comments stay out of exports');
  t.key('f', {
    ctrlKey: true
  });
  t.type(t.q('.findbar input')[0], 'docks');
  assert.equal(t.q('.findbar .fcount')[0].textContent, '1 of 2');
});
test('world notes: category template, sub-notes and mentions', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});const s=createRecord('scene',{parent:c,name:'A',cast:[]});records[s].text='The Council met.';view='World Notes';render()");
  t.q('main .empty button')[0].click();
  const id = t.ev("uiState['World Notes']");
  t.choose(t.q('.nfields select')[0], 'Government');
  assert.match(t.ev("records['" + id + "'].text"), /^## Structure/);
  t.ev("rename('" + id + "','The Council');render()");
  assert.ok(t.q('.stats span').some(s => /1 mention in 1 scene/.test(s.textContent)));
  t.q('.chip.add').find(b => b.textContent === '+ Sub-note').click();
  assert.equal(t.ev("records[uiState['World Notes']].parent"), id);
});
test('exports: manuscript and book Word files and a well-formed EPUB', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});const a=createRecord('scene',{parent:c,name:'A',cast:[]});records[a].text='First.';const b=createRecord('scene',{parent:c,name:'B',cast:[]});records[b].text='Second.';records.build={...exportOptions(),title:'The Book',author:'D. Smith',legal:'Derek Smith',email:'d@example.com'}");
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)}");
  t.ev("docxPackage('ms')");
  const ms = t.ev("__cap['word/document.xml']");
  assert.match(ms, /Derek Smith/);
  assert.match(ms, />#</);
  assert.match(ms, /THE END/);
  assert.match(t.ev("__cap['word/header1.xml']"), /Smith \/ THE BOOK \//);
  t.ev("__cap={};docxPackage('book')");
  assert.match(t.ev("__cap['word/document.xml']"), /w:w="8640" w:h="12960"/);
  t.ev("__cap={}");
  await t.ev('epubPackage()');
  const parser = new t.w.DOMParser();
  for (const [name, xml] of Object.entries(t.ev('__cap'))) if (/\.(xhtml|opf|xml)$/.test(name)) assert.ok(!parser.parseFromString(xml, 'application/xml').querySelector('parsererror'), name + ' is well-formed');
});
test('board columns can be deleted, and chapter scenes can move or go with it', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("window.C1=createRecord('chapter',{name:'One'});window.C2=createRecord('chapter',{name:'Two'});window.PL=createRecord('plot',{name:'Storm'});window.A=createRecord('scene',{parent:C1,name:'A',cast:[],plots:[PL]});view='Board';group='Plots';render()");
  const col = t.q('.col[data-id="' + t.w.PL + '"]')[0];
  assert.ok(col.querySelector(".column-header .more"), 'column has a menu');
  t.ev("confirmDelete(records[PL])");
  t.q(".dialog .danger-btn")[0].click();
  assert.ok(t.ev("records[PL].trashed"));
  assert.equal(t.q('.card').length, 1, 'the scene stays on the board');
  t.ev("group='Chapters';render();confirmDelete(records[C1])");
  t.choose(t.q(".dialog select")[0], t.w.C2);
  t.q(".dialog .danger-btn")[0].click();
  assert.equal(t.ev("records[A].parent"), t.w.C2);
  assert.ok(t.ev("records[C1].trashed"));
  t.ev("confirmDelete(records[C2])");
  t.choose(t.q(".dialog select")[0], '');
  t.q(".dialog .danger-btn")[0].click();
  assert.ok(t.ev("records[C2].trashed && records[A].trashed"));
  t.q('.toast button').pop().click();
  assert.ok(t.ev("!records[C2].trashed && !records[A].trashed"), 'one Undo restores both');
});
test('categories group records, and dragging files them or nests them', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("window.A=createRecord('char',{name:'Nora',cat:'Main cast'});window.B=createRecord('char',{name:'Guard'});view='Characters';uiState.Characters=A;render()");
  assert.deepEqual(t.q("nav .group-heading .item-name").map(x => x.textContent), ['Main Characters', 'Secondary Characters', 'Supporting Characters', 'Main cast', 'No category'], 'the default categories come first, then others in use');
  const opts = [...t.q('.nfields select')[0].options].map(o => o.textContent);
  assert.ok(opts.includes('Main cast') && opts.includes('New category\u2026'));
  t.ev("records[A].cat='';render()");
  assert.ok(!(!t.ev("categoriesOf('char')").includes('Main cast')), 'an empty category stays until removed in Settings');
  t.ev("window.P1=createRecord('plot',{name:'Storm'});window.P2=createRecord('plot',{name:'Getaway'});view='Plots';uiState.Plots=P1;render()");
  const dt = {
    data: {},
    setData(k, v) {
      this.data[k] = v;
    },
    getData(k) {
      return this.data[k];
    },
    effectAllowed: ''
  };
  const drag = (el, type, target) => {
    const e = new t.w.Event(type, {
      bubbles: true,
      cancelable: true
    });
    e.dataTransfer = dt;
    target.dispatchEvent(e);
  };
  const src = t.q('nav [data-id="' + t.w.P2 + '"]')[0],
    dst = t.q('nav [data-id="' + t.w.P1 + '"]')[0];
  drag(src, 'dragstart', src);
  drag(src, 'dragover', dst);
  drag(src, 'drop', dst);
  assert.equal(t.ev("records[P2].parent"), t.w.P1, 'dropped onto another plot becomes its sub-plot');
  assert.ok(t.q('nav [data-id="' + t.w.P1 + "\"] .tree-toggle:not(.tree-spacer)").length, 'the parent gets a collapse arrow');
  t.q('nav [data-id="' + t.w.P1 + "\"] .tree-toggle")[0].click();
  assert.equal(t.q('nav [data-id="' + t.w.P2 + '"]')[0].style.display, 'none', 'collapsing hides the sub-plot');
  assert.ok(!(!t.q('.nfields select').some(s => s.getAttribute('aria-label') === 'Category')), 'plots can be filed into folders too');
  assert.ok(!t.q("nav .group-heading").length && t.q("nav .new-category-button").length === 1, 'the plot list has no groups until a folder is made, and offers New category once');
  t.q('nav [data-id="' + t.w.P1 + "\"] .tree-toggle")[0].click();
  const back = t.q('nav [data-id="' + t.w.P2 + '"]')[0],
    area = t.q("nav .nav-group")[0];
  drag(back, 'dragstart', back);
  drag(back, 'dragover', area);
  drag(back, 'drop', area);
  assert.equal(t.ev("records[P2].parent"), '', 'dropping on empty space moves it back to the top');
});
test('double-click renames in place, and plots show sub-plots', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("window.P1=createRecord('plot',{name:'Storm'});window.P2=createRecord('plot',{name:'Getaway',parent:P1});view='Plots';uiState.Plots=P1;render()");
  assert.ok(t.q('.chip').some(c => c.textContent === 'Getaway') && t.q('.chip').some(c => c.textContent === '+ Sub-plot'));
  assert.ok(!t.q(".record-header .avatar").length, 'only characters get a portrait');
  const el = t.q('nav [data-id="' + t.w.P1 + '"]')[0];
  el.dispatchEvent(new t.w.MouseEvent('dblclick', {
    bubbles: true
  }));
  const inp = t.q("input.rename-input")[0];
  assert.ok(inp, 'a rename box appears');
  inp.value = 'The storm';
  inp.dispatchEvent(new t.w.KeyboardEvent('keydown', {
    key: 'Enter',
    bubbles: true,
    cancelable: true
  }));
  assert.equal(t.ev("records[P1].name"), 'The storm');
  t.ev("view='Board';group='Plots';render()");
  assert.ok(t.q(".subplot-label").some(x => /Sub-plot of The storm/.test(x.textContent)));
});
test('right-clicking selected text adds a comment', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:c,name:'A',cast:[]});records[A].text='Nora walked the docks.';window.E=createRecord('char',{name:'Nora'});openRecord(A)");
  assert.ok(!t.q('.split-button').length, 'there is no split view; the reference panel keeps a record beside the scene');
  const ed = t.q('.prose[data-sid="' + t.w.A + '"]')[0],
    r = t.w.document.createRange(),
    n = ed.querySelector('div').firstChild;
  r.setStart(n, 5);
  r.setEnd(n, 11);
  const sl = t.w.getSelection();
  sl.removeAllRanges();
  sl.addRange(r);
  ed.dispatchEvent(new t.w.MouseEvent('contextmenu', {
    bubbles: true,
    cancelable: true
  }));
  t.q('.ctx button').find(b => /Add comment/.test(b.textContent)).click();
  assert.equal(t.ev("records[A].comments[0].q"), 'walked');
});
test('comments open on the words (#37)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C=createRecord('chapter',{name:'Arrival'});
    window.S=createRecord('scene',{name:'Harbor',parent:C,cast:[],text:'Nora walked to the *end* of the pier.\\nThe light was out again. The end.'});
    prefs.panelOpen={comments:false}; openRecord(S)`);
  // Selects from the first of the words to the last, across lines and formatting.
  const pick = (from, to = from) => t.ev(`(() => { const w = document.createTreeWalker(document.querySelector('main .prose[data-sid]'), 4); let n, a, b;
      while ((n = w.nextNode())) { const i = n.data.indexOf(${JSON.stringify(from)}), j = n.data.indexOf(${JSON.stringify(to)});
        if (!a && i >= 0) a = [n, i]; if (a && !b && j >= 0) b = [n, j + ${to.length}]; }
      const r = document.createRange(); r.setStart(...a); r.setEnd(...b); const s = getSelection(); s.removeAllRanges(); s.addRange(r); })()`),
    put = (word, at = 2) => { pick(word); t.ev(`(() => { const r = getSelection().getRangeAt(0); getSelection().collapse(r.startContainer, r.startOffset + ${at}); })()`); },
    click = word => { put(word); t.q('main .prose[data-sid] div')[0].dispatchEvent(new t.w.MouseEvent('click', { bubbles: true })); },
    card = () => t.q('.comment-edit')[0],
    write = text => { const b = card().querySelector('.comment-text'); b.textContent = text; b.dispatchEvent(new t.w.Event('input', { bubbles: true })); },
    press = name => [...card().querySelectorAll('button')].find(b => b.textContent === name).click(),
    add = () => t.w.document.activeElement.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'M', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })),
    texts = () => t.ev('(records[S].comments||[]).map(c=>c.text)');
  // The list comes right after the scene's own details.
  assert.deepEqual(t.q('main aside .panel-section > summary').slice(0, 3).map(x => x.textContent), ['Scene', 'Comments', 'Synopsis']);
  // A new comment opens beside its words, with the panel left as it was, open or closed.
  t.ev("setPref('rhide',true);render()");
  pick('the ', ' pier'); add();
  assert.ok(card(), 'opens with the panel hidden');
  assert.equal(t.ev('prefs.rhide'), true, 'and leaves the panel hidden');
  assert.equal(t.w.document.activeElement, card().querySelector('.comment-text'));
  assert.deepEqual([...card().querySelectorAll('button')].map(b => b.textContent), ['Delete', 'Resolve', 'Done']);
  write('Which pier?');
  assert.equal(t.ev('commentPassages[0].range.toString()'), 'the end of the pier', 'shaded through the italics');
  add(); assert.equal(texts().length, 1, 'the shortcut adds nothing while a comment is being written');
  press('Done');
  assert.ok(!card()); assert.deepEqual(texts(), ['Which pier?']);
  t.ev('commentPassages[0].range.getClientRects=()=>[{left:0,right:9,top:0,bottom:9}];commentPassages[0].range.getBoundingClientRect=()=>({left:0,bottom:9});showCommentCard({clientX:5,clientY:5})');
  assert.match(t.q('.comment-card')[0].textContent, /Which pier\?/, 'pointing at the words shows what was just written');
  t.ev('showCommentCard({clientX:-1,clientY:-1})');
  // Over two lines.
  pick('pier.', 'The light'); add(); write('Join these'); card().dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.ok(!card(), 'Esc closes and keeps the words'); assert.deepEqual(texts(), ['Which pier?', 'Join these']);
  assert.equal(t.ev('commentPassages.length'), 2);
  // A click opens it, and a click elsewhere or typing closes it.
  t.ev("setPref('rhide',false);render()");
  click('light'); assert.equal(card().querySelector('.comment-text').textContent, 'Join these');
  write('Join them');
  assert.ok(t.q('main .comments .comment-text').some(b => b.textContent === 'Join them'), 'the list in the panel keeps up');
  // A redraw while writing keeps the card and the cursor in it. Another page closes it.
  card().querySelector('.comment-text').focus();
  t.ev('render()');
  assert.equal(t.w.document.activeElement, card().querySelector('.comment-text'));
  t.ev("view='Board';render()"); assert.ok(!card());
  t.ev('openRecord(S)'); click('light');
  click('again'); assert.ok(!card());
  click('light'); t.key('x'); assert.ok(!card());
  // The shortcut opens the comment at the cursor; anywhere else it is about the whole scene.
  put('light'); add(); assert.ok(card()); assert.equal(texts().length, 2); press('Done');
  put('again'); add(); await t.wait(50);
  assert.ok(!card()); assert.equal(t.ev('records[S].comments[2].q'), '');
  assert.ok(t.w.document.activeElement.closest('main .comments'), 'written in the panel');
  assert.ok(t.q('main .comments')[0].closest('details').open, 'which unfolds for it');
  // Deleting can be undone, and puts the comment back in its place.
  click('light'); press('Delete');
  assert.deepEqual(texts(), ['Which pier?', '']);
  t.q('.toast button')[0].click();
  assert.deepEqual(texts(), ['Which pier?', 'Join them', '']);
  click('light'); press('Resolve');
  assert.equal(t.ev('records[S].comments[1].done'), true); assert.equal(t.ev('commentPassages.length'), 1);
  // Comments show on the chapter page too, and can be added there.
  t.ev('openRecord(C)');
  assert.equal(t.ev('commentPassages.length'), 1);
  pick('again'); add(); write('Since when?'); press('Done');
  assert.equal(t.ev('records[S].comments.at(-1).q'), 'again');
  put('light'); add(); assert.match(t.q('.toast')[0].textContent, /Select text in a scene/);
  assert.equal(texts().length, 4);
  assert.equal(t.ev('records[S].text'), 'Nora walked to the *end* of the pier.\nThe light was out again. The end.', 'the scene never changes');
  // Words run together on the page are not taken for two.
  assert.equal(t.ev("commentRange(document.querySelector('main .prose[data-sid]'),{q:'li ght'})"), null);
  assert.ok(!t.errors.length, t.errors.join('\n'));
});
test('a comment stays on the words picked when they come up more than once (#37)', async () => {
  const text = 'Nora lit the lamp. The lamp smoked.\\nShe turned the *lamp* down. Tomas watched the lamp from the pier.';
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C=createRecord('chapter',{name:'Arrival'});
    window.S=createRecord('scene',{name:'Harbor',parent:C,cast:[],text:'${text}',comments:[{id:'old',q:'lamp',text:'From an older version',t:1,done:false}]});
    window.D=createRecord('research',{name:'Routine',text:'${text}'}); openRecord(S)`);
  // Puts the selection on the nth time a word stands in the open text.
  t.ev(`window.nth=(word,n)=>{const r=findRanges([document.querySelector('main .prose[data-sid]')],word)[n];const s=getSelection();s.removeAllRanges();s.addRange(r);return r}`);
  const comment = (n, words) => {
      t.ev(`nth('lamp',${n});commentHere()`);
      const box = t.q('.comment-edit .comment-text')[0];
      box.textContent = words; box.dispatchEvent(new t.w.Event('input', { bubbles: true }));
      t.q('.comment-edit button').at(-1).click();
    },
    // Which "lamp" on the page a comment is shaded at, or -1.
    placeOf = words => t.ev(`(()=>{paintCommentHL();const p=commentPassages.find(p=>p.comment.text===${JSON.stringify(words)});if(!p)return -1;
      const len=r=>{const x=document.createRange();x.selectNodeContents(p.ed);x.setEnd(r.startContainer,r.startOffset);return x.toString().length};
      return findRanges([p.ed],'lamp').findIndex(r=>len(r)===len(p.range))})()`),
    edit = async (from, to) => {
      t.ev(`(()=>{const ed=document.querySelector('main .prose[data-sid]'),r=findRanges([ed],${JSON.stringify(from)})[0];r.deleteContents();r.insertNode(document.createTextNode(${JSON.stringify(to)}));ed.normalize();ed.dispatchEvent(new Event('input',{bubbles:true}))})()`);
      await t.wait(350);
    };
  for (const [name, id] of [['scene', 'S'], ['research document', 'D']]) {
    t.ev(`${id === 'D' ? "view='Research';uiState.Research=D;render()" : 'openRecord(S)'}`);
    comment(3, 'fourth'); comment(1, 'second'); comment(2, 'third');
    assert.deepEqual([placeOf('second'), placeOf('third'), placeOf('fourth')], [1, 2, 3], name);
    // Words put in and taken out around them, a little at a time, until nothing beside them is as it was.
    await edit('Nora lit the', 'Mira found the lamp, then a second lamp, and lit the');
    assert.deepEqual([placeOf('second'), placeOf('third'), placeOf('fourth')], [3, 4, 5], name + ', with more of them earlier on');
    for (const [from, to] of [['Tomas watched the', 'Nobody saw the'], [' from the pier.', ' go out.'], ['down. ', 'up and set it by the door. ']]) await edit(from, to);
    assert.equal(placeOf('fourth'), 5, name + ', rewritten on both sides');
    // The words themselves gone: the comment is kept in the list and moves to no other place.
    await edit('smoked', 'glowed');
    const before = t.ev(`records[${id}].text`);
    t.ev(`(()=>{const ed=document.querySelector('main .prose[data-sid]'),r=nth('lamp',5);r.deleteContents();ed.dispatchEvent(new Event('input',{bubbles:true}))})()`);
    await t.wait(350);
    assert.equal(placeOf('fourth'), -1, name + ', words deleted');
    assert.ok(t.q('main .comments .comment-text').some(b => b.textContent === 'fourth'));
    t.ev(`setField(${id},'text',${JSON.stringify(before)});render()`);
    assert.equal(placeOf('fourth'), 5, name + ', words back');
  }
  // One from an older version has nothing added to it, and is where it always was.
  t.ev('openRecord(S)');
  assert.deepEqual(t.ev("Object.keys(records[S].comments.find(c=>c.id==='old')).join()"), 'id,q,text,t,done');
  assert.equal(placeOf('From an older version'), 0);
  // Kept in the file.
  await t.ev('writeAllRecords()');
  const t2 = boot({ files: t.files, project: '/home/u/Book' }); await t2.ready();
  assert.equal(t2.ev("recordsOf('scene').find(s=>s.name==='Harbor').comments.find(c=>c.text==='fourth').at"), t.ev("records[S].comments.find(c=>c.text==='fourth').at"));
  assert.ok(!t.errors.length, t.errors.join('\n'));
});
test('no stray "null" text, Help opens, and About does not mention Claude', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  for (const v of ['Templates', 'Pages', 'Build', 'Search', 'Trash', 'Help']) {
    t.ev("view='" + v + "';render()");
    assert.ok(!/(^|\W)null(\W|$)/.test(t.q('main')[0].textContent), v + ' shows no null');
  }
  t.ev("uiState.helpTab='Walkthroughs';render()");
  assert.ok(t.q('.walk').length >= 5);
  t.ev('showAbout()');
  assert.ok(!/claude/i.test(t.q(".dialog")[0].textContent));
  t.ev('closeDialog()');
  t.q('header .brand')[0].click();
  assert.equal(t.q(".dialog h3")[0].textContent, 'About Skaldry', 'the header mark opens About');
  t.ev('uiZoom(1)');
  assert.equal(t.ev("prefs.ui"), 1.1);
});
test('the rail lists every view, opens them, and Ctrl+number jumps', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("createRecord('char',{name:'Nora'});render()");
  assert.ok(!t.q('header .tab').length, 'no tab row');
  // The rail is always there. Expanded, it names each view under Manuscript, Planning and Memory.
  const rail = () => t.q('.rail > :not(.rail-foot), .rail-foot > *').map(b => b.getAttribute('aria-label') || b.textContent || b.className);
  assert.ok(t.q('.rail.open').length, 'expanded to start');
  assert.deepEqual(rail(), ['Manuscript', 'Write', 'Free write', 'Planning', 'Board', 'Outline', 'Timeline', 'Tasks', 'Idea boards', 'Memory', 'Story concept', 'Characters', 'Plots', 'Locations', 'World notes', 'Knowledge', 'Research', 'Mind map', 'rail-spacer', 'Trash', 'Collapse']);
  assert.equal(t.q('.rail .rail-button[aria-label="Tasks"] .rail-label')[0].textContent, 'Tasks', 'each icon has its name');
  t.q('.rail .rail-button[aria-label="Free write"]')[0].click();
  assert.equal(t.ev('view'), 'Free write');
  assert.ok(!t.q('main > nav').length, 'Free write has the rail alone');
  // A Codex type's entries sit in the list beside the rail.
  t.q('.rail .rail-button[aria-label="Characters"]')[0].click();
  assert.equal(t.ev('view'), 'Characters');
  assert.equal(t.q('.rail .rail-button.on')[0].getAttribute('aria-label'), 'Characters');
  assert.ok(t.q('main > nav.binder:not(.hide) [data-id]').length, 'the entries list beside the rail');
  assert.equal(t.q('main > nav.binder .nav-title')[0].textContent, 'Characters', 'under the name of the list');
  assert.ok(!t.q('main > .resize-handle.on-left .collapse-tab').length, 'the list has no collapse button of its own');
  // Write lists the manuscript with the book's word count.
  t.q('.rail .rail-button[aria-label="Write"]')[0].click();
  assert.equal(t.q('main > nav.binder-manuscript .binder-label span')[0].textContent, 'Manuscript');
  t.key('3', {
    ctrlKey: true
  });
  assert.equal(t.ev('view'), 'Outline');
  assert.equal(t.q('.rail .rail-button.on')[0].getAttribute('aria-label'), 'Outline');
  // Collapse and expand from the same button at the foot of the rail, or Ctrl+[. The list stays.
  t.key('5', { ctrlKey: true });
  t.q('.rail .rail-toggle')[0].click();
  assert.ok(t.ev('prefs.rcol') && !t.q('.rail.open').length, 'collapsed: icons alone');
  assert.ok(!t.q('.rail .rail-label, .rail .rail-heading').length, 'no names when collapsed');
  assert.ok(t.q('main > nav.binder:not(.hide) [data-id]').length, 'the list stays beside the collapsed rail');
  assert.deepEqual(rail(), ['Write', 'Free write', 'rail-divider', 'Board', 'Outline', 'Timeline', 'Tasks', 'Idea boards', 'rail-divider', 'Story concept', 'Characters', 'Plots', 'Locations', 'World notes', 'Knowledge', 'Research', 'Mind map', 'rail-spacer', 'Trash', 'Expand']);
  // Collapsed, a Memory icon opens its list and the rail stays collapsed.
  t.q('.rail .rail-button[aria-label="Plots"]')[0].click();
  assert.equal(t.ev('view'), 'Plots');
  assert.ok(t.ev('prefs.rcol') && !t.q('.rail.open').length, 'still icons alone');
  assert.ok(t.q('main > nav.binder:not(.hide)').length, 'with the plot list beside it');
  // Clicking the open screen's icon again hides its list, and again brings it back.
  t.q('.rail .rail-button[aria-label="Plots"]')[0].click();
  assert.ok(t.ev('prefs.lhide') && t.q('main > nav.hide').length && t.ev('view') === 'Plots', 'list hidden');
  t.q('.rail .rail-button[aria-label="Board"]')[0].click();
  t.q('.rail .rail-button[aria-label="Characters"]')[0].click();
  assert.ok(!t.ev('prefs.lhide') && t.q('main > nav.binder:not(.hide)').length, 'another screen\'s icon always shows its list');
  t.q('.rail .rail-button[aria-label="Characters"]')[0].click();
  t.q('.rail .rail-button[aria-label="Write"]')[0].click();
  assert.ok(t.ev('prefs.rcol') && !t.ev('prefs.lhide') && t.q('main > nav.binder-manuscript:not(.hide)').length, 'Write shows the manuscript beside the collapsed rail');
  t.q('.rail .rail-toggle')[0].click();
  assert.ok(!t.ev('prefs.rcol') && t.q('.rail.open').length, 'the same button expands it');
  t.key('[', { ctrlKey: true });
  assert.ok(t.ev('prefs.rcol'), 'Ctrl+[ collapses');
  t.key('[', { ctrlKey: true });
  assert.ok(!t.ev('prefs.rcol'), 'and expands');
});
test('View > Rail items picks what the rail shows (#30)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  const rail = () => t.q('.rail-heading, .rail-divider, .rail-button:not(.rail-toggle)').map(b => b.getAttribute('aria-label') || b.textContent || '|'),
    row = () => t.q('.menubar .has-submenu')[0],
    pick = name => t.q('.submenu button').find(b => b.firstChild.textContent === name),
    at = () => t.w.document.activeElement.firstChild.textContent,
    before = JSON.stringify(files);
  t.ev("showMenu('View')"); assert.equal(row().firstChild.textContent, 'Rail items'); assert.equal(row().getAttribute('aria-expanded'), 'false');
  row().click();
  assert.deepEqual([...t.q('.submenu')[0].children].map(x => (x.tagName === 'HR' ? '-' : x.firstChild.textContent)), ['Write', 'Free write', '-', 'Board', 'Outline', 'Timeline', 'Tasks', 'Idea boards', '-', 'Story concept', 'Characters', 'Plots', 'Locations', 'World notes', 'Knowledge', 'Research', 'Mind map', '-', 'Trash']);
  assert.ok(t.q('.submenu button').every(b => b.getAttribute('aria-checked') === 'true'), 'everything shows to start');
  assert.ok(pick('Write').disabled && /always/.test(pick('Write').title));
  // Ticking changes the rail at once, and the menu stays open for the next one.
  pick('Timeline').click(); pick('World notes').click(); pick('Trash').click();
  assert.equal(pick('Timeline').getAttribute('aria-checked'), 'false'); assert.equal(pick('Timeline').querySelector('kbd').textContent, '');
  assert.deepEqual(rail(), ['Manuscript', 'Write', 'Free write', 'Planning', 'Board', 'Outline', 'Tasks', 'Idea boards', 'Memory', 'Story concept', 'Characters', 'Plots', 'Locations', 'Knowledge', 'Research', 'Mind map']);
  pick('Trash').click(); assert.equal(rail().pop(), 'Trash');
  // The arrow keys: Right opens it, Left and Esc go back to its row, and a second Esc closes the menu.
  row().focus(); t.key('ArrowLeft'); assert.equal(t.ev('openMenu'), 'Edit', 'on the row, Left goes to the next menu along');
  t.ev("showMenu('View')"); row().focus(); t.key('ArrowRight'); assert.equal(at(), 'Free write', 'past Write, which cannot be changed');
  t.key('ArrowDown'); assert.equal(at(), 'Board'); t.key('ArrowUp'); t.key('ArrowUp'); assert.equal(at(), 'Trash');
  t.key('ArrowLeft'); assert.equal(at(), 'Rail items'); assert.ok(!t.q('.submenu').length);
  t.key('ArrowRight'); t.key('Escape'); assert.equal(at(), 'Rail items'); assert.equal(t.ev('openMenu'), 'View');
  t.key('ArrowRight'); t.key('ArrowLeft'); t.key('ArrowDown'); assert.equal(at(), 'Sidebar list'); t.key('Escape'); assert.equal(t.ev('openMenu'), null);
  // A view off the rail still opens from its shortcut and from links.
  t.key('4', { ctrlKey: true }); assert.equal(t.ev('view'), 'Timeline'); assert.equal(t.q('.rail-button.on').length, 0);
  assert.equal(t.q('.rail-button[data-view=Outline]')[0].title, 'Outline (Ctrl+3)', 'and the others keep theirs');
  // A group with nothing left has no heading, and no rule when collapsed. Write stays whatever was saved.
  t.ev("setPref('railOff', [...PLANNING_VIEWS, 'Write', 'Free write']); render()");
  assert.deepEqual(rail(), ['Manuscript', 'Write', 'Memory', 'Story concept', 'Characters', 'Plots', 'Locations', 'World notes', 'Knowledge', 'Research', 'Mind map', 'Trash']);
  t.ev('toggleRail()'); assert.deepEqual(rail().slice(0, 3), ['Write', '|', 'Story concept']);
  // It is a setting of this computer: nothing in the project changes, and it is there next time.
  assert.equal(JSON.stringify(files), before);
  const again = boot({ files, project: '/home/u/Book', storage: { 'skaldry-prefs': t.w.localStorage.getItem('skaldry-prefs') } }); await again.ready();
  assert.ok(!again.q('.rail-button[data-view=Board]').length && again.q('.rail-button[data-view=Write]').length);
  assert.deepEqual([...t.errors, ...again.errors], []);
});
test('sidebars resize, collapse to a strip, and remember both', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:c,name:'A',cast:[]});openRecord(A)");
  assert.ok(t.q("main > .resize-handle.on-left").length && t.q("main > .resize-handle.on-right").length, 'handles on both sides');
  t.ev("setPref('lw',320);render()");
  assert.equal(t.q('main > nav')[0].style.width, '320px');
  t.q('main > .rail .rail-button.on')[0].click();
  assert.ok(t.q('main > nav.hide').length && t.q('main > .rail').length && t.ev("view") === 'Write', 'the open screen\'s icon hides its list');
  t.q('main > .rail .rail-button.on')[0].click();
  assert.ok(!t.q('main > nav.hide').length, 'and brings it back');
  t.key(']', {
    ctrlKey: true
  });
  assert.ok(t.ev("prefs.rhide") && t.q('main > aside.hide').length, 'right collapses');
  t.ev("view='Outline';uiState.om='tree';render()");
  assert.ok(t.q('main > aside.hide').length && t.q("main > .collapsed-strip.on-right").length, 'collapsed everywhere, Outline included');
  t.ev("setPref('rhide',false);view='Characters';render()");
  assert.ok(t.q("main > .resize-handle.on-left").length, 'record lists resize too');
});
test('custom themes derive a readable palette and save', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  const light = t.ev("derivePalette({p:'#f2e8d8',auto:true,tc:'auto'})"),
    dark = t.ev("derivePalette({p:'#1e2a33',auto:true,tc:'auto'})");
  assert.equal(light.c.ink, '#1f1d1b', 'black text on a light background');
  assert.equal(dark.c.ink, '#f3f1ee', 'white text on a dark one');
  assert.ok(light.ratio >= 4.5 && dark.ratio >= 4.5);
  assert.ok(t.ev("contrast(derivePalette({p:'#f2e8d8',auto:true,tc:'auto'}).c.mut,'#f2e8d8')") >= 4.5, 'muted text stays readable');
  assert.notEqual(light.s, '#f2e8d8');
  assert.equal(t.ev("derivePalette({p:'#1e2a33',auto:false,s:'#c9b393',tc:'grey'}).c.acc"), '#c9b393');
  t.ev("openSettings('Appearance')");
  t.q(".new-theme")[0].click();
  assert.ok(t.q(".theme-editor").length);
  t.q(".theme-editor .theme-form input")[0].value = 'Harbor';
  t.q(".theme-editor .theme-form input")[0].dispatchEvent(new t.w.Event('input', {
    bubbles: true
  }));
  t.q(".theme-editor button").find(b => b.textContent === 'Save theme').click();
  const id = t.ev("themeId");
  assert.ok(/^c/.test(id) && t.ev("THEMES[themeId].n") === 'Harbor', 'saved and applied');
  assert.ok(JSON.parse(t.w.localStorage.getItem('skaldry-themes'))[id], 'stored on this computer');
  assert.ok(t.q(".theme-card-wrap .edit-theme").length, 'listed under Your themes with Edit');
  assert.deepEqual(t.q(".dialog .seg button").map(b => b.textContent), ['Appearance', 'Writing', 'Story', 'Organize'], 'Story survives a redraw');
});
test('drag to reorder or nest, sort options, and clear sort order', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("window.A=createRecord('place',{name:'Cedar',created:1000});window.B=createRecord('place',{name:'Alder',created:2000});window.C=createRecord('place',{name:'Birch',created:3000});view='Locations';uiState.Locations=A;render()");
  const names = () => t.q('nav [data-id]').map(b => b.querySelector(".item-name").textContent.trim());
  assert.deepEqual(names(), ['Cedar', 'Alder', 'Birch'], 'custom order starts as creation order');
  const dt = {
    data: {},
    setData(k, v) {
      this.data[k] = v;
    },
    getData(k) {
      return this.data[k];
    }
  };
  const drag = (src, dst, f) => {
    const r = {
      top: 0,
      height: 100
    };
    dst.getBoundingClientRect = () => r;
    const ev = type => {
      const e = new t.w.Event(type, {
        bubbles: true,
        cancelable: true
      });
      e.dataTransfer = dt;
      e.clientY = f * 100;
      return e;
    };
    src.dispatchEvent(ev('dragstart'));
    dst.dispatchEvent(ev('dragover'));
    dst.dispatchEvent(ev('drop'));
  };
  const el = id => t.q('nav [data-id="' + id + '"]')[0];
  drag(el(t.w.C), el(t.w.A), 0.1);
  assert.deepEqual(names(), ['Birch', 'Cedar', 'Alder'], 'dropping on the top edge places it above');
  drag(el(t.w.B), el(t.w.C), 0.5);
  assert.equal(t.ev("records[B].parent"), t.w.C, 'dropping on the middle nests it');
  const edited = t.ev("records[A].edited");
  drag(el(t.w.A), el(t.w.C), 0.9);
  assert.equal(t.ev("records[A].edited"), edited, 'moving is not editing');
  t.ev("setSort('place','az');render()");
  assert.deepEqual(names(), ['Birch', 'Alder', 'Cedar'], 'A to Z, children under their parent');
  drag(el(t.w.A), el(t.w.C), 0.1);
  assert.equal(t.ev("sortOf('place')"), 'custom', 'dragging switches to custom order');
  assert.deepEqual(names(), ['Cedar', 'Birch', 'Alder'], 'starting from what was on screen');
  t.ev("setSort('place','new');render()");
  assert.equal(names()[0], 'Birch');
  t.ev("setSort('place','custom');render()");
  assert.ok(t.ev("hasCustomOrder('place')"));
  t.ev("clearSortOrder('place')");
  assert.ok(!t.ev("hasCustomOrder('place')"), 'clear returns to creation order');
  assert.ok(t.q("nav .sort-menu").length, 'a sort button is in the sidebar');
});
test('a new theme starts from the theme on screen', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("themeId='dark';applyTheme();openSettings('Appearance')");
  t.q(".new-theme")[0].click();
  const hexes = t.q(".theme-editor .hex-input").map(i => i.value);
  assert.deepEqual(hexes, ['#151311', '#c99475'], 'background and accent come from Dark');
  assert.equal(t.q(".theme-editor .theme-form input")[0].value, 'Dark (custom)');
  assert.equal(t.q(".theme-editor select")[0].value, 'custom', "Dark's own text color is kept");
  assert.ok(!t.q(".theme-editor input[type=checkbox]")[0].checked, 'the accent is not replaced by the automatic match');
  t.q(".theme-editor button").find(b => b.textContent === 'Save theme').click();
  assert.equal(t.ev("THEMES[themeId].v.split(\" \")[9]"), 'c99475', 'saved with the same accent');
});
test('the automatic accent can be complementary or monochromatic', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  const hue = hex => t.ev("rgbHsl(hexRgb('" + hex + "'))[0]");
  const bg = '#e8dccb',
    comp = t.ev("derivePalette({p:'" + bg + "',auto:true,mode:'comp',tc:'auto'}).s"),
    mono = t.ev("derivePalette({p:'" + bg + "',auto:true,mode:'mono',tc:'auto'}).s");
  assert.ok(Math.abs(hue(mono) - hue(bg)) < 6, 'monochromatic keeps the hue');
  assert.ok(Math.abs(((hue(comp) - hue(bg)) % 360 + 360) % 360 - 180) < 6, 'complementary is the opposite hue');
  assert.ok(t.ev("contrast('" + mono + "','" + bg + "')") >= 3.2, 'and still stands out');
  t.ev("openSettings('Appearance')");
  t.q(".new-theme")[0].click();
  assert.equal(t.q(".accent-mode")[0].style.display, 'none', 'the switch hides while the accent is chosen by hand');
  const box = t.q(".theme-editor input[type=checkbox]")[0];
  box.checked = true;
  box.dispatchEvent(new t.w.Event('change', {
    bubbles: true
  }));
  t.q(".accent-mode button[data-mode=mono]")[0].click();
  assert.ok(t.q(".accent-mode button[data-mode=mono]")[0].classList.contains('on'));
  const bgPick = t.q(".color-field input[type=color]")[0];
  bgPick.value = '#2d4a3e';
  bgPick.dispatchEvent(new t.w.Event('input', {
    bubbles: true
  }));
  assert.equal(t.q(".theme-editor select")[0].value, 'auto', 'starting text gives way on a dark background');
  t.choose(t.q(".theme-editor select")[0], 'grey');
  bgPick.value = '#f4f1ea';
  bgPick.dispatchEvent(new t.w.Event('input', {
    bubbles: true
  }));
  assert.equal(t.q(".theme-editor select")[0].value, 'grey', 'a text color you chose stays');
  t.q(".theme-editor button").find(b => b.textContent === 'Save theme').click();
  assert.equal(JSON.parse(t.w.localStorage.getItem('skaldry-themes'))[t.ev("themeId")].mode, 'mono');
});
test('a saved copy of Light or Dark keeps its background, text and accent', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  for (const id of ['light', 'dark']) {
    t.ev("themeId='" + id + "';applyTheme();openSettings('Appearance')");
    t.q('.new-theme')[0].click();
    t.q('.theme-editor button').find(b => b.textContent === 'Save theme').click();
    const v = t.ev('THEMES[themeId].v').split(' '), base = t.ev("THEMES['" + id + "'].v").split(' ');
    assert.deepEqual([2, 4, 9].map(i => v[i]), [2, 4, 9].map(i => base[i]), id + ' copy matches');
    t.ev('closeDialog()');
  }
});
test('Appearance offers Match system, Light and Dark, and your own colors', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("openSettings('Appearance')");
  assert.deepEqual(t.q('.theme-card').map(c => c.textContent), ['Match system', 'Light', 'Dark']);
  assert.ok(t.q('.theme-card')[0].querySelector('input').checked, 'Match system is the default');
  assert.equal(t.w.document.documentElement.dataset.theme, 'light', 'it follows the system');
  t.q('.theme-card input')[2].dispatchEvent(new t.w.Event('change', { bubbles: true }));
  assert.equal(t.ev('themeId'), 'dark');
  assert.equal(t.w.document.documentElement.dataset.theme, 'dark');
  assert.equal(t.w.localStorage.getItem('skaldry-skin'), 'dark', 'saved on this computer');
  const own = t.q('.own-colors')[0];
  own.checked = true;
  own.dispatchEvent(new t.w.Event('change', { bubbles: true }));
  assert.ok(t.q('.theme-editor').length, 'with no colors of your own yet, the picker opens');
});
test('a saved preset theme from before falls back to Match system; your own themes still load', async () => {
  let t = boot({ files: project(), project: '/home/u/Book', dark: true, storage: { 'skaldry-skin': 'espresso' } });
  await t.ready();
  assert.equal(t.ev('themeId'), 'auto');
  assert.equal(t.w.localStorage.getItem('skaldry-skin'), 'auto');
  assert.equal(t.w.document.documentElement.dataset.theme, 'dark', 'Match system on a dark computer');
  assert.deepEqual(t.errors, []);
  const mine = JSON.stringify({ c1: { n: 'Harbor', p: '#e9eef0', s: '#3f6b70', auto: false, mode: 'comp', tc: 'auto' } });
  t = boot({ files: project(), project: '/home/u/Book', storage: { 'skaldry-skin': 'c1', 'skaldry-themes': mine } });
  await t.ready();
  assert.equal(t.ev('themeId'), 'c1');
  assert.equal(t.w.document.documentElement.style.getPropertyValue('--acc'), '#3f6b70', 'your colors are applied');
  t.ev("openSettings('Appearance')");
  assert.ok(t.q('.own-colors')[0].checked, 'Use my own colors is on');
  assert.ok(t.q('.own-theme.on').length && t.q('.edit-theme').length, 'listed with Edit');
});

test('series: turning it on keeps everything in Book 1, books scope the screens, and it all survives a reload', async () => {
  const files = project(); let t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("window.C1=createRecord('chapter',{name:'Low Tide'});createRecord('scene',{parent:C1,name:'Harbor',cast:[]});createRecord('char',{name:'Nora'})");
  t.ev('enableSeries()');
  const b1 = t.ev('currentBook().id');
  assert.equal(t.ev('records[C1].book'), b1, 'existing chapter is in Book 1');
  assert.equal(t.ev('bookChapters().length'), 1);
  t.ev("window.B2=addBook();window.C2=createRecord('chapter',{name:'Second book opens'})");
  assert.equal(t.ev('records[C2].book'), t.w.B2, 'a new chapter joins the book on screen');
  assert.deepEqual(t.ev('bookChapters().map(c=>c.name)'), ['Second book opens'], 'screens show only that book');
  assert.equal(t.ev('scenes().length'), 1, 'series-wide lists still see every book');
  assert.equal(t.ev("recordsOf('char').length"), 1, 'the Codex is shared');
  t.ev("view='Write';render()"); assert.ok(t.q('nav .book-select').length, 'Write has a book picker');
  t.ev('writeAllRecords()'); await t.wait(400);
  assert.ok(Object.keys(files).some(f => /\/books\//.test(f)), 'books are saved in the project folder');
  t = boot({ files, project: '/home/u/Book' }); await t.ready();
  assert.ok(t.ev('seriesOn()') && t.ev('books().length') === 2, 'the series and both books load back');
  assert.equal(t.ev("recordsOf('chapter').find(c=>c.name==='Low Tide').book"), b1);
});

test('acts: on wraps chapters in Act 1, off hides, on again restores', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C1=createRecord('chapter',{name:'One'});window.C2=createRecord('chapter',{name:'Two'})");
  t.ev('enableActs()'); const a1 = t.ev('bookActs()[0].id');
  assert.ok(t.ev('records[C1].act') === a1 && t.ev('records[C2].act') === a1, 'existing chapters are in Act 1');
  t.ev("window.A2=addAct();setField(C2,'act',A2);view='Write';render()");
  assert.deepEqual(t.q('nav .act-heading .item-name').map(x => x.textContent.trim()), ['Act 1', 'Act 2']);
  t.ev("window.C3=createRecord('chapter',{name:'Three'})"); assert.equal(t.ev('records[C3].act'), t.w.A2, 'new chapters join the last act');
  t.ev('disableActs()'); assert.ok(!t.q('nav .act-heading').length, 'off hides the act headings');
  t.ev('enableActs()'); assert.equal(t.ev('records[C2].act'), t.w.A2, 'on again restores the acts');
});

test('plot colors, board filters and the plot grid', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.P1=createRecord('plot',{name:'Storm'});window.P2=createRecord('plot',{name:'Romance'});window.E=createRecord('char',{name:'Nora'});const c=createRecord('chapter',{name:'One'});window.S1=createRecord('scene',{parent:c,name:'Docks',cast:[E],plots:[P1]});window.S2=createRecord('scene',{parent:c,name:'Market',cast:[],plots:[P2]})");
  assert.notEqual(t.ev('plotColor(records[P1])'), t.ev('plotColor(records[P2])'), 'plots get different colors');
  t.ev("view='Board';group='Chapters';render()");
  assert.equal(t.q('.card > .card-band > i').length, 2, 'each card has a band in its plot\u2019s color');
  t.ev("boardFilters().char=[E];render()");
  assert.equal(t.q('.card').length, 1, 'filtering by Nora leaves her one scene');
  t.ev("uiState.boardFilters={char:[],plot:[],place:[]};uiState.boardLayout='grid';render()");
  assert.equal(t.q('.plot-grid tbody tr').length, 2, 'one row per plot');
  assert.equal(t.q('.grid-cell.on').length, 2);
  const empty = t.q('.plot-grid tbody tr')[0].querySelectorAll('.grid-cell')[1]; empty.click();
  assert.ok(t.ev('records[S2].plots.includes(P1)'), 'clicking an empty cell adds the plot to that scene');
  assert.equal(t.q('.plot-grid')[0].style.width, 220 + 120 * 2 + 'px', 'the grid is as wide as its columns, not the screen');
});

test('Board cards wear their plots as a band, and a legend counts the scenes in each (#58)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.P=['Storm','Romance','Debts'].map(name=>createRecord('plot',{name}));window.C=createRecord('chapter',{name:'One'});window.S=[[0],[0,1],[]].map((x,i)=>createRecord('scene',{parent:C,name:'Scene '+i,plots:x.map(k=>P[k]),cast:i?[]:[window.E=createRecord('char',{name:'Nora'})]}));view='Board';group='Chapters';render()");
  const bands = () => t.q('.card').map(c => [...c.querySelectorAll('.card-band > i')].map(x => x.title).join('+')),
    legend = () => t.q('.legend-list .legend-plot').map(x => [...x.querySelectorAll('span')].map(y => y.textContent).join(' '));
  assert.deepEqual(bands(), ['Storm', 'Storm+Romance', '']);
  assert.equal(t.q('.card-band')[1].getAttribute('aria-label'), 'Plots: Storm, Romance');
  // A plot nobody uses shows as 0, and scenes without a plot are counted too.
  assert.deepEqual(legend(), ['Storm 2', 'Romance 1', 'Debts 0', 'No plot 1']);
  assert.equal(t.q('.plot-share > i').length, 3, 'the bar leaves out what has no scenes');
  assert.deepEqual(t.q('.plot-legend .toolbar-panel .legend-name').map(x => x.textContent), ['Storm', 'Romance', 'Debts', 'No plot'], 'the menu lists them all');
  // Every color names its plot and opens it; the names in the legend can be reached with Tab.
  assert.deepEqual(t.q('.plot-share > i').map(x => x.title), ['Storm: 2 scenes', 'Romance: 1 scene', 'No plot: 1 scene']);
  for (const [part, n, plot] of [['.card-band > i', 2, 1], ['.plot-share > i', 0, 0], ['.legend-list button.legend-plot', 2, 2]]) {
    t.q(part)[n].click(); assert.deepEqual(t.ev('[view,uiState[view]===P[' + plot + ']]'), ['Plots', true], part);
    t.ev("view='Board';render()");
  }
  t.q('.plot-share > i')[2].click(); assert.equal(t.ev('view'), 'Board', 'No plot has nothing to open');
  t.ev("boardFilters().char=[E];render()"); assert.deepEqual(legend(), ['Storm 1', 'Romance 0', 'Debts 0'], 'it counts the cards on screen');
  t.ev("uiState.boardFilters={char:[],plot:[],place:[],tag:[]};uiState.boardLayout='grid';render()"); assert.equal(t.q('.plot-legend').length, 0, 'the plot grid names its rows already');
  t.ev("uiState.boardLayout='columns';P.forEach(id=>records[id].trashed=true);render()"); assert.ok(!t.q('.plot-legend').length && !t.q('.card-band').length);
  // New plots take a color that is still free, up to twelve.
  t.ev("P.forEach(id=>records[id].trashed=false);for(let i=0;i<9;i++)createRecord('plot',{name:'Plot '+i})"); assert.equal(t.ev("new Set(recordsOf('plot').map(plotColor)).size"), 12);
  t.ev("records[P[1]].trashed=true;window.Q=createRecord('plot',{name:'Late'})"); assert.equal(t.ev('records[Q].color'), t.ev('records[P[1]].color'));
});

test('a plot can have any color, picked with Custom color on its page (#58)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.P=createRecord('plot',{name:'Storm'});view='Plots';uiState.Plots=P;render()");
  const pick = t.q('.plot-custom input')[0], own = () => t.q('.plot-custom')[0].classList.contains('on');
  assert.equal(pick.value, t.ev('records[P].color'), 'it starts from the color the plot has'); assert.ok(!own());
  assert.equal(t.q('.plot-swatch.on').length, 1);
  pick.value = '#12ab9f'; pick.oninput();
  assert.equal(t.ev('records[P].color'), '#12ab9f'); assert.ok(own()); assert.equal(t.q('.plot-swatch.on').length, 0);
  assert.equal(t.q('.plot-custom input')[0], pick, 'the page is not redrawn while the color window is open');
  assert.equal(t.q('main nav [data-id="' + t.ev('P') + '"] .plot-dot')[0].style.background, 'rgb(18, 171, 159)');
  t.ev('render()'); assert.ok(own()); assert.equal(t.q('.plot-custom input')[0].value, '#12ab9f');
  t.q('.plot-swatch')[2].click(); assert.ok(!own()); assert.equal(t.ev('records[P].color'), t.ev('PLOT_CHOICES[2]'));
});

test('custom fields are defined in Settings and filled on records', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.S1=createRecord('scene',{parent:c,name:'Docks',cast:[]});openRecord(S1)");
  assert.ok(!t.q('.custom-fields').length, 'no Fields section until a field exists');
  t.ev("saveFieldDefs('scene',[{id:'g',name:'Goal',kind:'text'},{id:'t',name:'Tension',kind:'choice',options:['Low','High']}]);render()");
  t.type(t.q('.custom-fields input')[0], 'Find the pass');
  t.choose(t.q('.custom-fields select')[0], 'High');
  assert.deepEqual(t.ev('records[S1].fields'), { g: 'Find the pass', t: 'High' });
  t.ev("openSettings('Organize')"); assert.ok(t.q('.field-def').length === 2, 'Settings lists the fields');
});

test('outline export lists chapters and scenes with their details', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.E=createRecord('char',{name:'Nora'});window.P1=createRecord('plot',{name:'Storm'});const c=createRecord('chapter',{name:'Low Tide',synopsis:'Nora returns.'});createRecord('scene',{parent:c,name:'Docks',synopsis:'She steps off the boat.',pov:E,cast:[E],plots:[P1]});records.build={...exportOptions(),title:'The Book'}");
  const md = t.ev('outlineMarkdown()');
  assert.match(md, /# The Book/); assert.match(md, /### 1\. Low Tide/); assert.match(md, /\*\*Docks\.\*\* She steps off the boat\./);
  assert.match(md, /Point of view: Nora/); assert.match(md, /Plots: Storm/);
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)};outlineDocx()");
  const doc = t.ev("__cap['word/document.xml']"), parser = new t.w.DOMParser();
  assert.ok(!parser.parseFromString(doc, 'application/xml').querySelector('parsererror'), 'the Word file is well-formed');
  assert.match(doc, /Low Tide/);
});

test('menu screens fill the window, and Back or Esc returns to where you were (#55)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'One'});window.S=createRecord('scene',{parent:C,name:'A',cast:[],text:'Rain.'});addRevisit(S,{a:'',z:'',q:''});records[createRecord('char',{name:'Old keeper'})].trashed=1;openRecord(S)");
  const name = () => t.q('.view-title').map(x => x.textContent).join(), at = () => t.ev('view'), back = () => t.q('.go-back')[0].click();
  const screens = { Search: 'Search', Trash: 'Trash', Stats: 'Writing statistics', Build: 'Export', Pages: 'Page view', Help: 'Help', Templates: 'Templates', Revisit: 'Revisit', Polish: 'Polish' };
  for (const [v, label] of Object.entries(screens)) {
    t.ev(`view='${v}';render()`);
    assert.equal(name(), label, 'one name, in the bar');
    assert.equal(t.q('header .go-back').length + t.q('main .go-back').length, 1, label + ' has the one Back');
    assert.ok(!t.q('.sheet-scrim').length && !t.q('main .prose[data-sid]').length, label + ' is not laid over the scene');
    assert.ok(t.w.document.title.startsWith(label + ' '), 'the window is named after it');
    assert.ok(!t.ev('windowOpen()'));
    if (v === 'Search') t.ev("document.querySelector('.screen-search').focus()");
    t.key('Escape'); assert.equal(at(), 'Write', 'Esc leaves ' + label);
    t.ev(`view='${v}';render()`); back(); assert.equal(at(), 'Write', 'so does Back'); assert.equal(t.ev('uiState.Write'), t.w.S);
  }
  // In a narrow window the whole page scrolls, and that comes back too.
  t.ev("document.querySelector('main').scrollTop=300;view='Help';render();document.querySelector('main').scrollTop=0"); back(); assert.equal(t.ev("document.querySelector('main').scrollTop"), 300);
  // One step at a time, and never round in a circle.
  t.ev("goView('Board');view='Help';render();view='Templates';render()");
  back(); assert.equal(at(), 'Help'); t.key('Escape'); assert.equal(at(), 'Board');
  t.ev("openPageView();view='Build';render();openPageView()"); back(); assert.equal(at(), 'Board', 'Page view, Export and Page view again is one step back');
  // The rail works from there, and has no view lit but Trash.
  t.ev("view='Help';render()"); assert.equal(t.q('.rail-button.on').length, 0);
  t.ev("goView('Trash')"); assert.equal(t.q('.rail-button.on')[0].dataset.view, 'Trash');
  t.key('1', { ctrlKey: true }); assert.equal(at(), 'Write');
  // In a field, the first Esc leaves the field.
  t.ev("view='Build';render();document.querySelector('.screen .page input').focus()");
  t.key('Escape'); assert.equal(at(), 'Build'); assert.equal(t.w.document.activeElement.tagName, 'BODY'); t.key('Escape'); assert.equal(at(), 'Write');
  // A menu, Find or a window over the screen closes first.
  t.ev("view='Templates';render()"); t.q('.page-strip details')[0].open = true; t.key('Escape'); assert.equal(at(), 'Templates'); assert.ok(!t.q('.page-strip details')[0].open);
  t.ev('openFind()'); t.key('Escape'); assert.equal(t.q('.findbar').length, 0); assert.equal(at(), 'Templates');
  t.ev('showAbout()'); t.key('Escape'); assert.equal(t.q('.dialog').length, 0); assert.equal(at(), 'Templates'); t.key('Escape'); assert.equal(at(), 'Write');
  t.ev("defineCategories('char',['Antagonists']);openSettings('Organize')");
  t.q('.category-line button').find(b => /Template/.test(b.textContent)).click();
  assert.equal(name(), 'Templates');
  back(); assert.ok(t.q('.dialog .seg button.on')[0].textContent === 'Organize', 'Back from a category template reopens Settings on Organize');
  assert.equal(at(), 'Write');
  assert.deepEqual(t.errors, []);
});

test('Back returns to the page or screen before this one, from every screen', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:C,name:'A',cast:[],text:'Rain.\\n\\nMore rain.'});window.B=createRecord('scene',{parent:C,name:'B',cast:[],text:'Sun.'});window.N=createRecord('char',{name:'Nora'});window.M=createRecord('char',{name:'Mara'})");
  const at = () => t.ev("view + ':' + ((pageRecord() || {}).name || '')"), button = () => t.q('header .go-back')[0], alt = o => t.key('ArrowLeft', { altKey: true, ...o });
  t.ev('namingId=null;placesBefore=[];openRecord(A)'); t.ev('placesBefore=[];render()');
  assert.ok(button().disabled, 'nowhere to go back to yet'); alt(); assert.equal(at(), 'Write:A');
  t.ev("openRecord(B);goView('Board');goToRecord(records[N]);goToRecord(records[M]);openPageView()");
  assert.equal(button().title, 'Back to Mara (Alt+\u2190)'); assert.equal(button().dataset.open, t.w.M);
  for (const place of ['Characters:Mara', 'Characters:Nora', 'Board:', 'Write:B', 'Write:A']) { alt(); assert.equal(at(), place); }
  assert.ok(button().disabled);
  // The cursor comes back, also when a click on the list took it from the page first.
  t.ev("window.ed=document.querySelector('.prose[data-sid]');ed.focus();getSelection().collapse(ed.lastElementChild.firstChild,1);window.was=JSON.stringify(cursorIn(ed));ed.blur();document.querySelector('main section').scrollTop=120;openRecord(B)");
  button().click(); assert.equal(at(), 'Write:A');
  assert.equal(t.ev("document.activeElement.dataset.sid"), t.w.A); assert.equal(t.ev('JSON.stringify(cursorIn(document.activeElement))'), t.w.was); assert.equal(t.ev("document.querySelector('main section').scrollTop"), 120);
  // The Trash is passed over, and drawing the same page again is not a new place.
  t.ev("openRecord(B);render();render();goView('Outline');deleteRecord(records[B])"); assert.equal(button().title, 'Back to A (Alt+\u2190)'); alt(); assert.equal(at(), 'Write:A');
  // A window in front, a menu, a held key and other combinations leave the page alone.
  t.ev("goView('Board');showAbout()"); alt(); assert.equal(at(), 'Board:'); t.ev('closeDialog()');
  t.ev("showMenu('View',true)"); alt(); assert.equal(at(), 'Board:'); t.ev('hideMenu()');
  alt({ repeat: true }); alt({ ctrlKey: true }); alt({ shiftKey: true }); t.key('ArrowLeft'); assert.equal(at(), 'Board:');
  t.ev("menus().View.find(x=>x[0]==='Back')[2]()"); assert.equal(at(), 'Write:A');
  // On a Mac, Option+Left stays with the text.
  Object.defineProperty(t.w.navigator, 'platform', { value: 'MacIntel', configurable: true }); t.ev("goView('Board')"); alt(); assert.equal(at(), 'Board:'); assert.equal(button().title, 'Back to A (\u2303\u2318\u2190)');
  t.key('ArrowLeft', { ctrlKey: true, metaKey: true }); assert.equal(at(), 'Write:A');
  assert.deepEqual(t.errors, []);
});

test('the command palette goes to any page and runs any menu command by name (#40)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Low Tide'});window.A=createRecord('scene',{parent:C,name:'Harbor',cast:[],text:'Rain on the pier.'});window.B=createRecord('scene',{parent:C,name:'The Ring',cast:[],text:'Sun.'});window.N=createRecord('char',{name:'Zo\\u00eb Bell',aliases:['Captain']});window.X=createRecord('char',{name:'Mara'});trashRecord(X);createRecord('act',{name:'Act of Storms'});namingId=null;openRecord(A);openRecord(B);openRecord(A)");
  const open = () => t.key('K', { ctrlKey: true, shiftKey: true }),
    box = () => t.q('.palette .palette-box')[0],
    type = q => { box().value = q; box().dispatchEvent(new t.w.Event('input', { bubbles: true })); },
    press = key => { const e = new t.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); box().dispatchEvent(e); return e; },
    names = () => t.q('.palette-list .palette-name').map(x => x.textContent),
    marked = () => t.q('.palette-list button.on .palette-name').map(x => x.textContent).join(),
    go = q => { open(); type(q); press('Enter'); };
  // Before anything is typed: the pages you were on, the screens, then every command in the menus.
  open(); assert.equal(t.w.document.activeElement, box()); assert.equal(marked(), 'The Ring');
  const all = JSON.parse(t.ev("JSON.stringify(Object.values(menus()).flat().filter(Array.isArray).map(i => i[0]))")).filter(n => !n.startsWith('Command palette'));
  for (const n of all) assert.ok(names().includes(n), n + ' is in the palette');
  for (const v of ['Board', 'Tasks', 'Idea boards', 'Revisit', 'Mind map']) assert.ok(names().includes(v), v);
  assert.ok(!names().some(n => n.startsWith('Command palette')), 'it does not list itself');
  // Enter swaps between two pages, and is not passed on to the text.
  assert.ok(press('Enter').defaultPrevented); assert.equal(t.q('.palette').length, 0); assert.equal(t.ev('uiState.Write'), t.w.B);
  open(); press('Enter'); assert.equal(t.ev('uiState.Write'), t.w.A);
  t.key('ArrowLeft', { altKey: true }); assert.equal(t.ev('uiState.Write'), t.w.B, 'Back works from there as usual');
  // Names, without accents or capitals, aliases, and a scene with its chapter.
  go('zoe'); assert.equal(t.ev("view+uiState.Characters"), 'Characters' + t.w.N);
  t.ev('openRecord(B)'); go('captain'); assert.equal(t.ev('view'), 'Characters');
  go('low harbor'); assert.equal(t.ev("view+uiState.Write"), 'Write' + t.w.A);
  open(); type('mara'); assert.deepEqual(names(), ['Search the project for \u201cmara\u201d'], 'nothing from the Trash');
  type('act of'); assert.equal(names().length, 1, 'no acts while the project has none');
  // The arrows go round, a click works, and Esc closes it without a trace.
  type('board'); assert.equal(marked(), 'Board'); press('ArrowUp'); assert.equal(marked(), names().at(-1)); press('ArrowDown'); assert.equal(marked(), 'Board');
  t.key('Escape'); assert.equal(t.q('.palette').length, 0); assert.equal(t.ev('view'), 'Write');
  open(); type('timeline'); t.q('.palette-list button')[0].click(); assert.equal(t.ev('view'), 'Timeline');
  // Commands show their shortcut. One that can't be used now is gray, and Enter does nothing with it.
  t.ev("goView('Board');lastEditor=null"); open(); type('unassign');
  const row = t.q('.palette-list button')[0]; assert.ok(row.disabled); assert.equal(row.querySelector('kbd').textContent, 'Ctrl+Shift+U'); assert.equal(marked(), '');
  press('Enter'); assert.equal(t.q('.palette').length, 1); type('daily'); press('Enter'); assert.equal(t.ev('goalOn()'), false, 'a View command runs');
  go('settings'); assert.equal(t.q('.dialog')[0].getAttribute('aria-label'), 'Settings');
  open(); assert.equal(t.q('.palette').length, 0, 'it waits while a window is open'); t.key('Escape');
  // A command that needs the cursor gets it back first.
  t.ev("openRecord(A);window.ed=document.querySelector('.prose[data-sid]');ed.focus();getSelection().setBaseAndExtent(ed.lastElementChild.firstChild,0,ed.lastElementChild.firstChild,4);window.ran=null;document.execCommand=(c)=>{ran=[c,getSelection().toString(),document.activeElement===ed];return true}");
  open(); type('copy'); assert.ok(!t.q('.palette-list button')[0].disabled); press('Enter'); assert.equal(t.ev('JSON.stringify(ran)'), '["copy","Rain",true]');
  // The last row looks inside the text.
  go('on the pier'); assert.equal(t.ev("view+uiState.q"), 'Searchon the pier'); assert.equal(t.q('.search-hit').length, 1);
  assert.equal(t.ev('records[A].text'), 'Rain on the pier.');
  assert.deepEqual(t.errors, []);
});

test('F1 opens Help, and strikethrough and lists have shortcuts', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:C,name:'A',cast:[],text:'Rain.'});namingId=null;openRecord(A);Object.defineProperty(HTMLElement.prototype,'isContentEditable',{configurable:true,get(){return this.getAttribute('contenteditable')==='true'}});window.ran=[];document.execCommand=c=>(ran.push(c),true);window.ed=document.querySelector('.prose[data-sid]');ed.focus()");
  const press = (key, code) => { const e = new t.w.KeyboardEvent('keydown', { key, code, ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }); t.w.ed.dispatchEvent(e); assert.ok(e.defaultPrevented, key); };
  // What Shift and a number type depends on the keyboard.
  press('X', 'KeyX'); press('*', 'Digit8'); press('/', 'Digit7');
  assert.equal(t.ev('ran.join()'), 'strikeThrough,insertUnorderedList,insertOrderedList');
  t.w.ed.blur(); t.key('F1'); assert.equal(t.ev("view+uiState.helpTab"), 'HelpFeatures');
  t.key('ArrowLeft', { altKey: true }); t.ev('showAbout()'); t.key('F1'); assert.equal(t.ev('view'), 'Write', 'it waits while a window is open');
  assert.deepEqual(t.errors, []);
});

test('every screen has a shortcut, and so do the commands used while writing', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:C,name:'A',cast:[],text:'Rain.'});window.N=createRecord('char',{name:'Nora'});namingId=null;openRecord(A)");
  const views = JSON.parse(t.ev("JSON.stringify([...RAIL_GROUPS.flatMap(([, v]) => v), 'Revisit', 'Book pages'])")), keys = views.map(v => t.ev(`screenKeys('${v}')`));
  assert.ok(keys.every(Boolean), 'no screen is without one'); assert.equal(new Set(keys).size, views.length, 'and none share one');
  // By the key itself, whatever the keyboard or Option makes of it.
  const alt = (n, o) => t.key('\u00a1', { code: 'Digit' + n, altKey: true, ...o });
  ['Free write', 'Tasks', 'Idea board', 'Story concept', 'Research', 'Mind map', 'Book pages', 'Revisit'].forEach(v => { alt(+t.ev(`screenKeys('${v}')`).slice(-1)); assert.equal(t.ev('view'), v); });
  alt(1, { ctrlKey: true }); alt(1, { shiftKey: true }); t.key('1', { code: 'Numpad1', altKey: true }); assert.equal(t.ev('view'), 'Revisit', 'AltGr and the number pad still type');
  t.ev('showAbout()'); alt(2); assert.equal(t.ev('view'), 'Revisit', 'they wait while a window is open'); t.key('Escape'); t.ev('openRecord(A)');
  t.key('F11'); assert.ok(t.ev("document.body.classList.contains('focus')")); t.key('F11'); assert.ok(!t.ev("document.body.classList.contains('focus')"));
  t.key('/', { ctrlKey: true }); assert.equal(t.q('.dialog')[0].getAttribute('aria-label'), 'Keyboard shortcuts'); t.key('Escape');
  t.key('Y', { ctrlKey: true, shiftKey: true }); assert.match(t.q('.dialog h3')[0].textContent, /Version history: A/); t.key('Escape'); t.ev('goToRecord(records[N])'); t.key('Y', { ctrlKey: true, shiftKey: true }); assert.match(t.q('.dialog h3')[0].textContent, /Version history: Nora/); t.key('Escape'); t.ev('openRecord(A)');
  t.ev('uiState.ref=N;render()'); t.key('D', { ctrlKey: true, shiftKey: true }); assert.equal(t.ev('uiState.ref'), ''); assert.equal(t.ev("menus().View.find(x=>x[0]==='Reference panel')[1]"), 'Ctrl+Shift+D');
  // Zoom out is on the key a German keyboard has where others have the slash.
  t.key('-', { code: 'Slash', ctrlKey: true }); assert.equal(t.q('.dialog').length, 0);
  Object.defineProperty(t.w.navigator, 'platform', { value: 'MacIntel', configurable: true });
  assert.equal(t.ev("keyText('Alt+1 to Alt+7')"), '\u2325\u23181 to \u2325\u23187'); assert.equal(t.ev("keyText('F11')"), '\u21e7\u2318Enter');
  alt(2); assert.equal(t.ev('view'), 'Write', 'Option and a number types'); alt(2, { metaKey: true }); assert.equal(t.ev('view'), 'Tasks');
  t.ev('openRecord(A)'); t.key('Enter', { metaKey: true, shiftKey: true }); assert.ok(t.ev("document.body.classList.contains('focus')"));
  assert.deepEqual(t.errors, []);
});

test('Tasks and Revisit have the same bar as the Board, and Search has one search box (#55)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  for (const v of ['Board', 'Outline', 'Timeline', 'Tasks', 'Idea board', 'Mind map', 'Revisit']) {
    t.ev(`view='${v}';render()`);
    // An idea board's heading is its name, which can be written in.
    assert.deepEqual(t.q('main section > .page-strip .view-title').map(x => (x.querySelector('textarea') || {}).value || x.textContent), [v], v);
    assert.equal(t.q('main h1').length, 1, v);
  }
  t.ev("view='Search';render()");
  assert.ok(t.q('header .end')[0].classList.contains('covered'), 'the one in the header steps aside');
  t.w.document.activeElement.blur(); t.key('k', { ctrlKey: true });
  assert.ok(t.w.document.activeElement.matches('.screen-search'), 'and Ctrl+K goes to the one on the page');
  t.key('Escape'); assert.equal(t.ev('view'), 'Revisit'); assert.ok(!t.q('header .end')[0].classList.contains('covered'));
});

test('every window has a button that closes it (#55)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'One'});window.S=createRecord('scene',{parent:C,name:'A',cast:[],text:'Rain.[^a]',footnotes:{a:'Old.'}});openRecord(S)");
  const windows = ['openSettings()', 'openGoal()', 'showKeys()', 'showAbout()', 'newProject()', 'switchProject()', "pickEntry('Link to an entry',()=>{})", "editFootnote(records[S],'a')",
    'confirmDelete(records[S])', 'confirmDelete(records[C])', 'openNameGenerator()', 'openRecordHistory(S)', 'openAddToChapter(S)', 'openTimelinesDialog()', 'openListEditor(ACCOMPLISHMENT_LIST)', 'openListEditor(STATUS_LIST)', 'openManuscriptDetails()', 'openCommandPalette()'];
  for (const open of windows) {
    t.ev(open); await t.wait(5);
    const close = t.q('.dialog .dact button').filter(b => /^(Done|Cancel|Close)$/.test(b.textContent));
    assert.equal(close.length, 1, open);
    close[0].click(); assert.equal(t.q('.dialog').length, 0, open);
  }
  assert.equal(t.ev('records[S].footnotes.a'), 'Old.');
  t.ev("newTask()"); t.q('.sheet-close')[0].click(); assert.equal(t.q('.sheet').length, 0);
  assert.deepEqual(t.errors, []);
});

test('keyboard: Tab between board titles, arrows and F2 in lists, Ctrl+N for a new scene', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C1=createRecord('chapter',{name:'One'});window.C2=createRecord('chapter',{name:'Two'});view='Board';group='Chapters';render()");
  const titles = t.q('.col .ch'); titles[0].focus();
  titles[0].dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
  assert.equal(t.w.document.activeElement, t.q('.col .ch')[1], 'Tab goes to the next column title');
  t.ev("view='Characters';createRecord('char',{name:'Nora'});createRecord('char',{name:'Tomas'});render()");
  const items = t.q('nav [data-id]'); items[0].focus();
  items[0].dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
  assert.equal(t.w.document.activeElement, t.q('nav [data-id]')[1], 'Down moves to the next item');
  t.w.document.activeElement.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'F2', bubbles: true, cancelable: true }));
  assert.ok(t.q('input.rename-input').length, 'F2 renames');
  t.ev('render()'); const before = t.ev("recordsOf('scene').length");
  t.ev("view='Write';openRecord(C2);render()"); t.key('n', { ctrlKey: true });
  assert.equal(t.ev("recordsOf('scene').length"), before + 1);
  assert.equal(t.ev("records[uiState.Write].parent"), t.w.C2, 'the new scene is in the current chapter');
});

test('a new record opens with its name selected (#16); Ctrl+N makes the kind on screen (#15)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  const active = () => t.w.document.activeElement;
  t.ev("view='Characters';render()");
  t.q('main .empty button')[0].click();
  assert.equal(t.ev("records[uiState.Characters].type"), 'char');
  assert.ok(active().matches('textarea.title'), 'the name field has focus');
  assert.equal(active().selectionStart, 0); assert.equal(active().selectionEnd, active().value.length, 'the whole name is selected');
  active().blur();
  t.key('n', { ctrlKey: true });
  assert.equal(t.ev("recordsOf('char').length"), 2, 'Ctrl+N on Characters makes a character');
  assert.ok(active().matches('textarea.title') && active().dataset.rid === t.ev('uiState.Characters'));
  t.ev("view='Locations';render()"); t.key('n', { ctrlKey: true });
  assert.equal(t.ev("records[uiState.Locations].type"), 'place', 'a location on Locations');
  assert.equal(t.ev("menus().File[0][0]"), 'New location', 'File menu names what Ctrl+N makes');
  t.ev("view='Timeline';render()"); t.key('n', { ctrlKey: true });
  assert.equal(t.ev("recordsOf('event').length"), 1, 'an event on the Timeline');
  assert.ok(active().matches('textarea.title') && active().dataset.rid === t.ev('uiState.ev'));
  t.ev("view='Tasks';render()"); t.key('n', { ctrlKey: true }); await t.wait(30);
  assert.equal(t.ev("recordsOf('task').length"), 1, 'a task on Tasks');
  t.ev("closeTask&&closeTask()");
  t.ev("view='Help';render()"); assert.equal(t.ev("menus().File[0][0]"), 'New task', 'on Help, the screen you came from decides');
  t.ev("view='Free write';render()"); assert.equal(t.ev("menus().File[0][0]"), 'New scene');
  t.ev("view='Characters';uiState.Characters=createRecord('char',{name:'Nora Bell'});render()");
  assert.ok(!active().matches('textarea.title'), 'a record made with a name does not take focus');
  assert.equal(t.ev("namingId"), null);
});

test('categories can be created in Settings, kept while empty, and have their own templates', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("openSettings('Organize')"); t.q('.dialog button').find(b => b.textContent === 'Add a category').click();
  assert.ok(t.ev("categoriesOf('char').includes('New category')"), 'an empty category is kept');
  const name = t.q('.category-line input')[0]; name.value = 'Antagonists'; name.dispatchEvent(new t.w.Event('change', { bubbles: true }));
  assert.ok(t.ev("categoriesOf('char').includes('Antagonists')"));
  t.ev("records.templates={...allTemplates(),'char:Antagonists':'## Motive\\n\\n## Methods\\n'};closeDialog()");
  t.ev("window.X=createRecord('char',newRecordIn('char','Antagonists'))");
  assert.match(t.ev('records[X].text'), /^## Motive/, 'new records start from the category template');
});

test('story order for the grid and Timeline; word targets hidden until set; Outline opens as a grouped table', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.P=createRecord('plot',{name:'Storm'});const c=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:c,name:'Now',cast:[],plots:[P]});window.B=createRecord('scene',{parent:c,name:'Years before',cast:[],plots:[P]});createRecord('event',{name:'Later',start:10,end:10,scenes:[A]});createRecord('event',{name:'Earlier',start:1,end:1,scenes:[B]})");
  t.ev("view='Board';uiState.boardLayout='grid';render()");
  assert.deepEqual(t.q('.grid-scene').map(b => b.textContent), ['Now', 'Years before'], 'manuscript order by default');
  t.ev("uiState.gridOrder='story';render()");
  assert.deepEqual(t.q('.grid-scene').map(b => b.textContent), ['Years before', 'Now'], 'story order puts the flashback first');
  t.ev("view='Timeline';render()"); assert.ok(t.q('.tl').length, 'the Timeline opens in story time');
  t.ev("uiState.timelineOrder='manuscript';render()"); assert.deepEqual(t.q('.event-list .outline-link').map(b => b.textContent), ['Later', 'Earlier']);
  t.ev('openRecord(A)'); assert.ok(!t.q('aside .progress').length, 'no word target until one is set');
  t.ev("setField(A,'target',500);render()"); assert.ok(t.q('aside .progress').length);
  t.ev("view='Outline';uiState.om=undefined;render()"); assert.ok(t.q('table.otab').length && t.q('.outline-group').length, 'the Outline opens as a table grouped by chapter');
});

test('board toolbar: one View menu, one Filter menu, removable filter chips', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.E=createRecord('char',{name:'Nora'});const c=createRecord('chapter',{name:'One'});createRecord('scene',{parent:c,name:'Docks',cast:[E]});createRecord('scene',{parent:c,name:'Market',cast:[]});view='Board';group='Chapters';render()");
  assert.equal(t.q('.view-toolbar .toolbar-menu').length, 2, 'Group and Filter menus');
  assert.match(t.q('.view-toolbar summary')[0].textContent, /Group: Chapters/);
  t.q('.view-toolbar .seg button').find(b => b.textContent === 'Plot grid').click();
  assert.equal(t.ev('uiState.boardLayout'), 'grid');
  assert.match(t.q('.view-toolbar summary')[0].textContent, /Order:/, 'the grid shows Order instead of Group');
  t.ev("uiState.boardLayout='columns';uiState.openToolbarMenu='filter';render()");
  const box = t.q('.filter-group input')[0]; box.checked = true; box.dispatchEvent(new t.w.Event('change', { bubbles: true }));
  assert.ok(t.q('.toolbar-menu[open]').length, 'the filter menu stays open while you choose');
  assert.equal(t.q('.card').length, 1); assert.match(t.q('.view-toolbar summary')[1].textContent, /Filter \(1\)/);
  t.q('.filter-chip button')[0].click(); assert.equal(t.q('.card').length, 2, 'removing the chip removes the filter');
});

test('research: links and files, previews, and the reference panel', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.L=createRecord('research',{name:'Lighthouse history',kind:'link',url:'https://example.com/lighthouses'});window.P=createRecord('research',{name:'Map',kind:'file',mime:'application/pdf',asset:'',fileName:'map.pdf'})");
  assert.equal(t.ev('researchKind(records[L])'), 'link'); assert.equal(t.ev('researchKind(records[P])'), 'pdf');
  t.ev("view='Research';uiState.Research=L;render()");
  assert.ok(t.q('.research-link').length && /example\.com/.test(t.q('.research-url')[0].textContent), 'a link shows its address and an Open button');
  assert.deepEqual(t.q('nav .nav-header .nav-icon-button').map(b => b.getAttribute('aria-label')).slice(0, 3), ['New document', 'Add files', 'Add a web link'], 'the sidebar offers a document, files and a link');
  t.ev("const c=createRecord('chapter',{name:'One'});const s=createRecord('scene',{parent:c,name:'A',cast:[]});openRecord(s);uiState.ref=L;render()");
  assert.ok(t.q('main .ref').length, 'research shows beside a scene in the reference panel');
});

test('research: a blank document needs no file (#42)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("view='Research'; render()");
  assert.deepEqual(t.q('.nav-header .nav-icon-button').map(b => b.title).slice(0, 3), ['New document', 'Add files', 'Add a web link'], 'all three are there before the first entry');
  assert.equal(t.q('main .empty button').length, 0, 'and the empty page repeats none of them');
  t.q('.new-entry-button')[0].click();
  const D = t.ev('uiState.Research');
  assert.equal(t.ev(`records['${D}'].name`), 'New document');
  assert.equal(t.q('textarea.title')[0], t.w.document.activeElement, 'its name is ready to type over');
  assert.equal(t.q('.research-preview').length, 0, 'no missing file is shown');
  assert.equal(t.q('.entry-document .writing-sheet .prose').length, 1);
  t.type(t.q('textarea.title')[0], 'Lamp routine');
  const page = t.q('.writing-sheet .prose')[0];
  page.innerHTML = '<div>Trimmed every four hours.</div>';
  page.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  await t.ev('writeAllRecords()'); await t.wait(1000);
  const file = Object.keys(t.files).find(f => /research\/Lamp routine\.md$/.test(f));
  assert.ok(file && /Trimmed every four hours\./.test(t.files[file]), 'saved as a file of its own in research/');
  // Beside a scene.
  t.ev("const c=createRecord('chapter',{name:'Arrival'}); uiState.Write=createRecord('scene',{name:'Harbor',parent:c,cast:[]}); view='Research'; render()");
  t.q('.entry-buttons button').find(b => b.textContent === 'Open beside a scene').click();
  assert.ok(/Trimmed every four hours/.test(t.q('main .ref')[0].textContent));
  // Ctrl+N, File > New and the + on a category make documents as well.
  t.ev("view='Research'; render()");
  assert.equal(t.ev('newHere()[0]'), 'New document');
  t.ev("setField(uiState.Research,'cat','Trade'); render()");
  const plus = t.q('nav .nav-group[data-cat="Trade"] .group-add').find(b => /^New document in Trade$/.test(b.title));
  plus.click();
  assert.equal(t.ev('researchKind(records[uiState.Research])'), 'document');
  assert.equal(t.ev('records[uiState.Research].cat'), 'Trade');
  // A file that went missing still says so.
  t.ev("uiState.Research=createRecord('research',{name:'Chart',kind:'file',asset:'',mime:'image/png',fileName:'chart.png'}); render()");
  assert.ok(/missing/.test(t.q('.research-preview')[0].textContent));
  // The words are there when the project is opened again.
  await t.ev('writeAllRecords()');
  const t2 = boot({ files: t.files, project: '/home/u/Book' }); await t2.ready();
  const r = t2.ev("JSON.stringify(recordsOf('research').filter(isDocument).map(x=>[x.name,x.text.trim()]))");
  assert.ok(JSON.parse(r).some(([n, x]) => n === 'Lamp routine' && x === 'Trimmed every four hours.'), r);
});

test('research: comments on a document (#42)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.D=createRecord('research',{name:'Lamp routine',text:'Trimmed every four hours.'}); window.L=createRecord('research',{name:'Tides',kind:'link',url:'https://example.com/tides',text:'High at noon.'}); view='Research'; uiState.Research=D; render()");
  const pick = (from, to) => {
      const n = t.q('.writing-sheet .prose')[0], line = t.w.document.createTreeWalker(n, 4).nextNode(), r = t.w.document.createRange();
      r.setStart(line, from); r.setEnd(line, to);
      const s = t.w.getSelection(); s.removeAllRanges(); s.addRange(r);
    };
  assert.equal(t.q('.entry-details .comments').length, 1);
  pick(0, 7);
  t.key('M', { ctrlKey: true, shiftKey: true });
  assert.equal(t.ev('records[D].comments[0].q'), 'Trimmed');
  await t.wait(50);
  const box = t.q('.comment-edit .comment-text')[0];
  assert.equal(t.w.document.activeElement, box, 'the comment is ready to type');
  box.innerHTML = 'Check the rota';
  box.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  assert.equal(t.ev('records[D].comments[0].text'), 'Check the rota');
  assert.ok(!/Check the rota/.test(t.ev('markdown()')), 'comments stay out of exports');
  // Kept in the document's own file, and there again when the project is reopened.
  await t.ev('writeAllRecords()');
  const t2 = boot({ files: t.files, project: '/home/u/Book' }); await t2.ready();
  assert.equal(t2.ev("recordsOf('research').find(isDocument).comments[0].text"), 'Check the rota');
  // Going back to an earlier version changes the text and leaves the comments.
  await t.ev("restoreRecordVersion(D,{rec:{name:'Lamp routine',comments:[]},text:'Older words.'})");
  assert.equal(t.ev('records[D].text'), 'Older words.');
  assert.equal(t.ev('records[D].comments.length'), 1, 'comments outlive a restore');
  t.ev('render()');
  t.q('.comment-actions button').find(b => b.textContent === 'Resolve').click();
  assert.equal(t.ev('openComments(records[D]).length'), 0);
  // A link or a file has notes, without comments.
  t.ev('uiState.Research=L; render()');
  assert.equal(t.q('.comments').length, 0);
  t.ev('addComment()');
  assert.equal(t.ev('records[L].comments'), undefined);
});

test('the reference panel opens beside Free write too', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.L=createRecord('loc',{name:'Harbor',text:'Fog most mornings.'});view='Free write';render()");
  const btn = () => t.q('.tab-tools button, .tools-end button').find(b => /reference panel|beside your writing/.test(b.title || b.getAttribute('aria-label') || ''));
  assert.ok(btn(), 'Free write has the reference panel button');
  assert.ok(!t.q('main .ref').length, 'no panel until an entry is picked');
  t.ev("uiState.ref='';pickEntry=(title,fn)=>fn(records[L]);refToggle()");
  assert.equal(t.ev('view'), 'Free write', 'picking an entry keeps you on Free write');
  assert.ok(t.q('main > .ref').length && /Fog most mornings/.test(t.q('main > .ref')[0].textContent), 'the entry shows beside the page');
  const kids = t.q('main > *').map(k => k.tagName + '.' + k.className);
  assert.ok(kids.findIndex(k => /\bref\b/.test(k)) > kids.findIndex(k => /text-pane/.test(k)) && kids.findIndex(k => /\bref\b/.test(k)) < kids.findIndex(k => /^ASIDE\.(?!ref)/.test(k)), 'it sits between the page and the side panel');
  btn().click();
  assert.equal(t.ev('uiState.ref'), '', 'the button closes it again');
  assert.ok(!t.q('main .ref').length);
  t.ev("view='Board';render();refToggle()");
  assert.equal(t.ev('view'), 'Write', 'from other screens it still opens beside the scene in Write');
});

test('keywords: add, dots, board filter, search, and saved collections', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:c,name:'Boat',cast:[]});window.B=createRecord('scene',{parent:c,name:'Market',cast:[]});openRecord(A)");
  const box = t.q('.keyword-input')[0]; box.value = 'flashback'; box.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.deepEqual(t.ev('records[A].tags'), ['flashback']); assert.ok(t.ev("'flashback' in keywordColors()"), 'a new keyword gets a color');
  assert.ok(t.q('nav [data-id="' + t.w.A + '"] .keyword-dots').length, 'the sidebar shows a dot');
  t.ev("view='Board';group='Chapters';boardFilters().tag=['flashback'];render()"); assert.equal(t.q('.card').length, 1, 'the Board filters by keyword');
  t.ev("uiState.boardFilters=null;uiState.q='flashback';view='Search';render()"); assert.ok(/Boat/.test(t.w.document.body.textContent), 'search finds keywords');
  t.ev("saveCollection('Flashbacks');uiState.q='';render()"); t.q('.collection-line .menu-choice')[0].click();
  assert.equal(t.ev('uiState.q'), 'flashback', 'a collection reruns its search');
});

test('footnotes: editor round trip, Markdown notes and real Word footnotes', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:c,name:'A',cast:[]});records[A].text='The tower fell.[^n1] It burned.';records[A].footnotes={n1:'In the year of the long winter.'}");
  const html = t.ev('markdownToHtml(records[A].text)');
  assert.match(html, /<sup class="footnote-ref"[^>]*data-fn="n1"[^>]*>1<\/sup>/, 'the editor shows a numbered footnote');
  const div = t.w.document.createElement('div'); div.innerHTML = html;
  assert.equal(t.ev('htmlToMarkdown')(div), 'The tower fell.[^n1] It burned.', 'and saves it back unchanged');
  const md = t.ev('markdown()'); assert.match(md, /fell\.\[\^1\]/); assert.match(md, /\[\^1\]: In the year of the long winter\./);
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)};docxPackage('book')");
  const doc = t.ev("__cap['word/document.xml']"), notes = t.ev("__cap['word/footnotes.xml']"), parser = new t.w.DOMParser();
  assert.match(doc, /<w:footnoteReference w:id="1"\/>/); assert.match(notes, /long winter/);
  for (const x of [doc, notes, t.ev("__cap['[Content_Types].xml']"), t.ev("__cap['word/_rels/document.xml.rels']")])
    assert.ok(!parser.parseFromString(x, 'application/xml').querySelector('parsererror'), 'Word parts are well-formed');
});

test('front and back matter: pages are filled in, written on, ordered and kept (#1)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("records.build={...exportOptions(),title:'The Lamp',subtitle:'A Novel',author:'Penny Name',series:'Gull Point',seriesNumber:'2',publisher:'Reef Press',isbnPrint:'111',isbnEbook:'222',dedication:'For *you*',ack:'Thanks.'}");
  const names = (f, side) => t.ev(`pagesIn('${f}','${side}').map(p=>pageName(p.id)).join()`), text = (f, k) => t.ev(`(pagesIn('${f}','front').find(p=>p.kind==='${k}')||{lines:[]}).lines.map(l=>l.t).join('|')`);
  // Pages with nothing on them stay out, and the half title is for print.
  assert.equal(names('print', 'front'), 'Half title,Title page,Copyright,Dedication'); assert.equal(names('ebook', 'front'), 'Title page,Copyright,Dedication'); assert.equal(names('print', 'back'), 'Acknowledgments');
  assert.equal(text('print', 'title'), 'The Lamp|A Novel|Penny Name|Gull Point, Book 2|Reef Press');
  assert.match(text('print', 'copyright'), /^Copyright \u00a9 \d{4} Penny Name\|All rights reserved\..*ISBN 111\|First edition\|Published by Reef Press$/); assert.match(text('ebook', 'copyright'), /ISBN 222/); assert.doesNotMatch(text('ebook', 'copyright'), /111/);
  t.ev("setExportOption('holder','Reef Ltd');setExportOption('year','2020')"); assert.match(text('print', 'copyright'), /^Copyright \u00a9 2020 Reef Ltd/);
  // Opening the screen and its pages saves nothing. The first change makes the page's record, with the earlier text in it.
  t.key('8', { code: 'Digit8', altKey: true }); assert.equal(t.ev('view'), 'Book pages'); assert.equal(t.q('main h1')[0].textContent, 'Front and back matter');
  const open = id => t.q('.bp-row[data-page="' + id + '"] .bp-name')[0].click();
  open('page-dedication'); assert.equal(t.ev("recordsOf('bookpage').length"), 0);
  const ed = () => t.q('.bp-sheet .prose')[0], write = html => { ed().innerHTML = html; ed().dispatchEvent(new t.w.Event('input')); };
  assert.equal(ed().innerHTML, '<div>For <em>you</em></div>'); write('<div>For <em>you</em></div><div>and me</div>');
  assert.equal(t.ev("records['page-dedication'].text"), 'For *you*\nand me'); assert.equal(t.ev('records.build.dedication'), 'For *you*', 'the earlier text is left where it was');
  await t.wait(1500); assert.ok(Object.keys(t.files).some(f => /book-pages[\\/]Dedication\.md$/.test(f)), 'it has a file of its own');
  // Ticks and order.
  const tick = () => t.q('.bp-row[data-page="page-dedication"] input')[1]; tick().click(); assert.equal(names('ebook', 'front'), 'Title page,Copyright'); assert.match(names('print', 'front'), /Dedication/);
  t.ev("movePage('page-dedication',-1)"); assert.equal(names('print', 'front'), 'Half title,Title page,Dedication,Copyright');
  t.ev("movePage('page-ack',-1)"); assert.equal(names('print', 'back'), ''); assert.match(names('print', 'front'), /Acknowledgments$/, 'a page can cross the story'); t.ev("movePage('page-ack',1)");
  // Your own copyright wording starts from the standard one and is kept when you go back to it.
  t.ev("render()"); open('page-copyright'); const wording = v => { const s = t.q('.bp-settings select')[0]; s.value = v; s.onchange({ target: s }); };
  assert.ok(!ed()); wording('own'); assert.match(t.ev("records['page-copyright'].text"), /ISBN 111 \(print\)\nISBN 222 \(ebook\)/); write('<div>Mine</div>'); assert.equal(text('ebook', 'copyright'), 'Mine');
  wording(''); assert.match(text('print', 'copyright'), /2020 Reef Ltd/); wording('own'); assert.equal(text('print', 'copyright'), 'Mine');
  // Pages the author adds go to the Trash and come back to their place. The others can't be deleted.
  t.ev("window.N=addBookPage('authornote');setBookPage(N,'text','True.')"); assert.equal(names('print', 'back'), 'Author\u2019s note,Acknowledgments');
  t.ev("setBookPage(N,'heading','On the Lamp');openBookPages(N)"); assert.equal(t.ev('records[N].name'), 'On the Lamp'); assert.equal(t.q('.bp-sheet .h1')[0].textContent, 'On the Lamp');
  t.ev('confirmDelete(records[N])'); t.q('.dialog .danger-btn')[0].click(); assert.equal(names('print', 'back'), 'Acknowledgments'); t.ev("movePage('page-alsoby',-1);restore(records[N])"); assert.equal(names('print', 'back'), 'On the Lamp,Acknowledgments');
  t.ev("confirmDelete(records['page-dedication'])"); assert.equal(t.q('.dialog').length, 0); assert.ok(!t.ev("records['page-dedication'].trashed"));
  assert.match(t.ev('markdown()'), /^# The Lamp\n\nA Novel[\s\S]*# On the Lamp\n\nTrue\.\n\n# Acknowledgments\n\nThanks\.$/);
  assert.deepEqual(t.errors, []);
});

test('drop caps in the exported book: off until chosen, by chapter or by scene, and never in the manuscript for agents', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("Object.values(records).forEach(x=>{if(x.type==='chapter')x.trashed=1});const LONG='The tide went out and the keeper counted the steps. '.repeat(6).trim();[['One',['# Dawn\\n\\n***\\n\\n<p align=\"center\">A letter</p>\\n\\n- a list\\n\\n\\u201c*Quite* so.\\u201d '+LONG+'\\n\\n'+LONG,'I was late. '+LONG]],['Two',['Rain fell.\\n\\n'+LONG,'It stopped.']]].forEach(([n,ss],i)=>{const c=createRecord('chapter',{name:n,order:i});ss.forEach((text,j)=>{const s=createRecord('scene',{parent:c,name:n+j,order:j,cast:[]});records[s].text=text})});records.build={...exportOptions(),preset:'book',title:'The Lamp',author:'Penny Name'}");
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)}");
  const doc = p => { t.ev(`__cap={};docxPackage('${p}')`); return { x: t.ev("__cap['word/document.xml']"), styles: t.ev("__cap['word/styles.xml']") }; };
  const letters = x => [...x.matchAll(/<w:p>(?:(?!<\/w:p>).)*w:dropCap="drop"(?:(?!<\/w:p>).)*<w:t[^>]*>([^<]+)<\/w:t><\/w:r><\/w:p>/g)].map(m => m[1]), epub = async () => { t.ev('__cap={}'); await t.ev('epubPackage()'); return t.ev('__cap'); };
  const spans = c => [c['OEBPS/ch1.xhtml'], c['OEBPS/ch2.xhtml']].flatMap(x => [...x.matchAll(/<span class="cap">(.*?)<\/span>/g)].map(m => m[1]));
  const plain = doc('book'), agents = doc('ms'); assert.deepEqual(letters(plain.x), []); assert.deepEqual(spans(await epub()), []); assert.doesNotMatch(plain.styles, /lineRule="exact"/);
  // The choice is with the book's formatting, and the agents' tab doesn't have it.
  t.ev("view='Build';render()"); const pick = () => t.q('.format-grid select').find(s => [...s.options].some(o => o.text === 'Start of each scene')); t.choose(pick(), 'chapters'); assert.equal(t.ev('records.build.dropCaps'), 'chapters');
  assert.deepEqual(letters(doc('book').x), ['\u201cQ', 'R']); assert.deepEqual(spans(await epub()), ['<em>\u201cQ</em>', 'R']);
  t.ev("setExportOption('dropCaps','scenes')"); const { x, styles } = doc('book'), e = await epub(); assert.deepEqual(letters(x), ['\u201cQ', 'I', 'R', 'I']); assert.equal(spans(e).length, 4);
  // The rest of the word follows in the next paragraph, and no text is lost or added.
  const words = s => s.replace(/<w:instrText[^]*?<\/w:instrText>/g, '').replace(/<[^>]+>/g, ''); assert.equal(words(x), words(plain.x));
  assert.match(x, /\u201cQ<\/w:t><\/w:r><\/w:p><w:p><w:pPr><w:pStyle w:val="First"\/><\/w:pPr><w:r><w:rPr><w:i\/><\/w:rPr><w:t[^>]*>uite</); assert.match(e['OEBPS/ch1.xhtml'], /<span class="cap">I<\/span>\u00a0was late/);
  // Letters and lines share one exact height. After a one-line opening, the next paragraph sits beside the letter without an indent, and the end of a scene leaves room for it.
  const lead = +styles.match(/w:styleId="Body".*?w:line="(\d+)" w:lineRule="exact"/)[1]; assert.ok(x.includes('w:line="' + (lead * 2 - 1) + '" w:lineRule="exact"'));
  assert.match(x, />ain fell\.<\/w:t><\/w:r><\/w:p><w:p><w:pPr><w:pStyle w:val="First"\/>/); assert.match(x, new RegExp('w:after="' + lead + '"/></w:pPr><w:r><w:t[^>]*>t stopped')); assert.match(e['OEBPS/ch2.xhtml'], /ain fell\.<\/p><p class="first">/);
  // Where chapters have no titles, each one still starts a page, as far down as a title would be.
  t.ev("setExportOption('chapters',false)"); assert.match(doc('book').x, /<\/w:sectPr><\/w:pPr>(?:(?!<w:sectPr>).)*w:line="2880" w:lineRule="exact"\/><\/w:pPr><\/w:p>(?:(?!<w:sectPr>).)*ain fell/); t.ev("setExportOption('chapters',true)");
  const same = doc('ms'); assert.equal(same.x, agents.x); assert.equal(same.styles, agents.styles);
  // A book with drop caps that is imported again keeps its words whole.
  const back = await t.ev("docxPackage('book');JSZip.loadAsync=async()=>({file:n=>({async:async()=>__cap[n]})});readDocx({arrayBuffer:async()=>0})"); const got = [...back].map(l => l[1]);
  assert.ok(got.includes('Rain fell.')); assert.ok(got.includes('It stopped.')); assert.ok(got.some(l => l.startsWith('*\u201cQuite* so.')), got.join('|')); assert.ok(!got.includes('R'));
  assert.deepEqual(t.errors, []);
});

test('Page view has the drop caps choice for a book, and Export opens on the tab for the pages on screen', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("Object.values(records).forEach(x=>{if(x.type==='chapter')x.trashed=1});const c=createRecord('chapter',{name:'One'});['Rain fell.','It stopped.'].forEach((text,j)=>{const s=createRecord('scene',{parent:c,name:'s'+j,order:j,cast:[]});records[s].text=text});pvMode='book';view='Pages';render()");
  const caps = async () => { await t.wait(200); return t.q('.pg .cap').map(x => x.textContent).join(''); }, group = () => t.q('.pv-look [data-look=dropCaps] select')[0], pick = v => t.choose(group(), v), chosen = () => group().value, exportButton = () => t.q('.page-strip button').find(b => /Export settings/.test(b.textContent));
  const button = () => t.q('.page-strip button').find(b => b.textContent === 'Formatting'); assert.equal(group(), undefined, 'closed until asked for'); button().click(); assert.equal(button().getAttribute('aria-pressed'), 'true');
  assert.equal(chosen(), ''); assert.equal(await caps(), '');
  pick('chapters'); await t.wait(200); assert.equal(await caps(), 'R'); pick('scenes'); await t.wait(200); assert.equal(await caps(), 'RI'); assert.equal(chosen(), 'scenes'); assert.equal(t.ev('records.build.dropCaps'), 'scenes');
  exportButton().click(); assert.equal(t.ev('view+exportOptions().preset'), 'Buildbook'); assert.equal(t.q('.format-grid select').filter(s => s.value === 'scenes').length, 1);
  t.ev("pvMode='ms';view='Pages';render()"); assert.equal(await caps(), ''); assert.equal(group(), undefined, 'a manuscript for agents has none'); assert.equal(button(), undefined); exportButton().click(); assert.equal(t.ev('exportOptions().preset'), 'ms');
  assert.deepEqual(t.errors, []);
});

test('a bold opening line for each chapter: one choice for Write, Page view and the exported book', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  // Where the first sentence ends.
  const first = s => t.ev('openingRuns(' + JSON.stringify(s) + ').filter(r=>r.opening).map(r=>r.t).join("")');
  for (const [text, want] of [
    ['Rain fell. Then it stopped.', 'Rain fell.'], ['Mr. Hale left. He was late.', 'Mr. Hale left.'], ['No end to it', 'No end to it'],
    ['\u201cStop!\u201d Nora said. She ran.', '\u201cStop!\u201d Nora said.'], ['\u201cStop!\u201d I said. I ran.', '\u201cStop!\u201d I said.'], ['\u201cStop!\u201d she said. She ran.', '\u201cStop!\u201d she said.'], ['\u201cStop!\u201d Nora ran.', '\u201cStop!\u201d'],
    ['It *was* **late**. He left.', 'It was late.'], ['A lamp.\ue0001\ue001 It shone.', 'A lamp.\ue0001\ue001']
  ]) assert.equal(first(text), want);
  assert.equal(t.ev("openingRuns('It *was* late. He *left*.').map(r=>r.t).join('')"), 'It was late. He left.');
  t.ev("Object.values(records).forEach(x=>{if(x.type==='chapter')x.trashed=1});window.SC=[];[['One',['***\\n\\n<p align=\"center\">A letter</p>','*Rain* fell. It was dark.\\n\\nMore. Text.','Later on. Night.']],['Two',['Wind rose. So did he.']]].forEach(([n,ss],i)=>{const c=createRecord('chapter',{name:n,order:i});ss.forEach((text,j)=>{const s=createRecord('scene',{parent:c,name:n+j,order:j,cast:[]});records[s].text=text;SC.push(s)})});records.build={...exportOptions(),preset:'book',title:'The Lamp',author:'Penny Name'};namingId=null");
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)}");
  const doc = p => { t.ev(`__cap={};docxPackage('${p}')`); return [t.ev("__cap['word/document.xml']"), t.ev("__cap['word/styles.xml']")]; }, texts = t.ev('JSON.stringify(SC.map(s=>records[s].text))');
  const bold = x => [...x.matchAll(/<w:rStyle w:val="OpeningLine"\/>(?:(?!<\/w:r>).)*<w:t[^>]*>([^<]+)/g)].map(m => m[1]).join('|'), words = x => x.replace(/<[^>]+>/g, '');
  const plain = doc('book'), agents = doc('ms'), text = t.ev('markdown()'); assert.equal(bold(plain[0]), ''); assert.doesNotMatch(plain[1], /OpeningLine/);
  // Export's choice, then the files.
  t.ev("view='Build';render()"); t.choose(t.q('.format-grid select').find(s => [...s.options].some(o => o.text === 'Bold')), 'bold'); assert.equal(t.ev('records.build.openingLine'), 'bold');
  const on = doc('book'); assert.equal(bold(on[0]), 'Rain| fell.|Wind rose.'); assert.equal(words(on[0]), words(plain[0])); assert.match(on[1], /w:styleId="OpeningLine"/);
  assert.deepEqual(doc('ms'), agents, 'the manuscript for agents stays as it is'); assert.equal(t.ev('markdown()'), text);
  // A long sentence is bold as far as the first line goes, which a drop cap makes shorter. It ends between words.
  t.ev("window.LONG='We go up to it as we do and it is on us to do so if we can or do no more of it all at any rate so on we go to it as is.'");
  const line = t.ev('LONG.slice(0,wordOpeningEnd(LONG))'), capped = t.ev('LONG.slice(0,wordOpeningEnd(LONG,true))'); assert.ok(line.length > 40 && line.length < 80, line); assert.ok(capped.length < line.length && capped.length > 30); for (const x of [line, capped]) assert.equal(t.ev('LONG')[x.length], ' ');
  // In an EPUB the style sheet finds the line, and what follows a shorter sentence is marked as plain.
  const epub = async () => { t.ev('__cap={}'); await t.ev('epubPackage()'); return t.ev("__cap['OEBPS/ch1.xhtml']+__cap['OEBPS/ch2.xhtml']").match(/<p class="first opens">.*?<\/p>/g).map(x => x.replace(/<span class="text">/g, '|').replace(/<[^>]+>/g, '')).join(' / '); };
  assert.equal(await epub(), 'Rain fell.| It was dark. / Wind rose.| So did he.'); assert.match(t.ev("__cap['OEBPS/style.css']"), /\.opens::first-line/);
  // With drop caps the large letter is part of the sentence, and a second scene has a letter alone.
  t.ev("setExportOption('dropCaps','scenes')"); assert.equal(bold(doc('book')[0]), 'R|ain| fell.|W|ind rose.'); assert.equal(await epub(), 'Rain fell.| It was dark. / Wind rose.| So did he.'); t.ev("setExportOption('dropCaps','')");
  // A tab in front of the paragraph or inside it changes nothing about where the bold goes.
  t.ev("records[SC[1]].text='\\t*Rain*\\tfell. It was dark.\\n\\nMore. Text.'"); for (const [caps, want] of [['', 'Rain|fell.|Wind rose.'], ['chapters', 'R|ain|fell.|W|ind rose.']]) { t.ev(`setExportOption('dropCaps','${caps}')`); assert.equal(bold(doc('book')[0]), want); }
  t.ev("setExportOption('dropCaps','');openRecord(SC[1])"); assert.equal(t.ev("openingLineRange($('.scene-sheet .prose')).toString()").trim(), 'Rain\tfell.'); t.ev("records[SC[1]].text='*Rain* fell. It was dark.\\n\\nMore. Text.'");
  // A footnote after a tab in the same paragraph is still a footnote in Word.
  t.ev("records[SC[3]].text='Wind\\trose.[^a] So did he.';records[SC[3]].footnotes={a:'A note'}"); const noted = doc('book')[0]; assert.match(noted, /<w:tab\/>/); assert.match(noted, /<w:footnoteReference w:id="1"\/>/); assert.doesNotMatch(noted, /[\ue000\ue001]/); t.ev("records[SC[3]].text='Wind rose. So did he.'");
  // Importing the book again brings the text back without the bold.
  const back = await t.ev("docxPackage('book');JSZip.loadAsync=async()=>({file:n=>({async:async()=>__cap[n]})});readDocx({arrayBuffer:async()=>0})"); assert.ok([...back].some(l => l[1] === '*Rain* fell. It was dark.'));
  // Page view: the same choice in its Formatting panel.
  t.ev("pvMode='book';view='Pages';render()"); const page = async () => { await t.wait(200); return t.q('.pg .opens').map(x => [...x.childNodes].filter(n => !n.classList || !n.classList.contains('text')).map(n => n.textContent).join('').trim()).join('|'); }, choice = () => t.q('.pv-look [data-look=openingLine] select')[0], pickLine = v => (t.choose(choice(), v), t.wait(200)); t.ev("uiState.pageLook=true;render()"); assert.equal(await page(), 'Rain fell.|Wind rose.');
  assert.equal(choice().value, 'bold'); await pickLine(''); assert.equal(await page(), ''); assert.equal(t.ev('boldOpenings()'), false); await pickLine('bold'); assert.equal(await page(), 'Rain fell.|Wind rose.');
  t.ev("pvMode='ms';render()"); assert.equal(await page(), ''); assert.equal(t.q('.pv-look').length, 0);
  // Write: only in the scene that opens the chapter, beside the drop cap, and never in the saved text.
  const range = i => t.ev(`openRecord(SC[${i}]);openingScene(records[SC[${i}]].parent)===SC[${i}]&&openingLineRange($('.scene-sheet .prose')).toString()`);
  assert.deepEqual([0, 1, 2, 3].map(range), [false, 'Rain fell.', false, 'Wind rose.']);
  t.ev("const l=$('.scene-sheet .prose').firstElementChild;l.dataset.cap='W'"); assert.equal(t.ev("openingLineRange($('.scene-sheet .prose')).toString()"), 'ind rose.');
  const item = () => t.ev("menus().View.find(x=>x[0]==='Bold opening lines')"); assert.equal(item()[1], '\u2713'); item()[2](); assert.equal(t.ev('boldOpenings()'), false); assert.equal(item()[1], ''); item()[2](); assert.equal(t.ev('boldOpenings()'), true);
  assert.equal(t.ev('JSON.stringify(SC.map(s=>records[s].text))'), texts); assert.deepEqual(t.errors, []);
});

test('Page view and the front matter page take the font, size, spacing and page size from Export', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("HTMLCanvasElement.prototype.getContext=()=>null;pvMode='book';view='Pages';render()");
  const look = (q, k) => t.q(q)[0].style.getPropertyValue('--' + k), tab = () => t.q('.page-strip .seg button')[0].textContent;
  assert.equal(tab(), 'Book, 6 \u00d7 9 in'); assert.match(look('.pv', 'book-font'), /^"Georgia"/); assert.equal(look('.pv', 'book-size'), '11.5pt');
  t.ev("setExportOption('bookFont','Garamond');setExportOption('bookSize',12);setExportOption('bookSpacing',1.5);setExportOption('pageSize','5x8');render()");
  assert.equal(tab(), 'Book, 5 \u00d7 8 in'); assert.match(look('.pv', 'book-font'), /^"Garamond", "EB Garamond"/);
  assert.deepEqual(['book-size', 'trim-w', 'trim-h'].map(k => look('.pv', k)), ['12pt', '5in', '8in']); assert.equal((+look('.pv', 'book-line')).toFixed(3), '1.688', 'spacing counts from the height of the font, as in Word');
  // Printing uses the same page size, and a font that is missing is named.
  t.ev("window.print=()=>{};printPages()"); assert.ok([...t.w.document.head.querySelectorAll('style')].some(s => /size:5in 8in/.test(s.textContent)));
  const note = () => t.q('.pv-note').map(x => x.textContent).join(''); assert.equal(note(), ''); t.ev("hasFont=()=>false;render()"); assert.match(t.q('.pv-note')[0].textContent, /^Garamond isn\u2019t on this computer/);
  t.ev("pvMode='ms';render()"); assert.equal(note(), ''); assert.equal(look('.pv', 'book-font'), '', 'the manuscript for agents keeps its own look');
  t.ev("document.body.append(pageSheet('page-dedication',()=>{}).box)"); assert.equal(look('.bp-sheet', 'trim-w'), '5in'); assert.match(look('.bp-sheet', 'book-font'), /Garamond/);
  assert.deepEqual(t.errors, []);
});

test('the look of the finished book: headers, chapter titles, scene breaks and ornaments, in Page view and in the files', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("Object.values(records).forEach(x=>{if(x.type==='chapter')x.trashed=1});[['One',['Rain fell.','It stopped.']],['Two',['Wind rose. So did he.']]].forEach(([n,ss],i)=>{const c=createRecord('chapter',{name:n,order:i});ss.forEach((text,j)=>{const s=createRecord('scene',{parent:c,name:n+j,order:j,cast:[]});records[s].text=text})});records.build={...exportOptions(),preset:'book',title:'The Lamp',author:'Penny Name'};setBookPage('page-ack','text','Thanks.')");
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)};ornamentPng=async(x,w,color)=>btoa(x.id+color)");
  const set = o => t.ev(`Object.entries(${JSON.stringify(o)}).forEach(([k,v])=>setExportOption(k,v))`), files = async p => { t.ev('__cap={}'); await t.ev(`(async()=>docxPackage('${p}',await exportOrnaments('print')))()`); return { ...t.ev('__cap') }; };
  const texts = x => [...x.matchAll(/<w:p>.*?<\/w:p>/g)].map(m => (/<w:drawing>/.test(m[0]) ? '[' + m[0].match(/r:embed="(\w+)"/)[1] + ']' : '') + m[0].replace(/<[^>]+>/g, '')), story = x => texts(x).slice(texts(x).indexOf('One')).join('|'), style = (x, id) => x.match(new RegExp('w:styleId="' + id + '".*?</w:style>'))[0];
  const agents = await files('ms'), text = t.ev('markdown()'); let f = await files('book');
  // Headers: the author on left-hand pages, the title on right-hand ones, and none before the story or where a chapter opens.
  const head = n => f['word/header' + n + '.xml'].replace(/<[^>]+>/g, ''); assert.deepEqual([1, 2, 3].map(head), ['Penny Name', 'The Lamp', '']); assert.match(f['word/settings.xml'], /<w:mirrorMargins\/><w:evenAndOddHeaders\/>/);
  const sections = () => f['word/document.xml'].match(/<w:sectPr>.*?<\/w:sectPr>/g); let sect = sections();
  assert.deepEqual(sect.map(s => /headerReference w:type="even" r:id="rId6"\/>.*w:type="default" r:id="rId7"\/>.*w:type="first" r:id="rId8".*<w:titlePg\/>/.test(s)), sect.map((s, i) => i >= sect.length - 3), 'the two chapters and the page after them'); assert.ok(sect.every(s => /footerReference w:type="even"/.test(s)));
  assert.match(sect.at(-2), /nextPage/); set({ recto: true }); f = await files('book'); assert.match(sections().at(-2), /oddPage/); set({ recto: false });
  set({ author: '' }); f = await files('book'); assert.deepEqual([1, 2].map(head), ['The Lamp', 'The Lamp'], 'no made-up name'); set({ author: 'Penny Name', headers: 'none' }); f = await files('book'); assert.ok(!f['word/header1.xml']); assert.doesNotMatch(f['word/document.xml'] + f['word/settings.xml'], /headerReference|titlePg|evenAndOdd/); set({ headers: '' });
  // Chapter titles.
  assert.match(style(f['word/styles.xml'], 'Heading1'), /w:before="2880" w:after="600"\/><w:jc w:val="center"\/>.*<w:rPr><w:sz w:val="32"\/>/, 'as it was until something is chosen');
  set({ titleSize: 24, titleAlign: 'left', titleStyle: 'caps', titlePosition: 'quarter' }); f = await files('book'); assert.match(style(f['word/styles.xml'], 'Heading1'), /w:before="2160".*w:val="left".*<w:smallCaps\/><w:sz w:val="48"\/>/);
  t.ev('__cap={}'); await t.ev('epubPackage()'); assert.match(t.ev("__cap['OEBPS/style.css']"), /h2\{font-size:2\.25em;margin:2\.25em 0 1\.5em;text-align:left;font-variant:small-caps\}/);
  // Scene breaks: the text, an empty line, or an ornament.
  assert.match(story(f['word/document.xml']), /Rain fell\.\|\* \* \*\|It stopped\./); set({ sep: '~' }); assert.match(story((await files('book'))['word/document.xml']), /Rain fell\.\|~\|It stopped\./); assert.match(t.ev('markdown()'), /Rain fell\.\n\n~\n\nIt/); set({ sep: '* * *' });
  const read = async () => { await files('book'); return [...(await t.ev("const _l=JSZip.loadAsync;JSZip.loadAsync=async()=>({file:n=>({async:async()=>__cap[n]})});readDocx({arrayBuffer:async()=>0})"))].map(l => l[1]).join('|'); };
  set({ sceneBreak: 'blank' }); assert.match(story((await files('book'))['word/document.xml']), /Rain fell\.\|\|It stopped\./); assert.match(await read(), /Rain fell\.\|\* \* \*\|It stopped\./, 'scenes come back apart');
  set({ sceneBreak: 'leaves', titleOrnament: 'scroll' }); f = await files('book'); assert.match(story(f['word/document.xml']), /^One\|\[rId10\]\|Rain fell\.\|\[rId9\]\|It stopped\.\|Two\|\[rId10\]\|Wind/); assert.equal(Buffer.from(f['word/media/scene.png'], 'base64').toString(), 'leaves#000'); assert.match(f['[Content_Types].xml'], /Extension="png"/);
  assert.match(await read(), /One\|Rain fell\.\|\* \* \*\|It stopped\.\|Two/); assert.match(t.ev('markdown()'), /Rain fell\.\n\n\* \* \*\n\nIt/);
  t.ev('__cap={}'); await t.ev('epubPackage()'); const e = t.ev('__cap'); assert.match(e['OEBPS/ch1.xhtml'], /<h2 class="over">One<\/h2><p class="under"><img src="title\.png" alt="" [^>]*\/><\/p>.*<p class="sep"><img src="scene\.png" alt="Scene break"/); assert.match(e['OEBPS/content.opf'], /href="scene\.png" media-type="image\/png"/); assert.equal(Object.keys(e)[0], 'mimetype');
  for (const [name, xml] of [...Object.entries(e), ...Object.entries(f)]) if (/\.(xhtml|opf|xml|rels)$/.test(name)) assert.ok(!new t.w.DOMParser().parseFromString(xml, 'application/xml').querySelector('parsererror'), name);
  // Small caps for the opening line.
  set({ openingLine: 'caps' }); f = await files('book'); assert.match(style(f['word/styles.xml'], 'OpeningLine'), /<w:rPr><w:smallCaps\/><\/w:rPr>/); assert.match(f['word/document.xml'], /OpeningLine"\/><\/w:rPr><w:t[^>]*>Wind rose\.</); t.ev('__cap={}'); await t.ev('epubPackage()'); assert.match(t.ev("__cap['OEBPS/style.css']"), /::first-line,\.opens \.cap\{font-variant:small-caps\}/);
  const item = name => t.ev(`menus().View.find(x=>x[0]==='${name}')`); assert.equal(item('Small caps opening lines')[1], '\u2713'); assert.equal(item('Bold opening lines')[1], ''); item('Bold opening lines')[2](); assert.equal(t.ev('capsOpenings()'), false); set({ openingLine: 'caps' });
  // The manuscript for agents has none of this, with # between scenes.
  const same = await files('ms'); assert.equal(same['word/document.xml'], agents['word/document.xml']); assert.equal(same['word/styles.xml'], agents['word/styles.xml']); assert.match(texts(same['word/document.xml']).join('|'), /fell\.\|#\|It/);
  // Page view shows the same.
  t.ev("pvMode='book';uiState.pageLook=true;view='Pages';render()"); await t.wait(300); assert.equal(t.q('.pg .sep.art svg').length, 1); assert.equal(t.q('.pg .h1 .under svg').length, 2); assert.equal(t.q('.pg .opens.caps').length, 2); assert.equal(t.q('.pv')[0].style.getPropertyValue('--title-drop'), '1.5in');
  t.q('.pv-look [data-look=sceneBreak] button')[0].click(); t.q('.ornament-versions button')[0].click(); t.q('.dialog .ornament-tile').find(b => b.textContent.includes('Diamond')).click(); await t.wait(400); assert.equal(t.ev('records.build.sceneBreak'), 'diamond'); assert.equal(t.q('.pg .sep svg')[0].getAttribute('viewBox'), '0 0 40 40');
  assert.deepEqual(t.errors, []);
});

test('a chapter subtitle: added from the menu, saved, and in italics under the title in every export', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("Object.values(records).forEach(x=>{if(x.type==='chapter')x.trashed=1});window.C=['One','Two'].map((n,i)=>{const c=createRecord('chapter',{name:n,order:i}),s=createRecord('scene',{parent:c,name:n,cast:[]});records[s].text='Rain fell.';return c});records.build={...exportOptions(),preset:'book',title:'The Lamp',author:'Penny Name'};openRecord(C[0])");
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)};ornamentPng=async x=>btoa(x.id)");
  const box = () => t.q('.chapter-subtitle')[0], add = () => t.q('.page-head .more button').find(b => b.textContent === 'Add subtitle');
  // Out of sight until it is asked for, and again when it is left empty.
  assert.ok(box().hidden); assert.ok(!add().hidden); add().click(); assert.ok(!box().hidden); assert.equal(t.w.document.activeElement, box());
  box().blur(); assert.ok(box().hidden); assert.equal(t.ev('records[C[0]].subtitle'), undefined, 'looking saves nothing');
  add().click(); t.type(box(), 'Salt & *tar*'); box().blur(); assert.ok(!box().hidden); assert.ok(add().hidden);
  t.ev('render()'); assert.equal(box().value, 'Salt & *tar*'); assert.ok(!box().hidden); await t.wait(900);
  assert.ok(Object.entries(t.files).some(([f, x]) => /_chapter\.md$/.test(f) && /subtitle: "Salt & \*tar\*"/.test(x)));
  assert.match(t.ev('searchableText(records[C[0]])'), /Salt/);
  // Word: after the title in both files, under it and above the ornament in the book, and not a heading for the contents.
  const files = async p => { t.ev('__cap={}'); await t.ev(`(async()=>docxPackage('${p}',await exportOrnaments('print')))()`); return { ...t.ev('__cap') }; };
  const styles = x => [...x.slice(x.indexOf('>One<') - 400).matchAll(/<w:pStyle w:val="(\w+)"/g)].map(m => m[1]).join();
  for (const p of ['ms', 'book']) { const f = await files(p); assert.match(f['word/document.xml'], /ChapterSubtitle"\/>(?:(?!<w:p>).)*>Salt &amp; \*tar\*</); assert.equal((f['word/document.xml'].match(/ChapterSubtitle/g) || []).length, 1); assert.match(f['word/styles.xml'], /w:styleId="ChapterSubtitle".*?<w:jc w:val="center"\/><\/w:pPr><w:rPr><w:i\/>/); }
  t.ev("setExportOption('titleOrnament','scroll')"); let f = await files('book'); assert.match(styles(f['word/document.xml']), /Heading1,ChapterSubtitle,TitleOrnament,First,Heading1,TitleOrnament,First/);
  // The file comes back with the subtitle where it was.
  t.ev("const _l=JSZip.loadAsync;JSZip.loadAsync=async()=>({file:n=>({async:async()=>__cap[n]})})"); await t.ev('(async()=>importLines(await readDocx({arrayBuffer:async()=>0})))()');
  assert.equal(t.ev("Object.values(records).filter(x=>x.type==='chapter'&&x.name==='One'&&x.subtitle==='Salt & *tar*').length"), 2); t.ev("Object.values(records).forEach(x=>{if(x.type==='chapter'&&!C.includes(x.id))x.trashed=1})");
  t.ev('__cap={}'); await t.ev('epubPackage()'); const e = t.ev('__cap'); assert.match(e['OEBPS/ch1.xhtml'], /<h2 class="over">One<\/h2><p class="chapter-subtitle over">Salt &amp; \*tar\*<\/p><p class="under">/); assert.doesNotMatch(e['OEBPS/ch2.xhtml'], /subtitle/); assert.doesNotMatch(e['OEBPS/nav.xhtml'], /Salt/); assert.match(e['OEBPS/style.css'], /p\.chapter-subtitle\{[^}]*font-style:italic/);
  assert.match(t.ev('markdown()'), /# One\n\n\*Salt & \\\*tar\\\*\*\n\nRain/);
  t.ev("pvMode='book';view='Pages';render()"); await t.wait(300); assert.equal(t.q('.pg .h1.over + .subtitle .under svg').length, 1); assert.equal(t.q('.pg .h1 .under svg').length, 1); assert.equal(t.q('.pg .subtitle + .first').length, 1);
  // Without chapter titles there are no subtitles.
  t.ev("setExportOption('chapters',false)"); assert.doesNotMatch(t.ev('markdown()'), /Salt/);
  assert.deepEqual(t.errors, []);
});

test('ornaments of your own: made black, trimmed, kept in the project, and removed with Undo', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  // Turning a picture black. Each dot is red, green, blue and how solid it is.
  const ink = (dots, w) => t.ev(`(()=>{const d={data:new Uint8ClampedArray(${JSON.stringify(dots.flat())}),width:${w},height:${dots.length / w}},box=inkOnly(d);return JSON.stringify([box,[...d.data]])})()`), W = [255, 255, 255, 255], N = [0, 0, 0, 0];
  let [box, out] = JSON.parse(ink([W, W, W, W, [212, 175, 55, 255], W], 3)); assert.deepEqual(box, { left: 1, top: 1, w: 1, h: 1 }); assert.deepEqual(out.slice(16, 20), [0, 0, 0, 255], 'gold comes out black'); assert.equal(out[3], 0, 'white paper is cleared');
  [box, out] = JSON.parse(ink([N, W, N], 3)); assert.deepEqual(out, [0, 0, 0, 0, 0, 0, 0, 255, 0, 0, 0, 0], 'white art on a clear background is kept'); assert.equal(JSON.parse(ink([W, W], 2))[0], null); assert.equal(JSON.parse(ink([N, N], 2))[0], null);
  // An SVG gets a size that prints well.
  assert.match(t.ev("sizedSvg('<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 20 10\"/>')"), /width="2400" height="1200"/); assert.match(t.ev("sizedSvg('<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"10px\" height=\"20px\"/>')"), /width="1200" height="2400" viewBox="0 0 10 20"/); assert.throws(() => t.ev("sizedSvg('<p>no</p>')"));
  // Chosen, shown, warned about when it is too small to print well, and removed.
  await t.ev("(async()=>{const {id}=await store.putAsset(new File(['x'],'a.png',{type:'image/png'}));window.A=id;setExportOption('ornaments',[{asset:id,name:'Gull',w:120,h:40}]);setExportOption('sceneBreak','own:'+id)})()".replace("new File(['x'],'a.png',{type:'image/png'})", "{type:'image/png',arrayBuffer:async()=>new ArrayBuffer(4)}")); assert.ok(t.files['/home/u/Book/assets/' + t.ev('A') + '.png']);
  assert.equal(t.ev("ornamentFor('scene').name"), 'Gull'); assert.match(t.ev("ornamentWarning('scene')"), /^This picture prints at 1\d\d dots per inch/); t.ev("setExportOption('sceneBreakSize','larger')"); assert.ok(t.ev("ornamentFor('scene').wide*11.5<=bookTextSize().w/20+1e-6"), 'never wider than the text');
  // It has a tile of its own, which stays when another ornament is chosen.
  t.ev("setExportOption('ornaments',[{...ownOrnaments()[0],name:'sea-gull_2'}]);setExportOption('preset','book');view='Build';render()");
  const choose = name => { t.q('[data-look=sceneBreak] button')[0].click(); t.q('.dialog .ornament-tile').find(b => b.textContent.includes(name)).click(); };
  choose('Key'); assert.equal(t.ev('records.build.sceneBreak'), 'key'); t.q('[data-look=sceneBreak] button')[0].click(); assert.deepEqual(t.q('.dialog h4').map(x => x.textContent), ['Your own', 'Built in']); assert.equal(t.q('.ornament-own .ornament-tile img.ornament').length, 1, 'with its picture'); t.ev('closeDialog()');
  choose('Sea gull 2'); assert.equal(t.ev('records.build.sceneBreak'), 'own:' + t.ev('A')); t.ev("setExportOption('ornaments',[{...ownOrnaments()[0],name:'Gull'}]);render()");
  t.q('[data-look=sceneBreak] button')[0].click(); t.q('.ornament-own .small-button')[0].click(); assert.equal(t.ev('records.build.ornaments.length+records.build.sceneBreak'), '0'); assert.ok(t.files['/home/u/Book/assets/' + t.ev('A') + '.png'], 'the file stays'); t.q('.toast button')[0].click(); assert.equal(t.ev("ornamentFor('scene').name"), 'Gull');
  // A picture whose file is gone gives way to text.
  t.ev("setExportOption('ornaments',[{asset:'0'.repeat(32),name:'Lost',w:9,h:9}]);setExportOption('sceneBreak','own:'+'0'.repeat(32))"); assert.equal(t.ev("ornamentFor('scene')"), null); assert.equal(t.ev('breakText()'), '* * *');
  assert.deepEqual(t.errors, []);
});

test('front and back matter in Word and EPUB: sections, page numbers and the contents page (#1)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("Object.values(records).forEach(x=>{if(x.type==='chapter')x.trashed=1});['One','Two'].forEach((n,i)=>{const c=createRecord('chapter',{name:n,order:i}),s=createRecord('scene',{parent:c,name:n,cast:[]});records[s].text='Rain.[^a]';records[s].footnotes={a:n}});records.build={...exportOptions(),title:'The Lamp',author:'Penny Name',publisher:'Reef & Co',legal:'Nora Sample'}");
  t.ev("setBookPage('page-dedication','text','For *you*');setBookPage('page-ack','text','Thanks.');setBookPage('page-about','text','Bio.');window.F=addBookPage('foreword');setBookPage(F,'text','Dear reader.[^z]');records[F].footnotes={z:'Foreword note'}");
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)}");
  const doc = make => { t.ev('__cap={};' + make); return t.ev("__cap['word/document.xml']"); }, count = (x, re) => (x.match(re) || []).length;
  let x = doc("docxPackage('book')");
  assert.ok(!/TOC/.test(x), 'no contents page until it is ticked'); assert.ok(!/updateFields/.test(t.ev("__cap['word/settings.xml']")));
  t.ev("showPageIn('page-contents','print',true);showPageIn('page-contents','ebook',true)"); x = doc("docxPackage('book')");
  // Half title, title with copyright, dedication, contents, foreword, a chapter each, acknowledgments, about.
  assert.equal(count(x, /<w:sectPr>/g), 9); assert.equal(count(x, /oddPage/g), 7); assert.equal(count(x, /<w:pgNumType w:start="1"\/>/g), 1);
  assert.equal(count(x, /w:type="default" r:id="rId5"/g), 4, 'no numbers on the pages before the foreword');
  assert.match(x, /TOC \\o "1-1" \\h \\z/); assert.match(t.ev("__cap['word/settings.xml']"), /updateFields/);
  const marks = [...x.matchAll(/w:name="(_Toc\d+)"\/><w:r><w:t[^>]*>([^<]+)/g)].map(m => [m[1], m[2]]), lines = [...x.matchAll(/w:anchor="(_Toc\d+)"[^>]*><w:r><w:t[^>]*>([^<]+)/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(marks.map(m => m[1]), ['Foreword', 'One', 'Two', 'Acknowledgments', 'About the Author']); assert.deepEqual(lines, marks, 'each line leads to its heading');
  assert.match(x, /PageItalic[^>]*\/>.*<w:i w:val="0"\/>/, 'italic words stand out in an italic page');
  assert.match(t.ev("__cap['word/footnotes.xml']"), /Foreword note.*One.*Two/s, 'notes are numbered in the order of the book');
  // The manuscript for agents has none of it.
  const ms = doc("docxPackage('ms')"); assert.doesNotMatch(ms, /Foreword|Thanks|Copyright|_Toc/); assert.match(ms, /Nora Sample/);
  t.ev('__cap={}'); await t.ev('epubPackage()'); const cap = t.ev('__cap'), opf = cap['OEBPS/content.opf'], nav = cap['OEBPS/nav.xhtml'];
  assert.equal([...opf.matchAll(/itemref idref="([^"]+)"/g)].map(m => m[1].replace(t.ev('F'), 'foreword')).join(), 'title,copyright,dedication,nav,foreword,ch1,ch2,ack,about,notes'); assert.equal(count(opf, /item id="nav"/g), 1);
  assert.match(opf, /<dc:publisher>Reef &amp; Co</); assert.match(nav, /Foreword.*One.*Two.*Acknowledgments.*About the Author/s); assert.match(cap['OEBPS/notes.xhtml'], new RegExp('href="' + t.ev('F') + '\\.xhtml#ref-1"'));
  for (const [name, xml] of Object.entries(cap)) if (/\.(xhtml|opf|xml)$/.test(name)) assert.ok(!new t.w.DOMParser().parseFromString(xml, 'application/xml').querySelector('parsererror'), name);
  assert.deepEqual(t.errors, []);
});

test('EPUB footnotes: numbers link to a readable Notes page and back', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("['One','Two'].forEach((n,i)=>{const c=createRecord('chapter',{name:n,order:i}),s=createRecord('scene',{parent:c,name:n,cast:[]});records[s].text='The *tower*[^n1] fell.';records[s].footnotes={n1:'Winter & ice '+n}})");
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)}");
  await t.ev('epubPackage()');
  const cap = t.ev('__cap'), page = n => new t.w.DOMParser().parseFromString(cap['OEBPS/' + n], 'application/xml'), notes = page('notes.xhtml');
  assert.ok(!notes.querySelector('parsererror')); assert.equal(notes.querySelector('h2').textContent, 'Notes');
  assert.deepEqual([...notes.querySelectorAll('.note')].map(x => x.textContent), ['1. Winter & ice One', '2. Winter & ice Two']);
  for (const [file, k] of [['ch1.xhtml', 1], ['ch2.xhtml', 2]]) {
    const ref = page(file).querySelector('#ref-' + k);
    assert.equal(ref.textContent, String(k)); assert.equal(ref.getAttribute('href'), 'notes.xhtml#note-' + k);
    assert.equal(notes.querySelector('#note-' + k + ' a').getAttribute('href'), file + '#ref-' + k, 'the note links back');
  }
  assert.ok(!/[\ue000\ue001]/.test(Object.values(cap).join('')), 'no placeholder characters are left');
  assert.match(cap['OEBPS/nav.xhtml'], /notes\.xhtml/, 'Notes is in the contents');
});

test('exporting part of the book: word count, THE END and the byline header', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=['One','Two','Three'].map((n,i)=>{const c=createRecord('chapter',{name:n,order:i}),s=createRecord('scene',{parent:c,name:n,cast:[]});records[s].text='word '.repeat(1000).trim()+'[^n1]';records[s].footnotes={n1:'Note '+n};return c});records.build={...exportOptions(),title:'The Book',author:'Penny Name',legal:'Nora Sample'}");
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)}");
  const out = skip => { t.ev("setExportOption('skip'," + skip + ");docxPackage('ms')"); const d = t.ev("__cap['word/document.xml']"); return [d.match(/about ([\d,]+) words/)[1], /THE END/.test(d)]; };
  assert.deepEqual(out('[]'), ['3,000', true]);
  assert.match(t.ev("__cap['word/header1.xml']"), /Name \/ THE BOOK \//, 'the byline surname, not the legal one'); assert.match(t.ev("__cap['word/document.xml']"), /Nora Sample/);
  assert.deepEqual(out('[C[2]]'), ['3,000', false], 'a sample gives the whole count and no THE END');
  assert.equal((t.ev("__cap['word/footnotes.xml']").match(/Note /g) || []).length, 2, 'only the notes of the included chapters');
  assert.deepEqual(out('[C[1]]'), ['3,000', true], 'the last chapter is in, so it ends');
  t.ev("setExportOption('countIncluded',true)"); assert.deepEqual(out('[C[2]]'), ['2,000', false]);
  // The Export screen follows the ticks without being redrawn.
  t.ev("setExportOption('countIncluded',false);setExportOption('skip',[]);setExportOption('preset','ms');view='Build';render()");
  const ck = name => t.q('main label.ck').find(l => l.textContent === name), only = ck('Count only the chapters included');
  assert.equal(only.style.display, 'none');
  const three = ck('Three').querySelector('input'); three.click();
  assert.ok(three.isConnected); assert.equal(only.style.display, '');
  only.querySelector('input').click(); assert.ok(t.q('main .muted').some(p => /about 2,000 words/.test(p.textContent)));
});

test('Word files list paragraph settings in the order the format requires', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'}),s=createRecord('scene',{parent:c,name:'A',cast:[]});records[s].text='<p align=\"center\">Middle</p>\\n\\nText.';records.build={...exportOptions(),title:'B',author:'A',subtitle:'S',rights:'R',dedication:'D',epigraph:'E',epiAttr:'X',ack:'K'}");
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)}");
  const order = ['pStyle', 'keepNext', 'pageBreakBefore', 'tabs', 'spacing', 'ind', 'jc', 'outlineLvl', 'sectPr'];
  for (const make of ["docxPackage('ms')", "docxPackage('book')", 'outlineDocx()']) {
    t.ev('__cap={};' + make);
    for (const [name, xml] of Object.entries(t.ev('__cap'))) {
      if (!/^word\/[a-z0-9]+\.xml$/.test(name)) continue;
      for (const pPr of new t.w.DOMParser().parseFromString(xml, 'application/xml').getElementsByTagName('w:pPr')) {
        const at = [...pPr.children].map(x => order.indexOf(x.localName));
        assert.ok(!at.includes(-1) && at.every((n, i) => !i || n > at[i - 1]), make + ' ' + name + ': ' + [...pPr.children].map(x => x.localName));
      }
    }
  }
});

test('export formats: heading styles, page size and presets', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Low Tide'})");
  const head = style => t.ev("setExportOption('headingStyle','" + style + "');chapterHeading(records[C],3)");
  assert.equal(head('title'), 'Low Tide'); assert.equal(head('number-title'), 'Chapter 3: Low Tide'); assert.equal(head('word'), 'Chapter Three');
  assert.equal(t.ev("numberInWords(42)"), 'Forty-Two', 'title case, as in a chapter heading');
  t.ev("setExportOption('pageSize','5x8')"); assert.match(t.ev('bookPageSetup()'), /w:w="7200" w:h="11520"/);
  t.ev("saveExportPreset('Paperback');setExportOption('pageSize','6x9');applyExportPreset('Paperback')"); assert.equal(t.ev('exportOptions().pageSize'), '5x8');
});

test('the Characters screen has a button for the name generator, once, with characters or without', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("recordsOf('char').forEach(c=>trashRecord(c.id));view='Characters';render()");
  const buttons = () => t.q('main button').filter(b => (b.getAttribute('aria-label') || b.textContent) === 'Name generator');
  assert.equal(buttons().length, 1, 'above the empty list');
  t.ev("uiState.Characters=createRecord('char',{name:'Nora'});render()");
  assert.equal(buttons().length, 1, 'still one with a character');
  assert.ok(buttons()[0].previousElementSibling.matches('.new-entry-button'), 'right after New character');
  buttons()[0].click();
  assert.equal(t.q('.dialog label')[0].firstChild.textContent, 'Origin', 'it opens the name generator');
  t.ev("closeDialog();view='Plots';render()");
  assert.equal(buttons().length, 0, 'only Characters have it');
});
test('name generator and writing statistics', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  for (const style of ['anglo', 'celtic', 'germanic', 'norse', 'slavic', 'mediterranean', 'middleEastern', 'hebrew', 'eastAsian', 'invented']) {
    const names = t.ev("generateNames('" + style + "','any',8)");
    assert.equal(names.length, 8, style + ' gives 8 names'); assert.ok(names.every(n => /^\S+ ((ben|bat) )?\S+$/.test(n)));
  }
  const sizes = t.ev("Object.values(NAME_STYLES).filter(s=>s.groups).map(s=>['feminine','masculine','surnames'].map(k=>new Set(Object.values(s.groups).flatMap(g=>g[k])).size))");
  assert.ok(sizes.every(([f, m, s]) => f >= 200 && m >= 200 && s >= 300), 'each origin has 200 first names of each kind and 300 surnames');
  const mixed = t.ev("generateNames('eastAsian','any',60).filter(n=>{const [a,b]=n.split(' ');return !Object.values(NAME_STYLES.eastAsian.groups).some(g=>(g.feminine.includes(a)||g.masculine.includes(a))&&g.surnames.includes(b))})");
  assert.deepEqual(mixed, [], 'first name and surname come from the same culture');
  const women = t.ev("generateNames('slavic.russian','feminine',20).concat(generateNames('slavic.polish','feminine',20))");
  assert.ok(women.every(n => !/(ov|ev|in|ski|cki)$/.test(n)), 'women get the feminine surname form');
  assert.match(t.ev("czechFeminine('Novotny')+' '+czechFeminine('Svoboda')+' '+czechFeminine('Jelinek')+' '+greekFeminine('Papadopoulos')"), /^Novotna Svobodova Jelinkova Papadopoulou$/);
  const first = t.ev("generateNames('celtic.irish','any',10)"), next = t.ev("generateNames('celtic.irish','any',10,new Set(" + JSON.stringify(first) + "))");
  assert.ok(next.length === 10 && next.every(n => !first.includes(n)), 'More names skips names just shown');
  t.ev('openNameGenerator()');
  assert.equal(t.q('.dialog label')[0].firstChild.textContent, 'Origin');
  assert.ok(t.q('.dialog option').some(o => o.value === 'celtic.irish' && o.textContent === 'Irish'), 'one culture can be picked');
  const norse = t.q('.dialog optgroup').find(g => g.label === 'Norse');
  assert.deepEqual([...norse.children].map(o => o.textContent), ['Any Norse', 'Old Norse', 'Danish', 'Icelandic', 'Norwegian', 'Swedish'], 'Norse is a heading with its cultures (#81)');
  for (const origin of ['norse.oldNorse', 'norse.icelandic']) {
    assert.ok(t.ev("generateNames('" + origin + "','feminine',20)").every(n => /dottir$/.test(n)), origin + ' surnames for women end in dottir');
    assert.ok(t.ev("generateNames('" + origin + "','masculine',20)").every(n => /son$/.test(n)), origin + ' surnames for men end in son');
  }
  const strays = t.ev("generateNames('norse','masculine',80).filter(n=>{const [a,b]=n.split(' ');return !Object.values(NAME_STYLES.norse.groups).some(g=>g.masculine.includes(a)&&g.surnames.includes(b))})");
  assert.deepEqual(strays, [], 'Any Norse takes both names from one culture');
  const middleEastern = t.q('.dialog optgroup').find(g => g.label === 'Middle Eastern');
  assert.deepEqual([...middleEastern.children].map(o => o.textContent), ['Any Middle Eastern', 'Arabic', 'Persian', 'Turkish'], 'Middle Eastern is a heading with its cultures (#82)');
  const cultures = label => [...t.q('.dialog optgroup').find(g => g.label === label).children].map(o => o.textContent);
  assert.deepEqual(cultures('English'), ['Any English', 'Anglo-Saxon', 'Medieval', 'American', 'British'], 'English is a heading with its cultures');
  assert.deepEqual(cultures('Hebrew'), ['Any Hebrew', 'Biblical', 'Ashkenazi', 'Sephardi', 'Modern Israeli'], 'Hebrew is a heading with its cultures');
  assert.deepEqual([...t.q('.dialog select')[0].children].filter(o => o.tagName === 'OPTION').map(o => o.value), ['invented'], 'only Invented has no cultures to choose from');
  assert.equal(t.q('.dialog select')[0].value, 'anglo.british', 'the generator opens on the names it always has');
  for (const [origin, woman, man] of [['anglo.angloSaxon', /^\S+ \S+sdohtor$/, /^\S+ \S+son$/], ['hebrew.biblical', /^\S+ bat \S+$/, /^\S+ ben \S+$/]]) {
    assert.ok(t.ev("generateNames('" + origin + "','feminine',40)").every(n => woman.test(n)), origin + ' women are named as daughters');
    assert.ok(t.ev("generateNames('" + origin + "','masculine',40)").every(n => man.test(n)), origin + ' men are named as sons');
  }
  for (const style of ['anglo', 'hebrew']) for (const gender of ['feminine', 'masculine']) {
    const crossed = t.ev("generateNames('" + style + "','" + gender + "',150).filter(n=>!Object.values(NAME_STYLES." + style + ".groups).some(g=>g." + gender + ".some(a=>n.startsWith(a+' ')&&g.surnames.some(b=>n===a+' '+('" + gender + "'==='feminine'&&g.womanSurname?g.womanSurname(b):b)))))");
    assert.deepEqual(crossed, [], 'Any ' + style + ' takes both names from one culture');
  }
  const ownFather = t.ev("(()=>{const list=NAME_STYLES.hebrew.groups.biblical,kept=list.masculine;list.masculine=['David'];const names=generateNames('hebrew.biblical','masculine',list.surnames.length);list.masculine=kept;return [names.length>100,names.includes('David ben David')]})()");
  assert.deepEqual([...ownFather], [true, false], 'nobody is named as their own father');
  for (const gender of ['feminine', 'masculine']) {
    const crossed = t.ev("generateNames('middleEastern','" + gender + "',150).filter(n=>{const [a,b]=n.split(' ');return !Object.values(NAME_STYLES.middleEastern.groups).some(g=>g." + gender + ".includes(a)&&g.surnames.includes(b))})");
    assert.deepEqual(crossed, [], 'Any Middle Eastern takes both names from one culture');
  }
  const repeats = t.ev("(()=>{const list=NAME_STYLES.hebrew.groups.israeli,kept=list.masculine;list.masculine=['Zohar'];const names=generateNames('hebrew.israeli','masculine',list.surnames.length);list.masculine=kept;return [names.length>100,names.includes('Zohar Zohar')]})()");
  assert.deepEqual([...repeats], [true, false], 'a first name is never repeated as the surname');
  const twice = t.ev("Object.values(NAME_STYLES).flatMap(s=>Object.values(s.groups||{})).filter(g=>['middleEastern','hebrew','anglo'].some(k=>Object.values(NAME_STYLES[k].groups).includes(g))).flatMap(g=>['feminine','masculine','surnames'].filter(k=>new Set(g[k]).size!==g[k].length))");
  assert.deepEqual([...twice], [], 'no name is listed twice');
  t.ev('closeDialog()');
  t.ev("const d=new Date();d.setDate(d.getDate()-1);projectSettings().history={[d.toLocaleDateString('en-CA')]:100};const c=createRecord('chapter',{name:'One'});const s=createRecord('scene',{parent:c,name:'A',cast:[]});records[s].text='one two three four five';recordWritingHistory()");
  assert.equal(t.ev('wordsPerDay(1)[0].words'), 0, 'today: total fell below yesterday, so nothing counted as written');
  t.ev("projectSettings().history[new Date().toLocaleDateString('en-CA')]=160"); assert.equal(t.ev('wordsPerDay(1)[0].words'), 60);
  t.ev("view='Stats';render()"); assert.ok(t.q('.stat-tile').length === 8 && t.q('.stats-chart rect').length === 30, 'statistics show tiles and a 30-day chart');
});

test('writing statistics: first day, footer, session, weeks, months and targets', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  const day = n => t.ev("(()=>{const d=new Date();d.setDate(d.getDate()-(" + n + "));return d.toLocaleDateString('en-CA')})()");
  // An existing book counted for the first time: today starts from its current total, not from zero.
  t.ev("projectSettings().history={};window.C=createRecord('chapter',{name:'One'});window.S=createRecord('scene',{parent:C,name:'A',cast:[]});records[S].text='one two three four five six seven eight nine ten';writingSession=null;recordWritingHistory()");
  assert.equal(t.ev('projectSettings().history[' + JSON.stringify(day(1)) + ']'), 10, 'yesterday holds the starting total');
  assert.equal(t.ev('wordsToday()'), 0, 'the existing book does not count as written today');
  t.ev("records[S].text+=' eleven twelve thirteen';recordWritingHistory();drawFooter()");
  assert.equal(t.ev('wordsToday()'), 3);
  assert.equal(t.ev('sessionWords()'), 3, 'session counts from when the project opened');
  assert.ok(t.q('footer .fgoal').some(b => /Today\s*3/.test(b.textContent)), 'the footer shows the same figure as the statistics');
  // A record of earlier weeks and months.
  t.ev("const h=projectSettings().history;h[" + JSON.stringify(day(40)) + "]=0;h[" + JSON.stringify(day(39)) + "]=500");
  assert.equal(t.ev("wordsPerPeriod('week',12).length"), 12);
  assert.equal(t.ev("wordsPerPeriod('week',12).reduce((n,d)=>n+d.words,0)"), 503, 'weeks add up every day in range');
  assert.equal(t.ev("wordsPerPeriod('month',12).reduce((n,d)=>n+d.words,0)"), 503, 'months add up every day in range');
  // Targets, in manuscript order, with a chapter that has none listed as a heading.
  t.ev("records[S].target=10;window.S2=createRecord('scene',{parent:C,name:'B',cast:[]});records[S2].target=1000;view='Stats';render()");
  const rows = t.q('.stats-target');
  assert.equal(rows.length, 3, 'chapter heading and two scenes');
  assert.ok(rows[0].classList.contains('chapter') && rows[1].textContent.includes('A'));
  assert.ok(t.q('.stats-targets p')[0].textContent.startsWith('1 of 2'), 'one target reached');
  for (const [label, bars] of [['Weeks', 12], ['Months', 12], ['Days', 30]]) {
    t.q('.stats-range button').find(b => b.textContent === label).click();
    assert.equal(t.q('.stats-chart rect').length, bars, label + ' chart');
  }
  t.ev("prefs.goal=200;render()");
  assert.equal(t.q('.stats-chart .stats-goal').length, 1, 'the daily goal is drawn as a line');
  rows[1].querySelector('button') && t.q('.stats-target-name')[1].click();
  assert.equal(t.ev('uiState.Write'), t.w.S, 'clicking a target opens it');
  await t.wait(1500);
  const saved = JSON.parse(files['/home/u/Book/skaldry.json']);
  assert.ok(JSON.stringify(saved).includes('"' + day(39) + '":500'), 'daily totals are saved in skaldry.json');
  assert.deepEqual(t.errors, []);
});

test('timeline toolbar: one row of menus, single-choice filters, removable chips', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.E=createRecord('char',{name:'Nora'});const c=createRecord('chapter',{name:'One'});const s=createRecord('scene',{parent:c,name:'Docks',cast:[E]});createRecord('event',{name:'Arrival',start:1,end:1,scenes:[s]});createRecord('event',{name:'Storm',start:5,end:5,scenes:[]});view='Timeline';render()");
  assert.deepEqual(t.q('.view-toolbar summary').map(x => x.textContent.replace('\u25be', '').trim()), ['View', 'Filter', 'Zoom: Fit']);
  assert.deepEqual([...t.q('.view-toolbar .toolbar-menu')[0].querySelectorAll('.filter-group-title')].map(x => x.textContent), ['Order', 'Lanes', 'Timelines', 'Calendar']);
  assert.ok(!t.q('section select').length, 'no dropdowns left');
  t.ev("uiState.openToolbarMenu='timeline-filter';render()");
  t.q('.filter-group .menu-choice').find(b => /Nora/.test(b.textContent)).click();
  assert.equal(t.ev('uiState.tf.char'), t.w.E); assert.match(t.q('.view-toolbar summary')[1].textContent, /Filter \(1\)/);
  t.q('.filter-chip button')[0].click(); assert.equal(t.ev('uiState.tf.char'), '', 'the chip removes the filter');
});

test('one menu item opens Settings, and themes are on its Appearance tab', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  const all = JSON.parse(t.ev("JSON.stringify(Object.values(menus()).flat().filter(Array.isArray).map(i => i[0]))"));
  assert.deepEqual(all.filter(n => /settings|theme|appearance/i.test(n)), ['Settings\u2026']);
  assert.notEqual(t.ev("menus().View.at(-1)"), '-', 'View does not end in a divider');
  t.ev("openMenu='File';drawHeader()");
  t.q('.menu-list button').find(b => /Settings/.test(b.textContent)).click();
  assert.equal(t.q('.theme-card').length, 3);
  const steps = t.ev("HELP_WALKS.find(w => w[0] === 'Make your own theme')[1].join(' ')");
  assert.match(steps, /Settings > Appearance and click New colors under Your own colors/);
  assert.match(t.q('.new-theme')[0].textContent, /^New colors/);
  assert.ok(t.q('.set-label').some(x => /^Your own colors/.test(x.textContent)), 'Help uses the names on screen');
});

test('settings has four tabs; the calendar opens from the Timeline and Templates from the Edit menu', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("openSettings()"); assert.deepEqual(t.q('.dialog .seg button').map(b => b.textContent), ['Appearance', 'Writing', 'Story', 'Organize']);
  t.q('.dialog .seg button').find(b => b.textContent === 'Organize').click();
  assert.deepEqual(t.q('.dialog h3.sec').map(x => x.textContent), ['Custom fields', 'Categories', 'Keywords'], 'Organize holds fields, categories and keywords');
  t.ev("closeDialog();view='Timeline';uiState.openToolbarMenu='timeline-view';render()");
  t.q('.menu-choice').find(b => /Change calendar/.test(b.textContent)).click();
  assert.equal(t.q('.dialog h3')[0].textContent, 'Calendar', 'the Calendar menu opens the calendar settings directly');
  t.ev("closeDialog();openMenu='Edit';drawHeader()");
  t.q('.menu-list button').find(b => /Templates/.test(b.textContent)).click();
  assert.equal(t.ev('view'), 'Templates', 'Edit > Templates opens the templates');
});

test('categories stay when empty, characters start with three, and every Codex type can use them', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  assert.deepEqual(t.ev("categoriesOf('char')"), ['Main Characters', 'Secondary Characters', 'Supporting Characters']);
  t.ev("view='Characters';render()"); assert.equal(t.q('nav .nav-group').length >= 3, true, 'the three groups show in the sidebar even while empty');
  t.ev("window.X=createRecord('char',{name:'Nora',cat:'Antagonists'});setField(X,'cat','Main Characters')");
  assert.ok(t.ev("categoriesOf('char').includes('Antagonists')"), 'a category stays after its last record moves out');
  t.ev("defineCategories('char', definedCategories('char').filter(c => c !== 'Supporting Characters'))");
  assert.ok(!t.ev("categoriesOf('char').includes('Supporting Characters')"), 'a default category can be removed');
  for (const type of ['plot', 'place', 'research']) assert.ok(t.ev("SECTION_TYPES.has('" + type + "')"), type + ' can be filed into folders');
  t.ev("createRecord('plot',{name:'Storm',cat:'Main plots'});view='Plots';render()");
  assert.ok(t.q('nav .nav-group').some(g => /Main plots/.test(g.textContent)), 'plots group by folder');
});

test('there is no split view, and the writing area has no empty band over the text', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:c,name:'A',cast:[]});openRecord(A)");
  assert.ok(!t.q('.split-button').length, 'no Split button');
  assert.ok(!t.q('.tabstrip .focus-button').length, 'Focus is in the View menu, not on the strip');
  assert.ok(!t.q('.page-tools.with-toolbar').length, 'without the formatting toolbar there is no toolbar band');
  t.key('\\', { ctrlKey: true }); assert.ok(!t.q('section.split').length, 'Ctrl+\\ opens nothing');
  t.ev("setPref('tb',true);render()"); assert.ok(t.q('.page-tools.with-toolbar').length, 'with the formatting toolbar on, the row is a real toolbar');
});

test('every Codex sidebar has a New category button that adds an empty category', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  for (const v of ['Characters', 'Plots', 'Locations', 'World Notes', 'Knowledge', 'Research']) {
    t.ev("view='" + v + "';render()");
    assert.ok(t.q('nav .new-category-button').length === 1, v + ' has the New category button');
  }
  t.ev("view='Plots';render()"); t.q('nav .new-category-button')[0].click();
  const name = t.q('.dialog input')[0]; name.value = 'Subplots'; t.q('.dialog button').find(b => b.textContent === 'Add category').click();
  assert.ok(t.q('nav .group-heading').some(g => /Subplots/.test(g.textContent)), 'the empty category shows in the sidebar');
});

test('menus inside a menu screen open, and every template type can be picked and keeps its edits', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("view='Templates';render()");
  const sum = t.q('.screen .view-toolbar summary')[0];
  const ev = new t.w.MouseEvent('click', { bubbles: true, cancelable: true });
  sum.dispatchEvent(ev);
  assert.ok(!ev.defaultPrevented, 'a click on the screen is not cancelled, so the menu can open');
  for (const [k, label] of [['place', 'Locations'], ['plot', 'Plots'], ['note', 'World Notes'], ['fact', 'Knowledge'], ['research', 'Research'], ['char', 'Characters']]) {
    t.q('.screen .view-toolbar .menu-choice').find(b => b.textContent.trim() === label).click();
    assert.ok(t.q('.screen .view-toolbar summary')[0].textContent.includes(label), label + ' can be picked');
  }
  t.ev("uiState.tt='fact';render()");
  const ed = t.q('.screen .prose')[0]; ed.innerHTML = '<h2>Source</h2>'; ed.dispatchEvent(new t.w.Event('input'));
  t.ev('render()');
  assert.ok(/Source/.test(t.q('.screen .prose')[0].textContent), 'a Knowledge template edit is kept');
});

test('a template used in new projects goes into the next one, and nowhere else (#91)', async () => {
  const files = { ...project(), '/home/u/Books': { dir: 1 } };
  const t = boot({ files, project: '/home/u/Book' }); await t.ready();
  const saved = () => JSON.parse(t.w.localStorage.getItem('skaldry-templates') || '{}');
  const button = name => t.q('.screen .view-toolbar button').find(b => b.textContent === name);
  const write = html => { const ed = t.q('.screen .prose')[0]; ed.innerHTML = html; ed.dispatchEvent(new t.w.Event('input')); };
  const made = async name => { await t.ev(`store.createProject('${name}', newProjectItems())`); return JSON.parse(files['/home/u/Books/' + name + '/skaldry.json']); };

  t.ev("view='Templates';render()");
  assert.ok(button('Use in new projects').disabled, 'the built-in template is what new projects get already');
  assert.deepEqual((await made('Plain')).items, {}, 'with none chosen a new project starts as before');

  write('<h3>Voice</h3><div class="img" data-img="' + 'a'.repeat(32) + '"></div><div>Speech</div>');
  assert.ok(!button('Use in new projects').disabled);
  assert.deepEqual(saved(), {}, 'editing a template keeps it in this project');
  button('Use in new projects').click();
  assert.match(saved().char, /^## Voice/);
  assert.ok(!/asset:/.test(saved().char), 'pictures belong to the project, so they are left out');
  assert.ok(/asset:/.test(t.ev('records.templates.char')), 'the project keeps its own picture');
  assert.ok(button('Use in new projects').disabled, 'nothing more to do until it changes');
  write('<h3>Only here</h3>');
  assert.match(saved().char, /^## Voice/, 'later edits stay with this project');

  t.ev("defineCategories('char',['Antagonists']);uiState.tcat='Antagonists';render()");
  write('<h3>Motive</h3>'); button('Use in new projects').click();
  assert.deepEqual(t.q('.kept-template span').map(s => s.textContent), ['Characters', 'Characters, Antagonists']);

  const next = await made('Next');
  assert.match(next.items.templates.char, /^## Voice/);
  assert.match(next.items.templates['char:Antagonists'], /^## Motive/);
  assert.deepEqual(next.items.project.categories.char, ['Main Characters', 'Secondary Characters', 'Supporting Characters', 'Antagonists'], 'the category comes along');
  const n = boot({ files, project: '/home/u/Books/Next' }); await n.ready();
  assert.deepEqual(n.errors, []);
  n.ev("window.X=createRecord('char',{name:'Nora Bell',text:templateFor('char')});window.Y=createRecord('char',newRecordIn('char','Antagonists'))");
  assert.match(n.ev('records[X].text'), /^## Voice/);
  assert.match(n.ev('records[Y].text'), /^## Motive/);

  const before = files['/home/u/Books/Plain/skaldry.json'];
  await made('Plain');
  assert.equal(files['/home/u/Books/Plain/skaldry.json'], before, 'a folder that is already a project is left as it is');

  await t.ev('store.pickProject(newProjectItems())');
  assert.match(JSON.parse(files['/home/u/Books/skaldry.json']).items.templates.char, /^## Voice/, 'so does a folder made into a project');

  t.q('.kept-template button')[0].click();
  assert.deepEqual(Object.keys(saved()), ['char:Antagonists']);
  t.q('.toast button').find(b => b.textContent === 'Undo').click();
  assert.match(saved().char, /^## Voice/, 'Undo brings it back');
});

test('unreadable templates for new projects never get in the way (#91)', async () => {
  for (const bad of ['{"char":"## Vo', 'null', '[1,2]', '"text"', '{"char":5,"toString":"x","scene":"y"}']) {
    const files = { ...project(), '/home/u/Books': { dir: 1 } };
    files['/home/u/Book/skaldry.json'] = JSON.stringify({ format: 1, name: 'Book', items: { templates: { id: 'templates', type: 'templates', char: '## Mine', fmt2: 1, fmt3: 1 } } });
    const t = boot({ files, project: '/home/u/Book', storage: { 'skaldry-templates': bad } }); await t.ready();
    t.ev("view='Templates';render()");
    assert.match(t.q('.screen .prose')[0].textContent, /Mine/, 'the project keeps its own template');
    await t.ev("store.createProject('Next', newProjectItems())");
    assert.deepEqual(JSON.parse(files['/home/u/Books/Next/skaldry.json']).items, {});
    assert.deepEqual(t.errors, []);
  }
});

test('chapters show their custom fields in the Write side panel, and the Outline can add field columns', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Low Tide'});createRecord('scene',{parent:C,name:'Boat',fields:{g:'Reach the ring'}});view='Write';openRecord(C)");
  assert.ok(t.q('aside .no-fields').length === 1, 'a chapter with no fields defined points to where to add them');
  t.ev("projectSettings().fields={scene:[{id:'g',name:'Goal',kind:'text'}],chapter:[{id:'d',name:'Draft done',kind:'check'}]};records[C].fields={d:true};render()");
  assert.ok(t.q('aside .custom-fields input[type=checkbox]').some(i => i.checked), 'the chapter field shows in the side panel');
  t.ev("view='Outline';uiState.om='table';render()");
  for (const label of ['Goal', 'Chapter draft done']) t.q('.menu-choice').find(b => b.textContent.trim() === label).click();
  const heads = t.q('.otab thead th').map(x => x.textContent);
  assert.ok(heads.includes('Goal') && heads.includes('Chapter draft done'), 'both columns are added');
  const row = t.q('.outline-table-row')[0].textContent;
  assert.ok(/Reach the ring/.test(row) && /Yes/.test(row), 'scene and chapter values fill the row');
  t.q('.menu-choice').find(b => b.textContent.replace('\u2713', '').trim() === 'Goal').click();
  assert.ok(!t.q('.otab thead th').some(x => x.textContent === 'Goal'), 'a column can be removed again');
});

test('keywords can be added in Settings > Organize, without near-duplicates', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("defineKeyword('Flashback');openSettings('Organize')");
  const add = v => { t.q('.add-keyword input')[0].value = v; t.q('.add-keyword button')[0].click(); };
  add('Foreshadowing'); add('flashback'); add('  ');
  assert.strictEqual(t.ev('JSON.stringify(allKeywords())'), '["Flashback","Foreshadowing"]');
  assert.ok(t.q('.keyword-line input').some(i => i.value === 'Foreshadowing'), 'the new keyword is listed right away');
});

test('timeline manuscript order groups by scene, honors filters, and an open event can be closed', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`var C1=createRecord('chapter',{name:'One'}),C2=createRecord('chapter',{name:'Two'});
    var S1=createRecord('scene',{parent:C1,name:'Boat'}),S2=createRecord('scene',{parent:C2,name:'Lift'});
    window.E=createRecord('char',{name:'Nora'});
    createRecord('event',{name:'Late',start:9,end:9,scenes:[S1],cast:[E],plots:[]});
    createRecord('event',{name:'Early',start:1,end:1,scenes:[S2],cast:[],plots:[]});
    window.U=createRecord('event',{name:'Loose',start:0,end:0,scenes:[],cast:[],plots:[]});
    view='Timeline';uiState.timelineOrder='manuscript';uiState.ev=U;render()`);
  const names = () => t.q('.manuscript-events .outline-link').map(b => b.textContent);
  assert.strictEqual(names().join(','), 'Late,Early,Loose', 'events follow the book, unlinked last');
  assert.ok(t.q('.manuscript-event-group h4').some(x => /Chapter 1: One/.test(x.textContent)), 'grouped under chapter and scene');
  t.q('.event-close')[0].click();
  assert.ok(!t.q('.timeline-event').length && t.ev('uiState.timelineOrder') === 'manuscript', 'closing the event keeps the timeline and its order');
  t.ev("uiState.tf={char:E};render()");
  assert.strictEqual(names().join(','), 'Late', 'the filter applies in manuscript order');
});

test('folders inside categories: create, file, drag, rename, remove', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.E=createRecord('char',{name:'Nora',cat:'Main Characters'});window.M=createRecord('char',{name:'Tomas',cat:'Main Characters'});view='Characters';uiState.Characters=E;render()");
  const main = t.q('nav .nav-group').find(g => g.dataset.cat === 'Main Characters');
  main.querySelector('.folder-add').click();
  const box = t.q('.dialog input')[0]; box.value = 'The Rebels'; t.q('.dialog button').find(b => b.textContent === 'Add folder').click();
  assert.ok(t.q('nav .folder-group').some(g => g.dataset.folder === 'The Rebels'), 'the empty folder shows inside its category');
  t.choose(t.q('.nfields select').find(s => s.getAttribute('aria-label') === 'Folder'), 'The Rebels');
  assert.equal(t.ev('records[E].folder'), 'The Rebels', 'the Folder field files the entry');
  assert.ok(t.q('nav .folder-group[data-folder="The Rebels"] [data-id="' + t.w.E + '"]').length, 'and the sidebar shows it inside the folder');
  t.ev("setField(M,'folder','The Rebels');setField(M,'cat','Secondary Characters')");
  assert.equal(t.ev('records[M].folder'), '', 'changing category takes an entry out of its folder');
  t.ev("renameFolder('char','Main Characters','The Rebels','Resistance')");
  assert.equal(t.ev('records[E].folder'), 'Resistance', 'renaming a folder carries its entries');
  t.ev("setField(E,'folder','')");
  assert.ok(t.ev("foldersOf('char','Main Characters').includes('Resistance')"), 'an emptied folder stays');
  t.ev("deleteFolder('char','Main Characters','Resistance')");
  assert.ok(!t.ev("foldersOf('char','Main Characters').length"), 'an empty folder can be deleted');
  assert.ok(t.ev("ORG_KEYS.has('folder')"), 'filing into a folder is organizing, not editing');
});

test('switching projects lists recent ones and drops folders that are gone', async () => {
  const files = {
    ...project('A'),
    ...project('B')
  };
  const t = boot({
    files,
    project: '/home/u/B',
    recent: [{
      path: '/home/u/A',
      name: 'A'
    }, {
      path: '/home/u/Gone',
      name: 'Gone'
    }]
  });
  await t.ready();
  t.ev('switchProject()');
  assert.ok(t.q('.plist button').length >= 2);
  assert.equal(await t.ev("store.openPath('/home/u/Gone')"), false);
  assert.ok(!t.ev('store.recent()').some(r => r.name === 'Gone'));
});
test('every record type keeps whole-record versions that survive a reload and restore', async () => {
  const files = project();
  let t = boot({ files, project: '/home/u/Book' });
  await t.ready();
  t.ev("window.__ids={};for(const ty of ['chapter','char','plot','place','note','fact','event','book','act','research'])__ids[ty]=createRecord(ty,{name:'First '+ty});writeAllRecords()");
  await t.wait(900);
  t.ev("for(const [ty,id] of Object.entries(__ids)){records[id].name='Second '+ty;if(ty!=='chapter')records[id].text='Changed text';saveRecord(id)}writeAllRecords()");
  await t.wait(900);
  const ids = t.ev('__ids');
  for (const [ty, id] of Object.entries(ids)) {
    const vs = Object.keys(files).filter(f => f.startsWith('/home/u/Book/.skaldry/versions/' + id + '/'));
    assert.equal(vs.length, 1, ty + ' has one version');
    assert.match(files[vs[0]], /^full: 1$/m, ty + ' version is a whole record');
  }
  // Reopen the project and restore each record from disk.
  t = boot({ files, project: '/home/u/Book' });
  await t.ready();
  for (const [ty, id] of Object.entries(ids)) {
    const l = await t.ev("loadVersions('" + id + "')");
    assert.equal(l[0].rec.name, 'First ' + ty, ty + ' version read back');
    assert.ok(await t.ev("loadVersions('" + id + "').then(l => restoreRecordVersion('" + id + "', l[0]))"), ty + ' restore ran');
    assert.equal(t.ev("records['" + id + "'].name"), 'First ' + ty, ty + ' name restored');
    if (ty !== 'chapter') assert.equal(t.ev("records['" + id + "'].text"), t.ev("templateFor('" + ty + "')"), ty + ' text restored');
  }
  t.ev('writeAllRecords()');
  await t.wait(900);
  for (const [ty, id] of Object.entries(ids)) {
    const l = await t.ev("loadVersions('" + id + "')");
    assert.ok(l.some(v => v.label === 'Before restore' && v.rec.name === 'Second ' + ty), ty + ' kept the state before restore');
  }
});
test('restoring keeps a record in place and drops links to records deleted for good', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.__c=createRecord('char',{name:'Nora'});window.__f=createRecord('fact',{name:'Secret',cat:'Lore'});records[__f].known={[__c]:1};records[__f].aliases=['Old'];saveRecord(__f);writeAllRecords()");
  await t.wait(900);
  t.ev("records[__f].name='Truth';records[__f].aliases=[];records[__f].fields={x:'1'};saveRecord(__f);writeAllRecords()");
  await t.wait(900);
  t.ev("records[__f].order=5;setField(__f,'cat','Other');deleteForever(__c);writeAllRecords()");
  await t.wait(900);
  const l = await t.ev('loadVersions(__f)');
  assert.equal(l.length, 1, 'moving and recategorizing made no version');
  await t.ev('restoreRecordVersion(__f, ' + JSON.stringify(l[0]) + ')');
  const f = t.ev('records[__f]');
  assert.equal(f.name, 'Secret');
  assert.deepEqual([...f.aliases], ['Old']);
  assert.ok(!('fields' in f), 'a field added later is removed');
  assert.equal(f.cat, 'Other', 'category stays as it is now');
  assert.equal(f.order, 5, 'order stays as it is now');
  assert.deepEqual(Object.keys(f.known), [], 'link to a deleted character dropped');
});
test('version history opens from the right-click menu and the Edit menu, and restores', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.__p=createRecord('plot',{name:'The storm'});writeAllRecords()");
  await t.wait(900);
  t.ev("records[__p].name='The job';saveRecord(__p);writeAllRecords();view='Plots';uiState.Plots=__p;render()");
  await t.wait(900);
  t.q('nav [data-id="' + t.w.__p + '"]')[0].dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
  const item = t.q('.ctx button').find(b => /Version history/.test(b.textContent));
  assert.ok(item, 'context menu offers version history');
  item.click();
  await t.wait(100);
  assert.match(t.q('.dialog h3')[0].textContent, /Version history: The job/);
  assert.match(t.q('.dialog .row')[0].textContent, /^Now/);
  const change = t.q('.dialog .row .variation')[0];
  assert.equal(change.textContent, 'Name: The storm job');
  assert.deepEqual([change.querySelector('del').textContent, change.querySelector('ins').textContent], ['storm', 'job']);
  t.q('.dialog .row button').find(b => b.textContent === 'Preview').click();
  assert.match(t.q('.dialog .vprev h3')[0].textContent, /The storm/);
  t.q('.dialog .dact button').find(b => b.textContent === 'Back').click();
  await t.wait(100);
  const r = t.q('.dialog .row button').find(b => b.textContent === 'Restore');
  r.click();
  assert.equal(t.ev('records[__p].name'), 'The job', 'first click only arms');
  r.click();
  await t.wait(100);
  assert.equal(t.ev('records[__p].name'), 'The storm');
  const ed = () => t.ev("menus().Edit.find(m => m[0] === 'Version history\u2026')");
  assert.ok(ed() && !ed()[3], 'Edit menu item is on with a record open');
  t.ev("view='Board';render()");
  assert.ok(ed()[3], 'Edit menu item is off with no record open');
  t.ev("view='Plots';render()");
  ed()[2]();
  await t.wait(100);
  assert.match(t.q('.dialog h3')[0].textContent, /Version history: The storm/);
  assert.ok(t.q('.dialog .row small').some(x => /Before restore/.test(x.textContent)));
  assert.deepEqual(t.errors, []);
});
test('a project with only older scene versions still opens and lists them', async () => {
  const files = project();
  files['/home/u/Book/manuscript'] = { dir: 1 };
  files['/home/u/Book/manuscript/01 One'] = { dir: 1 };
  files['/home/u/Book/manuscript/01 One/_chapter.md'] = '---\nid: "c1"\ntype: "chapter"\nname: "One"\norder: 1\n---\n';
  files['/home/u/Book/manuscript/01 One/01 S.md'] = '---\nid: "s1"\ntype: "scene"\nfmt2: 1\nfmt3: 1\nname: "S"\norder: 1\nparent: "c1"\n---\nNow.\n';
  files['/home/u/Book/.skaldry'] = { dir: 1 };
  files['/home/u/Book/.skaldry/versions'] = { dir: 1 };
  files['/home/u/Book/.skaldry/versions/s1'] = { dir: 1 };
  files['/home/u/Book/.skaldry/versions/s1/1700000000000.md'] = '---\nfmt2: 1\nfmt3: 1\nlabel: ""\nt: 1700000000000\nw: 1\n---\nThen.\n';
  const before = JSON.stringify(files);
  const t = boot({ files, project: '/home/u/Book' });
  await t.ready();
  assert.equal(t.ev("records.s1.text"), 'Now.');
  const l = await t.ev("loadVersions('s1')");
  assert.equal(l.length, 1);
  assert.equal(l[0].text, 'Then.');
  t.ev("openHistoryFor(records.s1)");
  await t.wait(100);
  assert.equal(t.q('.dialog .hist .row').length, 2, 'the text as it is now, and the old version');
  assert.match(t.q('.hist .row')[0].textContent, /^Now.*Then\. Now\./);
  assert.match(t.q('.hist .row')[1].textContent, /2023.*The earliest version kept\. It begins: Then\./);
  assert.equal(t.ev("records.c1.name"), 'One');
  assert.deepEqual(t.errors, []);
});
test('books open their version history from the book list in Settings', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.__b=createRecord('book',{name:'Book One'});writeAllRecords()");
  await t.wait(900);
  t.ev("records[__b].name='Book 1';saveRecord(__b);writeAllRecords()");
  await t.wait(900);
  t.ev("projectSettings().series=true;document.body.append(h('div',{className:'tst'},projectTab(()=>{})))");
  await t.wait(100);
  const b = t.q('.book-line button').find(x => /Version history/.test(x.textContent));
  assert.ok(b, 'book list has a version history button');
  b.click();
  await t.wait(100);
  assert.match(t.q('.dialog h3')[0].textContent, /Version history: Book 1/);
  assert.equal(t.q('.dialog .row .variation')[0].textContent, 'Name: Book One 1');
});
test('scenes reorder by drag on the Board, Outline and sidebar without loss or duplicates', async () => {
  const t = boot({
    files: project(),
    project: '/home/u/Book'
  });
  await t.ready();
  t.ev("window.C1=createRecord('chapter',{name:'One'});window.C2=createRecord('chapter',{name:'Two'});window.S=['A','B','C'].map((n,i)=>createRecord('scene',{parent:C1,name:n,cast:[],order:[5,5.5,Date.now()][i]}));window.D=createRecord('scene',{parent:C2,name:'D',cast:[]})");
  const names = () => t.ev("bookScenes().map(s=>s.name).join('')");
  const count = () => t.ev("recordsOf('scene').length");
  t.ev("placeScene(S[2],C1,S[0])");
  assert.equal(names(), 'CABD', 'moved before the first scene, old odd order numbers renumbered');
  t.ev("placeScene(S[2],C1,S[0])");
  assert.equal(names(), 'CABD', 'the same move twice is stable');
  t.ev("moveSceneNextTo(D,S[0])");
  assert.equal(names(), 'CDAB', 'moved into another chapter before a scene');
  assert.equal(t.ev("records[D].parent"), t.w.C1);
  t.ev("moveSceneNextTo(S[2],S[1],true)");
  assert.equal(names(), 'DABC', 'after a scene');
  t.ev("placeScene(S[0],C2)");
  assert.equal(names(), 'DBCA', 'end of an empty chapter');
  assert.equal(t.ev("placeScene(S[0],S[1])"), false, 'a scene is never placed inside a scene');
  assert.equal(count(), 4, 'no scene lost or duplicated');
  t.ev("view='Board';group='Chapters';render()");
  t.ev("uiState.om='table';view='Outline';render()");
  assert.ok(t.q('.outline-table-row').every(r => r.draggable), 'Outline table rows drag in book order');
  t.ev("uiState.om='tree';render()");
  assert.ok(t.q('.outline-row.sc').length === 4 && t.q('.outline-row.sc').every(r => r.draggable), 'Outline tree scenes drag');
});
test('drag and drop: chapters, acts, categories, folders and research', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  // Chapters reorder without loss, renumbered 1, 2, 3.
  t.ev("window.CH=['One','Two','Three'].map((n,i)=>createRecord('chapter',{name:n,order:[7,7.5,Date.now()][i]}));createRecord('scene',{parent:CH[0],name:'S1',cast:[]})");
  const chs = () => t.ev("bookChapters().map(c=>c.name).join(',')");
  t.ev('placeChapter(CH[2],CH[0])');
  assert.equal(chs(), 'Three,One,Two', 'chapter moved before the first');
  assert.equal(t.ev("bookChapters().map(c=>c.order).join(',')"), '1,2,3', 'orders renumbered');
  t.ev('placeChapter(CH[2],CH[1],true)');
  assert.equal(chs(), 'One,Two,Three', 'chapter moved after another');
  assert.equal(t.ev('placeChapter(CH[0],CH[0])'), false, 'a chapter is never placed beside itself');
  assert.equal(t.ev("records[CH[0]].type==='chapter'&&recordsOf('scene')[0].parent===CH[0]"), true, 'scenes stay with their chapter');
  // With acts, a chapter dropped beside another takes on its act; dropped on an act heading it goes to that act's end.
  t.ev("enableActs();window.A2=addAct();setField(CH[2],'act',A2);render()");
  t.ev('placeChapter(CH[0],CH[2])');
  assert.equal(t.ev('records[CH[0]].act'), t.w.A2, 'took on the act of the chapter it was dropped beside');
  assert.equal(chs(), 'Two,One,Three');
  t.ev("chapterToAct(CH[0],bookActs()[0].id)");
  assert.equal(chs(), 'Two,One,Three', 'moved back to the end of the first act');
  assert.equal(t.ev("recordsOf('chapter').length"), 3, 'no chapter lost or duplicated');
  // The Write sidebar and the Outline tree let chapters drag.
  t.ev("view='Write';openRecord(CH[1]);render()");
  assert.ok(CHrows(t).every(r => r.draggable), 'Write sidebar chapters drag');
  t.ev("view='Outline';uiState.om='tree';render()");
  assert.ok(t.q('.outline-row').filter(r => t.ev(`records['${r.dataset.id}'].type`) === 'chapter').every(r => r.draggable), 'Outline chapters drag');
  // Categories and folders reorder, saved with the project.
  t.ev("defineCategories('char',['Main','Minor','Extras']);createRecord('char',{name:'Nora',cat:'Main'});defineFolders('char','Main',['Family','Crew','Town'])");
  t.ev("moveGroup({kind:'cat',type:'char',cat:'Extras'},'Main',false)");
  assert.deepEqual(t.ev("categoriesOf('char')").slice(0, 3), ['Extras', 'Main', 'Minor'], 'category moved to the top');
  t.ev("moveGroup({kind:'folder',type:'char',cat:'Main',folder:'Family'},'Town',true)");
  assert.deepEqual(t.ev("definedFolders('char','Main')"), ['Crew', 'Town', 'Family'], 'folder moved to the end');
  assert.equal(t.ev("recordsOf('char')[0].cat"), 'Main', 'records keep their category');
  // A real drag in the sidebar: drop the "Minor" heading on "Extras".
  t.ev("view='Characters';render()");
  const row = cat => t.q('nav .nav-group').find(g => g.dataset.cat === cat).querySelector(':scope > .group-row');
  const fire = (el, type) => {
    const e = new t.w.Event(type, { bubbles: true, cancelable: true });
    e.dataTransfer = { setData() {}, getData: () => '', effectAllowed: '' };
    el.dispatchEvent(e);
    return e;
  };
  assert.ok(row('Main').querySelector('.group-heading').draggable, 'category headings drag');
  fire(row('Minor').querySelector('.group-heading'), 'dragstart');
  assert.ok(fire(row('Extras'), 'dragover').defaultPrevented, 'another category heading accepts the drop');
  fire(row('Extras'), 'drop');
  assert.deepEqual(t.ev("categoriesOf('char')").slice(0, 3), ['Minor', 'Extras', 'Main']);
  // A character dropped on a folder's heading is filed into that folder.
  t.ev("dragRec=recordsOf('char')[0].id");
  const fold = t.q('.folder-group').find(f => f.dataset.folder === 'Crew').querySelector('.group-row');
  fire(fold, 'drop');
  assert.equal(t.ev('recordsOf("char")[0].folder'), 'Crew', 'filed into the folder it was dropped on');
  // Research items drag like other Codex entries.
  t.ev("window.R=createRecord('research',{name:'Lighthouses',kind:'link',url:'https://example.com'});view='Research';uiState.Research=R;render()");
  assert.ok(t.q('main nav [data-id]').every(b => b.draggable), 'research items drag');
});
const CHrows = t => t.q('main nav [data-id]').filter(b => t.ev(`(records['${b.dataset.id}'] || {}).type`) === 'chapter');
test('@ links in comments: saved as links, shown as chips, kept out of exports', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.N=createRecord('char',{name:'Nora Vale'});window.A=createRecord('scene',{parent:c,name:'Harbor',cast:[]});records[A].text='Waves.';records[A].comments=[{id:'c1',q:'',text:'Plain old comment\\nsecond line',t:1,done:false}];openRecord(A)");
  let cb = t.q('.comment .comment-text')[0];
  assert.equal(cb.querySelectorAll('.wl').length, 0, 'an older comment opens as plain text');
  assert.equal(t.ev("commentText(document.querySelector('.comment-text'))"), 'Plain old comment\nsecond line', 'line breaks survive');
  // Typing @ in a comment opens the picker; choosing an entry inserts a link.
  cb.innerHTML = 'Check ';
  const tn = t.w.document.createTextNode('@No');
  cb.append(tn);
  const r = t.w.document.createRange();
  r.setStart(tn, 3);
  r.collapse(true);
  t.w.getSelection().removeAllRanges();
  t.w.getSelection().addRange(r);
  t.w.mentionPicker = null;
  t.ev("mentionPicker={node:document.querySelector('.comment-text').lastChild,at:0,sel:0};paintMentionPicker()");
  assert.ok(t.q('.mp button').some(b => /Nora Vale/.test(b.textContent)), 'picker lists the character');
  t.ev('chooseMention(0)');
  assert.equal(t.ev('records[A].comments[0].text').trim(), 'Check [[Nora Vale]]');
  t.ev('render()');
  cb = t.q('.comment .comment-text')[0];
  const chip = cb.querySelector('.wl');
  assert.ok(chip && chip.textContent === 'Nora Vale', 'the link shows as a chip after reopening');
  assert.ok(!/Nora Vale|Check/.test(t.ev('markdown()')), 'comments stay out of exports');
  let opened = null;
  t.w.openInNewWindow = x => (opened = x);
  chip.dispatchEvent(new t.w.MouseEvent('click', { bubbles: true }));
  assert.equal(opened && opened.id, t.w.N, 'clicking the link opens the record');
});
test('renaming an entry updates its @ mentions everywhere, safely', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("const c=createRecord('chapter',{name:'One'});window.N=createRecord('char',{name:'Nora'});window.O=createRecord('char',{name:'Old Tom'});window.A=createRecord('scene',{parent:c,name:'Harbor',cast:[]});records[A].text='**Bold** [[Nora]] met [[nora]] and [[Norah]] and [[Old Tom]].';records[A].comments=[{id:'c1',q:'',text:'Is [[Nora]] here?',t:1,done:false},{id:'c2',q:'',text:'Untouched',t:1,done:false}];window.P=createRecord('place',{name:'Dock'});records[P].text='Home of [[Nora]].';openRecord(A)");
  t.ev("rename(N,'Nora Vale');relink('Nora','Nora Vale')");
  assert.equal(t.ev('records[A].text'), '**Bold** [[Nora Vale]] met [[Nora Vale]] and [[Norah]] and [[Old Tom]].', 'only exact mentions change; the rest of the scene is untouched');
  assert.equal(t.ev('records[A].comments[0].text'), 'Is [[Nora Vale]] here?');
  assert.equal(t.ev('records[A].comments[1].text'), 'Untouched');
  assert.equal(t.ev('records[P].text'), 'Home of [[Nora Vale]].');
  assert.ok(t.q('main .prose .wl').filter(c => c.dataset.link === 'Nora Vale').length >= 1, 'the open editor shows the new name');
  await t.wait(900);
  const vs = await t.ev('loadVersions(A)');
  assert.ok(vs.some(v => /\[\[Nora\]\]/.test(v.text)), 'a version of the scene with the old text was saved first');
  // A name still used by another entry is left alone.
  t.ev("window.D=createRecord('char',{name:'Twin'});window.E=createRecord('char',{name:'Twin'});records[A].text='[[Twin]]';rename(D,'Twin One');relink('Twin','Twin One')");
  assert.equal(t.ev('records[A].text'), '[[Twin]]', 'mentions stay when another entry still has the old name');
  // Renaming onto a name another entry already has changes nothing.
  t.ev("records[A].text='[[Old Tom]]';rename(O,'Nora Vale');relink('Old Tom','Nora Vale')");
  assert.equal(t.ev('records[A].text'), '[[Old Tom]]', 'no merge into another entry');
  // Case-only rename still updates.
  t.ev("rename(O,'Old Tom');records[A].text='[[Old Tom]]';rename(O,'OLD TOM');relink('Old Tom','OLD TOM')");
  assert.equal(t.ev('records[A].text'), '[[OLD TOM]]');
});
test('multiple timelines: older events land on Main with no file rewritten, and survive a reload', async () => {
  const files = project();
  files['/home/u/Book/timeline'] = { dir: 1 };
  const old = '---\nid: "e0ld000000001"\ntype: "event"\ncast: []\nend: 3\nname: "Arrival"\norder: 1\nplots: []\nscenes: []\nstart: 1\n---\n\n';
  files['/home/u/Book/timeline/Arrival.md'] = old;
  let t = boot({ files, project: '/home/u/Book' });
  await t.ready();
  t.ev("view='Timeline';render()");
  await t.wait(1200);
  assert.equal(files['/home/u/Book/timeline/Arrival.md'], old, 'opening the Timeline leaves an older event file untouched');
  assert.deepEqual(t.q('.tl-lane:not(.tl-axis) .tl-lane-name').map(x => x.textContent), ['Main']);
  assert.ok(t.q('.tl-lane[data-lane="main"] .bar').length === 1, 'the older event shows on Main');
  // Add a second timeline and put the event on both.
  t.ev("window.L2=addTimeline('Before the jump');setEventOnLine(records['e0ld000000001'],L2,true);writeAllRecords();render()");
  await t.wait(1200);
  assert.deepEqual(t.q('.tl-lane:not(.tl-axis) .tl-lane-name').map(x => x.textContent), ['Main', 'Before the jump']);
  assert.equal(t.q('.tl-lane:not(.tl-axis) .bar').length, 2, 'one event, drawn in both lanes');
  assert.match(files['/home/u/Book/timeline/Arrival.md'], /^lines: \["main","tl[0-9a-f]+"\]$/m, 'the event file lists both timelines');
  assert.match(files['/home/u/Book/timeline/Arrival.md'], /^name: "Arrival"$/m, 'the rest of the event is kept');
  assert.match(files['/home/u/Book/skaldry.json'], /Before the jump/, 'the timeline list is saved with the project settings');
  t = boot({ files, project: '/home/u/Book' });
  await t.ready();
  t.ev("view='Timeline';render()");
  assert.equal(t.q('.tl-lane:not(.tl-axis) .bar').length, 2, 'both lanes come back after reopening');
});
test('multiple timelines: same-time events stack legibly, and labels beside short bars never overlap', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("for(const n of ['Alpha','Bravo','Charlie'])createRecord('event',{name:n,start:5,end:5,cast:[],plots:[],scenes:[]});createRecord('event',{name:'Long span event',start:1,end:40,cast:[],plots:[],scenes:[]});view='Timeline';render()");
  const tops = t.q('.tl-lane[data-lane="main"] .bar').map(b => b.style.top);
  assert.equal(new Set(tops).size, 4, 'four overlapping events take four rows');
  // Labels drawn beside short bars: each row's label ends before the next bar in that row begins.
  t.ev("createRecord('event',{name:'A rather long event name',start:2,end:2,cast:[],plots:[],scenes:[]});createRecord('event',{name:'Next',start:3,end:3,cast:[],plots:[],scenes:[]});render()");
  const rows = {};
  for (const b of t.q('.tl-lane[data-lane="main"] .bar')) (rows[b.style.top] = rows[b.style.top] || []).push(b);
  const names = Object.values(rows).map(r => r.map(b => b.getAttribute('aria-label') || b.textContent));
  assert.ok(!names.some(r => r.includes('A rather long event name') && r.includes('Next')), 'a long label pushes the next short event to its own row');
});
test('multiple timelines: delete never deletes events, last timeline and last checkbox are protected', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.L2=addTimeline('Second');window.L3=addTimeline('Third');
    window.A=createRecord('event',{name:'Only on second',start:1,end:1,lines:[L2],cast:[],plots:[],scenes:[]});
    window.B=createRecord('event',{name:'On two',start:2,end:2,lines:[L2,L3],cast:[],plots:[],scenes:[]});
    window.C=createRecord('event',{name:'Older',start:3,end:3,cast:[],plots:[],scenes:[]});
    view='Timeline';render()`);
  t.ev("openTimelinesDialog()");
  assert.equal(t.q('.timeline-list li').length, 3);
  t.q('.timeline-list li')[1].querySelector('button[aria-label="Delete Second"]').click();
  assert.match(t.q('.dialog p')[0].textContent, /No events are deleted\. 1 event is only on this timeline and will move to .Main./);
  t.q('.dialog .danger-btn')[0].click();
  assert.equal(t.ev('recordsOf("event").length'), 3, 'all events kept');
  assert.deepEqual(t.ev('eventLines(records[A])'), ['main'], 'left alone on no timeline, it moves to the first');
  assert.deepEqual(t.ev('eventLines(records[B])'), [t.w.L3], 'still on its other timeline');
  // Moving Main down pins events that never chose a timeline, so they stay on Main.
  t.ev("moveTimeline('main',1)");
  assert.deepEqual(t.ev('eventLines(records[C])'), ['main']);
  assert.equal(t.ev("timelineLines()[0].id"), t.w.L3);
  // Deleting down to one: the last one can't go.
  t.ev("deleteTimeline(L3)");
  assert.deepEqual(t.ev('eventLines(records[B])'), ['main']);
  assert.equal(t.ev("deleteTimeline('main')"), false, 'the last timeline stays');
  assert.equal(t.ev("setEventOnLine(records[B],'main',false)"), false, 'an event keeps at least one timeline');
  t.ev("closeDialog();uiState.ev=B;render()");
  assert.ok(t.q('.event-lines input[type=checkbox]')[0].checked, 'the editor shows its timeline');
});
test('multiple timelines: hide and show, lanes by character, and version restore keeps timelines', async () => {
  const files = project();
  const t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev(`window.N=createRecord('char',{name:'Nora'});window.T=createRecord('char',{name:'Tom'});window.L2=addTimeline('Past');
    window.A=createRecord('event',{name:'Leaves',start:1,end:2,lines:['main'],cast:[N],plots:[],scenes:[]});
    window.B=createRecord('event',{name:'Arrives',start:1,end:2,lines:[L2],cast:[N,T],plots:[],scenes:[]});
    window.C=createRecord('event',{name:'Nobody',start:4,end:4,lines:[L2],cast:[],plots:[],scenes:[]});
    view='Timeline';render()`);
  const lanes = () => t.q('.tl-lane:not(.tl-axis) .tl-lane-name').map(x => x.textContent);
  assert.deepEqual(lanes(), ['Nora', 'Tom', 'No characters'], 'the Timeline opens by character');
  t.ev("setField(A,'cast',[]);setField(B,'cast',[]);render()"); assert.deepEqual(lanes(), ['Main', 'Past'], 'or by timeline while no event has a character');
  t.ev("setField(A,'cast',[N]);setField(B,'cast',[N,T]);uiState.tlLanes='lines';toggleTimeline(L2);render()");
  assert.deepEqual(t.q('.tl-lane:not(.tl-axis) .tl-lane-name').map(x => x.textContent), ['Main'], 'a hidden timeline has no lane');
  assert.equal(t.q('.bar').length, 1);
  t.ev("toggleTimeline('main')");
  assert.ok(!t.ev("timelineLines().every(l=>l.hidden)"), 'at least one stays visible');
  t.ev("toggleTimeline(L2);uiState.tlLanes='char';render()");
  assert.deepEqual(t.q('.tl-lane:not(.tl-axis) .tl-lane-name').map(x => x.textContent), ['Nora', 'Tom', 'No characters']);
  assert.equal(t.q('.tl-lane[data-lane="' + t.w.N + '"] .bar').length, 2, 'Nora is in two places at once, stacked in her lane');
  assert.ok(!t.q('.tl-lane-add').length, 'character lanes have no add button');
  // Lanes by plot, from the View menu: the event's own plots and its scenes', in the order of the Plots screen.
  t.ev(`window.P1=createRecord('plot',{name:'The light goes out',color:'#000001'});window.P2=createRecord('plot',{name:'The missing keeper',parent:P1,color:'#000002'});createRecord('plot',{name:'Unused'});
    setField(A,'plots',[P2]);setField(B,'scenes',[createRecord('scene',{parent:createRecord('chapter',{name:'One'}),name:'S',plots:[P1,P2]})]);uiState.openToolbarMenu='timeline-view';render()`);
  t.q('.menu-choice').find(b => b.textContent.trim() === 'Plots').click();
  assert.deepEqual(lanes(), ['The light goes out', 'The missing keeper', 'No plot']); assert.equal(t.q('.tl-lane-label .plot-dot').length, 2);
  assert.deepEqual(['P1', 'P2'].map(p => t.q('.tl-lane[data-lane="' + t.w[p] + '"] .bar').length), [1, 2]);
  // Version restore leaves timeline membership as it is now.
  t.ev("writeAllRecords()"); await t.wait(900);
  t.ev("records[A].name='Leaves again';saveRecord(A);writeAllRecords()"); await t.wait(900);
  t.ev("setEventOnLine(records[A],L2,true)");
  assert.ok(await t.ev("loadVersions(A).then(l => restoreRecordVersion(A, l[l.length-1]))"));
  assert.deepEqual(t.ev('eventLines(records[A])'), ['main', t.w.L2], 'restore keeps the timelines');
});
test('free write: one page saved only once you type, and Ctrl+number shortcuts keep their views', async () => {
  const files = project();
  const t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev('openRecord(null)');
  t.q('.tabstrip .wtab').find(b => /Free write/.test(b.textContent)).click();
  assert.equal(t.ev('view'), 'Free write');
  assert.ok(t.q('.prose.free-write').length, 'the page shows an editor');
  t.ev('writeAllRecords()'); await t.wait(900);
  assert.ok(!Object.keys(files).some(f => f.includes('/freewrite/')), 'opening the page writes nothing');
  const ed = t.q('.prose.free-write')[0];
  ed.innerHTML = '<p>The lamp went out at nine.</p><p>Nora climbed the stairs <b>alone</b>.</p>';
  ed.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  t.ev('writeAllRecords()'); await t.wait(900);
  const f = Object.keys(files).find(k => k.includes('/freewrite/'));
  assert.ok(f, 'typing saves the page');
  assert.match(files[f], /type: "freewrite"/);
  assert.match(files[f], /Nora climbed the stairs \*\*alone\*\*\./);
  assert.equal(t.ev("recordsOf('freewrite').length"), 1, 'one long page');
  t.key('2', { ctrlKey: true });
  assert.equal(t.ev('view'), 'Board', 'Ctrl+2 still opens the Board');
  // A reload finds the page again.
  const t2 = boot({ files, project: '/home/u/Book' }); await t2.ready();
  t2.ev("view='Free write';render()");
  assert.match(t2.q('.prose.free-write')[0].textContent, /The lamp went out at nine\./);
});
test('free write: a selection becomes a scene in a chosen chapter and place, and the text stays with a note', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});window.C2=createRecord('chapter',{name:'Storm',order:2});
    window.S1=createRecord('scene',{name:'Harbor',parent:C2,order:1,cast:[]});window.S2=createRecord('scene',{name:'Cliff',parent:C2,order:2,cast:[]});
    view='Free write';render()`);
  const ed = t.q('.prose.free-write')[0];
  ed.innerHTML = '<p>Some loose notes first.</p><p>The gull screamed over Gull Point.</p><p>Tomas Reed did not look up.</p><p>More notes after.</p>';
  ed.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  const before = t.ev("recordsOf('freewrite')[0].text");
  // Select from the second paragraph through the third.
  t.ev(`(() => { const ps = document.querySelectorAll('.prose.free-write p'), r = document.createRange();
    r.setStart(ps[1].firstChild, 0); r.setEnd(ps[2].firstChild, ps[2].firstChild.length); makeSceneDialog(r); })()`);
  assert.ok(t.q('.dialog[aria-label="Make a scene"]').length, 'the dialog opens');
  assert.equal(t.q('.dialog input[aria-label="Scene name"]')[0].value, 'The gull screamed over Gull Point.');
  t.choose(t.q('.dialog select[aria-label="Chapter"]')[0], t.w.C2);
  const places = t.q('.dialog select[aria-label="Place in chapter"] option').map(o => o.textContent);
  assert.deepEqual(places, ['At the end', 'Before \u201cHarbor\u201d', 'Before \u201cCliff\u201d']);
  t.choose(t.q('.dialog select[aria-label="Place in chapter"]')[0], t.w.S2);
  t.type(t.q('.dialog input[aria-label="Scene name"]')[0], 'Gull');
  [...t.q('.dialog button')].find(b => b.textContent === 'Make scene').click();
  const order = t.ev("chapterScenes(C2).map(s=>s.name)");
  assert.deepEqual(order, ['Harbor', 'Gull', 'Cliff'], 'placed before Cliff');
  const sid = t.ev("chapterScenes(C2)[1].id");
  assert.equal(t.ev(`records['${sid}'].text`), 'The gull screamed over Gull Point.\nTomas Reed did not look up.');
  assert.equal(t.ev("recordsOf('freewrite')[0].text"), before, 'free write text is untouched');
  const moved = t.ev("recordsOf('freewrite')[0].moved");
  assert.equal(moved.length, 1);
  assert.equal(moved[0].sid, sid);
  // The passage is found again on the page, across both paragraphs.
  const found = t.ev(`(() => { const r = movedRange(document.querySelector('.prose.free-write'), recordsOf('freewrite')[0].moved[0]); return r && r.toString(); })()`);
  assert.match(found, /^The gull screamed over Gull Point\.\s*Tomas Reed did not look up\.$/);
  assert.match(t.q('aside .fw-moved-row .linkish')[0].textContent, /Gull/, 'the side panel lists it');
  assert.equal(t.ev("movedNote(recordsOf('freewrite')[0].moved[0])"), '\u201cGull\u201d'.replace(/^/, 'Moved to ') + ' in Storm');
  // Removing the note leaves the scene alone.
  t.ev("removeMoved(recordsOf('freewrite')[0].moved[0].id)");
  assert.equal(t.ev("recordsOf('freewrite')[0].moved.length"), 0);
  assert.ok(t.ev(`!!records['${sid}'] && !records['${sid}'].trashed`));
});
test('free write: start and end marks make a scene, and a new chapter can be made and placed', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});window.C2=createRecord('chapter',{name:'Storm',order:2});view='Free write';render()`);
  const ed = t.q('.prose.free-write')[0];
  ed.innerHTML = '<p>Before. Nora found the key. After.</p>';
  ed.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  t.ev(`(() => { const n = document.querySelector('.prose.free-write p').firstChild, at = o => { const r = document.createRange(); r.setStart(n, o); r.collapse(true); return r; };
    placeMark('end', at(n.data.indexOf(' After'))); placeMark('start', at(n.data.indexOf('Nora'))); })()`);
  assert.ok(t.q('.dialog[aria-label="Make a scene"]').length, 'the second mark opens the dialog');
  t.choose(t.q('.dialog select[aria-label="Chapter"]')[0], '__new');
  assert.ok(!t.q('.fw-new-chapter')[0].hidden, 'new chapter fields show');
  t.type(t.q('.dialog input[aria-label="New chapter name"]')[0], 'Interlude');
  t.choose(t.q('.dialog select[aria-label="Place the new chapter"]')[0], t.w.C2);
  [...t.q('.dialog button')].find(b => b.textContent === 'Make scene').click();
  assert.deepEqual(t.ev("bookChapters().map(c=>c.name)"), ['Arrival', 'Interlude', 'Storm']);
  const ch = t.ev("bookChapters()[1].id");
  assert.equal(t.ev(`chapterScenes('${ch}')[0].text`), 'Nora found the key.');
  // An end before its start is refused, and nothing is made.
  t.ev(`(() => { const n = document.createTreeWalker(document.querySelector('.prose.free-write'), NodeFilter.SHOW_TEXT).nextNode(), at = o => { const r = document.createRange(); r.setStart(n, o); r.collapse(true); return r; };
    placeMark('start', at(10)); placeMark('end', at(2)); })()`);
  assert.ok(!t.q('.dialog').length, 'no dialog for a backwards range');
  assert.equal(t.ev("recordsOf('scene').length"), 1);
});
test('free write: the right-click menu and hotkeys follow the selection', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});view='Free write';render()`);
  const ed = t.q('.prose.free-write')[0];
  ed.innerHTML = '<p>Before. Nora found the key. After.</p>';
  ed.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  const menu = () => { t.ev("closeContextMenu()"); ed.querySelector('p').dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }));
    return t.q('.menu-list.ctx button span').map(x => x.textContent); };
  const select = (a, b) => t.ev(`(() => { const n = document.querySelector('.prose.free-write p').firstChild, r = document.createRange(); r.setStart(n, ${a}); r.setEnd(n, ${b}); const s = getSelection(); s.removeAllRanges(); s.addRange(r); })()`);
  // With text selected: Make scene shows, the start and end marks do not.
  select(8, 27);
  let items = menu();
  assert.ok(items.includes('Make scene from selection\u2026'), items.join(', '));
  assert.ok(!items.some(x => /Mark scene|Move scene/.test(x)), 'no mark options while text is selected');
  assert.equal(t.q('.menu-list.ctx button').find(b => /Make scene/.test(b.textContent)).querySelector('kbd').textContent, 'Ctrl+Shift+S');
  // With no selection: the marks show, Make scene does not.
  select(8, 8);
  items = menu();
  assert.deepEqual(items, ['Cut', 'Copy', 'Paste', 'Select all', 'Mark scene start here', 'Mark scene end here']);
  t.ev("closeContextMenu()");
  // Hotkeys obey the same rule.
  t.key('S', { ctrlKey: true, shiftKey: true });
  assert.ok(!t.q('.dialog').length, 'Ctrl+Shift+S does nothing without a selection');
  t.key('B', { ctrlKey: true, shiftKey: true });
  assert.ok(t.ev('!!freeWriteMarks.start'), 'Ctrl+Shift+B marks the start at the cursor');
  select(20, 27);
  t.key('E', { ctrlKey: true, shiftKey: true });
  assert.ok(!t.q('.dialog').length && !t.ev('freeWriteMarks.end'), 'Ctrl+Shift+E is refused while text is selected');
  select(27, 27);
  t.key('E', { ctrlKey: true, shiftKey: true });
  assert.ok(t.q('.dialog[aria-label="Make a scene"]').length, 'the end mark opens the dialog');
  assert.match(t.q('.dialog .fw-quote')[0].textContent, /Nora found the key\./);
  t.ev('closeDialog()');
  select(8, 27);
  t.key('S', { ctrlKey: true, shiftKey: true });
  assert.ok(t.q('.dialog[aria-label="Make a scene"]').length, 'Ctrl+Shift+S opens the dialog with text selected');
});
test('record pages set the writing area on its own sheet below the header and fields', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.C1=createRecord('char',{name:'Ada'});view='Characters';uiState.Characters=C1;render()");
  const sheet = t.q('.writing-sheet')[0];
  assert.ok(sheet, 'the writing area has a sheet');
  assert.ok(sheet.querySelector('.prose.doc'), 'the editor is inside the sheet');
  assert.ok(!sheet.querySelector('.record-header, .record-keywords'), 'the header and fields stay above it');
  t.ev("window.L1=createRecord('place',{name:'Quay'});view='Locations';uiState.Locations=L1;render()");
  assert.equal(t.q('.writing-sheet .prose.doc').length, 1, 'other record types get the same sheet');
});
test('the writing sheet is everywhere you write: scenes, chapters, events, Free write, focus mode (#51)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev(`window.CH=createRecord('chapter',{name:'Low Tide'});
    window.S1=createRecord('scene',{parent:CH,name:'Boat',text:'Nora rowed out.',cast:[]});
    window.S2=createRecord('scene',{parent:CH,name:'Market',text:'Tomas waited.',cast:[]});
    openRecord(S1);render()`);
  const inSheet = sel => t.q(sel).filter(e => e.closest('.writing-sheet'));
  assert.equal(t.q('main .writing-sheet').length, 1, 'a scene has one sheet');
  assert.equal(inSheet('main .prose[data-sid="' + t.w.S1 + '"]').length, 1, 'the scene text is on the sheet');
  const sh = t.q('main .writing-sheet')[0];
  assert.ok(sh.querySelector('.title') && !sh.querySelector('.running-head'), 'a scene sets its title on the sheet, with no running head above it');
  assert.equal(sh.querySelector('.breadcrumb').textContent, 'Chapter One');
  // A prologue takes no number, so the chapter after it is still Chapter One.
  t.ev("window.PRO=createRecord('chapter',{name:'Prologue',order:0});openRecord(S1);render()");
  assert.equal(t.q('main .writing-sheet .breadcrumb')[0].textContent, 'Chapter One', 'a prologue does not count as Chapter One');
  assert.equal(t.ev('chapterTitleLine(records[PRO])'), 'Prologue');
  t.ev("setField(PRO,'kind','chapter');render()");
  assert.equal(t.q('main .writing-sheet .breadcrumb')[0].textContent, 'Chapter Two', 'set as a chapter, it is numbered');
  t.ev("setField(PRO,'kind','epilogue');render()");
  assert.equal(t.ev('chapterTitleLine(records[PRO])'), 'Epilogue');
  assert.ok(!t.q('main .writing-sheet .fmtbar').length, 'the formatting toolbar stays pinned above the page');
  t.ev('document.body.classList.add("focus")');
  assert.equal(t.q('main .writing-sheet').length, 1, 'focus mode keeps the sheet');
  t.ev('document.body.classList.remove("focus")');
  t.ev('openRecord(CH);render()');
  assert.equal(t.q('main .writing-sheet').length, 1, 'a chapter is one sheet');
  assert.equal(inSheet('main .prose.flow').length, 2, 'every scene in the chapter is on it');
  assert.equal(inSheet('main .sdiv').length, 2, 'scene names divide it');
  t.ev(`window.E1=createRecord('event',{name:'Storm',start:3,end:3,cast:[],plots:[],scenes:[]});view='Timeline';uiState.ev=E1;render()`);
  assert.equal(inSheet('.event-notes').length, 1, 'event notes are on a sheet');
  assert.equal(inSheet('.event-notes-field .fmtbar').length, 1, 'with the formatting toolbar on it, as on Codex pages');
  t.ev("view='Free write';render()");
  assert.equal(inSheet('.prose.free-write').length, 1, 'Free write is on a sheet');
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/app.css'), 'utf8');
  const sheet = css.match(/\.writing-sheet:has\(> \.prose\.free-write\) \{([^}]*)\}/)[1];
  assert.match(sheet, /aspect-ratio: 8\.5 \/ 11;/, 'an empty Free write page is as tall as a page');
  assert.match(sheet, /flex: 1 0 auto;/, 'and fills a taller window');
});
test('Settings chooses how scenes are marked on a chapter page: dividers, names, both or neither (#52)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  assert.equal(t.w.document.documentElement.dataset.sceneBreaks, 'both', 'dividers and names by default');
  t.ev(`window.CH=createRecord('chapter',{name:'Low Tide'});createRecord('scene',{parent:CH,name:'Boat',cast:[]});createRecord('scene',{parent:CH,name:'Market',cast:[]});openRecord(CH);render()`);
  assert.equal(t.q('main .writing-sheet .sdiv').length, 2, 'each scene is marked');
  t.ev("openSettings('Writing')");
  const pick = t.q('.dialog select').find(s => [...s.options].some(o => o.value === 'names'));
  assert.ok(pick, 'Settings > Writing has the choice');
  assert.deepEqual([...pick.options].map(o => o.textContent), ['Dividers and scene names', 'Dividers only', 'Names only', 'Neither']);
  for (const v of ['lines', 'names', 'none']) {
    pick.value = v;
    pick.dispatchEvent(new t.w.Event('change', { bubbles: true }));
    assert.equal(t.w.document.documentElement.dataset.sceneBreaks, v, v + ' is applied straight away');
    assert.equal(t.ev('prefs.sb'), v, v + ' is kept');
  }
  t.ev("prefs.sb='nonsense';applyPrefs()");
  assert.equal(t.w.document.documentElement.dataset.sceneBreaks, 'both', 'an unknown value falls back to the default');
});
test('the ornaments chosen for the book show in Write, on chapter pages and under scene titles', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev(`window.CH=createRecord('chapter',{name:'Low Tide'});window.S1=createRecord('scene',{parent:CH,name:'Boat',cast:[]});createRecord('scene',{parent:CH,name:'Market',cast:[]});createRecord('scene',{parent:CH,name:'Quay',cast:[]});openRecord(CH);render()`);
  assert.equal(t.q('main .ornament').length, 0, 'none until one is chosen');
  assert.equal(t.q('main .page-head .sheet-ornament').length, 1);
  t.ev("setExportOption('sceneBreak','leaves');setExportOption('titleOrnament','diamond');render()");
  assert.equal(t.q('main .page-head .title-ornament .ornament').length, 1, 'under the title');
  assert.equal(t.q('main .page-head .sheet-ornament').length, 0, 'in place of the small diamond');
  assert.deepEqual(t.q('main .sdiv').map(x => x.querySelectorAll('.ornament').length), [0, 1, 1], 'between scenes, not above the first');
  assert.equal(t.q('main .sdiv button').length, 3, 'the names are still there to click');
  assert.equal(t.q('main .chapter-sheet > .page-head + .sdiv + .prose[contenteditable]').length, 1, 'the drop cap still finds the first scene');
  assert.ok(!/leaves|svg|ornament/i.test(t.ev('records[S1].text')), 'the text is not touched');
  t.ev("setExportOption('sceneBreak','blank');setExportOption('titleOrnament','');render()");
  assert.equal(t.q('main .ornament').length, 0);
  t.ev("setExportOption('sceneBreak','leaves');setExportOption('titleOrnament','diamond');openRecord(S1);render()");
  assert.equal(t.q('main .page-head .title-ornament .ornament').length, 1, 'a scene on its own page has the one for titles');
  assert.equal(t.q('main .ornament').length, 1, 'and no other');
  assert.equal(t.q('main .sheet-ornament').length, 0, 'in place of the small diamond');
  t.ev("setExportOption('titleOrnament','');render()");
  assert.equal(t.q('main .sheet-ornament').length, 1, 'which is back when none is chosen');
});
test('every built-in ornament has a narrow and a wide version, and the picker switches between them', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  const all = JSON.parse(t.ev('JSON.stringify(ORNAMENTS)')),
    names = v => Object.values(all).filter(x => x.version === v).map(x => x.name);
  assert.equal(names('narrow').length, 21);
  assert.deepEqual(names('narrow'), names('wide'), 'in the same order');
  // The keys that projects saved before there were two versions.
  for (const k of 'stars asterism diamond diamonds dots line line-diamond wave leaves scroll flourish lily rose braid compass quill key swords circuit signal slant hexagons'.split(' ')) assert.ok(all[k], k);
  for (const x of Object.values(all)) assert.ok(x.version === 'narrow' ? x.w <= 260 : x.w >= 320, x.name + ', ' + x.version);
  t.ev("setExportOption('preset','book');setExportOption('sceneBreak','line-diamond');view='Build';render()");
  const open = () => t.q('[data-look=sceneBreak] button')[0].click(),
    press = name => t.q('.ornament-versions button').find(b => b.textContent === name).click(),
    on = () => t.q('.ornament-versions .on').map(b => b.textContent).join();
  open();
  assert.equal(on(), 'Wide', 'opens on the version in use');
  assert.equal(t.q('.ornament-tile.on small')[0].textContent, 'Diamond');
  press('Narrow');
  assert.equal(on(), 'Narrow');
  assert.equal(t.q('.ornament-tile.on').length, 0);
  assert.equal(t.ev('records.build.sceneBreak'), 'line-diamond', 'looking changes nothing');
  press('Wide');
  t.q('.dialog .ornament-tile').find(b => b.textContent === 'Signal').click();
  assert.equal(t.ev('records.build.sceneBreak'), 'signal-wide');
  assert.match(t.q('[data-look=sceneBreak] button')[0].getAttribute('aria-label'), /Signal, wide/);
  assert.deepEqual(t.errors, []);
});
test('ornaments can be chosen in Settings, and the formatting reset to default with Undo', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev(`window.CH=createRecord('chapter',{name:'Low Tide'});createRecord('scene',{parent:CH,name:'Boat',cast:[]});createRecord('scene',{parent:CH,name:'Market',cast:[]});openRecord(CH);render();openSettings('Writing')`);
  const pick = (key, name) => {
    t.q('.setb [data-look=' + key + '] button')[0].click();
    t.q('.dialog .ornament-tile').find(b => b.textContent.includes(name)).click();
  };
  assert.equal(t.q('.setb [data-look]').length, 2);
  pick('sceneBreak', 'Circuit');
  assert.equal(t.ev('records.build.sceneBreak'), 'circuit-narrow');
  assert.equal(t.q('main .sdiv .ornament').length, 1, 'Write shows it at once');
  assert.equal(t.q('.dialog .setb').length, 1, 'Settings is open again');
  t.q('.setb [data-look=titleOrnament] button')[0].click();
  t.q('.dialog .dact button').find(b => b.textContent === 'Cancel').click();
  assert.equal(t.q('.dialog .setb').length, 1, 'and after Cancel');
  pick('titleOrnament', 'Key');
  assert.equal(t.q('main .title-ornament .ornament').length, 1);
  t.ev(`closeDialog();prefs.recto=true;for(const [k,v] of Object.entries({title:'The Lamp',author:'Penny Name',bookSize:13,headers:'none',titleStyle:'caps',openingLine:'bold',sep:'~',synopsis:true,skip:['x'],preset:'book',ornaments:[{asset:'a'.repeat(32),name:'Gull',w:120,h:40}]}))setExportOption(k,v);saveExportPreset('Mine');window.WAS=JSON.stringify(records.build);view='Build';render()`);
  const before = JSON.parse(t.ev('WAS')),
    reset = () => t.q('main button').filter(b => b.textContent === 'Reset to default');
  assert.equal(reset().length, 1);
  reset()[0].click();
  const after = JSON.parse(t.ev('JSON.stringify(records.build)'));
  for (const k of ['bookSize', 'headers', 'titleStyle', 'openingLine', 'sceneBreak', 'titleOrnament']) assert.ok(!(k in after), k + ' is back to default');
  assert.equal(after.sep, '* * *');
  assert.equal(t.ev('chaptersStartRight()'), false);
  for (const k of ['title', 'author', 'synopsis', 'skip', 'ornaments', 'preset']) assert.deepEqual(after[k], before[k], k + ' stays');
  assert.ok(t.ev('exportPresets().Mine'), 'presets stay');
  t.q('.toast button')[0].click();
  // Each save has a stamp and a time of its own.
  const same = ({ rev, edited, ...rest }) => rest;
  assert.deepEqual(same(JSON.parse(t.ev('JSON.stringify(records.build)'))), same(before), 'Undo puts everything back');
  t.ev("setExportOption('preset','ms');render()");
  assert.equal(reset().length, 0, 'the manuscript for agents has no look to reset');
  assert.deepEqual(t.errors, []);
});
test('timeline time of day: optional, sorts same-day events, saved as HH:MM, older events unchanged', async () => {
  const files = project();
  let t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev(`window.A=createRecord('event',{name:'Evening',start:5,end:5,startTime:'19:30',cast:[],plots:[],scenes:[]});
    window.B=createRecord('event',{name:'Morning',start:5,end:5,startTime:'08:15',cast:[],plots:[],scenes:[]});
    window.C=createRecord('event',{name:'All day',start:5,end:5,cast:[],plots:[],scenes:[]});
    view='Timeline';render()`);
  assert.deepEqual(t.ev("recordsOf('event').sort((a, b) => eventMoment(a) - eventMoment(b) || a.order - b.order).map(e => e.name)").filter(n => /Evening|Morning|All day/.test(n)), ['All day', 'Morning', 'Evening'], 'same-day events in time order, untimed first');
  const tops = n => t.q('.tl-lane .bar').find(b => (b.getAttribute('aria-label') || b.textContent).startsWith(n)).style.top;
  assert.ok(parseInt(tops('Morning')) < parseInt(tops('Evening')), 'the earlier event stacks above the later one');
  assert.ok(t.q('.tl-lane .bar, .tl-lane .blab').some(x => /Morning \u00b7 8:15/.test(x.textContent + (x.getAttribute('aria-label') || ''))), 'the time shows on the chart');
  // Editing: set and clear times; an end before the start on one day moves up to meet it.
  t.ev("uiState.ev=C;render()");
  assert.equal(t.q('.event-when input[type=time]').length, 2);
  t.choose(t.q('.event-when input[type=time]')[0], '14:00');
  t.choose(t.q('.event-when input[type=time]')[1], '09:00');
  assert.equal(t.ev('records[C].startTime'), '09:00'); assert.equal(t.ev('records[C].endTime'), '09:00');
  t.choose(t.q('.event-when input[type=time]')[1], '17:45');
  assert.match(t.q('.evsub')[0].textContent, /Day 5, 9:00\sAM to 5:45\sPM/);
  t.choose(t.q('.event-when input[type=time]')[0], '');
  assert.equal(t.ev('records[C].startTime'), '', 'a time can be cleared');
  t.ev('writeAllRecords()'); await t.wait(900);
  const f = Object.keys(files).find(k => k.startsWith('/home/u/Book/timeline/') && /name: "Morning"/.test(files[k]));
  assert.match(files[f], /^startTime: "08:15"$/m, 'saved as plain 24-hour text');
  assert.ok(!Object.values(files).some(v => typeof v === 'string' && /name: "Evening"/.test(v) && /endTime/.test(v)), 'events without an end time get no endTime field');
});
test('board: empty None columns hide, your own empty columns stay, and scenes with no chapter show under Unassigned', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});window.P=createRecord('plot',{name:'Storm'});window.P2=createRecord('plot',{name:'Unused plot'});
    window.L=createRecord('place',{name:'Gull Point'});window.N=createRecord('char',{name:'Nora'});window.T=createRecord('char',{name:'Tomas'});
    window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[N],plots:[P],loc:L});view='Board';group='Plots';render()`);
  const heads = () => t.q('.board .col').map(c => { const i = c.querySelector('.ch'), h3 = c.querySelector(':scope > h3'); return i ? i.value : h3 ? h3.textContent : null; }).filter(Boolean);
  assert.deepEqual(heads(), ['Storm', 'Unused plot'], 'No plot hidden; an empty plot of your own stays');
  t.ev("group='Characters';render()");
  assert.deepEqual(heads(), ['Nora', 'Tomas']);
  t.ev("group='Locations';render()");
  assert.deepEqual(heads(), ['Gull Point']);
  // A scene with no plot brings No plot back.
  t.ev("createRecord('scene',{name:'Loose',parent:C1,order:2,cast:[]});group='Plots';render()");
  assert.deepEqual(heads(), ['No plot', 'Storm', 'Unused plot']);
  // Chapters: the Unassigned column is always last, holds scenes whose chapter is missing, and takes drops.
  t.ev("group='Chapters';render()");
  assert.deepEqual(heads(), ['Arrival', 'Unassigned']);
  t.ev("window.O=createRecord('scene',{name:'Orphan',parent:'gone',cast:[]});render()");
  const col = () => t.q('.board .col').find(c => c.querySelector(':scope > h3') && c.querySelector(':scope > h3').textContent === 'Unassigned');
  assert.ok([...col().querySelectorAll('.card [data-sid]')].some(i => i.value === 'Orphan'));
  assert.ok(![...col().querySelectorAll('button')].some(b => b.textContent === 'New scene'), 'no New scene button there');
  // Other groupings show it too.
  t.ev("group='Plots';render()");
  assert.ok(t.q('.card [data-sid]').some(i => i.value === 'Orphan'), 'a scene with no chapter still shows by plot');
  t.ev("group='Chapters';render()");
  t.ev("placeScene(O, C1);render()");
  assert.equal(t.ev('records[O].parent'), t.w.C1);
  assert.deepEqual(heads(), ['Arrival', 'Unassigned'], 'the column stays, empty');
  // Dropping a card on the Unassigned column takes it out of its chapter.
  const card = t.q('.card').find(c => c.querySelector('[data-sid]').value === 'Harbor');
  const dt = { data: {}, setData(k, v) { this.data[k] = v; }, getData(k) { return this.data[k]; } };
  const ev = type => { const e = new t.w.Event(type, { bubbles: true, cancelable: true }); e.dataTransfer = dt; return e; };
  card.dispatchEvent(ev('dragstart'));
  col().dispatchEvent(ev('dragover'));
  col().dispatchEvent(ev('drop'));
  assert.equal(t.ev('records[S].parent'), '', 'dropped into Unassigned');
  // The card menu offers Unassign scene for scenes in a chapter.
  const menuItems = name => [...t.q('.card').find(c => c.querySelector('[data-sid]').value === name).querySelectorAll('.more button')].map(b => b.textContent);
  assert.ok(menuItems('Orphan').includes('Unassign scene'));
  assert.ok(!menuItems('Harbor').includes('Unassign scene'), 'not for a scene already out');
  assert.ok(menuItems('Harbor').includes('Add to chapter\u2026') && !menuItems('Harbor').some(x => /^Move to/.test(x)), 'Add to chapter replaces the Move to list');
  // No Open button on cards; double-click opens the scene.
  assert.ok(!t.q('.card .card-title button').length, 'no Open button');
  t.q('.card').find(c => c.querySelector('[data-sid]').value === 'Harbor').querySelector('.card-meta').dispatchEvent(new t.w.MouseEvent('dblclick', { bubbles: true }));
  assert.equal(t.ev('view'), 'Write');
  assert.equal(t.ev('uiState.Write'), t.w.S, 'double-click opens the scene');
});
test('Board cards: titles wrap, unwritten boxes take no room, and the menu adds them (#58)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Arrival'});window.A=createRecord('scene',{parent:C,name:'Harbor',synopsis:'She steps off the boat.'});window.B=createRecord('scene',{parent:C,name:'The stairs'});view='Board';group='Chapters';render()");
  const card = id => t.q('.card').find(c => c.querySelector('[data-sid]').dataset.sid === t.ev(id)),
    title = id => card(id).querySelector('[data-sid]'), summary = id => card(id).querySelector(':scope > .sum'),
    item = (id, name) => [...card(id).querySelectorAll('.more button')].find(b => b.textContent === name);
  // Titles are boxes that wrap, and stay one line of text in the record.
  assert.ok(title('B').matches('textarea') && t.q('.col .ch')[0].matches('textarea'));
  t.type(title('B'), 'The stairs\nand the\r\nlamp room'); assert.equal(t.ev('records[B].name'), 'The stairs and the lamp room');
  t.type(t.q('.col .ch')[0], 'Arrival by sea'); assert.equal(t.ev('records[C].name'), 'Arrival by sea');
  // Only what is written shows. Add summary opens the box, saves what is typed and leaves the menu.
  assert.ok(!summary('A').hidden && !item('A', 'Add summary')); assert.ok(summary('B').hidden && card('B').querySelector('.purpose').hidden);
  item('B', 'Add summary').click(); assert.ok(!summary('B').hidden); assert.equal(t.w.document.activeElement, summary('B'));
  t.type(summary('B'), 'She counts the steps.'); assert.equal(t.ev('records[B].synopsis'), 'She counts the steps.');
  t.ev('render()'); assert.ok(!summary('B').hidden && !item('B', 'Add summary'));
  t.type(summary('B'), ''); t.ev('render()'); assert.ok(summary('B').hidden && item('B', 'Add summary'), 'clearing it puts the box away');
  // A new scene starts with its title selected and its summary open, until the Board is next drawn.
  t.q('.col > button').find(b => b.textContent === 'New scene').click();
  const fresh = t.w.document.activeElement; assert.equal(fresh.value, 'New scene'); assert.ok(!fresh.closest('.card').querySelector(':scope > .sum').hidden);
  t.ev('render()'); assert.ok(t.q('.card').pop().querySelector(':scope > .sum').hidden);
  // Tab goes from title to title, and Down from a column's title to its first card.
  title('A').focus(); const press = k => t.w.document.activeElement.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  press('Tab'); assert.equal(t.w.document.activeElement, title('B')); t.q('.col .ch')[0].focus(); press('ArrowDown'); assert.equal(t.w.document.activeElement, title('A'));
});

test('scenes can be taken out of a chapter from the panel, list, menus and keyboard, and come back', async () => {
  const files = project();
  const t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});window.C2=createRecord('chapter',{name:'Departure',order:2});
    window.S1=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:'The boats came in.'});
    window.S2=createRecord('scene',{name:'Pier',parent:C1,order:2,cast:[],text:'One two three.'});
    window.S3=createRecord('scene',{name:'Road',parent:C2,order:1,cast:[],text:'Away.'});
    openRecord(S1)`);
  t.ev('writeAllRecords()'); await t.wait(900);
  const before = t.ev('total()');
  // The Write list always ends with a Unassigned heading.
  assert.equal(t.q('nav .no-chapter .item-name')[0].textContent, 'Unassigned');
  // The Chapter picker starts with Unassigned.
  const pick = () => t.q('aside label').find(l => l.firstChild && l.firstChild.textContent === 'Chapter').querySelector('select');
  assert.equal(pick().options[0].textContent, 'Unassigned');
  t.choose(pick(), '');
  assert.equal(t.ev('records[S1].parent'), '');
  assert.ok(t.ev('unassignedScenes().map(s => s.name)').includes('Harbor'));
  assert.ok(t.q('nav [data-id]').some(b => b.dataset.id === t.w.S1), 'listed under Unassigned');
  assert.equal(t.ev('records[S2].order'), 1, 'the chapter closes the gap');
  assert.equal(pick().value, '', 'the picker shows Unassigned');
  assert.ok(t.ev('total()') < before, 'left out of the book word count');
  assert.ok(!t.ev('scenes().some(s => s.id === S1)'), 'left out of the book (and so of export)');
  t.ev('writeAllRecords()'); await t.wait(900);
  assert.ok(Object.keys(files).some(k => /manuscript\/00 Unfiled\/01 Harbor\.md$/.test(k)), 'filed in 00 Unfiled');
  assert.ok(Object.keys(files).some(k => k.startsWith('/home/u/Book/.skaldry/versions/' + t.w.S1 + '/')), 'a version was kept first');
  assert.equal(files[Object.keys(files).find(k => /00 Unfiled\/01 Harbor\.md$/.test(k))].trim().split('\n').pop(), 'The boats came in.', 'text intact');
  // Reopening the project keeps it unassigned; 00 Unfiled never turns into a chapter.
  const t2 = boot({ files, project: '/home/u/Book' }); await t2.ready();
  assert.equal(t2.ev(`records['${t.w.S1}'].parent`), '', 'still unassigned after reload');
  assert.deepEqual(t2.ev("recordsOf('chapter').map(c => c.name)"), ['Arrival', 'Departure'], 'no Unfiled chapter');
  // Undo puts it back where it was.
  t.q('.toast button')[0].click();
  assert.equal(t.ev('records[S1].parent'), t.w.C1);
  assert.deepEqual(t.ev('chapterScenes(C1).map(s => s.name)'), ['Harbor', 'Pier']);
  // Picking a chapter puts it at that chapter's end.
  t.choose(pick(), t.w.C2);
  assert.deepEqual(t.ev('chapterScenes(C2).map(s => s.name)'), ['Road', 'Harbor']);
  // Edit > Unassign scene, and Ctrl+Shift+U on the open scene.
  t.ev('openRecord(S2)');
  const item = t.ev("menus().Edit.find(i => i[0] === 'Unassign scene')");
  assert.equal(item[1], 'Ctrl+Shift+U');
  assert.ok(!item[3], 'enabled for a scene in a chapter');
  t.key('U', { ctrlKey: true, shiftKey: true });
  assert.equal(t.ev('records[S2].parent'), '');
  assert.ok(t.ev("menus().Edit.find(i => i[0] === 'Unassign scene')[3]"), 'disabled once it is out');
  // Right-click on a scene in the list.
  t.ev('openRecord(S3)');
  t.q('nav [data-id="' + t.w.S3 + '"]')[0].dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
  const rm = t.q('.ctx button').find(b => b.textContent.startsWith('Unassign scene'));
  assert.ok(rm, 'offered in the right-click menu');
  rm.click();
  assert.equal(t.ev('records[S3].parent'), '');
  // Dragging a scene onto the Unassigned heading, and a Unassigned scene onto a chapter.
  t.ev('placeScene(S3, C2);render()');
  const dt = { data: {}, setData(k, v) { this.data[k] = v; }, getData(k) { return this.data[k]; } };
  const drag = (src, dst) => {
    dst.getBoundingClientRect = () => ({ top: 0, height: 100 });
    const ev = type => { const e = new t.w.Event(type, { bubbles: true, cancelable: true }); e.dataTransfer = dt; e.clientY = 50; return e; };
    src.dispatchEvent(ev('dragstart')); dst.dispatchEvent(ev('dragover')); dst.dispatchEvent(ev('drop'));
  };
  const el = id => t.q('nav [data-id="' + id + '"]')[0];
  drag(el(t.w.S3), el('__unassigned'));
  assert.equal(t.ev('records[S3].parent'), '', 'dropped on Unassigned');
  drag(el(t.w.S3), el(t.w.C1));
  assert.equal(t.ev('records[S3].parent'), t.w.C1, 'dragged back into a chapter');
  // Add to chapter: filter by point of view and plot, then pick with the keyboard.
  t.ev(`window.N=createRecord('char',{name:'Nora'});window.T=createRecord('char',{name:'Tomas'});window.P=createRecord('plot',{name:'Storm'});
    window.C3=createRecord('chapter',{name:'Crossing',order:3,pov:N});
    createRecord('scene',{name:'Deck',parent:C2,order:2,cast:[],pov:T,plots:[P]});render()`);
  t.ev('openAddToChapter(S3)');
  const items = () => t.q('.add-chapter-item').map(b => b.querySelector('.add-chapter-name').childNodes[1].textContent);
  assert.deepEqual(items(), ['Arrival', 'Departure', 'Crossing']);
  assert.ok(t.q('.add-chapter-item')[0].disabled, 'its own chapter cannot be picked');
  const sel = label => t.q('.add-chapter-filters select').find(x => x.getAttribute('aria-label') === label);
  assert.deepEqual([...sel('Point of view').options].map(o => o.textContent), ['Any point of view', 'Nora', 'Tomas'], 'only points of view some chapter has');
  t.choose(sel('Point of view'), t.w.N);
  assert.deepEqual(items(), ['Crossing'], 'chapter point of view');
  t.choose(sel('Point of view'), t.w.T);
  assert.deepEqual(items(), ['Departure'], 'a scene’s point of view counts for its chapter');
  t.choose(sel('Point of view'), '');
  t.choose(sel('Plot'), t.w.P);
  assert.deepEqual(items(), ['Departure'], 'plots come from the chapter’s scenes');
  t.choose(sel('Plot'), '');
  const search = t.q('.add-chapter-search')[0];
  t.type(search, 'cross');
  assert.deepEqual(items(), ['Crossing'], 'search by name');
  t.type(search, '');
  assert.ok(t.q('.add-chapter-item')[1].classList.contains('on'), 'the first chapter it can go to is marked');
  search.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  search.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.equal(t.ev('records[S3].parent'), t.w.C3, 'Enter adds it to the marked chapter');
  assert.equal(t.ev('chapterScenes(C3).at(-1).id'), t.w.S3, 'at the end');
  assert.ok(!t.q('.dialog').length, 'the window closes');
  t.ev('uiState.addCh = null');
  // Deleting a chapter can keep its scenes as Unassigned.
  t.ev('confirmChapterDelete(records[C3])');
  assert.equal(t.q('.dialog select')[0].value, '__unassigned', 'keeping them as Unassigned is the default');
  t.q('.dialog .danger-btn')[0].click();
  assert.ok(t.ev('records[C3].trashed'), 'chapter deleted');
  assert.equal(t.ev('records[S3].parent'), '', 'its scene kept, unassigned');
  assert.ok(!t.ev('records[S3].trashed'));
  // The Outline shows them in a Unassigned group, in the tree and the table.
  t.ev("view='Outline';uiState.om='tree';render()");
  assert.ok(t.q('.outline-row.no-chapter').length, 'tree group');
  t.ev("uiState.om='table';uiState.og='chapter';render()");
  assert.ok(t.q('tr.outline-group th').some(th => th.textContent === 'Unassigned'), 'table group');
  assert.ok(!t.errors.length, t.errors.join('\n'));
});
test('revisit: flag selected text, add a note, resolve it; the scene text never changes', async () => {
  const files = project();
  const t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});
    window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:'Nora walked to the end of the pier.\\nThe light at Gull Point was out again.\\nTomas waited by the boats.'});
    openRecord(S)`);
  t.ev('writeAllRecords()'); await t.wait(900);
  const file = () => files[Object.keys(files).find(k => /Harbor\.md$/.test(k))];
  const body = file().split('\n').filter(l => !/^[a-z0-9]+: /i.test(l)).join('\n');
  const select = (from, to) => t.ev(`(() => { const ed = document.querySelector('.prose[data-sid]'), w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let n, a, b;
    while ((n = w.nextNode())) { if (!a && n.data.includes(${JSON.stringify(from)})) a = [n, n.data.indexOf(${JSON.stringify(from)})]; if (n.data.includes(${JSON.stringify(to)})) b = [n, n.data.indexOf(${JSON.stringify(to)}) + ${to.length}]; }
    const r = document.createRange(); r.setStart(...a); r.setEnd(...b); const s = getSelection(); s.removeAllRanges(); s.addRange(r); })()`);
  // Right-clicking selected text offers the flag next to Add comment.
  select('The light', 'out again.');
  t.q('.prose[data-sid] div, .prose[data-sid] p')[1].dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }));
  assert.ok(t.q('.menu-list.ctx button span').map(x => x.textContent).includes('Flag for revisit'));
  t.ev('closeContextMenu()');
  t.key('R', { ctrlKey: true, shiftKey: true });
  const flags = t.ev('records[S].revisit');
  assert.equal(flags.length, 1, 'Ctrl+Shift+R flags the selection');
  assert.equal(flags[0].q, 'The light at Gull Point was out again.');
  assert.equal(flags[0].done, false);
  assert.equal(t.ev('revisitPassages.length'), 1, 'the passage is found in the scene');
  assert.equal(t.ev('revisitPassages[0].range.toString()'), 'The light at Gull Point was out again.');
  // The card holds only a note box, Cancel and Done (#43).
  const card = t.q('.revisit-card')[0];
  assert.ok(card, 'the card opens');
  assert.deepEqual([...card.querySelectorAll('button')].map(b => b.textContent), ['Cancel', 'Done']);
  assert.equal(card.querySelectorAll('textarea').length, 1);
  assert.ok(!/Revisit|Flagged/.test(card.textContent), 'no title or date on the card');
  t.type(card.querySelector('textarea'), 'Check the lamp schedule');
  assert.equal(t.ev('records[S].revisit[0].note'), 'Check the lamp schedule');
  // The Write list shows a flag on the scene.
  assert.ok(t.q(`nav [data-id="${t.w.S}"] .revisit-mark`).length, 'flag marker in the Write list');
  t.ev('writeAllRecords()'); await t.wait(900);
  assert.match(file(), /revisit: /, 'saved beside the scene');
  assert.equal(file().split('\n').filter(l => !/^[a-z0-9]+: /i.test(l)).join('\n'), body, 'scene text untouched');
  card.querySelector('textarea').dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true, cancelable: true }));
  assert.ok(!t.q('.revisit-card').length, 'Ctrl+Enter closes the card');
  assert.equal(t.ev('records[S].revisit[0].note'), 'Check the lamp schedule', 'and keeps the note');
  t.ev('updRevisit(S, records[S].revisit[0].id, { done: true }); paintRevisitHL(); markRevisitNav()');
  assert.equal(t.ev('records[S].revisit[0].done'), true, 'resolved flags are kept');
  assert.equal(t.ev('revisitPassages.length'), 0, 'and no longer shaded');
  assert.ok(!t.q(`nav [data-id="${t.w.S}"] .revisit-mark`).length, 'marker gone');
  // Ctrl+Shift+R with nothing selected flags nothing.
  t.ev("getSelection().collapseToStart()");
  t.key('R', { ctrlKey: true, shiftKey: true });
  assert.equal(t.ev('records[S].revisit.length'), 1);
});
test('revisit: whole scene and chapter flags, and the Revisit view with Show resolved', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});window.C2=createRecord('chapter',{name:'Storm',order:2});
    window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:'Nora looked out.'});
    window.S2=createRecord('scene',{name:'Cliff',parent:C2,order:1,cast:[],text:'Wind.'});openRecord(S)`);
  assert.equal(t.ev('revisitMenuItem(records[S])[0]'), 'Flag scene to revisit\u2026');
  t.ev('revisitMenuItem(records[S])[1]()');
  t.type(t.q('.dialog textarea')[0], 'Too slow');
  [...t.q('.dialog button')].find(b => b.textContent === 'Flag').click();
  assert.deepEqual(t.ev('records[S].revisit.map(f => [f.a, f.note])'), [['', 'Too slow']]);
  assert.equal(t.ev('revisitMenuItem(records[S])[0]'), 'Resolve scene flag', 'the menu offers to resolve it');
  t.ev(`addRevisit(C2, { a: '', z: '', q: '' })`);
  // Revisit lists both in book order; the tab strip opens it and Ctrl+number keeps its views.
  t.ev("view='Write';render()");
  t.q('.tabstrip .strip-button').find(b => /^Revisit/.test(b.textContent)).click();
  assert.equal(t.ev('view'), 'Revisit');
  t.q('.go-back')[0].click();
  assert.equal(t.ev('view'), 'Write', 'Back returns to the page Revisit was opened from');
  t.q('.tabstrip .strip-button').find(b => /^Revisit/.test(b.textContent)).click();
  const groups = () => t.q('.revisit-group').map(x => t.ev(`records['${x.dataset.chapter}'].name`));
  assert.deepEqual(groups(), ['Arrival', 'Storm']);
  assert.deepEqual(t.q('.revisit-scene-name').map(x => x.textContent), ['Harbor', 'Storm'], 'flags fold under their scene or chapter');
  assert.deepEqual(t.q('.revisit-where').map(x => x.textContent), ['Chapter I \u00b7 Arrival', 'Chapter II \u00b7 Whole chapter'], 'each scene names its chapter');
  assert.deepEqual(t.q('.revisit-quote').map(x => x.textContent), ['Whole scene', 'Whole chapter']);
  assert.equal(t.q('.revisit-note-line')[0].textContent, 'Too slow', 'the second line is the note');
  assert.ok(!t.q('.revisit-row textarea').length, 'no note boxes until a flag is opened');
  t.key('5', { ctrlKey: true });
  assert.equal(t.ev('view'), 'Characters', 'Ctrl+5 still opens Characters');
  t.ev("view='Revisit';render()");
  t.q('.revisit-row')[1].querySelector('button[aria-label="Resolve"]').click();
  assert.deepEqual(groups(), ['Arrival'], 'resolved flags hide');
  assert.match(t.q('.page-strip .strip-end')[0].textContent, /1 open · 1 resolved/);
  t.q('.page-strip .seg button').find(b => b.textContent === 'Resolved').click();
  assert.deepEqual(groups(), ['Storm'], 'the Resolved tab lists resolved flags');
  assert.ok(t.q('.revisit-row.done').length === 1);
  t.q('.page-strip .seg button').find(b => b.textContent === 'Open').click();
  // Clicking a flag opens it in full; Open goes to the scene.
  t.q('.revisit-line')[0].click();
  assert.equal(t.q('.revisit-row.open textarea')[0].value, 'Too slow', 'the open flag shows its note to edit');
  t.q('.revisit-row.open button').find(b => b.textContent === 'Open').click();
  assert.equal(t.ev('view'), 'Write');
  assert.equal(t.ev('uiState.Write'), t.w.S);
});
test('Help covers Revisit and Tasks, and the shortcuts list has every menu shortcut', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("view='Help';uiState.helpTab='Features';render()");
  const text = t.q('.help')[0].textContent;
  assert.ok(/Revisit, at the right of the tabs/.test(text) && /Ctrl\+Shift\+R/.test(text) && /Tasks, with the Planning views/.test(text), 'Features mention Revisit and Tasks');
  assert.ok(!/\u2014/.test(text), 'no long dashes in Help');
  t.ev("uiState.helpTab='Walkthroughs';render()");
  assert.ok(t.q('.walk summary').some(x => x.textContent === 'Keep research notes with your book'), 'Research documents have a walkthrough');
  const walks = t.q('.walk summary').map(x => x.textContent);
  assert.ok(walks.includes('Flag things to revisit') && walks.includes('Keep a task list') && walks.includes('Get back an earlier version'));
  t.ev('showKeys()');
  const keys = t.q('.dialog kbd').map(x => x.textContent).join(' | ');
  assert.ok(t.q('.dialog h3.keys-group').length >= 5, 'shortcuts are grouped');
  const menuKeys = t.ev("Object.values(menus()).flat().filter(m => Array.isArray(m) && /^Ctrl/.test(m[1])).map(m => m[1])");
  for (const k of menuKeys) assert.ok(keys.includes(k), k + ' is in the shortcuts list');
});
test('tasks: board with default columns, new task window, fields saved, drag between columns', async () => {
  const files = project();
  const t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev(`window.N=createRecord('char',{name:'Nora Bell'})`);
  t.q('.rail .rail-button[aria-label="Tasks"]')[0].click();
  assert.equal(t.ev('view'), 'Tasks');
  const heads = () => t.q('.task-col .task-col-head h3').map(x => x.firstChild.textContent);
  assert.deepEqual(heads(), ['To do', 'In progress', 'Done']);
  t.ev('writeAllRecords()'); await t.wait(900);
  assert.ok(!Object.keys(files).some(f => f.includes('/tasks/')), 'opening Tasks writes nothing');
  // New task opens the window with the title ready to type.
  t.q('.task-col .task-new')[0].click();
  assert.ok(t.q('.task-sheet').length, 'the task window opens');
  const id = t.ev("recordsOf('task')[0].id");
  t.type(t.q('.task-sheet textarea.task-name')[0], 'Research tide tables');
  t.choose(t.q('.task-sheet select')[1], 'high');
  const due = t.q('.task-sheet input[type=date]')[0]; due.value = '2027-01-15'; due.dispatchEvent(new t.w.Event('change', { bubbles: true }));
  const notes = t.q('.task-sheet .prose')[0];
  notes.innerHTML = '<p>Check with [[Nora Bell]] first.</p>';
  t.ev(`(() => { const ed = document.querySelector('.task-sheet .prose'); ed.innerHTML = ''; const p = document.createElement('p'); p.innerHTML = 'Check with ' + chips('[[Nora Bell]]') + ' first.'; ed.append(p); ed.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  const rec = t.ev(`records['${id}']`);
  assert.equal(rec.name, 'Research tide tables');
  assert.equal(rec.pri, 'high');
  assert.equal(rec.due, '2027-01-15');
  assert.equal(rec.col, 'todo');
  assert.match(rec.text, /\[\[Nora Bell\]\]/, '@ link kept in the notes');
  // Esc closes the window.
  t.key('Escape');
  assert.ok(!t.q('.task-sheet').length, 'Esc closes it');
  assert.equal(t.q('.task-card .task-title')[0].textContent, 'Research tide tables');
  assert.ok(/High/.test(t.q('.task-card .task-meta')[0].textContent) && /1 link/.test(t.q('.task-card .task-meta')[0].textContent));
  t.ev('writeAllRecords()'); await t.wait(900);
  const f = Object.keys(files).find(k => k.includes('/tasks/'));
  assert.ok(f && /Research tide tables\.md$/.test(f), 'saved under tasks/');
  assert.match(files[f], /type: "task"/);
  // Moving to another column (as a drop does) changes only col and order.
  t.ev(`moveTask('${id}', 'doing', null); render()`);
  assert.deepEqual(t.q('.task-col[data-col="doing"] .task-title').map(x => x.textContent), ['Research tide tables']);
  assert.equal(t.q('.task-card .task-scene')[0].textContent, 'Whole book', 'a task that links no scene is for the whole book');
  const box = t.q('.task-card .task-done')[0]; box.checked = true; box.dispatchEvent(new t.w.Event('change', { bubbles: true }));
  assert.equal(t.ev(`taskColOf(records['${id}'])`), 'done', 'ticking the box moves the task to Done');
  t.ev(`moveTask('${id}', 'doing', null); render()`);
  // The entry page lists the task.
  t.ev("goToRecord(records[N])");
  assert.ok(t.q('.task-mentions button').some(b => /Research tide tables/.test(b.textContent) && /In progress/.test(b.textContent)), 'entry lists the task');
  t.q('.task-mentions button')[0].click();
  assert.equal(t.ev('view'), 'Tasks');
  assert.ok(t.q('.task-sheet').length, 'opens the task');
  // A reload finds it again.
  const t2 = boot({ files, project: '/home/u/Book' }); await t2.ready();
  assert.equal(t2.ev("recordsOf('task')[0].name"), 'Research tide tables');
});
test('tasks: drag anywhere in a column, drop line, right-click Move to, Ctrl+arrow moves', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.A=createRecord('task',{name:'Map Gull Point',col:'todo',order:1});window.B=createRecord('task',{name:'Check tide tables',col:'todo',order:2});window.C=createRecord('task',{name:'Redraft scene 1',col:'todo',order:3});window.D=createRecord('task',{name:'Name the ferry',col:'doing',order:1});view='Tasks';render()`);
  const names = col => t.q('.task-col[data-col="' + col + '"] .task-title').map(x => x.textContent);
  const card = id => t.q('.task-card[data-task="' + id + '"]')[0];
  const col = id => t.q('.task-col[data-col="' + id + '"]')[0];
  // Cards stacked 60px apart, so the drop spot can be worked out from the pointer.
  const place = () => t.q('.task-card').forEach(c => {
    const i = [...c.parentNode.querySelectorAll('.task-card')].indexOf(c);
    c.getBoundingClientRect = () => ({ top: 40 + i * 60, height: 50, left: 0, width: 250, bottom: 90 + i * 60, right: 250 });
  });
  const drag = (id, target, y, drop = true) => {
    place();
    const ev = type => { const e = new t.w.Event(type, { bubbles: true, cancelable: true }); e.dataTransfer = { setData() {}, effectAllowed: '', dropEffect: '' }; e.clientY = y; return e; };
    card(id).dispatchEvent(ev('dragstart'));
    target.dispatchEvent(ev('dragover'));
    if (drop) target.dispatchEvent(ev('drop'));
  };
  // The empty space at the foot of a column takes a drop, with a line at the end first.
  drag(t.w.A, col('doing'), 900, false);
  assert.ok(col('doing').classList.contains('drop-target'), 'the column lights up');
  const line = col('doing').querySelector('.task-drop-line');
  assert.ok(line && line.nextElementSibling.classList.contains('task-new'), 'the line sits after the last card');
  col('doing').dispatchEvent(Object.assign(new t.w.Event('drop', { bubbles: true, cancelable: true }), { clientY: 900 }));
  assert.deepEqual(names('doing'), ['Name the ferry', 'Map Gull Point'], 'dropped in empty space goes to the end');
  assert.ok(!t.q('.task-drop-line').length && !t.q('.task-col.drop-target').length, 'marks cleared after the drop');
  // Over the top half of a card, it lands before that card, even dropped on the card itself.
  drag(t.w.C, card(t.w.D), 50, false);
  assert.equal(col('doing').querySelector('.task-drop-line').nextElementSibling.dataset.task, t.w.D, 'the line is above the card');
  card(t.w.D).dispatchEvent(Object.assign(new t.w.Event('drop', { bubbles: true, cancelable: true }), { clientY: 50 }));
  assert.deepEqual(names('doing'), ['Redraft scene 1', 'Name the ferry', 'Map Gull Point']);
  assert.deepEqual(names('todo'), ['Check tide tables']);
  // Dropping a card where it already is writes nothing.
  const edited = t.ev('records[D].rev');
  drag(t.w.D, col('doing'), 100);
  assert.deepEqual(names('doing'), ['Redraft scene 1', 'Name the ferry', 'Map Gull Point']);
  assert.equal(t.ev('records[D].rev'), edited, 'no change saved');
  // Ctrl+arrows move the focused card and keep focus on it.
  const press = (id, key) => t.q('.task-card[data-task="' + id + '"] .task-title')[0].dispatchEvent(new t.w.KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true, cancelable: true }));
  press(t.w.A, 'ArrowUp');
  assert.deepEqual(names('doing'), ['Redraft scene 1', 'Map Gull Point', 'Name the ferry'], 'Ctrl+Up moves it up');
  assert.equal(t.w.document.activeElement.closest('.task-card').dataset.task, t.w.A, 'focus follows the card');
  press(t.w.A, 'ArrowLeft');
  assert.deepEqual(names('todo'), ['Check tide tables', 'Map Gull Point'], 'Ctrl+Left moves it to the end of the column before');
  press(t.w.A, 'ArrowLeft');
  assert.deepEqual(names('todo'), ['Check tide tables', 'Map Gull Point'], 'nothing happens at the first column');
  press(t.w.B, 'ArrowDown');
  assert.deepEqual(names('todo'), ['Map Gull Point', 'Check tide tables'], 'Ctrl+Down moves it down');
  press(t.w.B, 'ArrowRight');
  assert.deepEqual(names('doing'), ['Redraft scene 1', 'Name the ferry', 'Check tide tables']);
  // Right-click offers Open, Move up/down and Move to each other column.
  card(t.w.D).dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }));
  const items = () => t.q('.menu-list.ctx button').map(b => [b.querySelector('span').textContent, b.disabled]);
  assert.deepEqual(items(), [['Open', false], ['Open in new window', false], ['Add to idea board', false], ['Move up', false], ['Move down', false], ['Move to To do', false], ['Move to In progress', true], ['Move to Done', false]]);
  t.q('.menu-list.ctx button').find(b => /Move to Done/.test(b.textContent)).click();
  assert.deepEqual(names('done'), ['Name the ferry'], 'Move to puts it in that column');
  assert.ok(!t.q('.menu-list.ctx').length, 'the menu closes');
  card(t.w.D).dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }));
  assert.deepEqual(items().slice(3, 5), [['Move up', true], ['Move down', true]], 'a lone card cannot move up or down');
  t.ev('closeContextMenu()');
  // Order is saved: a reload shows the same columns.
  t.ev('writeAllRecords()'); await t.wait(900);
  const t2 = boot({ files: t.files, project: '/home/u/Book' }); await t2.ready();
  t2.ev("view='Tasks';render()");
  assert.deepEqual(t2.q('.task-col[data-col="doing"] .task-title').map(x => x.textContent), ['Redraft scene 1', 'Check tide tables']);
  assert.deepEqual(t2.q('.task-col[data-col="todo"] .task-title').map(x => x.textContent), ['Map Gull Point']);
});
test('tasks: columns can be added, renamed, reordered, and deleted without losing tasks; table view', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.A=createRecord('task',{name:'Redraft scene 1',col:'todo',order:1});window.B=createRecord('task',{name:'Map Gull Point',col:'doing',order:1});view='Tasks';render()`);
  const heads = () => t.q('.task-col .task-col-head h3').map(x => x.firstChild.textContent);
  t.q('.task-add-col')[0].click();
  t.type(t.q('.dialog input')[0], 'Waiting');
  [...t.q('.dialog button')].find(b => b.textContent === 'Save').click();
  assert.deepEqual(heads(), ['To do', 'In progress', 'Done', 'Waiting']);
  t.ev("moveTaskColumn(taskCols()[3].id, -1)");
  assert.deepEqual(heads(), ['To do', 'In progress', 'Waiting', 'Done']);
  t.ev("renameTaskColumn('todo')");
  t.type(t.q('.dialog input')[0], 'Backlog');
  [...t.q('.dialog button')].find(b => b.textContent === 'Save').click();
  assert.deepEqual(heads(), ['Backlog', 'In progress', 'Waiting', 'Done']);
  // Deleting a column with a task asks where it goes, and keeps it.
  t.ev("deleteTaskColumn('doing')");
  assert.match(t.q('.dialog')[0].textContent, /1 task is in this column/);
  t.choose(t.q('.dialog select')[0], 'done');
  [...t.q('.dialog button')].find(b => /Move tasks and delete column/.test(b.textContent)).click();
  assert.deepEqual(heads(), ['Backlog', 'Waiting', 'Done']);
  assert.equal(t.ev("records[B].col"), 'done');
  assert.ok(t.ev("!records[B].trashed"), 'the task is still there');
  assert.equal(t.ev("recordsOf('task').length"), 2);
  // A task whose column is missing shows in the first column.
  t.ev("setField(A,'col','gone');render()");
  assert.ok(t.q('.task-col')[0].textContent.includes('Redraft scene 1'));
  // Table view lists every task, and its Status select moves it.
  [...t.q('.page-strip .seg button')].find(b => b.textContent === 'Table').click();
  assert.deepEqual(t.q('.task-table tbody .task-title').map(x => x.textContent), ['Redraft scene 1', 'Map Gull Point']);
  t.choose(t.q('.task-table tbody tr')[0].querySelector('select'), 'done');
  assert.equal(t.ev("records[A].col"), 'done');
  t.ev("setPref('taskView','board')");
});
test('tasks: a revisit flag becomes a task that leads back to the passage', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});
    window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:'The light at Gull Point was out again.'});
    window.F=addRevisit(S,{a:'ThelightatGullPoint',z:'wasoutagain.',n:31,q:'The light at Gull Point was out again.',note:'Check the date'});
    view='Revisit';render()`);
  t.q('.revisit-row button[aria-label="Make task"]')[0].click();
  assert.equal(t.ev('view'), 'Tasks');
  const task = t.ev("recordsOf('task')[0]");
  assert.equal(task.name, 'Revisit Harbor');
  assert.equal(task.src, t.w.S);
  assert.equal(task.flag, t.ev('F.id'));
  assert.match(task.text, /Check the date/);
  assert.match(task.text, /The light at Gull Point was out again\./);
  assert.ok(t.ev("!records[S].revisit[0].done"), 'the flag stays open');
  [...t.q('.task-sheet button')].find(b => /Go to/.test(b.textContent)).click();
  assert.equal(t.ev('view'), 'Write');
  assert.equal(t.ev('uiState.Write'), t.w.S);
});
test('event notes take @ links; older plain notes are shown as typed and left alone until edited (#45)', async () => {
  const files = project();
  files['/home/u/Book/timeline'] = { dir: 1 };
  const old = '---\nid: "e0ld000000002"\ntype: "event"\ncast: []\nend: 3\nname: "Arrival"\norder: 1\nplots: []\nscenes: []\nstart: 1\n---\n\n*not bold* and 2 + 2\n# not a heading';
  files['/home/u/Book/timeline/Arrival.md'] = old;
  const t = boot({ files, project: '/home/u/Book' });
  await t.ready();
  t.ev("window.N=createRecord('char',{name:'Nora Bell'});writeAllRecords();view='Timeline';uiState.ev='e0ld000000002';render()");
  await t.wait(1200);
  const box = () => t.q('.event-notes')[0];
  assert.ok(box() && box().getAttribute('contenteditable') === 'true', 'event notes are a rich text box');
  assert.equal(box().textContent.includes('*not bold*'), true, 'stars in older notes stay as typed');
  assert.ok(!box().querySelector('em,strong,h2,h3'), 'older notes gain no formatting');
  assert.equal(files['/home/u/Book/timeline/Arrival.md'], old, 'opening the event leaves its file untouched');
  // Type @ and pick a character: the note gets a real link.
  const last = box().lastChild;
  const tn = t.w.document.createTextNode(' see @No');
  (last.nodeType === 1 ? last : box()).append(tn);
  const r = t.w.document.createRange();
  r.setStart(tn, tn.data.length);
  r.collapse(true);
  t.w.getSelection().removeAllRanges();
  t.w.getSelection().addRange(r);
  t.w.__tn = tn;
  t.ev('mentionPicker={node:__tn,at:5,sel:0};paintMentionPicker()');
  assert.ok(t.q('.mp button').some(b => /Nora Bell/.test(b.textContent)), 'picker lists the character');
  t.ev('chooseMention(0)');
  await t.wait(1200);
  const saved = files['/home/u/Book/timeline/Arrival.md'];
  assert.match(saved, /\[\[Nora Bell\]\]/, 'the link is saved in the notes');
  assert.match(saved, /^rich: 1$/m, 'the event is marked as saved in the new form');
  assert.match(saved, /\\\*not bold\\\*/, 'the stars are kept as plain characters');
  assert.match(saved, /^\\# not a heading/m, 'a line that looked like a heading stays plain text');
  t.ev('render()');
  assert.ok(box().querySelector('.wl') && !box().querySelector('em'), 'after a redraw the link is a chip and nothing turned italic');
  assert.ok(t.ev("recordsOf('event').find(e=>e.id==='e0ld000000002').text").includes('[[Nora Bell]]'));
  t.ev("newEvent()");
  assert.equal(t.ev('records[uiState.ev].rich'), 1, 'new events start in the new form');
});
test('@ in a title suggests names and types the one picked as plain text (#45)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("createRecord('place',{name:'Gull Point'});view='Timeline';newEvent()");
  const title = t.q('.timeline-event textarea.title')[0];
  title.focus();
  title.value = 'Storm at @Gu';
  title.setSelectionRange(title.value.length, title.value.length);
  title.dispatchEvent(new t.w.InputEvent('input', { bubbles: true, data: 'u' }));
  t.ev("mentionPicker={field:document.activeElement,at:9,sel:0};paintMentionPicker()");
  const opts = t.q('.mp button').map(b => b.textContent);
  assert.ok(opts.some(x => /Gull Point/.test(x)), 'the picker offers the location');
  assert.ok(!opts.some(x => /Create/.test(x)), 'a title only offers names that already exist');
  t.ev('chooseMention(0)');
  assert.equal(title.value, 'Storm at Gull Point', 'the name goes in as plain text with no trailing space');
  assert.equal(t.ev('records[uiState.ev].name'), 'Storm at Gull Point', 'and is saved as the event name');
  assert.ok(!t.q('.mp').length || !t.q('.mp')[0].isConnected, 'the picker closes');
  // Typing @ itself opens it too, and only at the start of a word.
  title.value = 'mail@x';
  title.setSelectionRange(5, 5);
  title.dispatchEvent(new t.w.InputEvent('input', { bubbles: true, data: '@' }));
  assert.equal(t.ev('mentionPicker'), null, 'an @ inside a word is left alone');
  title.value = 'Meet @';
  title.setSelectionRange(6, 6);
  title.dispatchEvent(new t.w.InputEvent('input', { bubbles: true, data: '@' }));
  assert.ok(t.ev('!!(mentionPicker && mentionPicker.field)'), 'an @ at the start of a word opens the picker');
  // Search boxes never open it.
  assert.equal(t.ev("mentionField(Object.assign(document.createElement('input'),{type:'search'}))"), false);
});
test('the highlighted name in the @ list can be read and stays in view (#78)', async () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'app.css'), 'utf8').replace(/\r/g, '');
  const color = sel => css.split('}').some(r => {
    const [names, body] = r.split('{');
    return body && names.replace(/\/\*[\s\S]*?\*\//g, '').split(',').some(n => n.trim() === sel) && /(^|[\s;])color: var\(--ink\)/.test(body);
  });
  for (const sel of ['.mp button.on', '.mp button.on small', '.add-chapter-list .add-chapter-item.on']) assert.ok(color(sel), sel + ' sets its own text color');
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("for(const n of ['Gull Point','Gull Rock','Gull Cove'])createRecord('place',{name:n});view='Timeline';newEvent()");
  t.ev("window.seen=[];Element.prototype.scrollIntoView=function(){seen.push(this.textContent)}");
  Object.defineProperty(t.ev('mentionPopup'), 'offsetHeight', { value: 200 });
  const title = t.q('.timeline-event textarea.title')[0];
  const place = top => (title.getBoundingClientRect = () => ({ left: 20, top, bottom: top + 30 }));
  const type = () => {
    title.focus();
    title.value = '@Gull';
    title.setSelectionRange(5, 5);
    t.ev('mentionPicker={field:document.activeElement,at:0,sel:0};paintMentionPicker()');
  };
  place(100);
  type();
  const list = t.q('.mp')[0];
  assert.equal(list.style.top, '136px', 'the list opens under the line');
  t.key('ArrowUp');
  assert.match(list.querySelector('.on').textContent, /Gull Rock/, 'the arrow keys move the highlight');
  assert.match(t.ev('seen[seen.length-1]'), /Gull Rock/, 'and the list scrolls to it');
  place(t.w.innerHeight - 60);
  type();
  assert.equal(list.style.top, t.w.innerHeight - 60 - 206 + 'px', 'at the foot of the window it opens above the line');
});
test('typing @ in front of a name already in the text links it as written (#83)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("for(const n of ['Nora Bell','Nora','Tomas Reed'])createRecord('char',{name:n});setField(recordsOf('char').find(c=>c.name==='Tomas Reed').id,'aliases',['The ferryman']);createRecord('place',{name:'The lighthouse'});window.C=createRecord('chapter',{name:'One'});window.S=createRecord('scene',{parent:C,name:'A',cast:[]})");
  // jsdom has no isContentEditable.
  Object.defineProperty(t.w.HTMLElement.prototype, 'isContentEditable', { get() { return !!this.closest('[contenteditable="true"]'); } });
  // Opens the scene with this text and types @ right before the given words, as a keystroke would.
  const at = (text, words) => {
    t.w.__text = text;
    t.ev("closeMentionPicker();setField(S,'text',__text);view='Write';render();openRecord(S)");
    const ed = t.q('.prose')[0], walk = t.w.document.createTreeWalker(ed, 4);
    let n;
    while ((n = walk.nextNode()) && !n.data.includes(words));
    const k = n.data.indexOf(words);
    n.insertData(k, '@');
    t.w.getSelection().collapse(n, k + 1);
    ed.dispatchEvent(new t.w.InputEvent('input', { bubbles: true, data: '@' }));
    return t.ev('records[S].text');
  };
  const list = () => (t.ev('!!mentionPicker') ? t.q('.mp button').map(b => b.textContent) : null);
  assert.equal(at('He met Nora Bell at dusk.', 'Nora'), 'He met [[Nora Bell]] at dusk.', 'the longest matching name is linked');
  assert.equal(list(), null, 'and no list opens');
  assert.equal(at('She saw the lighthouse again.', 'the l'), 'She saw [[the lighthouse]] again.', 'capitals stay as they were typed');
  assert.equal(at('Nora Bell\u2019s boat.', 'Nora'), '[[Nora Bell]]\u2019s boat.');
  assert.equal(at('\u201cNora Bell,\u201d he said.', 'Nora'), '\u201c[[Nora Bell]],\u201d he said.', 'a name after an opening quote');
  assert.equal(at('Then *Nora Bell* spoke.', 'Nora'), 'Then *[[Nora Bell]]* spoke.', 'italics are kept');
  assert.equal(at('- Nora Bell\n- Rope', 'Nora'), '- [[Nora Bell]]\n- Rope', 'lists are kept');
  assert.equal(at('One.\n\nNora Bell\n\nTwo.', 'Nora'), 'One.\n\n[[Nora Bell]]\n\nTwo.', 'paragraphs are kept');
  // Part of a name, or another name for someone, offers the entry and changes nothing until it is picked.
  assert.equal(at('Then Tomas spoke.', 'Tomas'), 'Then @Tomas spoke.');
  assert.match(list()[0], /Tomas Reed.*replaces \u201cTomas\u201d/);
  t.key('Enter');
  assert.equal(t.ev('records[S].text'), 'Then [[Tomas Reed]] spoke.', 'the name goes in once, with one space after it');
  at('Then the ferryman spoke.', 'the f');
  assert.match(list()[0], /Tomas Reed.*alias The ferryman/);
  t.key('Escape');
  assert.equal(t.ev('records[S].text'), 'Then @the ferryman spoke.', 'Escape leaves the words alone');
  // Other words get the usual list, and a longer word is not taken for a name.
  at('Then the dog barked.', 'the');
  assert.ok(list().length > 1 && !list().some(x => /replaces/.test(x)));
  assert.equal(at('Then Norabel spoke.', 'Nora'), 'Then @Norabel spoke.');
  assert.equal(at('He wrote to me.', 'rote'), 'He w@rote to me.', 'an @ inside a word is left alone');
  assert.equal(list(), null);
  // Titles hold plain text: the name is not typed a second time.
  t.ev("view='Timeline';newEvent()");
  const title = t.q('.timeline-event textarea.title')[0];
  title.focus();
  title.value = 'Meet @Tomas Reed at sea';
  title.setSelectionRange(6, 6);
  title.dispatchEvent(new t.w.InputEvent('input', { bubbles: true, data: '@' }));
  t.key('Enter');
  assert.equal(title.value, 'Meet Tomas Reed at sea');
});
test('Ctrl+Z takes an @ link back to what was typed, and Ctrl+Y puts it back (#79)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("createRecord('char',{name:'Nora Bell'});window.C=createRecord('chapter',{name:'One'});window.S=createRecord('scene',{parent:C,name:'A',cast:[]})");
  const text = () => t.ev('records[S].text').replace(/ +/g, ' ');
  // Opens the scene with this text and the caret where the ^ is.
  const open = md => {
    t.w.__text = md;
    t.ev("closeMentionPicker();setField(S,'text',__text);view='Write';render();openRecord(S)");
    const walk = t.w.document.createTreeWalker(t.q('.prose')[0], 4);
    let n;
    while ((n = walk.nextNode()) && !n.data.includes('^'));
    const k = n.data.indexOf('^');
    n.deleteData(k, 1);
    t.w.getSelection().collapse(n, k);
    t.q('.prose')[0].dispatchEvent(new t.w.InputEvent('input', { bubbles: true }));
    return [n, k];
  };
  // The keys, as the browser announces them before it undoes anything itself.
  const press = inputType => {
    const e = new t.w.InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType });
    t.q('.prose')[0].dispatchEvent(e);
    return e.defaultPrevented;
  };
  const chip = () => t.q('.prose .wl').map(c => c.textContent + ' ' + c.getAttribute('contenteditable')).join();
  const [n, k] = open('Dawn.\n@Nora B^ went home.\nDusk.');
  t.w.__n = n;
  t.ev("mentionPicker={node:__n,at:0,sel:0};paintMentionPicker()");
  let heard = 0;
  t.q('.prose')[0].addEventListener('input', () => heard++);
  t.key('Enter');
  assert.equal(text(), 'Dawn.\n[[Nora Bell]] went home.\nDusk.', 'the link goes in and the line stays whole');
  assert.equal(chip(), 'Nora Bell false');
  assert.equal(t.q('.prose a[href]').length, 0);
  assert.equal(heard, 1, 'the page hears about one edit');
  for (let i = 0; i < 2; i++) {
    assert.ok(press('historyUndo'));
    assert.equal(text(), 'Dawn.\n@Nora B went home.\nDusk.', 'one undo gives back what was typed');
    assert.ok(t.w.getSelection().isCollapsed && t.w.getSelection().anchorOffset === k, 'with the caret after it');
    assert.ok(press('historyRedo'));
    assert.equal(text(), 'Dawn.\n[[Nora Bell]] went home.\nDusk.', 'and one redo links it again');
    assert.equal(chip(), 'Nora Bell false', 'with its name showing');
  }
  // The Edit menu does the same, and a link redone after a rename shows the new name.
  t.ev("menus().Edit[0][2]()");
  assert.equal(text(), 'Dawn.\n@Nora B went home.\nDusk.');
  t.ev("menus().Edit[1][2]()");
  t.ev("setField(recordsOf('char')[0].id,'name','Nora Vane');relink('Nora Bell','Nora Vane')");
  press('historyUndo');
  press('historyRedo');
  assert.equal(chip(), 'Nora Vane false');

  // @ in front of a full name (#83): undo leaves the @ and the words.
  Object.defineProperty(t.w.HTMLElement.prototype, 'isContentEditable', { configurable: true, get() { return !!this.closest('[contenteditable="true"]'); } });
  const [m, at] = open('He met ^Nora Vane at dusk.');
  m.insertData(at, '@');
  t.w.getSelection().collapse(m, at + 1);
  t.q('.prose')[0].dispatchEvent(new t.w.InputEvent('input', { bubbles: true, data: '@' }));
  assert.equal(text(), 'He met [[Nora Vane]] at dusk.');
  press('historyUndo');
  assert.equal(text(), 'He met @Nora Vane at dusk.');
  press('historyRedo');
  assert.equal(text(), 'He met [[Nora Vane]] at dusk.');
});
test('Link to entry keeps the rest of the line where it is (#79)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("createRecord('char',{name:'Nora Bell'});window.C=createRecord('chapter',{name:'One'});window.S=createRecord('scene',{parent:C,name:'A',cast:[],text:'Dawn.\\nwent home.\\nDusk.'});openRecord(S)");
  const pick = () => {
    const ed = t.q('.prose')[0], line = ed.children[1].firstChild;
    t.w.getSelection().collapse(line, 0);
    t.w.__ed = ed;
    t.ev('lastEditor=__ed;lastSelection=getSelection().getRangeAt(0).cloneRange();insertLink()');
    const enter = new t.w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    t.q('.dialog input[type=search]')[0].dispatchEvent(enter);
    assert.ok(enter.defaultPrevented, 'the Enter that picks the entry goes no further');
    return t.ev('records[S].text');
  };
  assert.equal(pick(), 'Dawn.\n[[Nora Bell]] went home.\nDusk.');
  t.ev("undoRedo('undo')");
  assert.equal(t.ev('records[S].text'), 'Dawn.\nwent home.\nDusk.');
});
// A clipboard like the browser's: copy and cut fill it, paste reads it back.
function clipboard(t) {
  const send = (el, type, data) => {
    const e = new t.w.Event(type, { bubbles: true, cancelable: true });
    e.clipboardData = { getData: k => data[k] || '', setData: (k, v) => (data[k] = v) };
    el.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const board = {
    data: {},
    take: (type, el = t.q('.prose')[0]) => {
      board.data = {};
      return send(el, type, board.data);
    },
    paste: (el = t.q('.prose')[0], data = board.data) => send(el, 'paste', data),
    // Selects from one spot in the words to another. Without a second spot it places the cursor.
    select: (from, to = from, el = t.q('.prose')[0]) => {
      const spot = k => {
        const walk = t.w.document.createTreeWalker(el, 4);
        let n, last;
        while ((n = walk.nextNode())) {
          if (n.parentElement.closest('.wl,.footnote-ref')) continue;
          if (k <= n.data.length) return [n, k];
          k -= n.data.length;
          last = n;
        }
        return last ? [last, last.data.length] : [el.firstChild || el, 0];
      };
      t.w.getSelection().setBaseAndExtent(...spot(from), ...spot(to));
    }
  };
  return board;
}
async function twoScenes(text, more = {}) {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.w.__text = text;
  t.w.__more = more;
  t.ev("createRecord('char',{name:'Nora Bell'});window.C=createRecord('chapter',{name:'One'});window.B=createRecord('scene',{parent:C,name:'B',cast:[],text:'Start end'});window.S=createRecord('scene',{parent:C,name:'A',cast:[],text:__text,...__more});openRecord(S)");
  return { t, board: clipboard(t) };
}
test('cut and paste keep formatting, links and footnotes (#84)', async () => {
  const md = '# Dawn\nShe *ran* to [[Nora Bell]] **now**[^n1].\n<p align="center">Later</p>\n- one\n- two';
  const { t, board } = await twoScenes(md, { footnotes: { n1: 'A harbor term.' } });
  board.select(0, 999);
  assert.ok(board.take('cut'));
  assert.equal(t.ev('records[S].text'), '# ', 'the passage is out of the first scene');
  assert.match(board.data['text/html'], /<em>ran<\/em> to Nora Bell/, 'other programs get formatting and plain names');
  t.ev('openRecord(B)');
  board.select(6);
  board.paste();
  assert.equal(t.ev('records[B].text'), 'Start ' + md.slice(2) + 'end');
  assert.equal(t.ev('records[B].footnotes.n1'), 'A harbor term.', 'the footnote brings its wording');
  assert.equal(t.q('.prose .wl[contenteditable=false]').length, 1);
  assert.equal(t.q('.prose')[0].innerHTML.includes('\ue010'), false, 'nothing is left behind in the text');
  // An empty scene takes the headings and lists exactly.
  t.ev("setField(B,'text','');render()");
  board.select(0);
  board.paste();
  assert.equal(t.ev('records[B].text'), md);
});
test('a passage pasted in the middle of a line stays on that line (#84)', async () => {
  const { t, board } = await twoScenes('The *old* pier.\nGulls.');
  board.select(4, 7);
  board.take('copy');
  assert.equal(t.ev('records[S].text'), 'The *old* pier.\nGulls.', 'copy changes nothing');
  t.ev('openRecord(B)');
  board.select(6);
  board.paste();
  assert.equal(t.ev('records[B].text'), 'Start *old*end');
  // A triple click selects up to the start of the next line. That must not join the two lines.
  t.ev('openRecord(S)');
  const lines = t.q('.prose')[0].children;
  t.w.getSelection().setBaseAndExtent(lines[0].firstChild, 0, lines[1].firstChild, 0);
  board.take('cut');
  assert.equal(t.ev('records[S].text'), '\nGulls.');
  board.paste();
  assert.equal(t.ev('records[S].text'), 'The *old* pier.\nGulls.');
});
test('a footnote pasted beside the original gets wording of its own (#84)', async () => {
  const { t, board } = await twoScenes('Tide[^n1] out', { footnotes: { n1: 'Low water.' } });
  board.select(0, 999);
  board.take('copy');
  board.select(999);
  board.paste();
  const ids = [...t.ev('records[S].text').matchAll(/\[\^(\w+)\]/g)].map(m => m[1]);
  assert.equal(ids.length, 2);
  assert.notEqual(ids[0], ids[1]);
  assert.deepEqual(ids.map(id => t.ev('records[S].footnotes')[id]), ['Low water.', 'Low water.']);
  assert.equal(t.q('.prose .footnote-ref').map(x => x.textContent).join(), '1,2');
  // On an empty Free write page the footnote still finds a home.
  t.ev("view='Free write';render()");
  board.select(0);
  board.paste();
  assert.equal(t.ev('freeWriteRecord().text'), 'Tide[^n1] out');
  assert.equal(t.ev('freeWriteRecord().footnotes.n1'), 'Low water.');
});
test('a new footnote stays on the line it was added to (#90)', async () => {
  const { t, board } = await twoScenes('');
  const add = (md, from, to) => {
    t.w.__md = md;
    t.ev("closeDialog();setField(S,'text',__md);setField(S,'footnotes',{});render()");
    board.select(from, to);
    t.ev("insertFootnote(document.querySelector('.prose'))");
    const id = Object.keys(t.ev('records[S].footnotes'))[0];
    return t.ev('records[S].text').replace(id, 'x');
  };
  assert.equal(add('Low tide.\nGulls.', 9), 'Low tide.[^x]\nGulls.');
  assert.equal(add('Low tide.\nGulls.', 0), '[^x]Low tide.\nGulls.');
  assert.equal(add('Low tide.\nGulls.', 3), 'Low[^x] tide.\nGulls.');
  assert.equal(add('- Low *tide*', 8), '- Low *tide*[^x]');
  assert.equal(add('Low tide out.', 4, 9), 'Low tide[^x] out.', 'selected words stay, with the number after them');
  assert.ok(t.q('.dialog textarea')[0], 'and its box opens');
});
test('text from other programs comes in plain, and pictures stay out of scenes (#84)', async () => {
  const pic = '![](asset:' + 'a'.repeat(32) + ')';
  const { t, board } = await twoScenes('Dawn.');
  const typed = [];
  t.w.document.execCommand = (c, ui, v) => typed.push([c, v]);
  board.select(5);
  board.paste(undefined, { 'text/plain': 'bold words', 'text/html': '<b>bold</b> words' });
  assert.deepEqual(typed, [['insertText', 'bold words']]);
  board.paste(undefined, { 'text/plain': 'odd', 'application/x-skaldry': '{broken' });
  assert.deepEqual(typed[1], ['insertText', 'odd'], 'a damaged copy falls back to the plain words');
  t.w.__pic = pic;
  t.ev("pastePassage(document.querySelector('.prose'),{text:__pic+'\\nDusk.',notes:{},project:store.where()})");
  assert.equal(t.ev('records[S].text'), 'Dawn.Dusk.');
  assert.match(t.q('.toast')[0].textContent, /Images can go in/);
});
test('Cut in the menu removes nothing when the copy fails (#84)', async () => {
  const { t, board } = await twoScenes('Keep *this* line.');
  board.select(5, 9);
  t.w.document.execCommand = () => false;
  t.ev('cutFromMenu()');
  assert.equal(t.ev('records[S].text'), 'Keep *this* line.');
  assert.match(t.q('.toast')[0].textContent, /nothing was cut/);
  t.w.document.execCommand = c => c !== 'copy' || board.take('copy');
  t.ev('cutFromMenu()');
  assert.equal(t.ev('records[S].text').replace(/ +/g, ' '), 'Keep line.');
});
test('undo and redo step over a cut and a paste (#84)', async () => {
  const { t, board } = await twoScenes('He met *[[Nora Bell]] there* at dusk.\nRain.');
  const text = () => t.ev('records[S].text'),
    start = text();
  // From inside "met" to inside "there", with the link between them.
  board.select(4, 10);
  board.take('cut');
  const cut = text();
  assert.doesNotMatch(cut, /Nora Bell/);
  board.select(999);
  board.paste();
  const pasted = text();
  t.q('.prose')[0].focus();
  assert.match(pasted, /Rain\..*\[\[Nora Bell\]\]/);
  for (let i = 0; i < 2; i++) {
    t.ev("undoRedo('undo')");
    assert.equal(text(), cut, 'the first undo takes the paste out');
    t.ev("undoRedo('undo')");
    assert.equal(text(), start, 'the second puts the cut words back');
    assert.equal(t.q('.prose .wl[contenteditable=false]').length, 1);
    t.ev("undoRedo('redo')");
    assert.equal(text(), cut);
    t.ev("undoRedo('redo')");
    assert.equal(text(), pasted);
  }
});
// Types into an editor the way the browser does: it announces each letter, changes the text, then reports it.
function typist(t) {
  const el = () => t.w.getSelection().anchorNode.parentElement.closest('[contenteditable="true"]');
  const tell = (type, inputType, data) =>
    el().dispatchEvent(new t.w.InputEvent(type, { bubbles: true, cancelable: true, inputType, data }));
  return {
    type: words => {
      for (const c of words) {
        const s = t.w.getSelection();
        tell('beforeinput', 'insertText', c);
        const n = s.anchorNode, at = s.anchorOffset;
        n.insertData(at, c);
        s.collapse(n, at + 1);
        tell('input', 'insertText', c);
      }
    },
    erase: count => {
      for (let i = 0; i < count; i++) {
        const s = t.w.getSelection();
        tell('beforeinput', 'deleteContentBackward');
        const n = s.anchorNode, at = s.anchorOffset;
        n.deleteData(at - 1, 1);
        s.collapse(n, at - 1);
        tell('input', 'deleteContentBackward');
      }
    }
  };
}
const undoKey = (t, k = 'z', el = t.w.document.body) => {
  const e = new t.w.KeyboardEvent('keydown', { key: k, ctrlKey: true, bubbles: true, cancelable: true });
  el.dispatchEvent(e);
  return e.defaultPrevented;
};
test('undo takes typing back in sensible steps (#85)', async () => {
  const { t, board } = await twoScenes('Start.');
  const { type, erase } = typist(t), text = () => t.ev('records[S].text'), ed = () => t.q('.prose')[0];
  ed().focus();
  board.select(6);
  type(' One two. Three');
  erase(2);
  type('at');
  const seen = [text()];
  while (seen.length < 9 && t.ev("undoRedo('undo')")) seen.push(text());
  assert.deepEqual(seen, ['Start. One two. Thrat', 'Start. One two. Thr', 'Start. One two. Three', 'Start. One two. ', 'Start.']);
  assert.equal(t.w.getSelection().anchorOffset, 6, 'the cursor goes back too');
  for (let i = 0; i < 4; i++) assert.ok(undoKey(t, 'y', ed()));
  assert.equal(text(), 'Start. One two. Thrat');
  // Moving the cursor, or a pause, starts a new step. A new edit ends redo.
  t.ev("undoRedo('undo')");
  type('X');
  t.ev('typedAt-=2000');
  type('Y');
  board.select(0);
  type('Q');
  assert.equal(t.ev("undoRedo('redo')"), false);
  const more = [text()];
  for (let i = 0; i < 3; i++) t.ev("undoRedo('undo')"), more.push(text());
  assert.deepEqual(more, ['QStart. One two. ThrXY', 'Start. One two. ThrXY', 'Start. One two. ThrX', 'Start. One two. Thr']);
});
test('undo survives a redraw, Settings and leaving the scene (#85)', async () => {
  const { t, board } = await twoScenes('Start.[^n1]', { footnotes: { n1: 'low water' } });
  const { type } = typist(t), text = id => t.ev('records[' + (id || 'S') + '].text');
  const go = () => (t.q('.prose')[0].focus(), board.select(6));
  for (const between of ['render()', "uiState.set=1;render();uiState.set=0;render()", 'openRecord(B);openRecord(S)', "view='Board';render();view='Write';render()"]) {
    go();
    type(' More');
    t.ev(between);
    t.q('.prose')[0].focus();
    t.ev("undoRedo('undo')");
    assert.equal(text(), 'Start.[^n1]', between);
  }
  // Another scene has a history of its own.
  t.ev('openRecord(B)');
  t.q('.prose')[0].focus();
  assert.equal(t.ev("undoRedo('undo')"), false);
  assert.equal(text('B'), 'Start end');
  // A footnote that was removed comes back with its wording.
  t.ev("openRecord(S);setField(S,'text','Start.');setField(S,'footnotes',{});render()");
  t.q('.prose')[0].focus();
  t.ev("undoRedo('undo')");
  assert.equal(text(), 'Start.[^n1]');
  assert.equal(t.ev('records[S].footnotes.n1'), 'low water');
  // A window in front keeps Ctrl+Z away from the page behind it.
  t.ev("setField(S,'text','Changed.');render();document.activeElement.blur();openDialog('Any',[])");
  undoKey(t);
  assert.equal(text(), 'Changed.');
});
test('scenes on a chapter page are undone in the order they were written (#85)', async () => {
  const { t, board } = await twoScenes('First');
  const { type } = typist(t), texts = () => [t.ev('records[B].text'), t.ev('records[S].text')].join('|');
  t.ev('openRecord(C)');
  const [b, s] = t.q('.prose.flow');
  b.focus();
  board.select(0, 0, b);
  type('1');
  s.focus();
  board.select(0, 0, s);
  type('2');
  assert.equal(texts(), '1Start end|2First');
  t.ev("undoRedo('undo')");
  assert.equal(texts(), '1Start end|First');
  t.ev("undoRedo('undo')");
  assert.equal(texts(), 'Start end|First');
  t.ev("undoRedo('redo');undoRedo('redo')");
  assert.equal(texts(), '1Start end|2First');
});
test('comments have their own undo, and titles keep the browser\u2019s (#85)', async () => {
  const { t } = await twoScenes('Text.', { comments: [{ id: 'c1', q: '', text: 'Check', t: 1, done: false }] });
  const box = () => t.q('.comment-text')[0];
  t.ev("setSide(true)");
  box().focus();
  t.w.getSelection().collapse(box().firstChild, 5);
  typist(t).type(' this');
  assert.equal(t.ev('records[S].comments[0].text'), 'Check this');
  t.ev('render()');
  box().focus();
  undoKey(t, 'z', box());
  assert.equal(t.ev('records[S].comments[0].text'), 'Check');
  assert.equal(t.ev('records[S].text'), 'Text.');
  // The browser drops its undo step when text is taken off the page, so names and the footer change in place.
  const asked = [];
  t.w.document.execCommand = c => asked.push(c);
  const title = t.q('textarea.title')[0], st = t.q('#st')[0].firstChild, name = t.ev("$('nav [data-id=\"'+S+'\"] .item-name')||$('nav [data-id=\"'+S+'\"]')").firstChild;
  title.focus();
  t.type(title, 'A new name');
  assert.ok(st.isConnected && name.isConnected);
  assert.match(name.data, /A new name/);
  undoKey(t, 'z', title);
  assert.deepEqual(asked, ['undo']);
});
test('the drop cap goes on the first ordinary paragraph of a scene (#76)', async () => {
  const { t } = await twoScenes('');
  const cap = text => {
    t.ev('setField(S,"text",' + JSON.stringify(text) + ');render()');
    return t.ev("(()=>{const c=findOpening($('.scene-sheet .prose'));return c&&[c.letter,c.line.textContent,c.range.toString()].join('|')})()");
  };
  assert.equal(cap('Rain.\nWind.'), 'R|Rain.|R');
  assert.equal(cap('\n\nAfter blanks.'), 'A|After blanks.|A');
  assert.equal(cap('# Part one\nRain.'), 'R|Rain.|R');
  assert.equal(cap('<p align="center">Centered</p>\nRain.'), 'R|Rain.|R');
  assert.equal(cap('\u201c**Who** is there?\u201d'), '\u201cW|\u201cWho is there?\u201d|\u201cW');
  assert.equal(cap('[[Nora Bell]] waits.'), 'N|Nora Bell waits.|N');
  // Pasted manuscripts start in all sorts of ways.
  assert.equal(cap('***\n\nRain.'), 'R|Rain.|R');
  assert.equal(cap('- One\n- Two\nRain.'), 'R|Rain.|R');
  assert.equal(cap('\u2014Rain.'), '\u2014R|\u2014Rain.|\u2014R');
  assert.equal(cap('\t\u200bRain.'), 'R|\t\u200bRain.|\t\u200bR');
  for (const none of ['', '- One\n- Two', '\u2014', '[^n1] Rain.']) assert.equal(cap(none), null, none);
  // The engine behind the Mac and Linux apps loses letters when ::first-letter meets an editor.
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/app.css'), 'utf8');
  assert.ok(!/::?first-letter/.test(css));
});
test('drop caps can be turned off in the View menu and Settings, and stay off (#76)', async () => {
  const { t } = await twoScenes('Rain.');
  assert.equal(t.ev('dropCapsOn()'), true);
  t.ev("uiState.set='Writing';setPref('cap',false)");
  assert.equal(JSON.parse(t.w.localStorage.getItem('skaldry-prefs')).cap, false);
  assert.equal(t.ev('dropCapsOn()'), false);
  t.ev("setPref('cap',true)");
  assert.equal(t.ev('dropCapsOn()'), true);
  // Pasted Windows line ends are plain line ends before they reach the page.
  const got = [];
  t.w.document.execCommand = (c, ui, v) => got.push(v);
  t.ev("pasteInto($('.prose'),'Rain.\\r\\nWind.\\r\\n',null)");
  assert.deepEqual(got, ['Rain.\nWind.\n']);
  const later = boot({ files: project(), project: '/home/u/Book', storage: { 'skaldry-prefs': JSON.stringify({ cap: false }) } });
  await later.ready();
  assert.equal(later.ev('dropCapsOn()'), false);
});
test('first line indent leaves openings and the drop cap line flush, and the text alone (#27)', async () => {
  const { t } = await twoScenes('');
  const show = text => {
    t.ev('setField(S,"text",' + JSON.stringify(text) + ');render()');
    return t.q('.prose')[0];
  };
  const flush = text => [...show(text).children].map(l => (l.hasAttribute('data-flush') ? 1 : 0)).join('');
  const text = 'Rain.\nWind.\n\nSun.';
  assert.equal(t.ev('indentOn()'), false, 'off until it is turned on');
  assert.equal(flush(text), '0000');
  const plain = t.q('.prose')[0].innerHTML;
  t.ev("setPref('ind',true)");
  assert.ok(t.w.document.documentElement.hasAttribute('data-indent'));
  assert.equal(JSON.parse(t.w.localStorage.getItem('skaldry-prefs')).ind, true);
  assert.equal(flush(text), '1000', 'only the opening stays flush, with drop caps on');
  t.ev("setPref('cap',false)");
  assert.equal(flush(text), '1000', 'and with them off');
  assert.equal(flush('\nRain.\nWind.'), '110');
  assert.equal(flush('Rain.\n# Dawn\n\nWind.\nSun.'), '10110');
  assert.equal(flush('Rain.\n\\*\\*\\*\nWind.\nSun.'), '1110');
  assert.equal(flush('Rain.\n<p align="center">Later</p>\nWind.\n<p align="justify">Sun.</p>\n<p align="right">N.</p>'), '11101');
  assert.equal(flush('Rain.\n\tWind.\n Sun.'), '110', 'a pasted indent is not doubled');
  assert.equal(flush('Rain.\n\u201c\u2026\u201d\nWind.'), '100', 'dialogue without letters is still a paragraph');
  // Openings can be indented too. Breaks and centered lines never are.
  t.ev("setPref('indo',true)");
  assert.equal(flush('Rain.\n# Dawn\nWind.\n\\*\\*\\*\nSun.\n<p align="center">Later</p>\nMoon.'), '0001010');
  t.ev("setPref('indo',false)");
  assert.equal(flush(text), '1000');
  // A second paragraph that starts beside a drop cap has the letter's room already. Below it, it is indented.
  const page = show('Rain.\nWind.\nSun.'), marks = () => [...page.children].map(l => +l.hasAttribute('data-flush')).join('');
  const letter = page.firstChild;
  letter.dataset.cap = 'R';
  letter.style.lineHeight = '20px';
  for (const [height, want] of [[20, '110'], [40, '100']]) {
    Object.defineProperty(letter, 'offsetHeight', { value: height, configurable: true });
    t.ev("markFlushLines($('.prose'))");
    assert.equal(marks(), want, height + 'px');
  }
  // Splitting a paragraph copies its marks, so they are put right on each edit.
  const ed = show('Rain.\nWind.');
  const half = ed.firstChild.cloneNode(true);
  ed.firstChild.after(half);
  ed.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  assert.equal(half.hasAttribute('data-flush'), false);
  assert.equal(t.ev('records[S].text'), 'Rain.\nRain.\nWind.');
  // Each scene on a chapter page has an opening of its own.
  t.ev("setField(B,'text','One.\\nTwo.');openRecord(C)");
  assert.deepEqual(t.q('.prose.flow').map(e => [...e.children].map(l => +l.hasAttribute('data-flush')).join('')), ['10', '100']);
  // A codex entry is left as it is.
  t.ev("const n=recordsOf('char')[0];setField(n.id,'text','One.\\nTwo.');goToRecord(n)");
  assert.equal(t.q('[data-flush]').length, 0);
  // The style sheet leaves out the line with the drop cap, and turning the setting off leaves nothing behind.
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/app.css'), 'utf8');
  assert.match(css, /:root\[data-indent\][^{]*:not\(\[data-flush\], \[data-cap\], \.img\)/);
  t.ev("openRecord(S);setPref('ind',false);setPref('cap',true)");
  assert.equal(t.w.document.documentElement.hasAttribute('data-indent'), false);
  assert.equal(show(text).innerHTML, plain);
});
test('first line indent is in the Format menu and Settings (#27)', async () => {
  const { t } = await twoScenes('Rain.');
  const item = () => t.ev("menus().Format.find(x=>x[0]==='First line indent')");
  assert.equal(item()[1], '');
  item()[2]();
  assert.equal(t.ev('indentOn()'), true);
  assert.equal(item()[1], '\u2713');
  t.ev("openSettings('Writing')");
  const pick = name => {
    const label = [...t.q('.dialog label')].find(l => l.textContent.startsWith(name));
    return label && label.querySelector('select');
  };
  assert.equal(pick('Opening paragraphs').value, 'flush', 'openings start flush left');
  t.choose(pick('Opening paragraphs'), 'indent');
  assert.equal(t.ev('openingsIndented()'), true);
  assert.equal(pick('First line indent').value, 'on');
  t.choose(pick('First line indent'), 'off');
  assert.equal(t.ev('indentOn()'), false);
  assert.equal(pick('Opening paragraphs'), undefined, 'and have no setting while the indent is off');
});
test('the first line typed into an empty scene gets its own paragraph, and the cursor stays put (#76)', async () => {
  const { t, board } = await twoScenes('');
  const ed = t.q('.prose')[0], sel = t.w.getSelection();
  ed.focus();
  ed.innerHTML = 'Rain <b>fell</b>.<div>Wind.</div>';
  sel.collapse(ed.querySelector('b').firstChild, 2);
  ed.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  assert.equal(ed.innerHTML, '<div>Rain <b>fell</b>.</div><div>Wind.</div>');
  assert.equal(sel.anchorNode, ed.querySelector('b').firstChild);
  assert.equal(sel.anchorOffset, 2);
  assert.equal(t.ev('records[S].text'), 'Rain **fell**.\nWind.');
  // An accent or a word still being put together is left alone.
  ed.innerHTML = 'e';
  ed.dispatchEvent(new t.w.InputEvent('input', { bubbles: true, isComposing: true }));
  assert.equal(ed.innerHTML, 'e');
  ed.dispatchEvent(new t.w.Event('compositionend', { bubbles: true }));
  assert.equal(ed.innerHTML, '<div>e</div>');
});
test('the Timeline follows an open event as it is edited, without waiting for the box to be left (#60)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.P=createRecord('plot',{name:'The light goes out',color:'#000001'});window.C=createRecord('char',{name:'Nora Bell'});window.L=createRecord('place',{name:'Gull Point'});
    window.S=createRecord('scene',{parent:createRecord('chapter',{name:'One'}),name:'Arrival',plots:[P]});const ev=x=>createRecord('event',{cast:[],plots:[],scenes:[],...x});
    window.A=ev({name:'Low tide',start:5,end:6,loc:L});window.B=ev({name:'Fog',start:40,end:40});view='Timeline';uiState.ev=A;render()`);
  const bar = n => t.q('.bar').find(b => b.title.startsWith(n + ':')), box = i => t.q('.event-when input[type=number]')[i], time = i => t.q('.event-when input[type=time]')[i];
  const type = (el, value) => { el.focus(); for (let i = 1; i <= value.length; i++) { el.value = value.slice(0, i); el.dispatchEvent(new t.w.Event('input', { bubbles: true })); } };
  const start = box(0); type(start, '12');
  assert.match(bar('Low tide').title, /Day 12\n/, 'the chart has the day as it is typed'); assert.equal(t.q('.evsub')[0].textContent, 'Day 12');
  assert.equal(box(1).value, '12', 'the end moves along'); assert.ok(start.isConnected && t.w.document.activeElement === start, 'the box keeps the cursor');
  type(start, '4'); assert.equal(t.ev('records[A].end'), 6, 'and goes back when it no longer has to'); start.value = ''; start.dispatchEvent(new t.w.Event('input', { bubbles: true })); assert.equal(t.ev('records[A].start'), 4, 'an empty box changes nothing');
  start.blur(); assert.equal(box(0).value, '4');
  type(box(1), '15'); assert.match(bar('Low tide').title, /Day 4 to Day 15/); assert.equal(t.ev('records[A].start'), 4); type(box(1), '2'); box(1).blur(); assert.equal(box(1).value, '4', 'an end before the start is put right on leaving');
  // Leaving a box without a change keeps the same bars, or a click on another event would miss.
  const fog = bar('Fog'); box(0).focus(); box(0).dispatchEvent(new t.w.Event('change', { bubbles: true })); box(0).blur(); assert.equal(bar('Fog'), fog);
  type(time(0), '08:15'); assert.match(bar('Low tide').title, /8:15/);
  const title = t.q('.timeline-event textarea.title')[0]; type(title, 'High tide'); assert.ok(bar('High tide'), 'the name shows at once'); assert.equal(t.w.document.activeElement, title);
  // An event that no longer passes the filter leaves the Timeline, and comes back.
  t.ev("uiState.tf={loc:L};render()"); assert.equal(t.q('.bar').length, 1);
  const place = t.q('.timeline-event select').find(s => [...s.options].some(o => o.value === t.ev('L')));
  t.choose(place, ''); assert.equal(t.q('.bar').length, 0); assert.match(t.q('main > section > p')[0].textContent, /No events match/);
  t.choose(place, t.ev('L')); assert.equal(t.q('.bar').length, 1); assert.ok(place.isConnected);
  // Manuscript order follows too.
  t.ev("uiState.tf={};uiState.timelineOrder='manuscript';render()");
  const scene = t.q('.timeline-event label.ck').find(l => /One: Arrival/.test(l.textContent)).querySelector('input'); scene.checked = true; scene.dispatchEvent(new t.w.Event('change', { bubbles: true }));
  assert.match(t.q('.manuscript-events')[0].textContent, /One \u203a ArrivalHigh tide/); assert.ok(scene.isConnected);
  assert.deepEqual(t.errors, []);
});
test('a new event shows on the chart under the name being typed, and is saved straight away (#47)', async () => {
  const files = project();
  const t = boot({ files, project: '/home/u/Book' });
  await t.ready();
  t.ev("view='Timeline';render()");
  assert.ok(!t.q('main > nav').length, 'no event list beside the rail');
  t.q('.view-toolbar button').find(b => b.textContent === 'New event').click();
  assert.equal(t.q('.tl-lane:not(.tl-axis) .bar').length, 1, 'the new event is on the chart at once');
  const title = t.q('.timeline-event textarea.title')[0];
  assert.equal(t.w.document.activeElement, title, 'its name is ready to type');
  title.value = 'Storm reaches Gull Point';
  title.setSelectionRange(5, 5);
  title.dispatchEvent(new t.w.InputEvent('input', { bubbles: true, data: 't' }));
  await t.wait(600);
  const shown = t.q('.tl-lane:not(.tl-axis) .bar, .tl-lane:not(.tl-axis) .blab').map(b => b.textContent || b.getAttribute('aria-label')).join('|');
  assert.match(shown, /Storm reaches Gull Point/, 'the chart shows the name typed, without leaving the event');
  const again = t.q('.timeline-event textarea.title')[0];
  assert.equal(t.w.document.activeElement, again, 'the title keeps focus after the chart catches up');
  assert.equal(again.selectionStart, 5, 'and the caret stays where it was');
  await t.wait(1200);
  assert.ok(Object.keys(files).some(k => /\/timeline\/Storm reaches Gull Point\.md$/.test(k)), 'the event is saved to disk without opening another one');
});
test('short events are slim markers that keep their width, so they never cover a name (#46)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("createRecord('event',{name:'Arrival',start:1,end:1});createRecord('event',{name:'The long crossing',start:2,end:200});view='Timeline';render()");
  const bars = t.q('.tl-lane:not(.tl-axis) .bar');
  const mark = bars.find(b => b.getAttribute('aria-label') === 'Arrival');
  assert.ok(mark && mark.classList.contains('mark'), 'a one-day event on a long chart is a marker');
  assert.equal(parseFloat(mark.style.width), t.ev('MIN_BAR'), 'drawn at the marker width the layout counted');
  const label = t.q('.tl-lane:not(.tl-axis) .blab').find(l => l.textContent === 'Arrival');
  assert.ok(parseFloat(label.style.left) + parseFloat(label.style.paddingLeft) >= parseFloat(mark.style.left) + t.ev('MIN_BAR'), 'its name starts after the marker');
  assert.ok(parseFloat(label.style.left) <= parseFloat(mark.style.left), 'and its target reaches back to the marker');
  label.click();
  assert.equal(t.ev("records[uiState.ev] && records[uiState.ev].name"), 'Arrival', 'clicking the name opens the event');
  // An event of several days that is still too short to hold its name: its highlight is on the name, behind the diamond.
  t.ev("createRecord('event',{name:'Winter at the lighthouse',start:20,end:29});uiState.ev=recordsOf('event').find(e=>e.name.startsWith('Winter')).id;render()");
  const days = t.q('.bar.mark').find(b => b.title.startsWith('Winter')); assert.equal(parseFloat(days.style.width), t.ev('MIN_BAR'), 'the marker stays clear of the name');
  // Every event has a line as long as it lasts, and a single day still shows when a day is a sliver.
  const lines = t.q('.bar-days').map(x => [parseFloat(x.style.left), parseFloat(x.style.width)]), day = Math.max(...lines.map(l => l[1])) / 199;
  assert.equal(lines.length, t.q('.bar').length); assert.ok(lines.some(([x, w]) => Math.abs(w - 10 * day) < 0.01 && Math.abs(x - 19 * day) < 0.01), 'from its first day to its last');
  assert.ok(day < t.ev('MIN_BAR') && lines.some(l => l[1] === t.ev('MIN_BAR')), 'a single day is as wide as its diamond');
  assert.ok(days.nextSibling.matches('.blab.on')); assert.ok(parseFloat(days.nextSibling.style.minWidth) > t.ev('MIN_BAR') * 2);
  const wide = bars.find(b => b.textContent === 'The long crossing');
  assert.ok(wide && !wide.classList.contains('mark'), 'a long event keeps its name inside the bar');
});
// Gives the Timeline a window of this width. Labels are 6px a letter.
const timelineWidth = (t, width) => {
  t.ev(`Object.defineProperty(HTMLElement.prototype,'clientWidth',{configurable:true,get(){return this.matches('.tl-sheet .wide')?window.chartWidth:0}});
    Object.defineProperty(HTMLElement.prototype,'offsetWidth',{configurable:true,get(){return this.matches('.tl-measure .blab')?Math.min(260,this.textContent.length*6):0}});
    window.chartWidth=${width}`);
};
test('the Timeline at Fit fills the window, with room for the last name, and zooms around the pointer (#60)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  timelineWidth(t, 1600);
  t.ev("createRecord('event',{name:'First',start:1,end:1});createRecord('event',{name:'The crossing',start:20,end:80});createRecord('event',{name:'The last boat leaves',start:100,end:100});view='Timeline';render()");
  const lane = () => t.q('.tl-lane[data-lane="main"] .tl-track')[0], px = v => parseFloat(v),
    reach = () => Math.max(...t.q('.tl-lane .blab').map(b => px(b.style.left) + px(b.style.paddingLeft) + b.textContent.length * 6));
  assert.equal(px(lane().style.width), 1600 - 144, 'the lanes take the whole width');
  assert.ok(reach() <= 1456 && reach() > 1430, 'and the last name ends at the edge');
  t.ev('chartWidth=900;render()'); assert.equal(px(lane().style.width), 900 - 144); assert.ok(reach() <= 756);
  t.ev('chartWidth=1600;render()');
  // Ctrl and the wheel: what is under the pointer stays there.
  const at = x => t.ev(`(timelineChart.scroller.scrollLeft+${x}-144)/timelineChart.ppd`),
    wheel = props => { const e = Object.assign(new t.w.Event('wheel', { bubbles: true, cancelable: true }), { deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, metaKey: false, shiftKey: false, clientX: 900, ...props }); t.q('.tl-lane')[1].dispatchEvent(e); return e; };
  const day = at(900);
  for (let i = 0; i < 4; i++) assert.ok(wheel({ deltaY: -100, ctrlKey: true }).defaultPrevented);
  assert.ok(Math.abs(at(900) - day) < 0.05, 'the day under the pointer has not moved');
  assert.equal(t.q('.tl-zoom summary')[0].textContent.replace('\u25be', ''), 'Zoom: 2.7\u00d7');
  // Shift turns the wheel sideways, and a plain wheel is left to the page.
  const left = t.ev('timelineChart.scroller.scrollLeft');
  assert.ok(wheel({ deltaY: 50, shiftKey: true }).defaultPrevented); assert.equal(t.ev('timelineChart.scroller.scrollLeft'), left + 50);
  assert.ok(!wheel({ deltaY: 50 }).defaultPrevented); assert.ok(!wheel({ deltaX: 50, shiftKey: true }).defaultPrevented);
  // A pinch on the Mac reports the zoom since it began.
  const pinch = (type, scale) => t.q('.tl-lane')[1].dispatchEvent(Object.assign(new t.w.Event(type, { bubbles: true, cancelable: true }), { scale, clientX: 900 }));
  const z = t.ev('timelineZoom()'); pinch('gesturestart', 1); pinch('gesturechange', 1.5); assert.ok(Math.abs(t.ev('timelineZoom()') - z * 1.5) < 0.001);
  for (let i = 0; i < 40; i++) wheel({ deltaY: -100, ctrlKey: true }); assert.ok(Math.abs(t.ev('timelineChart.ppd') - 600) < 0.01, 'it stops where hours can be told apart');
  for (let i = 0; i < 40; i++) wheel({ deltaY: 100, ctrlKey: true }); assert.equal(t.ev('timelineZoom()'), 1, 'and at Fit');
  assert.deepEqual(t.errors, []);
});
test('events on the Timeline start and end at their times, and the hours can be zoomed in on', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  timelineWidth(t, 1144);
  const times = x => t.ev(`(({from,to})=>[from,to])(eventTimes(${JSON.stringify(x)}))`);
  assert.deepEqual([...times({ start: 4, end: 4 })], [4, 5], 'a day with no times is the whole day');
  assert.deepEqual([...times({ start: 4, end: 5, startTime: '18:00', endTime: '06:00' })], [4.75, 5.25]);
  assert.deepEqual([...times({ start: 4, end: 4, endTime: '12:00' })], [4, 4.5]);
  assert.deepEqual([...times({ start: 4, end: 4, startTime: '12:00' })], [4.5, 4.5], 'a start alone is a moment');
  assert.deepEqual([...times({ start: 4, end: 6, startTime: '12:00' })], [4.5, 7], 'over several days it runs to the end of the last');
  t.ev(`createRecord('event',{name:'First',start:1,end:1});createRecord('event',{name:'Storm',start:50,end:50,startTime:'06:00',endTime:'18:00'});
    createRecord('event',{name:'Last',start:100,end:100});uiState.ev=null;view='Timeline';render()`);
  const items = () => t.q('.tl-zoom .menu-choice').map(b => b.textContent.replace('\u2713', ''));
  assert.deepEqual([...items()], ['Fit', '2\u00d7', '4\u00d7', '8\u00d7', 'Hours']);
  t.q('.tl-zoom .menu-choice').find(b => /Hours/.test(b.textContent)).click();
  assert.equal(t.q('.tl-zoom summary')[0].textContent.replace('\u25be', ''), 'Zoom: Hours');
  t.ev("timelineChart.scroller.dispatchEvent(new Event('scroll'))"); // as a browser does when the place is put back
  const line = t.q('.bar-days').find(x => Math.abs(parseFloat(x.style.width) - 300) < 0.01), left = t.ev('timelineChart.scroller.scrollLeft');
  assert.ok(line, 'twelve hours are half a day wide'); assert.ok(Math.abs(parseFloat(line.style.left) - 49.25 * 600) < 0.1, 'from six in the morning');
  assert.ok(left < parseFloat(line.style.left) && left + 1000 > parseFloat(line.style.left), 'and the nearest event is in view');
  const ticks = t.q('.tick'), six = t.ev("formatTimeOfDay('06:00')");
  assert.ok(ticks.length < 60, 'only the dates near the window are drawn');
  assert.ok(ticks.some(x => x.textContent === six && Math.abs(parseFloat(x.style.left) - parseFloat(line.style.left)) < 0.1), 'its hour stands above it');
  // Moving along draws the rest.
  t.ev("timelineChart.scroller.scrollLeft=0;timelineChart.scroller.dispatchEvent(new Event('scroll'))");
  assert.equal(t.q('.tick')[0].textContent, t.ev('formatStoryDate(1)'));
  assert.deepEqual(t.errors, []);
});
test('an event\u2019s diamond takes the colors of its plots (#60)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.P=['A','B','C','D','E','F'].map((n,i)=>createRecord('plot',{name:n,color:'#00000'+(i+1)}));
    window.K=createRecord('chapter',{name:'One'}); const scene=ps=>createRecord('scene',{parent:K,name:'S',plots:ps.map(i=>P[i])}), ev=(name,x)=>createRecord('event',{name,start:1,end:1,...x});
    window.S0=scene([0]); window.S1=scene([1,0]); ev('One',{scenes:[S0]}); ev('Both',{scenes:[S0,S1]}); ev('Four',{scenes:[scene([0,1,2,3])]}); ev('Six',{scenes:[scene([0,1,2,3,4,5])]}); ev('Plain',{scenes:[scene([])]});
    ev('Planned',{scenes:[],plots:[P[2]]}); window.B=ev('Bare',{scenes:[]}); view='Timeline'; render()`);
  const bar = name => t.q('.bar').find(b => b.title.startsWith(name + ':')), colors = name => bar(name).style.getPropertyValue('--plots').match(/#\d+/g),
    says = name => bar(name).title.split('\n').slice(1).join('|');
  assert.deepEqual([...colors('One')], ['#000001']); assert.equal(says('One'), 'Plot: A');
  assert.deepEqual([...colors('Both')], ['#000001', '#000002'], 'every scene\u2019s plots, each once'); assert.match(bar('Both').style.getPropertyValue('--plots'), /#000001 0deg 180deg, #000002 180deg 360deg/);
  assert.equal(colors('Four').length, 4); assert.equal(says('Four'), 'Plots: A, B, C, D'); assert.deepEqual(t.q('.more-plots').map(x => x.textContent), ['+2'], 'past four, a number follows the name'); assert.equal(t.q('.more-plots')[0].title, 'Also: E, F');
  assert.equal(colors('Six').length, 4); assert.equal(says('Six'), 'Plots: A, B, C, D, E, F', 'and every plot is named on hover');
  assert.ok(bar('Plain').matches('.in-scene:not(.in-plot)'), 'a scene with no plot leaves it plain'); assert.equal(says('Plain'), 'In a scene with no plot');
  assert.ok(bar('Planned').matches('.in-plot:not(.in-scene)')); assert.deepEqual([...colors('Planned')], ['#000003']); assert.equal(says('Planned'), 'Not in a scene yet|Plot: C');
  assert.ok(!bar('Bare').matches('.in-scene, .in-plot')); assert.match(t.q('.timeline-hint')[0].textContent, /hollow/);
  // Changing the scene's plots changes the event, and so does ticking one on an event that is already in a scene.
  t.ev("goToRecord(records[S0]);linkRecords(S0,'plot',P[4],true);goView('Timeline')"); assert.equal(says('One'), 'Plots: A, E');
  t.ev("linkRecords(S0,'plot',P[4],false);uiState.ev=recordsOf('event').find(e=>e.name==='One').id;render()"); assert.equal(says('One'), 'Plot: A');
  assert.equal(t.q('.scene-plots')[0].textContent, 'From its scenes: A');
  const tick = name => { const b = t.q('.timeline-event label.ck').find(l => l.textContent === name).querySelector('input'); b.checked = !b.checked; b.dispatchEvent(new t.w.Event('change', { bubbles: true })); };
  tick('B'); assert.equal(says('One'), 'Plots: A, B'); assert.deepEqual([...colors('One')], ['#000001', '#000002']); tick('B'); assert.equal(says('One'), 'Plot: A');
  // The Plot filter goes by the same plots as the colors.
  t.ev('uiState.ev=null;uiState.tf={plot:P[0]};render()'); assert.deepEqual(t.q('.bar').map(b => b.title.split(':')[0]).sort(), ['Both', 'Four', 'One', 'Six']); t.ev('uiState.tf={};render()');
  // Ticking a scene in the open event fills its diamond at once.
  t.ev('uiState.ev=B;render()');
  const box = t.q('.timeline-event label.ck').find(l => /One: S/.test(l.textContent)).querySelector('input');
  box.checked = true; box.dispatchEvent(new t.w.Event('change', { bubbles: true }));
  assert.deepEqual([...colors('Bare')], ['#000001']); assert.ok(bar('Bare').matches('.in-scene'));
  t.ev("uiState.ev=null;uiState.timelineOrder='manuscript';render()"); assert.equal(t.q('.timeline-hint')[0].textContent, 'Click an event to edit it.');
  assert.deepEqual(t.errors, []);
});
test('the Timeline keeps its zoom, and a bar carries its name in a part of its own (#60)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("createRecord('event',{name:'Arrival',start:1,end:1});createRecord('event',{name:'The long crossing',start:2,end:200});view='Timeline';uiState.openToolbarMenu='timeline-zoom';render()");
  t.q('.tl-zoom .menu-choice').find(b => b.textContent.includes('4')).click();
  assert.match(t.q('.tl-zoom summary')[0].textContent, /4\u00d7/); assert.equal(t.q('.tl-zoom .chosen').length, 1); assert.ok(!t.q('.tl-zoom')[0].open);
  await t.wait(400);
  const saved = t.w.localStorage.getItem('skaldry-prefs'); assert.equal(JSON.parse(saved).tlz, 4);
  assert.equal(t.q('.bar .bar-name').map(x => x.textContent).join(), 'The long crossing'); assert.ok(!t.q('.bar.mark .bar-name').length);
  // The View menu stays open while timelines are ticked, and manuscript order has no lanes or zoom.
  t.ev("addTimeline('Past');uiState.openToolbarMenu='timeline-view';render()");
  t.q('.view-toolbar .menu-choice').find(b => /Past/.test(b.textContent)).click();
  assert.ok(t.q('.view-toolbar .toolbar-menu')[0].open); assert.ok(t.ev("timelineLines()[1].hidden"));
  t.q('.view-toolbar .menu-choice').find(b => /Manuscript order/.test(b.textContent)).click();
  assert.equal(t.q('.view-toolbar .toolbar-menu')[0].querySelectorAll('.filter-group').length, 3); assert.ok(!t.q('.tl-zoom').length && !t.q('.tl-sheet').length);
  assert.equal(t.q('.manuscript-events .outline-link').length, 2);
  assert.deepEqual(t.errors, []);
  const again = boot({ files: project(), project: '/home/u/Book', storage: { 'skaldry-prefs': saved } }); await again.ready();
  assert.equal(again.ev('timelineZoom()'), 4, 'the zoom is there after a restart');
});
// jsdom has no isContentEditable and no layout, which the editors and menus ask for.
const actLikeABrowser = t => {
  t.ev("Object.defineProperty(HTMLElement.prototype,'isContentEditable',{configurable:true,get(){return this.getAttribute('contenteditable')==='true'||!!(this.parentElement&&this.parentElement.isContentEditable)}})");
  t.ev("Range.prototype.getBoundingClientRect=Range.prototype.getBoundingClientRect||(()=>({left:0,top:0,right:0,bottom:0,width:0,height:0}))");
};
test('Enter in a heading goes on in body text (#77)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  actLikeABrowser(t);
  t.ev("window.C1=createRecord('chapter',{name:'Arrival',order:1}); window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:''})");
  // Presses Enter with the cursor after `before` in the first line that has it.
  const enter = (text, before, type = 'insertParagraph') => {
    t.ev(`records[S].text=${JSON.stringify(text)}; histories.clear(); openRecord(S); render()`);
    return t.ev(`(() => { const ed = document.querySelector('.prose[data-sid]'), w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
      ed.focus();
      let n, spot = [ed.querySelector('h2,h3'), 0];
      while (${JSON.stringify(before)} && (n = w.nextNode())) { const i = n.data.indexOf(${JSON.stringify(before)}); if (i >= 0) { spot = [n, i + ${before.length}]; break; } }
      selectRange(...spot);
      return ed.dispatchEvent(new InputEvent('beforeinput', { inputType: '${type}', bubbles: true, cancelable: true })); })()`);
  };
  const text = () => t.ev('records[S].text');
  assert.equal(enter('# The pier\nLast.', 'The pier'), false, 'Skaldry handles it, not the browser');
  assert.equal(text(), '# The pier\n\nLast.', 'a new line of body text follows');
  t.ev("undoRedo('undo')");
  assert.equal(text(), '# The pier\nLast.', 'one undo takes it back');
  enter('## The pier \nLast.', 'The pier');
  assert.equal(text(), '## The pier\n\nLast.', 'a space after the cursor makes no difference');
  enter('# The pier at night\nLast.', 'The pier');
  assert.equal(text(), '# The pier\n at night\nLast.', 'words after the cursor become body text');
  enter('<p align="center"># **The pier**</p>\nLast.', 'The pier');
  assert.equal(text(), '<p align="center"># **The pier**</p>\n\nLast.', 'the new line is not centered or bold');
  assert.ok(!t.q('.prose[data-sid] div strong, .prose[data-sid] div[style]').length);
  enter('First.\n# The pier', '');
  assert.equal(text(), 'First.\n\n# The pier', 'at the start, the heading moves down');
  enter('First.\n# ', '');
  assert.equal(text(), 'First.\n', 'an empty heading turns back into body text');
  enter('# The pier\nLast.', 'The pier', 'insertLineBreak');
  assert.equal(text(), '# The pier\n\nLast.', 'Shift+Enter does the same');
  assert.equal(enter('# The pier\nLast.', 'Last'), true, 'other lines are left to the browser');
});
test('body text sits with the headings in the selection bar and the right-click menu, and headings get no filler (#77)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  actLikeABrowser(t);
  t.ev("window.C1=createRecord('chapter',{name:'Arrival',order:1}); window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:'# The pier'}); window.N=createRecord('char',{name:'Nora Bell'}); records[N].text='## Role\\nKeeper.'");
  t.ev("window.done=[]; document.execCommand=(...a)=>done.push(a.join(' '))");
  const select = () => t.ev("(() => { const ed = document.querySelector('.prose[contenteditable=true]'); ed.focus(); const r = document.createRange(); r.selectNodeContents(ed.querySelector('h2,h3')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); })()");
  const rightClick = () => t.ev("document.querySelector('.prose[contenteditable=true] :is(h2,h3)').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))");
  const items = () => t.q('.menu-list.ctx button').map(b => b.firstChild.textContent);
  t.ev('openRecord(S)'); select(); t.ev('showSelectionBar()');
  const bar = t.q('.selection-bar button').map(b => b.textContent);
  assert.deepEqual(bar.slice(4, 7), ['H1', 'H2', 'Body']);
  t.q('.selection-bar button')[6].click();
  assert.deepEqual([...t.ev('done')], ['formatBlock false div']);
  select(); rightClick();
  assert.deepEqual(items().slice(4), ['Heading 1', 'Heading 2', 'Body text', 'Add comment', 'Flag for revisit', 'Send to idea board', 'Read aloud']);
  t.ev("closeContextMenu(); view='Characters'; uiState.Characters=N; render()"); select(); rightClick();
  assert.deepEqual(items().slice(4), ['Heading 1', 'Heading 2', 'Body text'], 'an entry has them too, without the scene tools');
  // A word the right-click itself selected is left to the system menu, with its spelling suggestions.
  t.ev("closeContextMenu(); getSelection().removeAllRanges(); document.querySelector('.prose h3').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))");
  select(); rightClick();
  assert.equal(items().length, 0);
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/app.css'), 'utf8');
  assert.ok(!/Unwritten|Nothing here yet/.test(css), 'nothing is written into the page for you');
});
test('Markdown typed into an editor takes effect as it is written, and undo gives the characters back (#77)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  actLikeABrowser(t);
  t.ev("document.queryCommandState=()=>false; window.C1=createRecord('chapter',{name:'Arrival',order:1}); window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:''})");
  // Types into the last line, or at the start of it, one key at a time.
  const type = (text, words, atStart = false) => {
    t.ev(`records[S].text=${JSON.stringify(text)}; histories.clear(); openRecord(S); render()`);
    t.ev(`(() => { const ed = document.querySelector('.prose[data-sid]'), line = linesIn(ed).pop(); ed.focus();
      if (line.lastChild && line.lastChild.nodeType === 3) selectRange(${atStart} ? line.firstChild : line.lastChild, ${atStart} ? 0 : line.lastChild.length); else selectRange(line, 0); })()`);
    return keys(words);
  };
  const keys = words => {
    for (const c of words) t.ev(`(() => { const ed = document.querySelector('.prose[data-sid]'), k = ${JSON.stringify(c)};
      ed.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertText', data: k, bubbles: true, cancelable: true }));
      const s = getSelection(), n = document.createTextNode(k), r = s.getRangeAt(0);
      if (s.anchorNode.nodeType === 3) { const a = s.anchorNode, i = s.anchorOffset; a.insertData(i, k); selectRange(a, i + 1); }
      else { const br = s.anchorNode.querySelector && s.anchorNode.querySelector('br'); r.insertNode(n); if (br) br.remove(); selectRange(n, 1); }
      ed.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: k, bubbles: true })); })()`);
    return t.ev('records[S].text');
  };
  assert.equal(type('First.\n', '# The pier'), 'First.\n# The pier');
  assert.equal(type('First.\n', '## The pier'), 'First.\n## The pier');
  assert.equal(type('First.\nThe *old* pier', '## ', true), 'First.\n## The *old* pier', 'a line that has words already');
  assert.equal(type('First.\n# The pier', '## ', true), 'First.\n## The pier', 'one heading into the other');
  assert.equal(type('First.\n', '- rope'), 'First.\n- rope');
  assert.equal(type('First.\n', '1. rope'), 'First.\n1. rope');
  assert.equal(type('- rope\n- ', '- oil'), '- rope\n- oil', 'the mark typed again in a list adds nothing');
  assert.equal(type('First.\n', 'So *very* **dark** ~~gone~~ _now_ .'), 'First.\nSo *very* **dark** ~~gone~~ *now* .');
  assert.equal(type('First.\n', '***both*** .'), 'First.\n***both*** .');
  assert.equal(type('First.\n', '# A *b* c'), 'First.\n# A *b* c');
  // What isn't Markdown stays as typed.
  const plain = (words, why) => {
    type('First.\n', words);
    assert.equal(t.q('.prose[data-sid]')[0].lastChild.textContent, words, why);
    assert.equal(t.q('.prose[data-sid] :is(h2,h3,li,em,strong,s)').length, 0, words);
  };
  for (const w of ['***', '* * *', '# # #', '- - -', '---', '#']) plain(w, 'a scene break');
  for (const w of ['5 * 3 * 2 ', 'f*** a**hole* ', 'snake_case_name ', '____ ', '1986. A year', 'Wait - he said - no', '#tag ', '$*!* ']) plain(w);
  assert.equal(type('# ', '1. The storm'), '# 1. The storm', 'a heading can start with a number');
  // Undo gives back what was typed, and it stays that way.
  type('First.\n', '## ');
  t.ev("undoRedo('undo')");
  assert.equal(t.ev('records[S].text'), 'First.\n\\## ');
  assert.equal(keys('The'), 'First.\n\\## The');
  type('First.\n', 'So **dark**');
  t.ev("undoRedo('undo')");
  assert.equal(t.ev('records[S].text'), 'First.\nSo \\*\\*dark\\*\\*');
  t.ev("undoRedo('redo')");
  assert.equal(t.ev('records[S].text'), 'First.\nSo **dark**');
  // Text that was already there is left alone, and so is a paste.
  assert.equal(type('\\## Old\nMore \\*\\*of\\*\\* it', ' now '), '\\## Old\nMore \\*\\*of\\*\\* it now ');
  t.ev("(() => { const ed = document.querySelector('.prose[data-sid]'), n = ed.lastChild.lastChild; n.data = '**pasted**'; selectRange(n, n.length); ed.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: '**pasted**', bubbles: true })); })()");
  assert.equal(t.ev('records[S].text'), '\\## Old\n\\*\\*pasted\\*\\*');
  // An empty heading keeps a line to put the cursor on.
  assert.equal(t.ev("markdownToHtml('# ')"), '<h2><br></h2>');
});
test('no screen offers the same action twice (#80)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  const count = (sel, label) => t.q(sel).filter(b => (b.getAttribute('aria-label') || b.textContent) === label).length;
  // An empty book: the page has New chapter, so the list doesn't.
  t.ev("Object.values(records).forEach(x => { if (['chapter','scene','char'].includes(x.type)) x.trashed = 1; }); uiState.Write=null; view='Write'; render()");
  assert.equal(count('main button', 'New chapter'), 1);
  assert.equal(t.q('main .empty button').length, 1, 'a page with nothing in it has one button');
  t.ev("window.C1=createRecord('chapter',{name:'Arrival',order:1}); window.C2=createRecord('chapter',{name:'Storm',order:2}); uiState.Write=null; render()");
  assert.equal(count('main button', 'New chapter'), 1);
  assert.ok(t.q('main .empty').length && !t.q('main .empty button').length, 'with chapters to pick from, only the list adds');
  t.ev('openRecord(C1)');
  assert.equal(count('main button', 'New scene'), 1);
  assert.equal(count('main button', 'New scene in Arrival'), 0, 'the open chapter has New scene on its page');
  assert.equal(count('main button', 'New scene in Storm'), 1);
  // The right panel on Write and Free write has the button above the page and no tab on its edge.
  t.ev("window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:'The pier.'}); setPref('tb',true); openRecord(S)");
  for (const v of ['Write', 'Free write']) for (const hidden of [false, true]) {
    t.ev(`view='${v}'; setPref('rhide',${hidden}); render()`);
    assert.equal(t.q('.collapse-tab').length, 0, v);
    assert.equal(count('main button', hidden ? 'Show the side panel' : 'Hide the side panel'), 1, v);
  }
  t.ev("setPref('rhide',false); view='Write'; render()");
  assert.equal(count('main button', 'Add comment') + count('main button', 'Comment'), 1);
  // Codex: one New category and, until there is an entry, one way to add it.
  for (const [v, type] of [['Characters', 'char'], ['Plots', 'plot'], ['Locations', 'place'], ['World Notes', 'note'], ['Knowledge', 'fact'], ['Research', 'research']]) {
    t.ev(`recordsOf('${type}').forEach(x => (x.trashed = 1)); view='${v}'; uiState[view]=null; render()`);
    assert.equal(t.q('main button').filter(b => /^New category/.test(b.getAttribute('aria-label') || b.textContent)).length, 1, v);
    const add = () => t.q('main .empty button, main .new-entry-button').length;
    assert.equal(add(), 1, v + ' with no entries');
    t.ev(`createRecord('${type}',{name:'One'}); uiState[view]=null; render()`);
    assert.equal(add(), 1, v + ' with one to pick');
  }
  // Tasks: a New task under each column, or one above the table.
  t.ev("setPref('taskView','board'); view='Tasks'; render()");
  assert.equal(count('.page-strip button', 'New task'), 0);
  t.ev("setPref('taskView','table'); render()");
  assert.equal(count('main button', 'New task'), 1);
  // Timeline: a + beside each timeline only when there is more than one.
  t.ev("createRecord('event',{name:'Landfall',start:1,end:1}); view='Timeline'; render()");
  assert.equal(t.q('.tl-lane-add').length, 0);
  t.ev("setTimelineLines([{id:'main',name:'Main'},{id:'log',name:'Logbook'}]); render()");
  assert.equal(t.q('.tl-lane-add').length, 2);
});
test('revisit card: Cancel takes back a new flag or a changed note; the selection toolbar flags text (#43, #44)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});
    window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:'Nora walked to the end of the pier.\\nThe light at Gull Point was out again.'});
    openRecord(S)`);
  const select = () => t.ev(`(() => { const ed = document.querySelector('.prose[data-sid]'), w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) if (n.data.includes('The light')) { const r = document.createRange(); r.setStart(n, 0); r.setEnd(n, n.data.length); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return; } })()`);
  // #44: the selection toolbar offers Revisit beside Comment. (jsdom has no isContentEditable, so give it one.)
  t.ev("Object.defineProperty(HTMLElement.prototype,'isContentEditable',{configurable:true,get(){return this.getAttribute('contenteditable')==='true'||!!(this.parentElement&&this.parentElement.isContentEditable)}})");
  t.ev("Range.prototype.getBoundingClientRect=Range.prototype.getBoundingClientRect||(()=>({left:0,top:0,right:0,bottom:0,width:0,height:0}))");
  select();
  t.ev('showSelectionBar()');
  const labels = t.q('.selection-bar button').map(b => b.textContent);
  assert.ok(labels.indexOf('Revisit') === labels.indexOf('Comment') + 1, 'Revisit sits right after Comment');
  t.q('.selection-bar button').find(b => b.textContent === 'Revisit').click();
  assert.equal(t.ev('records[S].revisit.length'), 1, 'it flags the selected text');
  assert.ok(t.q('.revisit-card').length, 'and opens the note card');
  // Cancel on a flag made a moment ago takes it off again.
  t.q('.revisit-card button').find(b => b.textContent === 'Cancel').click();
  assert.equal(t.ev('(records[S].revisit || []).length'), 0, 'Cancel removes the new flag');
  assert.equal(t.ev('revisitPassages.length'), 0, 'and its shading');
  // On an existing flag, Cancel puts the note back; Done keeps it.
  select();
  t.key('R', { ctrlKey: true, shiftKey: true });
  t.type(t.q('.revisit-card textarea')[0], 'First note');
  t.q('.revisit-card button').find(b => b.textContent === 'Done').click();
  assert.ok(!t.q('.revisit-card').length, 'Done closes the card');
  t.ev('showRevisitCard(revisitPassages[0], true)');
  assert.equal(t.q('.revisit-card textarea')[0].value, 'First note', 'reopening the card shows the saved note');
  t.type(t.q('.revisit-card textarea')[0], 'Changed my mind');
  t.q('.revisit-card button').find(b => b.textContent === 'Cancel').click();
  assert.equal(t.ev('records[S].revisit.length'), 1, 'the older flag stays');
  assert.equal(t.ev('records[S].revisit[0].note'), 'First note', 'with its note as it was');
});
test('Revisit page: two lines a flag, scenes fold away, icons say what they do (#49)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C1=createRecord('chapter',{name:'Arrival',order:1});
    window.S=createRecord('scene',{name:'Harbor',parent:C1,order:1,cast:[],text:'Nora looked out at the water for a long time.'});
    addRevisit(S,{a:'Nora',z:'time.',n:40,q:'Nora looked out at the water for a long time.',note:'Slow? Cut half.'});
    addRevisit(S,{a:'',z:'',q:''});
    view='Revisit';render()`);
  const rows = t.q('.revisit-row');
  assert.equal(rows.length, 2);
  assert.deepEqual([...rows[0].querySelectorAll('.revisit-text > div')].map(d => d.textContent), ['\u201cNora looked out at the water for a long time.\u201d', 'Slow? Cut half.'], 'passage, then note');
  assert.equal(rows[1].querySelector('.revisit-note-line').textContent, 'No note');
  assert.deepEqual([...rows[0].querySelectorAll('.revisit-icons button')].map(b => b.title), ['Resolve', 'Make task'], 'icon buttons carry hover text');
  // Open a flag, edit its note, and the second line follows.
  t.q('.revisit-line')[0].click();
  const n = t.q('.revisit-row.open textarea')[0];
  t.type(n, 'Keep it, trim the middle');
  assert.equal(t.q('.revisit-row.open .revisit-note-line')[0].textContent, 'Keep it, trim the middle');
  assert.equal(t.ev('records[S].revisit[0].note'), 'Keep it, trim the middle');
  // Fold the scene; it stays folded after a redraw.
  const d = t.q('details.revisit-scene')[0];
  d.open = false; d.dispatchEvent(new t.w.Event('toggle'));
  t.ev('render()');
  assert.equal(t.q('details.revisit-scene')[0].open, false, 'a folded scene stays folded');
});
test('About reads the version from the app, and Mac menus name the Mac keys (#63)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  // No version written into the code: in the browser build About just leaves it out.
  t.ev('showAbout()');
  assert.ok(!/Version/.test(t.q('.about-version')[0].textContent), 'no made-up version without the app');
  t.ev('closeDialog()');
  t.w.__TAURI__.app = { getVersion: async () => '9.8.7' };
  t.ev('showAbout()');
  await t.wait(20);
  assert.ok(t.q('.about-version')[0].textContent.startsWith('Version 9.8.7. '), 'version comes from the app');
  t.ev('closeDialog()');
  // Windows and Linux keep Ctrl.
  t.ev("openMenu='File';drawHeader()");
  assert.ok(t.q('.menu-list kbd').map(k => k.textContent).includes('Ctrl+Shift+N'));
  assert.equal(t.ev("keyText('Ctrl+Alt+M')"), 'Ctrl+Alt+M');
  // A Mac shows the Command, Option and Shift symbols.
  Object.defineProperty(t.w.navigator, 'platform', { value: 'MacIntel', configurable: true });
  t.ev("openMenu='File';drawHeader()");
  const keys = t.q('.menu-list kbd').map(k => k.textContent);
  assert.ok(keys.includes('\u2318N') && keys.includes('\u21e7\u2318N') && keys.includes('\u2318,'), keys.join(' '));
  assert.equal(t.ev("keyText('Ctrl+Alt+M')"), '\u2325\u2318M');
  assert.equal(t.ev("keyText('Ctrl+1 to Ctrl+9')"), '\u23181 to \u23189');
  assert.equal(t.ev("keyText('Ctrl+[ and Ctrl+]')"), '\u2318[ and \u2318]');
  t.ev("openMenu=null;drawHeader();showKeys()");
  assert.ok(!/Ctrl\+/.test(t.q('.dialog')[0].textContent), 'the shortcuts list has no Ctrl+ left on a Mac');
  t.ev('closeDialog()');
  t.ev("view='Help';render()");
  assert.ok(!/Ctrl\+/.test(t.q('main')[0].textContent), 'Help names the Mac keys too');
});
test('selected text has its own neutral color, apart from every highlight (#53)', async () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'app.css'), 'utf8');
  const sel = css.match(/::selection\s*\{\s*background:\s*([^;]+);/);
  assert.ok(sel, 'a ::selection rule');
  assert.equal(sel[1].trim(), 'var(--hl-select)');
  const val = n => (css.match(new RegExp('--' + n + ':\\s*([^;]+);')) || [])[1];
  const select = val('hl-select');
  assert.ok(select, '--hl-select is defined');
  for (const n of ['hl-comment', 'hl-revisit', 'hl-moved', 'hl-find', 'accbg']) assert.notEqual(val(n), select, n + ' differs');
  assert.ok(/:root\[data-theme='dark'\]\s*\{\s*--hl-select/.test(css), 'dark themes get their own selection color');
});
test('the interface uses lining figures and writing keeps its own (#54)', async () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'app.css'), 'utf8');
  const rule = sel => (css.match(new RegExp('(^|\\n)' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{([^}]*)\\}', 'g')) || []).join(' ');
  assert.ok(/font-feature-settings:\s*'lnum' 1/.test(rule('body')), 'body turns on lining figures');
  assert.ok(/font-feature-settings:\s*normal/.test(rule('.writing-sheet,\n.pv') || rule('.writing-sheet,\r\n.pv')), 'writing and page view keep the font\'s own figures');
});
test('the Write screen shows a scene or chapter word count once, and the chapter header keeps up (#57)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Low Tide'});window.S=createRecord('scene',{parent:C,name:'The supply boat',cast:[]});records[S].text='Nora kept one hand on the rail.';openRecord(S)");
  const under = () => t.q('main .page > small').filter(x => /words/.test(x.textContent));
  assert.equal(under().length, 0, 'no count under a scene page');
  t.ev('openRecord(C)');
  assert.equal(under().length, 0, 'no count under a chapter page');
  assert.ok(!/words in this chapter/.test(t.q('main')[0].textContent));
  assert.ok(!t.q('main .chapter-words').length, 'the chapter page repeats no count of its own');
  assert.match(t.q('footer')[0].textContent, /Chapter\s*7/, 'the status bar has the chapter count');
  const ed = t.q('.prose[data-sid]')[0];
  ed.textContent = 'Nora kept one hand on the rail as the boat turned.';
  ed.dispatchEvent(new t.w.Event('input', { bubbles: true }));
  await t.wait(400);
  assert.match(t.q('footer')[0].textContent, /Chapter\s*11/, 'the status bar count follows typing');
});
test('right-click menus start with Cut, Copy, Paste and Select all, then Skaldry\'s own (#56)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Low Tide'});window.S=createRecord('scene',{parent:C,name:'The supply boat',cast:[]});records[S].text='Nora kept one hand on the rail.';openRecord(S)");
  t.ev("window.__ex=[];document.execCommand=(c,u,v)=>{__ex.push([c,v]);return true}");
  const ed = t.q('.prose[data-sid]')[0],
    open = () => { t.ev('closeContextMenu()'); ed.dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 })); },
    items = () => [...t.q('.menu-list.ctx')[0].children].map(x => (x.tagName === 'HR' ? '-' : x.querySelector('span').textContent)),
    btn = l => t.q('.menu-list.ctx button').find(b => b.querySelector('span').textContent === l),
    pick = (a, b) => t.ev(`(() => { const n = document.querySelector('.prose[data-sid]'), w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), x = w.nextNode(), r = document.createRange(); r.setStart(x, ${a}); r.setEnd(x, ${b}); const s = getSelection(); s.removeAllRanges(); s.addRange(r); })()`);
  pick(5, 9);
  open();
  assert.deepEqual(items(), ['Cut', 'Copy', 'Paste', 'Select all', '-', 'Heading 1', 'Heading 2', 'Body text', '-', 'Add comment', 'Flag for revisit', 'Send to idea board', 'Read aloud']);
  assert.deepEqual(['Cut', 'Copy', 'Paste', 'Select all'].map(l => btn(l).querySelector('kbd').textContent), ['Ctrl+X', 'Ctrl+C', 'Ctrl+V', 'Ctrl+A']);
  assert.ok(!btn('Cut').disabled && !btn('Copy').disabled, 'Cut and Copy work on the selection');
  btn('Copy').click();
  assert.equal(t.ev('__ex').pop()[0], 'copy', 'Copy copies');
  // Paste reads the clipboard through the app and types the text in, the same as Ctrl+V.
  t.ev("window.__TAURI__.core.invoke=async c=>{window.__cmd=c;return 'the harbor'}");
  pick(5, 9);
  open();
  btn('Paste').click();
  await t.wait(20);
  assert.equal(t.ev('__cmd'), 'plugin:clipboard-manager|read_text');
  assert.deepEqual(t.ev('__ex').pop(), ['insertText', 'the harbor'], 'the clipboard text goes in as plain text');
  t.ev("window.__TAURI__.core.invoke=async()=>{throw new Error('no text')}");
  open();
  btn('Paste').click();
  await t.wait(20);
  assert.match(t.q('.toast')[0].textContent, /couldn't read text from the clipboard/, 'a failed read says so');
  // Select all takes in the scene under the pointer.
  pick(5, 9);
  open();
  btn('Select all').click();
  assert.equal(t.ev('getSelection().toString()'), 'Nora kept one hand on the rail.');
  // The Revisit flag menu and Free write open with the same four, with Cut and Copy grayed out when nothing is selected.
  pick(0, 4);
  t.ev('flagSelection()');
  t.ev('closeRevisitCard && closeRevisitCard()');
  t.ev("caretAt=()=>{const n=document.querySelector('.prose[data-sid]'),w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),x=w.nextNode(),r=document.createRange();r.setStart(x,2);r.collapse(true);return r}");
  pick(2, 2);
  open();
  assert.deepEqual(items().slice(0, 6), ['Cut', 'Copy', 'Paste', 'Select all', '-', 'Add note']);
  assert.ok(btn('Cut').disabled && btn('Copy').disabled && !btn('Paste').disabled, 'nothing selected: Cut and Copy are grayed out');
  t.ev("closeContextMenu();view='Free write';render()");
  const fw = t.q('.prose.free-write')[0];
  fw.innerHTML = '<p>Before. Nora found the key. After.</p>';
  t.ev(`(() => { const n = document.querySelector('.prose.free-write p').firstChild, r = document.createRange(); r.setStart(n, 8); r.setEnd(n, 27); const s = getSelection(); s.removeAllRanges(); s.addRange(r); })()`);
  fw.querySelector('p').dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }));
  assert.deepEqual(items(), ['Cut', 'Copy', 'Paste', 'Select all', '-', 'Heading 1', 'Heading 2', 'Body text', '-', 'Make scene from selection\u2026', 'Send to idea board']);
});
test('the app may read text from the clipboard, and nothing more (#56)', async () => {
  const read = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src-tauri', f), 'utf8');
  const caps = JSON.parse(read('capabilities/default.json')).permissions.filter(p => /^clipboard/.test(p));
  assert.deepEqual(caps, ['clipboard-manager:allow-read-text']);
  assert.ok(/tauri-plugin-clipboard-manager\s*=/.test(read('Cargo.toml')), 'the plugin is a dependency');
  assert.ok(/\.plugin\(tauri_plugin_clipboard_manager::init\(\)\)/.test(read('src/lib.rs')), 'and is registered');
});
test('writing shortcuts use Ctrl+Shift, Ctrl+Alt no longer does anything, and AltGr characters pass through (#64)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Low Tide'});window.S=createRecord('scene',{parent:C,name:'The supply boat',cast:[]});records[S].text='Nora kept one hand on the rail.';openRecord(S)");
  t.ev("window.__ex=[];document.execCommand=(c,u,v)=>{__ex.push(c);return true}");
  const ed = t.q('.prose[data-sid]')[0];
  const pick = () => t.ev(`(() => { const n = document.querySelector('.prose[data-sid]'), w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), x = w.nextNode(), r = document.createRange(); r.setStart(x, 5); r.setEnd(x, 9); const s = getSelection(); s.removeAllRanges(); s.addRange(r); })()`);
  ed.focus();
  // A German keyboard: AltGr+E arrives as Ctrl+Alt with the euro sign, and must not run anything.
  pick();
  t.key('\u20ac', { ctrlKey: true, altKey: true });
  t.key('\u00b5', { ctrlKey: true, altKey: true });
  assert.equal(t.ev('(records[S].comments || []).length'), 0, 'AltGr+M (\u00b5) adds no comment');
  assert.deepEqual(t.ev('__ex'), [], 'AltGr+E (\u20ac) changes no alignment');
  // Ctrl+Shift+R flags; Ctrl+Shift+E and Ctrl+Shift+R don't also align the paragraph.
  t.key('R', { ctrlKey: true, shiftKey: true });
  assert.equal(t.ev('(records[S].revisit || []).length'), 1, 'Ctrl+Shift+R flags');
  t.ev('closeRevisitCard()');
  t.key('E', { ctrlKey: true, shiftKey: true });
  assert.ok(!t.ev('__ex').some(c => /^justify/.test(c)), 'no alignment from Ctrl+Shift');
  // Ctrl+Shift+M comments, and the old Ctrl+Alt+M no longer does.
  pick();
  t.key('M', { ctrlKey: true, shiftKey: true });
  assert.equal(t.ev('records[S].comments.length'), 1, 'Ctrl+Shift+M comments');
  pick();
  t.key('m', { ctrlKey: true, altKey: true });
  assert.equal(t.ev('records[S].comments.length'), 1, 'Ctrl+Alt+M does nothing now');
  t.key('r', { ctrlKey: true, altKey: true });
  assert.equal(t.ev('records[S].revisit.length'), 1, 'Ctrl+Alt+R does nothing now');
  // Menus, the shortcuts list and Help name Ctrl+Shift only.
  t.ev("view='Help';render()");
  assert.ok(!/Ctrl\+Alt\+[A-Z]/.test(t.q('main')[0].textContent), 'Help names no Ctrl+Alt+ keys');
  t.ev('showKeys()');
  const keys = t.q('.dialog, .sheet, .menu-sheet').map(x => x.textContent).join(' ');
  assert.ok(/Ctrl\+Shift\+M/.test(keys) && /Ctrl\+Shift\+S/.test(keys) && !/Ctrl\+Alt\+[A-Z]/.test(keys), 'the shortcuts list shows Ctrl+Shift');
});
test('the right panel steps aside in narrow windows, and your own choice wins (#62)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Low Tide'});window.S=createRecord('scene',{parent:C,name:'The supply boat',cast:[]});openRecord(S)");
  const hidden = () => t.ev("(() => { const a = [...document.querySelectorAll('main > aside')].find(x => !x.classList.contains('ref')); return !a || a.classList.contains('hide'); })()");
  const width = w => t.ev(`window.matchMedia = q => ({ matches: /max-width: 1199px/.test(q) && ${w} < 1200 }); render()`);
  width(1400);
  assert.ok(!hidden(), 'wide: the panel shows');
  width(1024);
  assert.ok(hidden(), 'narrow: the panel steps aside');
  assert.equal(t.ev('!!prefs.rhide'), false, 'without changing your setting');
  t.key(']', { ctrlKey: true });
  assert.ok(!hidden(), 'Ctrl+] brings it back in a narrow window');
  t.ev("openRecord(S)");
  assert.ok(!hidden(), 'and it stays while you work there');
  width(1400);
  assert.ok(!hidden(), 'wide again: still shown');
  width(1024);
  t.key(']', { ctrlKey: true });
  assert.ok(hidden(), 'hiding it in a narrow window');
  width(1400);
  assert.ok(!hidden(), 'leaves it showing in a wide one');
  t.key(']', { ctrlKey: true });
  assert.ok(hidden(), 'hiding it in a wide window');
  width(1024);
  assert.ok(hidden(), 'keeps it hidden in a narrow one too');
});
test('word counts and the daily goal can be hidden, and hiding counts hides the goal (#65)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Low Tide'});window.S=createRecord('scene',{parent:C,name:'The supply boat',cast:[]});records[S].text='Nora kept one hand on the rail.';openRecord(S)");
  const foot = () => t.q('footer')[0].textContent,
    seen = () => ({
      nav: t.q('main nav .item-count').length > 0,
      total: !!t.q('#novelwc').length,
      scene: /Scene\s*7/.test(foot()),
      novel: /Novel\s*7/.test(foot()),
      today: /Today/.test(foot())
    }),
    on = { nav: true, total: true, scene: true, novel: true, today: true },
    off = { nav: false, total: false, scene: false, novel: false, today: false };
  assert.deepEqual(seen(), on, 'all counts show by default');
  // The daily goal goes on its own.
  t.ev('showDailyGoal(false)');
  assert.deepEqual(seen(), { ...on, today: false }, 'only Today is gone');
  t.ev('showDailyGoal(true)');
  // Word counts off hides every count on the writing screens, and the goal with them.
  t.ev('showWordCounts(false)');
  assert.deepEqual(seen(), off);
  assert.equal(JSON.parse(t.w.localStorage.getItem('skaldry-prefs')).wc, false, 'the choice is saved');
  t.ev('openRecord(C)');
  assert.ok(!t.q('.chapter-words').length, 'no count on the chapter page');
  t.ev("view='Board';group='Chapters';render()");
  assert.ok(!t.q('.word-total').length, 'none on the Board');
  t.ev("view='Free write';render()");
  assert.ok(!/\d\s*words/.test(t.q('main .stats').map(x => x.textContent).join(' ')), 'none in Free write');
  // Settings offers the goal only while counts show; the View menu grays it out.
  t.ev("openSettings('Writing')");
  const labels = () => t.q('.setb label').map(l => l.firstChild.textContent);
  assert.ok(labels().includes('Word counts') && !labels().includes('Daily goal'));
  const sel = t.q('.setb label').find(l => l.firstChild.textContent === 'Word counts').querySelector('select');
  sel.value = 'show';
  sel.dispatchEvent(new t.w.Event('change', { bubbles: true }));
  assert.ok(labels().includes('Daily goal'), 'Daily goal returns with word counts');
  t.ev('closeDialog()');
  // Stats still count with everything hidden.
  t.ev("showWordCounts(false);view='Stats';render()");
  assert.ok(/\d/.test(t.q('.screen')[0].textContent), 'Writing statistics still show numbers');
});
const sceneFile = files => Object.keys(files).find(f => /manuscript\/.*\/01 Dawn\.md$/.test(f));
const bookWithScene = async () => {
  const files = project();
  const t = boot({ files, project: '/home/u/Book' });
  await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'One'});window.S=createRecord('scene',{name:'Dawn',parent:C,text:'Start.'});writeAllRecords()");
  await t.wait(1000);
  return { t, files, file: sceneFile(files) };
};
test('the file on disk keeps up while typing never pauses (#70)', async () => {
  const { t, files, file } = await bookWithScene();
  // A key every 100 ms for two seconds, so there is never a pause long enough to end the burst.
  let mid = 0;
  for (let i = 1; i <= 20; i++) {
    t.ev("setField(S,'text','Start." + ' word'.repeat(i) + "')");
    await t.wait(100);
    if (i === 10) mid = files[file].split(' word').length - 1;
  }
  assert.ok(mid >= 3, 'the file had new words while typing went on, found ' + mid);
  assert.equal(t.ev('status'), 'Saving', 'the status stays steady while typing');
  await t.wait(900);
  assert.equal(files[file].split(' word').length - 1, 20, 'every word is on disk after a pause');
  assert.equal(t.ev('status'), 'Saved');
  assert.ok(!Object.keys(files).some(f => f.endsWith('.tmp')), 'no temporary files stay behind');
});
test('deleting a passage bit by bit still keeps the text from before the cut (#70)', async () => {
  const { t, files } = await bookWithScene();
  const long = Array.from({ length: 100 }, (_, i) => 'w' + i).join(' ');
  t.ev("setField(S,'text','" + long + "');writeAllRecords()");
  await t.wait(100);
  for (let n = 95; n >= 20; n -= 5) {
    t.ev("setField(S,'text','" + long.split(' ').slice(0, n).join(' ') + "')");
    await t.wait(100);
  }
  await t.wait(900);
  const cut = (await t.ev('loadVersions(S)')).filter(v => v.label === 'Before a large cut');
  assert.equal(cut.length, 1);
  assert.equal(cut[0].text, long);
  // The same goes for a cut that is the first thing done after opening the project.
  t.ev("setField(S,'text','" + long + "');writeAllRecords()");
  await t.wait(900);
  const again = boot({ files, project: '/home/u/Book' });
  await again.ready();
  const id = again.ev("recordsOf('scene')[0].id");
  again.ev("setField('" + id + "','text','')");
  await again.wait(900);
  const first = (await again.ev("loadVersions('" + id + "')")).filter(v => v.label === 'Before a large cut');
  assert.equal(first[0].text, long);
  assert.equal(first.length, 2);
});
test('a failed save is tried again on its own (#70)', async () => {
  const { t, files, file } = await bookWithScene();
  t.ev("window.realWrite=__TAURI__.fs.writeTextFile;__TAURI__.fs.writeTextFile=async()=>{throw new Error('disk full')}");
  t.ev("setField(S,'text','Kept safe.')");
  await t.wait(900);
  assert.match(t.ev('status'), /^Not saved yet/);
  t.ev('saveNow()');
  await t.wait(50);
  assert.match(t.ev('status'), /^Not saved yet/, 'Ctrl+S does not claim a save that failed');
  assert.match(files[file], /Start\./, 'the old file is untouched');
  t.ev('__TAURI__.fs.writeTextFile=realWrite');
  await t.wait(2600);
  assert.match(files[file], /Kept safe\./);
  assert.equal(t.ev('status'), 'Saved');
});
test('a save falls back to writing in place when the file cannot be swapped (#70)', async () => {
  const { t, files, file } = await bookWithScene();
  t.ev("const swap=__TAURI__.fs.rename;__TAURI__.fs.rename=async(a,b)=>{if(a.endsWith('.tmp'))throw new Error('in use');return swap(a,b)}");
  t.ev("setField(S,'text','Written in place.')");
  await t.wait(900);
  assert.match(files[file], /Written in place\./);
  assert.ok(!Object.keys(files).some(f => f.endsWith('.tmp')));
});
test('coming back to the window never replaces newer writing with an older file (#70)', async () => {
  const { t, files, file } = await bookWithScene();
  // Reading the project is slow, as on a cloud drive, and the writer types and is saved meanwhile.
  t.ev("window.realRead=__TAURI__.fs.readTextFile;__TAURI__.fs.readTextFile=async p=>{const v=await realRead(p);await new Promise(r=>setTimeout(r,300));return v}");
  const sync = t.ev('syncFromDisk()');
  await t.wait(50);
  t.ev("setField(S,'text','Typed during the read.');window.N=createRecord('scene',{name:'Dusk',parent:C,text:'New.'})");
  await sync;
  await t.wait(900);
  assert.equal(t.ev('records[S].text'), 'Typed during the read.');
  assert.equal(t.ev('records[N].text'), 'New.');
  assert.match(files[file], /Typed during the read\./);
  // A read that fails part way leaves saves going to the same files.
  t.ev("__TAURI__.fs.readTextFile=async p=>{if(/Dawn/.test(p))throw new Error('offline');return realRead(p)}");
  await t.ev('syncFromDisk()');
  t.ev("setField(S,'text','After the failed read.')");
  await t.wait(1800);
  assert.match(files[file], /After the failed read\./);
  assert.equal(Object.keys(files).filter(f => /Dawn/.test(f)).length, 1, 'no second copy of the scene');
  // Changes made in another program still come in.
  t.ev('__TAURI__.fs.readTextFile=realRead');
  files[file] = files[file].replace('After the failed read.', 'Edited elsewhere.');
  await t.ev('syncFromDisk()');
  assert.equal(t.ev('records[S].text'), 'Edited elsewhere.');
});
test('custom fields and book names save as they are typed (#70)', async () => {
  const { t } = await bookWithScene();
  t.ev("projectSettings().fields={scene:[{id:'f1',name:'Mood',kind:'text'}]};window.B=createRecord('book',{name:'Book One'});projectSettings().series=true");
  t.ev("document.body.append(h('div',{className:'tst'},customFieldsSection(records[S]),projectTab(()=>{})))");
  const mood = t.q('.tst label').find(l => /^Mood/.test(l.textContent)).querySelector('input');
  t.type(mood, 'Uneasy');
  assert.equal(t.ev('records[S].fields.f1'), 'Uneasy');
  const name = t.q('.tst .book-line input')[0];
  t.type(name, 'Book 1');
  assert.equal(t.ev('records[B].name'), 'Book 1');
  t.type(name, '');
  assert.equal(t.ev('records[B].name'), 'Book 1', 'an empty box never blanks the name');
});
test('closing the window saves the last words first (#70)', async () => {
  const { t, files, file } = await bookWithScene();
  const long = 'word '.repeat(100).trim();
  t.ev("setField(S,'text','" + long + "');writeAllRecords()");
  await t.wait(100);
  t.ev("setField(S,'text','The last words.');rename(S,'Dawn chorus')");
  assert.equal(await t.ev('__TAURI__.window.getCurrentWindow().close()'), true, 'the window closes');
  // Nothing is waited for from here on: this is what is on disk as the window goes.
  assert.ok(!files[file], 'the file already has its new name');
  assert.match(files[file.replace('Dawn', 'Dawn chorus')], /The last words\./);
  const versions = Object.keys(files).filter(f => f.startsWith('/home/u/Book/.skaldry/versions/' + t.w.S + '/'));
  assert.ok(versions.some(f => /Before a large cut/.test(files[f])), 'the text from before the cut is kept');
});
test('closing asks first when the last changes cannot be saved (#70)', async () => {
  const { t, files, file } = await bookWithScene();
  t.ev("window.realWrite=__TAURI__.fs.writeTextFile;__TAURI__.fs.writeTextFile=async()=>{throw new Error('disk full')}");
  t.ev("window.asked=0;window.answer='Keep open';__TAURI__.dialog.message=async()=>{asked++;return answer};setField(S,'text','Unsaved words.')");
  const close = () => t.ev('__TAURI__.window.getCurrentWindow().close()');
  const first = close();
  assert.equal(await close(), false, 'a second click while saving does nothing');
  assert.equal(await first, false, 'Keep open keeps the window');
  assert.equal(t.w.asked, 1);
  t.w.answer = 'Close anyway';
  assert.equal(await close(), true, 'Close anyway closes it');
  // Try again saves and closes once the drive is back.
  const back = await bookWithScene();
  back.t.ev("window.realWrite=__TAURI__.fs.writeTextFile;__TAURI__.fs.writeTextFile=async()=>{throw new Error('unplugged')}");
  back.t.ev("__TAURI__.dialog.message=async()=>{__TAURI__.fs.writeTextFile=realWrite;return 'Try again'};setField(S,'text','Saved on the second try.')");
  assert.equal(await back.t.ev('__TAURI__.window.getCurrentWindow().close()'), true);
  assert.match(back.files[back.file], /Saved on the second try\./);
  // A drive that never answers can't hold the window open, and neither can a dialog that fails.
  const stuck = await bookWithScene();
  stuck.t.ev("__TAURI__.fs.writeTextFile=()=>new Promise(()=>{});__TAURI__.dialog.message=async()=>{throw new Error('no dialog')};setField(S,'text','Stuck.')");
  assert.equal(await stuck.t.ev('__TAURI__.window.getCurrentWindow().close()'), true);
  assert.match(files[file], /Start\./);
});
test('windows are allowed to close once Skaldry has saved (#70)', async () => {
  // Skaldry closes its own windows after saving. Without this permission they could not close at all.
  const file = require('path').join(__dirname, '..', 'src-tauri', 'capabilities', 'default.json');
  assert.ok(JSON.parse(require('fs').readFileSync(file, 'utf8')).permissions.includes('core:window:allow-destroy'));
  const start = boot();
  await start.ready();
  assert.equal(await start.ev('__TAURI__.window.getCurrentWindow().close()'), true, 'the start screen closes');
});
test('a drive that goes away and comes back loses nothing (#70)', async () => {
  const { t, files, file } = await bookWithScene();
  const away = {};
  for (const f of Object.keys(files).filter(f => f.startsWith('/home/u/Book'))) {
    away[f] = files[f];
    delete files[f];
  }
  t.ev("window.realMkdir=__TAURI__.fs.mkdir;__TAURI__.fs.mkdir=async()=>{throw new Error('no drive')};setField(S,'text','Typed while it was away.')");
  await t.wait(900);
  await t.ev('syncFromDisk()');
  assert.equal(t.ev("recordsOf('chapter').length"), 1, 'the book stays on screen');
  Object.assign(files, away);
  t.ev('__TAURI__.fs.mkdir=realMkdir;saveNow()');
  await t.wait(1000);
  assert.match(files[file], /Typed while it was away\./, 'the scene is saved to its own file');
  assert.equal(Object.keys(files).filter(f => /Dawn/.test(f)).length, 1, 'and only there');
});
test('on a Mac, Command+Shift+V pastes only the words and Redo shows its Mac keys (#84, #85)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' });
  await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Low Tide'});window.S=createRecord('scene',{parent:C,name:'The supply boat',cast:[]});records[S].text='Nora kept one hand on the rail.';openRecord(S)");
  t.ev("window.__ex=[];document.execCommand=(c,u,v)=>{__ex.push([c,v]);return true};window.__TAURI__.core.invoke=async()=>'the harbor'");
  // The same words were just copied in Skaldry with formatting, which this key leaves behind.
  t.ev("lastCopied={plain:'the harbor',passage:{text:'*the harbor*',notes:{},project:''}}");
  const press = (el, keys) => {
      const e = new t.w.KeyboardEvent('keydown', { key: 'V', shiftKey: true, bubbles: true, cancelable: true, ...keys });
      el.focus();
      el.dispatchEvent(e);
      return e.defaultPrevented;
    },
    title = t.q('textarea.title')[0];
  assert.equal(press(title, { ctrlKey: true }), false, 'Windows and Linux paste by themselves');
  assert.equal(t.ev("keyText('Ctrl+Z, Ctrl+Y')"), 'Ctrl+Z, Ctrl+Y');
  Object.defineProperty(t.w.navigator, 'platform', { value: 'MacIntel', configurable: true });
  for (const el of [title, t.q('.prose[data-sid]')[0]]) {
    el.tabIndex = 0;
    if (el !== title) Object.defineProperty(el, 'isContentEditable', { value: true });
    assert.ok(press(el, { metaKey: true }));
    await t.wait(20);
    assert.deepEqual(t.ev('__ex.splice(0)'), [['insertText', 'the harbor']]);
  }
  assert.equal(t.ev("keyText('Ctrl+Z, Ctrl+Y')"), '\u2318Z, \u21e7\u2318Z');
});
test('keys that belong to the web view never reach it (#86)', async () => {
  const { t } = await twoScenes('The lamp. The boat.');
  const press = (key, o = {}, el = t.w.document.body) => {
    const e = new t.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o });
    el.dispatchEvent(e);
    return e.defaultPrevented;
  };
  // F7 is Skaldry's own.
  assert.ok(press('F7') && press('F7', { ctrlKey: true })); assert.equal(t.ev('view'), 'Polish'); t.ev('goBack()');
  const title = t.q('textarea.title')[0], ctrl = { ctrlKey: true }, both = { ctrlKey: true, shiftKey: true };
  for (const el of [t.w.document.body, title]) {
    for (const k of ['F5', 'F3', 'BrowserRefresh']) assert.ok(press(k, {}, el), k);
    assert.ok(press('F5', ctrl, el) && press('r', ctrl, el) && press('R', both, el) && press('j', ctrl, el));
  }
  assert.equal(press('r', {}, title), false, 'plain letters still type');
  // F3 and Ctrl+G open Find, then step through the matches.
  assert.ok(t.q('.findbar input').length);
  t.type(t.q('.findbar input')[0], 'the');
  const at = () => t.q('.fcount')[0].textContent, seen = [at()];
  press('F3'), seen.push(at());
  press('g', ctrl), seen.push(at());
  press('G', both), seen.push(at());
  press('F3', { shiftKey: true }), seen.push(at());
  assert.deepEqual(seen, ['1 of 2', '2 of 2', '1 of 2', '2 of 2', '1 of 2']);
  t.ev('openSettings()');
  assert.ok(press('p', ctrl));
  assert.equal(t.ev('view'), 'Write', 'nothing moves behind an open window');
  t.ev('closeDialog()');
  assert.ok(press('p', ctrl));
  assert.equal(t.ev('view'), 'Pages');
  // The Windows app also turns them off itself, in every window.
  const read = f => require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8');
  assert.ok(JSON.parse(read('src-tauri/tauri.conf.json')).app.windows.every(w => w.browserAcceleratorKeys === false));
  assert.match(read('src/store.js'), /browserAcceleratorKeys: false/);
});
test('a Mac keeps its own keys, and only Command runs commands there (#86)', async () => {
  const { t } = await twoScenes('Rain.');
  const press = (key, o = {}) => {
    const e = new t.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o });
    t.w.document.body.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const menusOpen = () => (press('Alt', { altKey: true }), t.w.document.body.dispatchEvent(new t.w.KeyboardEvent('keyup', { key: 'Alt', bubbles: true })), t.ev('onMenuBar()'));
  // Elsewhere it is Ctrl, and the Windows key does nothing.
  assert.equal(press('k', { metaKey: true }), false);
  assert.ok(press('k', { ctrlKey: true }));
  assert.equal(menusOpen(), true);
  t.ev('hideMenu()');
  Object.defineProperty(t.w.navigator, 'platform', { value: 'MacIntel', configurable: true });
  assert.equal(menusOpen(), false, 'Option types accents');
  // Hide, hide others, full screen, and the text keys.
  const cmd = { metaKey: true };
  assert.equal(press('h', cmd), false);
  assert.equal(press('\u02d9', { ...cmd, altKey: true, code: 'KeyH' }), false);
  assert.equal(press('f', { ...cmd, ctrlKey: true }), false);
  assert.equal(t.q('.findbar').length, 0);
  for (const k of 'aefbnphdklot') assert.equal(press(k, { ctrlKey: true }), false, 'Ctrl+' + k);
  assert.equal(t.ev('view'), 'Write');
  assert.ok(press('f', cmd));
  assert.equal(t.q('.findbar').length, 1);
  assert.ok(press('\u0192', { ...cmd, altKey: true, code: 'KeyF' }));
  assert.equal(t.ev('view'), 'Search');
  assert.equal(t.ev("keyText('Ctrl+H')"), '\u2325\u2318F');
});
test('with a window open, shortcuts wait and typing stays out of the page behind (#87)', async () => {
  const { t } = await twoScenes('The lamp. The boat.');
  const press = (key, o = {}) => {
    const e = new t.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o });
    (t.w.document.activeElement || t.w.document.body).dispatchEvent(e);
    if (key === 'Alt') t.w.document.body.dispatchEvent(new t.w.KeyboardEvent('keyup', { key, bubbles: true }));
    return e.defaultPrevented;
  };
  const state = () => t.ev("JSON.stringify([view,Object.keys(records).length,openMenu,uiState.task,!!uiState.find,prefs.rcol,prefs.rhide,document.querySelectorAll('[role=dialog]').length,document.querySelectorAll('.toast').length])");
  const windows = {
    Settings: 'openSettings()',
    task: "view='Tasks';render();newTask()"
  };
  for (const [name, open] of Object.entries(windows)) {
    t.ev(open);
    const before = state();
    for (const k of ['n', 'o', 'k', 'f', 'h', ',', '1', '2', '[', ']', 'p', 'g']) assert.ok(press(k, { ctrlKey: true }), name + ' Ctrl+' + k);
    for (const k of 'NOMURFSBEG') press(k, { ctrlKey: true, shiftKey: true });
    press('F3'), press('F10'), press('Alt', { altKey: true });
    assert.equal(state(), before, name);
    // Ctrl+Alt is how many keyboards type these.
    for (const k of ['@', '[', '{', '\u20ac']) assert.equal(press(k, { ctrlKey: true, altKey: true }), false, k);
    for (const k of 'xcv') assert.equal(press(k, { ctrlKey: true }), false, 'Ctrl+' + k);
    t.ev("status=''");
    assert.ok(press('s', { ctrlKey: true }));
    await t.wait(30);
    assert.equal(t.ev('status'), 'All changes saved', name);
    press('Escape');
    assert.equal(t.ev('windowOpen()'), false, 'Esc closes ' + name);
  }
  t.ev("view='Write';render()");
  // The cursor moves into the window, and goes back to where it was.
  const ed = t.q('.prose[data-sid]')[0];
  ed.tabIndex = 0;
  Object.defineProperty(ed, 'isContentEditable', { value: true });
  ed.focus();
  t.ev('showAbout()');
  assert.ok(t.w.document.activeElement.matches('.dialog'));
  t.ev('closeDialog()');
  assert.equal(t.w.document.activeElement, ed);
  // On a Mac, Cmd+H, Cmd+M, Cmd+Q and Cmd+W still reach the system.
  Object.defineProperty(t.w.navigator, 'platform', { value: 'MacIntel', configurable: true });
  t.ev('openSettings()');
  const before = state();
  for (const k of 'hmqw') assert.equal(press(k, { metaKey: true }), false, 'Cmd+' + k);
  assert.ok(press('n', { metaKey: true }) && press('2', { metaKey: true }));
  press('\u0192', { metaKey: true, altKey: true, code: 'KeyF' });
  assert.equal(state(), before);
});
test('windows, messages and the @ list show above a task (#87)', () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'app.css'), 'utf8').replace(/\r/g, ''),
    layer = s => +css.match(new RegExp('\\n' + s.replace('.', '\\.') + ' \\{[^}]*z-index: (\\d+)'))[1];
  for (const s of ['.scrim', '.toast', '.mp', '.menu-list.ctx', '.selection-bar']) assert.ok(layer(s) > layer('.sheet-scrim'), s);
  assert.ok(layer('.sheet-scrim') > layer('.findbar'));
});
// jsdom has no isContentEditable, and focuses an editor only if it has a tab stop.
const writeIn = (t, i = 0) => {
  const ed = t.q('.prose[data-sid]')[i];
  t.ev("if(!Object.getOwnPropertyDescriptor(HTMLElement.prototype,'isContentEditable'))Object.defineProperty(HTMLElement.prototype,'isContentEditable',{get(){return !!this.closest('[contenteditable=\"true\"]')}})");
  t.ev("document.querySelectorAll('.prose[data-sid]').forEach(e=>e.tabIndex=0);window.__focus=window.__focus||HTMLElement.prototype.focus;HTMLElement.prototype.focus=function(o){if(this.historyKey)this.tabIndex=0;__focus.call(this,o)}");
  ed.focus();
  return ed;
};
test('Alt on its own goes to the menu bar, and Alt with a letter opens that menu (#88)', async () => {
  const { t } = await twoScenes('Rain.');
  const send = (type, key, o = {}) => {
    const e = new t.w.KeyboardEvent(type, { key, bubbles: true, cancelable: true, ...o });
    t.w.document.activeElement.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const alt = { altKey: true }, menu = () => t.ev('openMenu'), at = () => t.w.document.activeElement,
    tap = between => (send('keydown', 'Alt', alt), between && between(), send('keyup', 'Alt'), menu() || (t.ev('onMenuBar()') ? 'bar' : null));
  const editor = t.q('.prose[data-sid]')[0], scenes = t.ev("recordsOf('scene').length");
  editor.focus();
  assert.equal(tap(), 'bar');
  assert.equal(at().textContent, 'File');
  assert.equal(menu(), null, 'nothing drops down yet');
  assert.equal(tap(), null);
  assert.equal(at().dataset.sid, editor.dataset.sid, 'a second tap goes back to the writing');
  tap();
  send('keydown', 'ArrowRight');
  assert.equal(at().textContent, 'Edit');
  assert.ok(send('keydown', 'Delete') && send('keydown', 'q'), 'other keys do nothing there');
  assert.equal(t.ev("recordsOf('scene').length"), scenes);
  assert.equal(t.q('[role=dialog]').length, 0);
  send('keydown', 'ArrowDown');
  assert.equal(menu(), 'Edit');
  assert.ok(at().closest('.menu-list'));
  send('keydown', 'Escape');
  assert.equal(at().dataset.sid, editor.dataset.sid);
  tap();
  send('keydown', 'o');
  assert.equal(menu(), 'Format');
  assert.equal(tap(), null);
  tap();
  send('keydown', 'Escape');
  assert.equal(at().dataset.sid, editor.dataset.sid, 'Esc goes back to the writing');
  const down = () => t.w.document.body.dispatchEvent(new t.w.Event('pointerdown', { bubbles: true }));
  assert.equal(tap(down), null, 'Alt+click');
  assert.equal(tap(() => (down(), send('keydown', 'Alt', { ...alt, repeat: true }), send('keydown', 'Alt', alt))), null, 'Alt held through a click');
  assert.equal(tap(() => t.w.dispatchEvent(new t.w.Event('blur'))), null, 'Alt+Tab');
  assert.equal(tap(() => t.w.document.body.dispatchEvent(new t.w.Event('wheel', { bubbles: true }))), null, 'Alt and the wheel');
  for (const [k, name] of Object.entries({ f: 'File', e: 'Edit', v: 'View', o: 'Format', h: 'Help' })) {
    assert.equal(tap(() => assert.ok(send('keydown', k, alt))), name);
    // With no text to work on, every Format command is gray.
    if (name !== 'Format') assert.ok(t.w.document.activeElement.closest('.menu-list'), 'the first command has the focus');
    assert.equal(t.q('.menubar button.on')[0].textContent, name);
    assert.equal(t.q('.menubar button.on u')[0].textContent.toLowerCase(), k);
  }
  send('keydown', 'h', alt);
  assert.equal(menu(), null, 'the same letter closes it');
  assert.equal(send('keydown', '\u20ac', { altKey: true, ctrlKey: true }), false);
  t.ev('openSettings()');
  send('keydown', 'f', alt);
  assert.equal(menu(), null, 'not behind a window');
  t.ev('closeDialog()');
  Object.defineProperty(t.w.navigator, 'platform', { value: 'MacIntel', configurable: true });
  assert.equal(send('keydown', 'f', alt), false, 'Option and a letter types on a Mac');
  assert.equal(menu(), null);
  t.ev('drawHeader()');
  assert.equal(t.q('.menubar u').length, 0);
});
test('the cursor comes back after menus, Find, windows and redraws (#88)', async () => {
  const { t } = await twoScenes('The lamp was lit. The boat came.');
  const key = (k, o = {}) => t.w.document.activeElement.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }));
  const ctrl = { ctrlKey: true };
  const at = () => t.ev("isWriting(document.activeElement)?JSON.stringify(cursorIn(document.activeElement).map(s=>s.at)):document.activeElement.className||document.activeElement.tagName");
  const start = () => (writeIn(t), t.ev('{const e=document.activeElement;selectRange(...pointAt(e,{line:0,at:4}),...pointAt(e,{line:0,at:8}))}'));
  const ways = {
    'F10 and Esc': () => (key('F10'), key('ArrowRight'), key('Escape')),
    'a command picked by keyboard': () => (key('F10'), [...t.q('.menu-list button')].find(b => b.textContent.startsWith('Save')).click()),
    'the right panel': () => key(']', ctrl),
    Settings: () => (key(',', ctrl), key('Escape')),
    Help: () => (t.ev("view='Help';render()"), key('Escape')),
    'the search box': () => (key('k', ctrl), key('Escape')),
    'Find with no match': () => (key('f', ctrl), t.type(t.q('.findbar input')[0], 'zebra'), key('Escape'))
  };
  for (const [name, way] of Object.entries(ways)) {
    start();
    way();
    assert.equal(at(), '[4,8]', name);
  }
  start();
  key('f', ctrl);
  t.type(t.q('.findbar input')[0], 'boat');
  key('Escape');
  assert.equal(at(), '[26,26]', 'right after the match, with nothing selected');
  // Another scene doesn't take the cursor, and a window keeps it out of the page behind.
  start();
  t.ev("openRecord(scenes().find(s=>s.id!==uiState.Write).id)");
  assert.equal(at(), 'BODY');
  start();
  t.ev('openSettings();render()');
  assert.ok(!t.w.document.activeElement.closest('main'));
  t.ev('closeDialog()');
  // A new comment has the cursor even when the right panel was hidden.
  t.ev("setPref('rhide',true);render()");
  start();
  t.ev('addComment()');
  await t.wait(60);
  assert.ok(t.w.document.activeElement.matches('.comment-text'));
});
test('Find looks through the whole Board, Outline, Timeline and Tasks (#89)', async () => {
  const { t } = await twoScenes('Rain.');
  t.ev("records[S].name='The supply boat';records[S].synopsis='The boat is late.';createRecord('event',{name:'Boat race',start:3});createRecord('task',{name:'Paint the boat'})");
  const count = (view, q) => t.ev(`(() => {closeFind();view='${view}';render();openFind();const i=document.querySelector('.findbar input');i.value='${q}';i.dispatchEvent(new Event('input',{bubbles:true}));return document.querySelector('.fcount').textContent})()`);
  assert.equal(count('Board', 'boat'), '1 of 2', 'the title and the summary on the card');
  assert.equal(t.q('.find-box-now').length, 1);
  assert.equal(count('Outline', 'supply'), '1 of 1');
  assert.equal(count('Timeline', 'race'), '1 of 1');
  assert.equal(count('Tasks', 'paint'), '1 of 1');
  assert.equal(count('Tasks', 'add column'), 'No matches', 'buttons are left out');
  assert.equal(count('Board', 'zebra'), 'No matches');
  t.ev('closeFind()');
  assert.equal(t.q('.find-box').length, 0);
});

test('the Edit menu cuts, copies, pastes and selects, and Ctrl+A stays inside the text (#89)', async () => {
  const { t } = await twoScenes('Rain fell.');
  t.ev("openMenu='Edit';drawHeader()");
  const items = t.q('.menu-list button').map(b => b.firstChild.textContent);
  assert.deepEqual(items.slice(0, 6), ['Undo', 'Redo', 'Cut', 'Copy', 'Paste', 'Select all']);
  const cut = t.q('.menu-list button')[2];
  assert.ok(cut.disabled);
  assert.equal(cut.title, 'Select some text first');
  t.ev('hideMenu()');
  const all = el => {
    const e = new t.w.KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true, cancelable: true });
    el.focus();
    el.dispatchEvent(e);
    return e.defaultPrevented;
  };
  assert.ok(all(t.w.document.body), 'nothing to select outside the text');
  assert.ok(all(t.q('nav button')[0]));
  for (const q of ['.prose[data-sid]', 'textarea.title', 'header input']) assert.equal(all(t.q(q)[0]), false, q);
});

test('comments stay plain text (#89)', async () => {
  const { t } = await twoScenes('Rain.');
  t.ev("records[S].comments=[{id:'c1',q:'',text:'Check this',t:1}];prefs.rhide=false;render()");
  const box = t.q('.comment-text')[0];
  box.focus();
  const input = type => {
    const e = new t.w.InputEvent('beforeinput', { inputType: type, bubbles: true, cancelable: true });
    box.dispatchEvent(e);
    return e.defaultPrevented;
  };
  assert.ok(input('formatBold') && input('formatItalic') && input('formatUnderline'));
  assert.equal(input('insertText'), false);
  assert.equal(t.ev('canFormat()'), false);
});

test('the Mac menu bar leaves quitting and undo to Skaldry (#70, #85)', () => {
  // The standard Quit ends the app before the last save, and the standard Undo stops after one step.
  const read = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src-tauri', 'src', f), 'utf8');
  assert.match(read('lib.rs'), /\.menu\(mac_menu::build\)\.on_menu_event\(mac_menu::chosen\)/);
  const menu = read('mac_menu.rs');
  assert.ok(!/\.(quit|undo|redo)\(\)/.test(menu), 'none of the three standard items');
  assert.match(menu, /undoRedo\('\{way\}'\)/);
});
test('deleting a category keeps its entries, and Undo puts everything back (#23)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("defineCategories('char',['Main','Antagonists','Extras']);defineFolders('char','Antagonists',['Harbor','Empty'])");
  t.ev("window.A=createRecord('char',{name:'Nora Bell',cat:'Antagonists',folder:'Harbor',text:'Keeps the light.'});window.B=createRecord('char',{name:'Tomas Reed',cat:'Antagonists'});window.C=createRecord('char',{name:'Ada',cat:'Main'});window.D=createRecord('char',{name:'Felix',cat:'Antagonists'});records[D].trashed=Date.now();saveRecord(D);window.F=createRecord('fact',{name:'The lamp is out',cat:'Antagonists'})");
  t.ev("records.templates={...allTemplates(),'char:Antagonists':'## Motive\\n'};saveRecord('templates');uiState.tt='char';uiState.tcat='Antagonists';saveTemplate('char:Antagonists','## Motive\\n');view='Characters';uiState.Characters=C;render()");
  const heading = c => t.q('nav .nav-group').find(g => g.dataset.cat === c).querySelector('.group-heading'),
    dialog = () => t.q('.dialog')[0],
    press = b => t.q('.dialog button, .toast button').find(x => x.textContent === b).click(),
    onDisk = name => Object.entries(files).find(([p, x]) => typeof x === 'string' && p.includes(name) && p.endsWith('.md'))[1],
    before = t.ev("JSON.stringify([projectSettings().categories,projectSettings().folders])");
  const snapshot = t.ev("JSON.stringify([A,B,C,D,F].map(i=>[records[i].name,records[i].text,records[i].cat,records[i].folder||'',records[i].edited]))");

  // Right-click offers it; Cancel changes nothing.
  heading('Antagonists').dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
  assert.deepEqual(t.q('.menu-list.ctx button span').map(x => x.textContent), ['Rename category', 'Delete category\u2026']);
  t.q('.menu-list.ctx button')[1].click();
  assert.equal(dialog().getAttribute('aria-label'), 'Delete \u201cAntagonists\u201d?');
  assert.match(dialog().textContent, /This category has 2 entries\..*Keep them, without a category.*Its 2 folders are deleted with it\./);
  assert.match(dialog().textContent, /Its template is kept/);
  press('Cancel');
  assert.equal(t.ev("JSON.stringify([projectSettings().categories,projectSettings().folders])"), before);

  // The Delete key on its heading asks about the category, not about the entry that is open.
  heading('Antagonists').focus();
  heading('Antagonists').dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }));
  assert.equal(dialog().getAttribute('aria-label'), 'Delete \u201cAntagonists\u201d?');
  t.ev("uiState.gcol={'char:':true}");
  press('Delete category');
  assert.deepEqual(t.ev("categoriesOf('char')"), ['Main', 'Extras']);
  assert.ok(!t.ev("'Antagonists' in projectSettings().folders.char"), 'its folders go');
  assert.deepEqual(t.ev("[A,B,C,D,F].map(i=>[records[i].cat,records[i].folder||'',!!records[i].trashed])"), [['', '', false], ['', '', false], ['Main', '', false], ['', '', true], ['Antagonists', '', false]], 'only this type leaves it, the Trash included');
  assert.equal(t.ev('records[A].text'), 'Keeps the light.');
  assert.ok(t.q('nav .nav-group[data-cat=""] [data-id]').length === 2, 'the entries show under No category, unfolded');
  assert.match(t.q('.toast')[0].textContent, /Its 2 entries have no category now/);
  assert.equal(t.ev("records.templates['char:Antagonists']"), '## Motive\n', 'the template stays');
  assert.ok(t.ev("'char:Antagonists' in savedTemplates()"), 'and so does the one chosen for new projects');
  assert.equal(t.ev('uiState.tcat'), '', 'the Templates page lets go of it');
  await t.wait(1200);
  assert.match(onDisk('Nora Bell'), /Keeps the light\./);
  assert.ok(!/Antagonists/.test(onDisk('Nora Bell')), 'saved without the category');

  // Undo, with one entry filed elsewhere in the meantime.
  t.ev("setField(B,'cat','Extras')");
  press('Undo');
  assert.equal(t.ev("JSON.stringify([projectSettings().categories,projectSettings().folders])"), before, 'the category is back in its place with its folders');
  assert.equal(t.ev('records[B].cat'), 'Extras', 'a newer choice wins');
  t.ev("setField(B,'cat','Antagonists')");
  assert.equal(t.ev("JSON.stringify([A,B,C,D,F].map(i=>[records[i].name,records[i].text,records[i].cat,records[i].folder||'',records[i].edited]))"), snapshot, 'every entry is as it was, and none counts as edited');

  // After deleting and reopening, the category stays gone and the entries are all there.
  t.ev("deleteCategory('char','Antagonists')");
  await t.wait(1200);
  const again = boot({ files, project: '/home/u/Book' }); await again.ready();
  assert.deepEqual(again.ev("categoriesOf('char')"), ['Main', 'Extras']);
  assert.deepEqual(again.ev("recordsOf('char').map(x=>x.name).sort()"), ['Ada', 'Nora Bell', 'Tomas Reed']);
  assert.equal(again.ev("Object.values(records).filter(x=>x.trashed).length"), 1);
  assert.deepEqual([...t.errors, ...again.errors], []);
});

test('categories can be deleted from Settings, built-in and nested ones too (#23)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("uiState.categoryType='note';window.P=createRecord('note',{name:'Gull Point',cat:'Objects'});window.K=createRecord('note',{name:'The lamp',parent:P,cat:'Objects'});openSettings('Organize')");
  const press = b => t.q('.dialog button, .toast button').find(x => x.textContent === b).click(),
    remove = c => t.q('.category-line button').find(b => b.getAttribute('aria-label') === 'Delete category ' + c).click(),
    listed = () => t.q('.category-line input').map(x => x.value);
  assert.equal(t.q('.category-line button').filter(b => b.textContent === 'Delete').length, listed().length, 'each one can be deleted, entries or not');
  remove('Objects');
  assert.match(t.q('.dialog')[0].textContent, /This category has 2 entries\./, 'an entry nested in another is counted');
  press('Cancel');
  assert.ok(listed().includes('Objects'), 'Cancel returns to the list');
  remove('Objects'); press('Delete category');
  assert.ok(t.q('.dialog .category-list').length && !listed().includes('Objects'), 'Settings comes back without it');
  assert.deepEqual(t.ev('[records[P].cat,records[K].cat,records[K].parent===P]'), ['', '', true], 'nesting is untouched');
  press('Undo');
  assert.ok(listed().includes('Objects'), 'Undo shows in Settings');
  assert.deepEqual(t.ev('[records[P].cat,records[K].cat]'), ['Objects', 'Objects']);
  const gone = listed()[0];
  remove(gone);
  assert.match(t.q('.dialog')[0].textContent, /This category has no entries in it\./);
  press('Delete category'); press('Done');
  assert.ok(!t.ev("categoriesOf('note')").includes(gone), 'a built-in category stays gone');
  // Delete on a folder heading asks about the folder, never the entry that is open.
  t.ev("defineFolders('note','Objects',['Tools']);view='World Notes';uiState['World Notes']=P;render()");
  const folder = t.q('nav .folder-row .group-heading')[0];
  folder.focus();
  folder.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }));
  assert.match(t.q('.dialog')[0].textContent, /^Delete \u201cTools\u201d\?.*no entries in it/);
  assert.deepEqual(t.errors, []);
});
test('renaming a category keeps its place, folders, template and entries', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("defineCategories('char',['Main','Crew','Extras']);defineFolders('char','Crew',['Harbor','Empty']);window.A=createRecord('char',{name:'Nora Bell',cat:'Crew',folder:'Harbor',text:'Keeps the light.'});window.B=createRecord('char',{name:'Felix',cat:'Crew',folder:'Harbor'});records[B].trashed=Date.now();saveRecord(B);window.F=createRecord('fact',{name:'The lamp is out',cat:'Crew'});records.templates={...allTemplates(),'char:Crew':'## Rank\\n','char:Extras':'## Walk-on\\n'};saveRecord('templates');uiState.categoryType='char';openSettings('Organize')");
  const rename = (from, to) => t.choose(t.q('.category-line input').find(x => x.value === from), to),
    listed = () => t.q('.category-line input').map(x => x.value),
    edited = t.ev('records[A].edited');
  rename('Crew', 'Sailors');
  assert.deepEqual(listed(), ['Main', 'Sailors', 'Extras'], 'it stays where it was in the list');
  assert.deepEqual(t.ev("[A,B,F].map(i=>[records[i].cat,records[i].folder||''])"), [['Sailors', 'Harbor'], ['Sailors', 'Harbor'], ['Crew', '']], 'entries stay in their folders, and other types are left alone');
  assert.deepEqual(t.ev("projectSettings().folders.char"), { Sailors: ['Harbor', 'Empty'] }, 'an empty folder comes along too');
  assert.equal(t.ev("records.templates['char:Sailors']"), '## Rank\n');
  assert.equal(t.ev('records[A].edited'), edited, 'a rename is not an edit of the entry');
  // Taking another category's name is refused, so neither template is lost.
  rename('Sailors', 'Extras');
  assert.match(t.q('.toast')[0].textContent, /already a category called/);
  assert.deepEqual(listed(), ['Main', 'Sailors', 'Extras']);
  assert.equal(t.ev("records.templates['char:Extras']"), '## Walk-on\n');
  await t.wait(1200);
  const again = boot({ files, project: '/home/u/Book' }); await again.ready();
  assert.deepEqual(again.ev("categoriesOf('char')"), ['Main', 'Sailors', 'Extras'], 'the old name does not come back');
  const nora = again.ev("recordsOf('char').find(x=>x.name==='Nora Bell')");
  assert.deepEqual([nora.cat, nora.folder, nora.text], ['Sailors', 'Harbor', 'Keeps the light.']);
  assert.deepEqual([...t.errors, ...again.errors], []);
});
test('categories and folders can be renamed in the sidebar, by menu, double-click and F2', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  const heading = s => t.q('nav ' + s + ' > .group-row .group-heading')[0],
    items = () => t.q('.menu-list.ctx button span').map(x => x.textContent),
    pick = name => t.q('.menu-list.ctx button').find(b => b.textContent.startsWith(name)).click(),
    fire = (el, kind, type, o = {}) => { const e = new t.w[kind](type, { bubbles: true, cancelable: true, ...o }); el.dispatchEvent(e); return e; },
    answer = (name, key) => { const box = t.q('nav input.rename-input')[0]; assert.equal(t.w.document.activeElement, box); box.value = name; fire(box, 'KeyboardEvent', 'keydown', { key }); };
  for (const type of ['char', 'plot', 'place', 'note', 'fact', 'research']) {
    t.ev("defineCategories('" + type + "',['Harbor','Lamp room']);createRecord('" + type + "',{name:'One',cat:'Harbor'});createRecord('" + type + "',{name:'Two'});view=VIEWS['" + type + "'];render()");
    fire(heading('[data-cat="Harbor"]'), 'MouseEvent', 'contextmenu');
    assert.deepEqual(items(), ['Rename category', 'Delete category\u2026'], type + ': right-click');
    t.q('nav [data-cat="Harbor"] .group-menu')[0].click();
    assert.deepEqual(items(), ['Rename category', 'Delete category\u2026'], type + ': the button on the heading');
    t.ev('closeContextMenu()');
    const none = fire(heading('[data-cat=""]'), 'MouseEvent', 'contextmenu');
    assert.ok(none.defaultPrevented && !t.q('.menu-list.ctx').length && !t.q('nav [data-cat=""] .group-menu').length, type + ': No category has no menu, ours or the web view\u2019s');
  }
  t.ev("defineFolders('char','Harbor',['Crew']);setField(recordsOf('char')[0].id,'folder','Crew');view='Characters';render()");
  t.q('nav [data-cat="Harbor"] .group-menu')[0].click(); pick('Rename category'); answer('Pier', 'Enter');
  assert.deepEqual(t.ev("[categoriesOf('char'),recordsOf('char')[0].cat,recordsOf('char')[0].folder]"), [['Pier', 'Lamp room'], 'Pier', 'Crew']);
  fire(heading('[data-cat="Lamp room"]'), 'KeyboardEvent', 'keydown', { key: 'Tab' });
  heading('[data-cat="Lamp room"]').focus(); t.key('F2'); answer('Lantern room', 'Escape');
  assert.deepEqual(t.ev("categoriesOf('char')"), ['Pier', 'Lamp room'], 'Esc keeps the old name');
  // A real double-click arrives as two clicks, with the list redrawn between them.
  const twice = s => [1, 2].forEach(detail => fire(heading(s), 'MouseEvent', 'click', { detail }));
  twice('[data-cat="Lamp room"]'); answer('Lantern room', 'Enter');
  assert.deepEqual(t.ev("categoriesOf('char')"), ['Pier', 'Lantern room']);
  twice('[data-folder="Crew"]'); answer('Night crew', 'Enter');
  assert.deepEqual(t.ev("[foldersOf('char','Pier'),recordsOf('char')[0].folder]"), [['Night crew'], 'Night crew']);
  assert.ok(t.q('nav [data-folder="Night crew"] [data-id]').length, 'the folder is still open');
  fire(heading('[data-folder="Night crew"]'), 'MouseEvent', 'contextmenu'); assert.deepEqual(items(), ['Rename folder', 'Delete folder\u2026']);
  t.q('nav [data-folder="Night crew"] .group-menu')[0].click(); assert.deepEqual(items(), ['Rename folder', 'Delete folder\u2026']);
  assert.deepEqual(t.errors, []);
});

test('the web view\u2019s own right-click menu shows only where you type', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.S=createRecord('scene',{parent:createRecord('chapter',{name:'One'}),name:'A',text:'Rain.'});openRecord(S)");
  const blocked = el => { t.ev('closeContextMenu()'); const e = new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 }); el.dispatchEvent(e); return e.defaultPrevented; };
  assert.ok(!blocked(t.q('.prose[data-sid]')[0]), 'a scene keeps it, for spelling suggestions');
  // It leaves a misspelled word selected when it closes, and the next right-click there gets it again. Words
  // selected by hand get Skaldry's.
  const prose = t.q('.prose[data-sid]')[0], down = button => prose.dispatchEvent(new t.w.MouseEvent('pointerdown', { bubbles: true, button })), pick = () => t.ev("getSelection().selectAllChildren(document.querySelector('.prose[data-sid]'))");
  t.ev('getSelection().removeAllRanges()'); down(2); assert.ok(!blocked(prose)); pick(); down(2); assert.ok(!blocked(prose), 'the same word again');
  down(0); pick(); down(2); assert.ok(blocked(prose)); assert.ok(t.q('.menu-list.ctx button').length > 4); t.ev('closeContextMenu();getSelection().removeAllRanges()');
  // Titles and other short boxes get Skaldry's own, and the cursor stays in them.
  const buttons = () => t.q('.menu-list.ctx button'), names = () => buttons().map(b => b.firstChild.textContent), off = () => buttons().filter(b => b.disabled).map(b => b.firstChild.textContent),
    press = key => { const e = new t.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }); t.w.document.activeElement.dispatchEvent(e); return e.defaultPrevented; };
  const title = t.q('textarea.title')[0], edits = ['Cut', 'Copy', 'Paste', 'Select all'];
  title.setSelectionRange(0, 0); assert.ok(blocked(title)); assert.deepEqual(names(), edits); assert.deepEqual(off(), ['Cut', 'Copy'], 'nothing to cut or copy yet');
  // The arrow keys pass over what is grayed out, and Enter takes the marked choice without leaving the title.
  assert.ok(press('ArrowDown') && press('ArrowDown') && press('Enter')); assert.equal(buttons().length, 0); assert.equal(t.w.document.activeElement, title); assert.deepEqual([title.selectionStart, title.selectionEnd], [0, title.value.length]);
  assert.ok(blocked(title)); assert.deepEqual(off(), []); assert.ok(press('Escape')); assert.equal(buttons().length, 0); assert.equal(t.w.document.activeElement, title);
  assert.ok(blocked(title)); assert.ok(!press('x'), 'any other key goes to the title'); assert.equal(buttons().length, 0);
  assert.ok(blocked(t.q('header input')[0])); assert.deepEqual(names(), edits);
  // Renaming in the sidebar saves when the cursor leaves, so the menu must not take it.
  t.ev('startRename(document.querySelector(`nav [data-id]`))'); const box = t.q('input.rename-input')[0]; assert.ok(blocked(box)); press('ArrowUp'); assert.ok(box.isConnected); assert.equal(t.w.document.activeElement, box); press('Escape'); assert.ok(box.isConnected, 'Esc closes only the menu'); press('Escape'); assert.ok(!box.isConnected);
  t.ev("view='Board';render()"); assert.ok(blocked(t.q('.card textarea[data-one-line]')[0])); assert.deepEqual(names(), edits); t.ev('closeContextMenu();openRecord(S)');
  for (const s of ['header', 'main', '.rail', 'body']) assert.ok(blocked(t.q(s)[0]), s);
  assert.equal(t.q('.menu-list.ctx').length, 0);
  // Text selected outside an editor can still be copied.
  t.ev("view='Help';render();getSelection().selectAllChildren(document.querySelector('.screen li, .screen p'))");
  assert.ok(blocked(t.q('.screen li, .screen p')[0]));
  assert.deepEqual(t.q('.menu-list.ctx button span').map(x => x.textContent), ['Copy']);
});
test('F5 reloads the window in development only, once everything is saved', async () => {
  const press = t => { const e = new t.w.KeyboardEvent('keydown', { key: 'F5', bubbles: true, cancelable: true }); t.w.document.body.dispatchEvent(e); return e.defaultPrevented; };
  for (const [url, dev] of [['http://127.0.0.1:1430/', true], ['http://tauri.localhost/', false], ['https://tauri.localhost/', false]]) {
    const t = boot({ files: project(), project: '/home/u/Book', url }); await t.ready();
    t.ev('window.reloads=0;reloadWindow=()=>reloads++');
    assert.ok(press(t), 'the web view never reloads by itself');
    assert.equal(t.w.reloads, dev ? 1 : 0, url);
  }
  // The last words reach the disk first.
  const files = project(), t = boot({ files, project: '/home/u/Book', url: 'http://127.0.0.1:1430/' }); await t.ready();
  t.ev("window.S=createRecord('scene',{parent:createRecord('chapter',{name:'One'}),name:'A',text:'Rain.'})");
  assert.ok(t.ev('hasUnsaved()'));
  t.w.eval('window.done=reloadWindow().catch(()=>{})'); await t.w.done;
  assert.ok(!t.ev('hasUnsaved()') && Object.entries(files).some(([p, x]) => /A\.md$/.test(p) && /Rain\./.test(x)));
  // A failed save keeps the window as it is.
  t.ev('finishSaving=async()=>false'); t.w.eval('window.done=reloadWindow()'); await t.w.done;
  assert.match(t.q('.toast')[0].textContent, /Not reloaded/);
});
test('deleting a folder asks where its entries go, and Undo puts everything back', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("defineCategories('note',['Town','Coast']);defineFolders('note','Town',['Docks','Market','Hill']);defineFolders('note','Coast',['Caves']);window.A=createRecord('note',{name:'Gull Point',cat:'Town',folder:'Market',text:'A lamp.'});window.B=createRecord('note',{name:'The stalls',cat:'Town',folder:'Market'});window.C=createRecord('note',{name:'The old lamp',parent:A,cat:'Town',folder:'Market'});window.D=createRecord('note',{name:'Thrown out',cat:'Town',folder:'Market'});records[D].trashed=5;saveRecord(D);window.F=createRecord('note',{name:'Elsewhere',cat:'Town',folder:'Hill'});view='World Notes';uiState['World Notes']=A;render()");
  const state = () => t.ev("JSON.stringify([A,B,C,D,F].map(i=>[records[i].cat,records[i].folder||'',records[i].parent===A,records[i].trashed||0,records[i].text,records[i].edited]).concat([projectSettings().folders.note]))"),
    places = () => t.ev("[A,B].map(i=>[records[i].cat,records[i].folder||''].join('/'))"),
    press = name => t.q('.dialog button, .toast button').find(b => b.textContent === name).click(),
    ask = () => { t.q('nav [data-folder="Market"] .group-menu')[0].click(); t.q('.menu-list.ctx button').find(b => b.textContent.startsWith('Delete folder')).click(); },
    pick = label => t.choose(t.q('.dialog select')[0], t.q('.dialog option').find(o => o.textContent === label).value),
    before = state();
  ask();
  assert.match(t.q('.dialog')[0].textContent, /This folder has 3 entries\./, 'one nested in another is counted, one in the Trash is not');
  assert.deepEqual(t.q('.dialog option').map(o => o.textContent), ['Keep them in \u201cTown\u201d, without a folder', 'Move them to \u201cDocks\u201d', 'Move them to \u201cHill\u201d', 'Move them to \u201cCoast\u201d', 'Move them to \u201cCaves\u201d in \u201cCoast\u201d', 'Leave them without a category', 'Move them to the Trash']);
  press('Cancel');
  assert.equal(state(), before, 'Cancel changes nothing');
  for (const [label, place, says] of [
    [null, 'Town/', 'Its 3 entries are still in \u201cTown\u201d.'],
    ['Move them to \u201cHill\u201d', 'Town/Hill', 'Its 3 entries moved to \u201cHill\u201d.'],
    ['Move them to \u201cCoast\u201d', 'Coast/', 'Its 3 entries moved to \u201cCoast\u201d.'],
    ['Move them to \u201cCaves\u201d in \u201cCoast\u201d', 'Coast/Caves', 'Its 3 entries moved to \u201cCaves\u201d.'],
    ['Leave them without a category', '/', 'Its 3 entries have no category now.']
  ]) {
    ask();
    if (label) pick(label);
    press('Delete folder');
    assert.deepEqual(places(), [place, place], says);
    assert.ok(t.q('.toast')[0].textContent.includes(says), t.q('.toast')[0].textContent);
    assert.deepEqual(t.ev("foldersOf('note','Town')"), ['Docks', 'Hill']);
    assert.deepEqual(t.ev("[records[A].trashed,records[B].trashed,records[C].trashed,records[C].parent===A,records[D].folder]"), [undefined, undefined, undefined, true, ''], 'nothing goes to the Trash, and nesting is untouched');
    press('Undo');
    assert.equal(state(), before, 'Undo after: ' + says);
  }
  // To the Trash, with what is nested inside them.
  ask(); pick('Move them to the Trash');
  assert.ok(!t.q('.dialog p.muted')[0].hidden && /restore them from the Trash/.test(t.q('.dialog p.muted')[0].textContent));
  press('Delete folder and entries');
  assert.deepEqual(t.ev("recordsOf('note').map(x=>x.name)"), ['Elsewhere']);
  assert.equal(t.ev("uiState['World Notes']===A"), false, 'the open entry is closed');
  press('Undo');
  assert.equal(state(), before);
  // One restored by hand, or filed elsewhere, is left alone by Undo.
  t.ev("deleteFolder('note','Town','Market',{trash:true});restore(records[B]);applyCategory(records[B],'Coast')");
  t.q('.toast button').find(b => b.textContent === 'Undo').click();
  assert.deepEqual(places(), ['Town/Market', 'Coast/']);
  // After reopening, the folder stays gone and the entries wait in the Trash.
  t.ev("deleteFolder('note','Town','Market',{trash:true})");
  await t.wait(1200);
  const again = boot({ files, project: '/home/u/Book' }); await again.ready();
  assert.deepEqual(again.ev("foldersOf('note','Town')"), ['Docks', 'Hill']);
  assert.deepEqual(again.ev("Object.values(records).filter(x=>x.trashed).map(x=>x.name).sort()"), ['Gull Point', 'The old lamp', 'Thrown out']);
  again.ev("Object.values(records).filter(x=>x.trashed).forEach(restore)");
  assert.deepEqual(again.ev("[foldersOf('note','Town'),recordsOf('note').filter(x=>x.cat==='Town').length]"), [['Docks', 'Hill'], 4], 'restored entries return to the category and do not bring the folder back');
  assert.deepEqual([...t.errors, ...again.errors], []);
});
test('deleting a category offers the same choice for its entries, in the sidebar and in Settings', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("defineCategories('note',['Town','Coast']);defineFolders('note','Town',['Market','Empty']);defineFolders('note','Coast',['Caves']);window.A=createRecord('note',{name:'Gull Point',cat:'Town',folder:'Market',text:'A lamp.'});window.B=createRecord('note',{name:'The stalls',cat:'Town'});window.C=createRecord('note',{name:'The old lamp',parent:A,cat:'Town'});window.D=createRecord('note',{name:'Thrown out',cat:'Town',folder:'Market'});records[D].trashed=5;saveRecord(D);window.F=createRecord('note',{name:'Elsewhere',cat:'Coast'});uiState.categoryType='note';view='World Notes';uiState['World Notes']=A;render()");
  const state = () => t.ev("JSON.stringify([A,B,C,D,F].map(i=>[records[i].cat,records[i].folder||'',records[i].parent===A,records[i].trashed||0,records[i].text,records[i].edited]).concat([foldersOf('note','Town'),foldersOf('note','Coast'),projectSettings().categories.note]))"),
    press = name => t.q('.dialog button, .toast button').find(b => b.textContent === name).click(),
    sidebar = () => { t.q('nav [data-cat="Town"] > .group-row .group-menu')[0].click(); t.q('.menu-list.ctx button').find(b => b.textContent.startsWith('Delete category')).click(); },
    settings = () => { t.ev("openSettings('Organize')"); t.q('.category-line button').find(b => b.getAttribute('aria-label') === 'Delete category Town').click(); },
    pick = label => t.choose(t.q('.dialog select')[0], t.q('.dialog option').find(o => o.textContent === label).value),
    before = state();
  for (const ask of [sidebar, settings]) {
    const inSettings = ask === settings;
    ask();
    assert.match(t.q('.dialog')[0].textContent, /This category has 3 entries\./);
    assert.deepEqual(t.q('.dialog option').map(o => o.textContent), ['Keep them, without a category', 'Move them to \u201cCoast\u201d', 'Move them to \u201cCaves\u201d in \u201cCoast\u201d', 'Move them to the Trash']);
    press('Cancel');
    assert.equal(state(), before);
    assert.equal(t.q('.dialog .category-list').length, inSettings ? 1 : 0, 'Cancel goes back to where it was asked');
    if (inSettings) press('Done');
    for (const [label, places, says] of [
      [null, ['/', '/', '/'], 'Its 3 entries have no category now.'],
      ['Move them to \u201cCoast\u201d', ['Coast/', 'Coast/', 'Coast/'], 'Its 3 entries moved to \u201cCoast\u201d.'],
      ['Move them to \u201cCaves\u201d in \u201cCoast\u201d', ['Coast/Caves', 'Coast/Caves', 'Coast/'], 'Its 3 entries moved to \u201cCaves\u201d.'],
      ['Move them to the Trash', ['/', '/', '/'], 'Its 3 entries moved to the Trash.']
    ]) {
      const trash = /Trash/.test(label || '');
      ask();
      if (label) pick(label);
      if (trash) assert.match(t.q('.dialog p.muted')[0].textContent, /restore them from the Trash, without a category\./);
      press(trash ? 'Delete category and entries' : 'Delete category');
      assert.deepEqual(t.ev("[A,B,C].map(i=>records[i].cat+'/'+(records[i].folder||''))"), places, says);
      assert.deepEqual(t.ev("[A,B,C].map(i=>!!records[i].trashed)"), [trash, trash, trash]);
      assert.deepEqual(t.ev("[records[D].cat,records[D].folder,records[D].trashed,records[C].parent===A]"), ['', '', 5, true]);
      assert.deepEqual(t.ev("categoriesOf('note')"), ['Coast']);
      assert.ok(t.q('.toast')[0].textContent.includes(says), t.q('.toast')[0].textContent);
      assert.equal(t.q('.dialog .category-list').length, inSettings ? 1 : 0);
      press('Undo');
      assert.equal(state(), before, 'Undo after: ' + says);
      if (inSettings) press('Done');
    }
  }
  // After reopening, the category stays gone and the entries wait in the Trash.
  t.ev("deleteCategory('note','Town',{trash:true})");
  await t.wait(1200);
  const again = boot({ files, project: '/home/u/Book' }); await again.ready();
  assert.deepEqual(again.ev("Object.values(records).filter(x=>x.trashed).map(x=>x.name).sort()"), ['Gull Point', 'The old lamp', 'The stalls', 'Thrown out']);
  again.ev("Object.values(records).filter(x=>x.trashed).forEach(restore)");
  assert.deepEqual(again.ev("[categoriesOf('note'),recordsOf('note').length,recordsOf('note').find(x=>x.name==='Gull Point').text]"), [['Coast'], 5, 'A lamp.'], 'restoring them does not bring the category back');
  assert.deepEqual([...t.errors, ...again.errors], []);
});
test('Every entry lists what mentions it and what it mentions, with the sentence (#5)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev(`Object.values(records).forEach(x => { x.trashed = 1; });
    window.N=createRecord('char',{name:'Nora Bell',aliases:['the keeper'],text:'She works for Mrs. Abbot. Tomas Reed taught her. She misses Tomas Reed. Tomas left.'});
    window.T=createRecord('char',{name:'Tomas Reed',text:'# Past\\n\\nHe kept the light. St. Ives knew **Nora** Bell\u2019s father. Nora Bell left.'}); createRecord('char',{name:'Mrs. Abbot'});
    window.P=createRecord('plot',{name:'The logbook',synopsis:'Nora Bell looks for it.'}); window.G=createRecord('place',{name:'Gull Point',text:'See [[nora bell]] and [[Harbour wall]].'});
    createRecord('note',{name:'Lamp oil',text:'The keeper buys it.'}); createRecord('fact',{name:'Who took it',text:'Not Nora Bell.'}); createRecord('research',{name:'Tides',text:'For Nora Bell.'}); window.E=createRecord('event',{name:'The storm',start:0,text:'Nora Bell sees LAMP OIL burn.'});
    createRecord('note',{name:'Unrelated',text:'Noraline, Nora and Bell.'})`);
  await t.wait(1500);
  const before = JSON.stringify(files),
    group = title => t.q('.mention-group').filter(g => g.getAttribute('aria-label') === title).flatMap(g => [...g.querySelectorAll('.mention-row')].map(r => [r.querySelector('.mention-name,span').textContent, r.querySelector('small').textContent, r.lastChild.textContent])),
    bold = () => t.q('.mention-quote strong').map(x => x.textContent);
  t.ev('goToRecord(records[N])');
  assert.deepEqual(group('Mentioned by').slice(0, 3), [
    ['Tomas Reed', 'Character \u00b7 2 mentions', 'St. Ives knew Nora Bell\u2019s father.'],
    ['The logbook', 'Plot', 'Nora Bell looks for it.'],
    ['Gull Point', 'Location', 'See Nora Bell and Harbour wall.']
  ]);
  const more = () => t.q('.mention-group > .small-button')[0];
  assert.equal(more().textContent, 'Show 2 more'); more().click(); assert.equal(more().textContent, 'Show fewer');
  assert.deepEqual(group('Mentioned by').map(r => r[0]).sort(), ['Gull Point', 'Lamp oil', 'The logbook', 'The storm', 'Tides', 'Tomas Reed', 'Who took it']);
  assert.deepEqual(group('Mentions'), [['Tomas Reed', 'Character \u00b7 2 mentions', 'Tomas Reed taught her.'], ['Mrs. Abbot', 'Character', 'She works for Mrs. Abbot.']]);
  assert.ok(bold().includes('Nora Bell') && bold().includes('Mrs. Abbot'));
  // A name with a link but no entry can be made from here.
  t.q('.mention-name').find(b => b.textContent === 'Gull Point').click();
  assert.equal(t.ev('view'), 'Locations');
  assert.deepEqual(group('Mentions'), [['Nora Bell', 'Character', 'See Nora Bell and Harbour wall.'], ['Harbour wall', 'No entry with this name', 'Create Harbour wall']]);
  // An event has the section too, in the Timeline.
  t.ev('goToRecord(records[E])'); assert.deepEqual(group('Mentions').map(r => [r[0], r[2]]), [['Nora Bell', 'Nora Bell sees LAMP OIL burn.'], ['Lamp oil', 'Nora Bell sees LAMP OIL burn.']]);
  await t.wait(1500);
  assert.equal(JSON.stringify(files), before, 'looking changes no file');
  t.ev('goToRecord(records[G])'); t.q('.mention-row button').find(b => /^Create/.test(b.textContent)).click();
  assert.deepEqual([t.ev("records[uiState['World Notes']].name"), group('Mentioned by').map(r => r[0])], ['Harbour wall', ['Gull Point']]);
  // Typing brings the lists up to date a moment later, and the page keeps the cursor.
  t.ev("goToRecord(records[P]); window.__ed=document.querySelector('main [contenteditable]'); __ed.focus(); __ed.innerHTML='<div>Mrs. Abbot has it.</div>'; __ed.dispatchEvent(new Event('input',{bubbles:true}))");
  await t.wait(700);
  assert.deepEqual(group('Mentions').map(r => r[0]), ['Nora Bell', 'Mrs. Abbot']);
  assert.ok(t.ev('__ed.isConnected && document.activeElement===__ed'));
  assert.deepEqual(t.errors, []);
});
test('An entry lists its scenes and marks where it is absent, in scenes or chapters (#5)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`Object.values(records).forEach(x => { x.trashed = 1; });
    window.N=createRecord('char',{name:'Nora'}); window.A=createRecord('char',{name:'Ada'}); const P=createRecord('plot',{name:'The logbook'}), Q=createRecord('plot',{name:'Torn pages',parent:P}); window.P=P; window.G=createRecord('place',{name:'Gull Point'}); const H=createRecord('place',{name:'The jetty',parent:G});
    const S=[['One',['Nora. Nora.','Rain.']],['Two',['Rain.','Rain.']],['Three',['','']],['Four',['Rain.']],['Five',['Rain.','Then Nora came.']],['Six',['Rain.']]]
      .map(([name,texts],i)=>{const parent=createRecord('chapter',{name,order:i+1}); return texts.map((text,k)=>createRecord('scene',{parent,text,name:name+' '+(k+1),order:k+1,cast:[]}))});
    linkRecords(S[0][1],'char',A,true); setPov(S[3][0],A); setField(S[1][0],'plots',[Q]); setField(S[1][1],'loc',H); window.F=createRecord('fact',{name:'Who',known:{x:S[1][0],y:'start'}});
    window.L=createRecord('scene',{parent:'',name:'Loose',text:'Nora.',cast:[]}); setPref('mgapin','scene'); setPref('mgap',3)`);
  const group = () => t.q('.mention-group').find(g => g.getAttribute('aria-label') === 'Scenes'),
    lines = who => { t.ev(`goToRecord(records[${who}])`); return group() ? [...group().querySelectorAll('li')].map(x => [...(x.className === 'mention-row' ? x.querySelectorAll('.mention-name,small,.mention-quote') : [x])].map(e => e.textContent).filter(Boolean).join(' | ')) : []; },
    pick = label => { t.ev("uiState.openToolbarMenu='mention-gap'; render()"); t.q('.toolbar-menu[open] .menu-choice').find(b => b.textContent.includes(label)).click(); };
  const first = 'One 1 | I.1 \u00b7 2 mentions | Nora.', last = 'Five 2 | V.2 | Then Nora came.', loose = ['Unassigned', 'Loose | Nora.'];
  assert.deepEqual(lines('N'), [first, 'Absent for 5 scenes', last, ...loose], 'blank scenes are no absence');
  assert.equal(group().querySelector('.mention-group-head').textContent.replace(/Gaps.*/, ''), 'Scenes3Longest gap: 5 scenes');
  assert.equal(t.q('.mention-gap')[0].title, 'From I.2 One 2 to V.1 Five 1');
  // Chapters count only when the entry is in none of their scenes.
  pick('1 chapter'); assert.deepEqual(lines('N'), [first, 'Absent for 2 chapters', last, 'Absent for the last chapter', ...loose]);
  assert.equal(t.q('.mention-gap')[0].title, 'From Two to Four');
  pick('Off'); assert.deepEqual(lines('N'), [first, last, ...loose]); assert.ok(!/Longest/.test(group().textContent));
  // A scene that never names the entry says why it is here.
  assert.deepEqual(lines('A'), ['One 2 | I.2 \u00b7 Linked | Not named in the text.', 'Four 1 | IV.1 \u00b7 Point of view | Not named in the text.']);
  assert.deepEqual(lines('P'), ['Two 1 | II.1 \u00b7 Linked | Not named in the text.']); assert.deepEqual(lines('F'), ['Two 1 | II.1 \u00b7 Linked | Not named in the text.']);
  assert.deepEqual(lines('G'), ['Two 2 | II.2 \u00b7 Set here | Not named in the text.']);
  // A name opens its scene in Write.
  lines('N'); group().querySelector('.mention-name').click(); assert.deepEqual(t.ev('[view, records[uiState.Write].name]'), ['Write', 'One 1']);
  t.ev("goToRecord(records[createRecord('note',{name:'Alone'})])"); assert.match(t.q('.mentions')[0].textContent, /Nothing mentions this yet/);
  assert.deepEqual(t.errors, []);
});
test('Plain names count as mentions with no @, and stop counting when they are taken out (#5)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`Object.values(records).forEach(x => { x.trashed = 1; });
    window.C=createRecord('chapter',{name:'Arrival'}); window.N=createRecord('char',{name:'Nora Bell',aliases:['Keeper','the red lady','O\u2019Dell, J']});
    createRecord('char',{name:'Tomas Reed'}); createRecord('char',{name:'Ida Reed'}); createRecord('place',{name:'Bell Harbor'});
    window.S=createRecord('scene',{parent:C,name:'One',cast:[],text:''});`);
  const count = (text, who = 'N') => t.ev(`setField(S,'text',${JSON.stringify(text)}); mentionsByScene(records[${who}])[0].m`);
  for (const [text, n] of [
    ['Nora Bell left.', 1], ['[[Nora Bell]] left.', 1], ['Nora\u00a0Bell left.', 1], ['Nora left. Bell\u2019s coat.', 0], ['Nora Bell\u2019s coat.', 1], ['NORA BELL!', 1],
    ['Nora **Bell** left.', 1], ['The Keeper left; Keeper\u2019s lamp.', 2], ['The keeper left.', 0], ['The Red Lady. The red lady.', 2],
    ["O'Dell and J left.", 2], ['Noraline and Bellamy left.', 0], ['The bell rang in Bell Harbor.', 0], ['Keeper-to-be and the ex-Keeper.', 0], ['Gone--Keeper--gone.', 1], ['', 0]
  ]) assert.equal(count(text), n, text);
  t.ev("prefs.mci=1"); assert.equal(count('The keeper left.'), 1); t.ev('prefs.mci=0');
  // Only a whole name counts, whatever the type, and the longest one wins.
  t.ev(`window.T=recordsOf('char').find(x=>x.name==='Tomas Reed').id; window.W=createRecord('note',{name:'The Salt Council'}); window.R=createRecord('place',{name:'Iron Gate'}); window.O=createRecord('research',{name:'Lamp'}); window.V=createRecord('event',{name:'The Lamp Festival',start:0});
    window.K=createRecord('note',{name:'Iron Gate Lock'}); createRecord('fact',{name:'Tomas Reed took the logbook'}); createRecord('plot',{name:'Leaving Iron Gate'});`);
  for (const [who, text, n] of [
    ['T', 'Tomas met Reed.', 0], ['T', 'Tomas Reed took the logbook.', 1], ['W', 'Salt for the council.', 0], ['W', 'The salt council met.', 1],
    ['R', 'Iron on the gate.', 0], ['R', 'The Iron Gate lock froze.', 0], ['K', 'The Iron Gate lock froze.', 1], ['R', 'After leaving Iron Gate.', 1],
    ['O', 'The lamp festival. A lamp.', 1], ['O', 'A lamp-lit room.', 0], ['V', 'The lamp festival. A lamp.', 1]
  ]) assert.equal(count(text, who), n, who + ': ' + text);
  // Unassigned scenes are listed, and a character whose name is deleted leaves the scene unless linked.
  t.ev("window.L=createRecord('scene',{parent:'',name:'Loose',cast:[],text:'Nora Bell waited.'}); setField(S,'text',''); goToRecord(records[N])");
  const rows = () => t.q('.mentions li').map(x => x.textContent);
  assert.deepEqual(rows(), ['Unassigned', 'LooseNora Bell waited.']);
  assert.match(t.q('.record-header .stats')[0].textContent, /^1 scene.*First seen Unassigned.*1 mention$/);
  t.ev("setField(L,'text','She waited.'); render()"); assert.deepEqual(rows(), []);
  t.ev("linkRecords(L,'char',N,true); render()"); assert.deepEqual(rows(), ['Unassigned', 'LooseLinkedNot named in the text.']);
  assert.deepEqual(t.errors, []);
});
test('An entry with no scenes says so in place of its counts', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`Object.values(records).forEach(x => { x.trashed = 1; }); window.C=createRecord('chapter',{name:'Arrival'});
    window.N=createRecord('char',{name:'Nora Bell'}); window.K=createRecord('plot',{name:'The missing keeper'}); window.G=createRecord('place',{name:'Gull Point'});`);
  const line = id => { t.ev(`goToRecord(records[${id}])`); return [...t.q('.record-header .stats')[0].children].map(x => x.textContent); };
  for (const id of ['N', 'K', 'G']) assert.deepEqual(line(id), ['Not in any scene yet'], id);
  t.ev("window.S=createRecord('scene',{parent:'',name:'Loose',cast:[N],plots:[K],loc:G,text:'One two three.'})");
  assert.deepEqual(line('N'), ['1 scene', 'First seen Unassigned', '0 mentions']);
  assert.deepEqual(line('K'), ['1 scene', 'First seen Unassigned', '3 words']);
  assert.deepEqual(line('G'), ['1 scene set here', 'First seen Unassigned']);
  t.ev("setField(S,'parent',C)");
  assert.deepEqual(line('N'), ['1 scene', 'First seen Arrival', '0 mentions']);
  assert.deepEqual(line('K'), ['1 scene', 'First seen Arrival', '3 words']);
  assert.deepEqual(line('G'), ['1 scene set here', 'First seen Arrival']);
  assert.deepEqual(t.errors, []);
});
test('Selected lines of a title or heading never shade over each other', () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/app.css'), 'utf8').replace(/\r/g, '');
  const height = family => {
    const faces = css.match(/@font-face \{[^}]*\}/g).filter(f => f.includes(`'${family}'`));
    assert.ok(faces.length, family);
    return Math.max(...faces.map(f => ['ascent', 'descent'].reduce((n, k) => n + Number((f.match(new RegExp(k + '-override: (\\d+)%')) || [0, 100])[1]) / 100, 0)));
  };
  assert.match(css, /--font-display: 'Alegreya Titles',/); assert.match(css, /--font-label: 'Spectral SC',/);
  let seen = 0;
  for (const [, name, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const spacing = Number((body.match(/line-height: ([\d.]+);/) || body.match(/font: [^;]*\/([\d.]+) /) || [])[1]);
    const font = body.includes('var(--font-display)') ? 'Alegreya Titles' : body.includes('var(--font-label)') ? 'Spectral SC' : '';
    if (!font || !spacing || name.includes('data-cap')) continue;
    seen++; assert.ok(spacing >= height(font), name.trim() + ' sets its lines ' + spacing + ' apart');
  }
  assert.ok(seen >= 4, seen + ' rules checked');
});
test('An alias is saved when you leave its box, and commas make several', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.N=createRecord('char',{name:'Nora Bell'}); window.W=createRecord('note',{name:'Lamp oil'})");
  for (const id of ['N', 'W']) {
    t.ev(`goToRecord(records[${id}])`);
    const box = () => t.q('input.chip.add')[0], shown = () => t.q('.chips span.chip').map(x => x.firstChild.textContent);
    box().focus(); box().value = 'Keeper'; box().blur();
    assert.deepEqual([t.ev(`records[${id}].aliases`), shown(), box().value], [['Keeper'], ['Keeper'], '']);
    box().focus(); box().value = 'Red, Keeper, Old Red'; t.ev("document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))");
    assert.deepEqual([t.ev(`records[${id}].aliases`), shown()], [['Keeper', 'Red', 'Old Red'], ['Keeper', 'Red', 'Old Red']]);
    t.q('.chips span.chip button')[0].click(); assert.deepEqual(t.ev(`records[${id}].aliases`), ['Red', 'Old Red']);
  }
  assert.deepEqual(t.errors, []);
});
test('A new character gets its first name as an alias, which follows the name until it is removed (#5)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  for (const [name, short] of [
    ['Nora Bell', 'Nora'], ['Nora', ''], ['The Keeper', 'Keeper'], ['A Stranger', 'Stranger'], ['The Red Lady', 'Red Lady'], ['Sir Edmund Vale', 'Edmund'], ['Dr Ida Marsh', 'Ida'],
    ['Dr. Ida Marsh', 'Ida'], ['CAPT. Ida Marsh', 'Ida'], ['The Lord Captain Edmund Vale', 'Edmund'], ['Mrs. Abbot', 'Abbot'], ['The Captain', ''], ['Lord Captain', ''], ['The', ''], ['', ''],
    ['Lady of the Lake', ''], ['J. R. Reed', ''], ['Old Tom Reed', 'Tom'], ['Vale, Edmund', 'Vale'], ['nora bell', 'nora']
  ]) assert.equal(t.ev(`shortName(${JSON.stringify(name)})`), short, name);
  t.ev(`Object.values(records).forEach(x => { x.trashed = 1; }); window.Old=createRecord('char',{name:'Hal Marsh'}); delete records[Old].firstAlias;
    window.C=createRecord('chapter',{name:'One'}); createRecord('scene',{parent:C,name:'Pier',cast:[],text:'Nora waited.'}); view='Characters'; window.N=createRecord('char'); uiState.Characters=N; render()`);
  const chips = () => t.q('.chips span.chip').map(x => x.firstChild.textContent),
    state = id => t.ev(`[records['${id}'].aliases || [], records['${id}'].firstAlias]`),
    type = v => t.ev(`(()=>{const e=document.querySelector('textarea.title');e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`),
    leave = () => t.ev("(()=>{const e=document.querySelector('textarea.title');e.dispatchEvent(new Event('change',{bubbles:true}));e.blur()})()");
  // Half a name makes no alias; the finished one does, and the scenes catch up.
  type('No'); type('Nora Bell'); assert.deepEqual(state(t.w.N), [[], '']);
  leave(); assert.deepEqual([state(t.w.N), chips()], [[['Nora'], 'Nora'], ['Nora']]);
  await t.wait(600); assert.match(t.q('.mentions')[0].textContent, /Nora waited/);
  // A new name replaces it and leaves the others alone.
  t.ev("setField(N,'aliases',['Nora','Keeper']); render()"); type('Captain Ida Bell'); leave(); assert.deepEqual([state(t.w.N), chips()], [[['Ida', 'Keeper'], 'Ida'], ['Ida', 'Keeper']]);
  type('Ida'); leave(); assert.deepEqual(state(t.w.N), [['Keeper'], '']);
  type('Ida Bell'); leave(); assert.deepEqual(state(t.w.N), [['Ida', 'Keeper'], 'Ida']);
  // Still known after reopening.
  await t.wait(1500); const again = boot({ files, project: '/home/u/Book' }); await again.ready();
  assert.equal(again.ev(`records['${t.w.N}'].firstAlias`), 'Ida');
  // Removed by hand, it stays away.
  t.q('.chips span.chip button')[0].click(); type('Mara Bell'); leave(); assert.deepEqual(state(t.w.N), [['Keeper'], undefined]);
  // A shortcut that leaves the page finishes the name too.
  t.ev("window.G=createRecord('char'); uiState.Characters=G; render()"); type('Tomas Reed'); t.ev("document.activeElement.addEventListener('blur',e=>e.target.dispatchEvent(new Event('change',{bubbles:true}))); view='Board'; render()");
  assert.deepEqual(state(t.w.G), [['Tomas'], 'Tomas']);
  // Shared with another entry, or a character from before this: no alias.
  const second = t.ev("createRecord('char',{name:'Hal Reed'})"); t.ev(`followName('${second}')`); assert.deepEqual(state(second), [[], '']);
  t.ev("rename(Old,'Hugh Marsh'); followName(Old)"); assert.deepEqual(state(t.w.Old), [[], undefined]);
  t.ev(`rename('${second}','Hal Vale'); followName('${second}')`); assert.deepEqual(state(second), [['Hal'], 'Hal']);
  assert.equal(t.ev("'firstAlias' in records[createRecord('note',{name:'Salt Council'})]"), false);
  assert.deepEqual([...t.errors, ...again.errors], []);
});
test('A link made by a point of view goes with it, and one made by hand stays (#5)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev(`Object.values(records).forEach(x => { x.trashed = 1; });
    window.N=createRecord('char',{name:'Nora Bell'}); window.T=createRecord('char',{name:'Tomas Reed'});
    window.C=createRecord('chapter',{name:'Arrival',pov:N}); window.D=createRecord('chapter',{name:'Storm',pov:T}); window.E=createRecord('chapter',{name:'After'});
    window.S=createRecord('scene',{parent:C,name:'One',cast:[],text:''})`);
  const state = () => t.ev("[records[S].cast.map(x=>records[x].name), (records[records[S].pov]||{}).name||'']"),
    pick = v => { t.ev('openRecord(S)'); t.choose(t.q('main label').find(l => l.textContent.startsWith('Point of view')).querySelector('select'), v); };
  assert.deepEqual(state(), [['Nora Bell'], 'Nora Bell']);
  // Another chapter, one with no point of view, and one picked for the scene itself.
  t.ev("setField(S,'parent',D)"); assert.deepEqual(state(), [['Tomas Reed'], 'Tomas Reed']);
  t.ev("setField(S,'parent',E)"); assert.deepEqual(state(), [[], '']);
  pick(t.w.N); assert.deepEqual(state(), [['Nora Bell'], 'Nora Bell']);
  // It is still known after reopening.
  await t.wait(1500);
  const again = boot({ files, project: '/home/u/Book' }); await again.ready();
  assert.equal(again.ev(`records['${t.w.S}'].povCast`), t.w.N);
  pick(t.w.T); assert.deepEqual(state(), [['Tomas Reed'], 'Tomas Reed']);
  // Linked by hand first, or again afterwards, a character stays. So does any link from before this was kept.
  t.ev("linkRecords(S,'char',N,true)"); pick(t.w.N); pick(''); assert.deepEqual(state(), [['Nora Bell'], '']);
  pick(t.w.T); t.ev("linkRecords(S,'char',T,true)"); pick(''); assert.deepEqual(state(), [['Nora Bell', 'Tomas Reed'], '']);
  t.ev('records[S].pov=T; records[S].povOwn=true'); pick(''); assert.deepEqual(state(), [['Nora Bell', 'Tomas Reed'], '']);
  assert.equal(t.ev("'povCast' in records[S]"), false);
  assert.deepEqual([...t.errors, ...again.errors], []);
});
const mapBook = `Object.values(records).forEach(x => { x.trashed = 1; });
    window.N=createRecord('char',{name:'Nora Bell',aliases:['Nora'],text:'She works for Mrs. Abbot.'}); window.T=createRecord('char',{name:'Tomas Reed',text:'He taught Nora.'}); window.A=createRecord('char',{name:'Mrs. Abbot'});
    window.P=createRecord('plot',{name:'The logbook',color:'#3f6b70'}); window.Q=createRecord('plot',{name:'The torn pages',parent:P,color:'#9a4a3a'});
    window.G=createRecord('place',{name:'Gull Point',text:'See [[tomas reed]].'}); window.L=createRecord('note',{name:'Lamp oil'}); window.E=createRecord('event',{name:'The storm',start:0,text:'It reaches Gull Point.'});`;
test('The mind map draws every entry and what connects them, and looking saves nothing (#38)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("Object.values(records).forEach(x => { x.trashed = 1; }); goView('Mind map')");
  assert.ok(/Nothing on the map yet/.test(t.q('main .empty')[0].textContent)); assert.equal(t.q('main .empty button').length, 0);
  t.ev(mapBook); await t.wait(1500);
  const before = JSON.stringify(files), held = t.ev('JSON.stringify(records)'),
    name = id => t.ev(`records['${id}'].name`),
    lines = () => t.ev('mapLinks(mapState().lines)').map(l => [l.kind, ...[name(l.a), name(l.b)].sort()].join(' | ')).sort(),
    shown = () => t.q('.map-node').map(n => n.querySelector('.map-name').textContent).sort();
  t.ev('render()');
  assert.deepEqual(shown(), ['Gull Point', 'Lamp oil', 'Mrs. Abbot', 'Nora Bell', 'The logbook', 'The storm', 'The torn pages', 'Tomas Reed']);
  assert.deepEqual(lines(), ['inside | The logbook | The torn pages', 'named | Gull Point | The storm', 'named | Gull Point | Tomas Reed', 'named | Mrs. Abbot | Nora Bell', 'named | Nora Bell | Tomas Reed']);
  assert.equal(t.q('.map-line').length, 5); assert.equal(t.q('.map-line.inside').length, 1);
  // Plots wear their own color and other types the color of the type; each one has its icon, and the key names them.
  const color = id => t.q(`.map-node[data-id="${id}"]`)[0].style.getPropertyValue('--type');
  assert.deepEqual([color(t.w.P), color(t.w.Q), color(t.w.N), color(t.w.E)], ['#3f6b70', '#9a4a3a', 'var(--type-char)', 'var(--type-event)']);
  assert.ok(t.q('.map-node').every(n => n.querySelector('.map-dot svg').innerHTML.length > 20));
  assert.deepEqual(t.q('.map-key > span').map(x => x.textContent), ['Character', 'Location', 'World Note', 'Event', 'Plots, each in its own color']);
  // It opens with everything in the window.
  assert.equal(t.ev('mapState().at'), null);
  for (const n of t.q('.map-node')) { const [x, y] = n.style.transform.match(/-?[\d.]+/g).map(Number); assert.ok(x > 0 && x < 1000 && y > 0 && y < 700, n.textContent); }
  // No two entries share a spot, and the same Codex gives the same map.
  const spots = () => t.ev("JSON.stringify(Object.entries(mapState().pos).map(([id,p])=>[id,Math.round(p.x),Math.round(p.y)]))");
  const first = spots(); assert.equal(new Set(JSON.parse(first).map(p => p.slice(1).join())).size, 8);
  t.ev('uiState.mindMap=null; render()'); assert.equal(spots(), first);
  await t.wait(1000);
  assert.equal(t.ev('JSON.stringify(records)'), held); assert.equal(JSON.stringify(files), before);
  // An entry that comes, goes or is renamed.
  t.ev("setField(L,'text','Bought by Mrs. Abbot.'); trashRecord(E); rename(P,'The stolen logbook'); render()");
  assert.deepEqual(lines(), ['inside | The stolen logbook | The torn pages', 'named | Gull Point | Tomas Reed', 'named | Lamp oil | Mrs. Abbot', 'named | Mrs. Abbot | Nora Bell', 'named | Nora Bell | Tomas Reed']);
  assert.equal(shown().length, 7);
  assert.deepEqual(t.errors, []);
});
test('The mind map: selecting, filters, zoom and keys (#38)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(mapBook + "goView('Mind map')");
  const node = id => t.q(`.map-node[data-id="${id}"]`)[0], names = s => t.q(s).map(x => x.textContent),
    press = k => t.w.document.activeElement.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })),
    near = () => t.q('.map-node.near .map-name').map(x => x.textContent).sort(), picked = () => t.ev("uiState['Mind map']"),
    menu = (id, label) => { t.ev(`uiState.openToolbarMenu='${id}'; render()`); return t.q('.toolbar-menu[open] .menu-choice, .toolbar-menu[open] .ck').find(x => x.textContent.replace('\u2713', '') === label); },
    tick = label => { const b = menu('map-show', label).querySelector('input'); b.checked = !b.checked; b.dispatchEvent(new t.w.Event('change')); };
  assert.ok(/Click an entry/.test(t.q('.map-panel')[0].textContent));
  node(t.w.N).click();
  assert.deepEqual(near(), ['Mrs. Abbot', 'Tomas Reed']); assert.equal(t.q('.map-line.on').length, 2); assert.equal(node(t.w.N).getAttribute('aria-pressed'), 'true');
  assert.deepEqual(names('.map-panel h2, .map-panel h4, .map-panel .mention-name'), ['Nora Bell', 'Mentioned by', 'Tomas Reed', 'Mentions', 'Mrs. Abbot']);
  assert.equal(names('.map-panel .mention-quote')[0], 'He taught Nora.');
  // A name in the panel moves on to that entry; a plot shows what it is inside.
  t.q('.map-panel .mention-name')[0].click(); assert.equal(picked(), t.w.T); assert.equal(t.w.document.activeElement, node(t.w.T));
  node(t.w.Q).click(); assert.deepEqual(names('.map-panel h4, .map-panel .mention-name'), ['Inside', 'The logbook']);
  node(t.w.P).click(); assert.deepEqual(names('.map-panel h4, .map-panel .mention-name'), ['Contains', 'The torn pages']);
  node(t.w.L).click(); assert.ok(/No connections yet/.test(t.q('.map-panel')[0].textContent)); assert.equal(names('.map-actions button').join(), 'Open page');
  // One entry with its connections, and back.
  node(t.w.T).click(); press('+'); const was = JSON.stringify(t.ev('mapState().at')); t.q('.map-focus')[0].click(); assert.equal(t.ev('mapState().at'), null);
  assert.deepEqual(names('.map-name').sort(), ['Gull Point', 'Nora Bell', 'Tomas Reed']); assert.deepEqual(names('.map-focus'), ['\u2190 Back to full map']); assert.equal(t.q('.map-only').length, 0);
  node(t.w.N).click(); t.q('.map-panel .mention-name').find(x => x.textContent === 'Mrs. Abbot').click();
  assert.deepEqual(names('.map-name').sort(), ['Mrs. Abbot', 'Nora Bell']); assert.equal(picked(), t.w.A);
  assert.equal(t.ev("findMatches('connections').length"), 0);
  // Back goes to the zoom and place from before, also after walking on to other entries. Esc does the same.
  assert.deepEqual(names('.map-focus'), ['\u2190 Back to full map']); t.q('.map-panel .mention-name').find(x => x.textContent === 'Nora Bell').click();
  assert.deepEqual(names('.map-focus'), ['\u2190 Back to full map', 'Show only its connections']); assert.equal(names('.map-around strong').join(), 'Mrs. Abbot');
  // With the side panel closed, the way back is above the map.
  t.ev('setSide(false)'); assert.equal(names('.map-only button').join(), '\u2190 Back to full map'); t.ev('setSide(true)'); assert.equal(t.q('.map-only').length, 0);
  t.q('.map-focus')[0].click(); assert.equal(t.q('.map-node').length, 8); assert.deepEqual(names('.map-focus'), ['Show only its connections']); assert.equal(JSON.stringify(t.ev('mapState().at')), was);
  node(t.w.N).click(); t.q('.map-focus')[0].click(); assert.ok(t.q('.map-node').length < 8); press('Escape'); assert.equal(picked(), null); assert.deepEqual(names('.map-focus'), ['\u2190 Back to full map']);
  t.q('.map-focus')[0].focus(); press('Escape'); assert.equal(t.q('.map-focus').length, 0); assert.equal(t.q('.map-node').length, 8); assert.equal(JSON.stringify(t.ev('mapState().at')), was); press('0');
  // Types, and entries without a line.
  tick('Plots'); assert.equal(t.q('.map-node').length, 6); assert.ok(names('.toolbar-button').some(x => x.startsWith('Show: 4 types')));
  tick('Entries with no connections'); assert.equal(t.q('.map-node').length, 5); tick('Entries with no connections');
  menu('map-show', 'All types').click(); assert.equal(t.q('.map-node').length, 8);
  ['Characters', 'Plots', 'Locations', 'World notes', 'Events'].forEach(tick); assert.ok(/Nothing to show/.test(t.q('.map-canvas')[0].textContent)); menu('map-show', 'All types').click();
  menu('map-show', 'Deselect all').click(); assert.equal(t.q('.map-node').length, 0); assert.equal(t.q('.toolbar-menu[open] .filter-group')[0].querySelectorAll('input:checked').length, 0);
  tick('Characters'); assert.deepEqual(names('.map-name').length, t.ev("Object.values(records).filter(x => x.type === 'char').length")); menu('map-show', 'All types').click(); assert.equal(t.q('.map-node').length, 8);
  // Keys.
  t.ev('uiState.openToolbarMenu=null; render()'); node(t.w.N).click(); press('+'); assert.ok(t.ev('mapState().at')); press('0'); assert.equal(t.ev('mapState().at'), null);
  const seen = new Set(); for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { press(k); seen.add(picked()); } assert.ok(seen.size > 1);
  press('Escape'); assert.equal(picked(), null); assert.equal(t.q('.map-node.selected').length, 0);
  node(t.w.G).click(); press('Enter'); assert.equal(t.ev('view'), 'Mind map'); assert.equal(t.q('.map-panel textarea.title')[0].value, 'Gull Point');
  t.q('.map-actions button')[0].click(); assert.deepEqual([t.ev('view'), t.ev('uiState.Locations')], ['Locations', t.w.G]);
  // Find looks at the names, and leaves the key and buttons out.
  t.ev("goView('Mind map')"); assert.equal(t.ev("findMatches('abbot').length"), 1); assert.equal(t.ev("findMatches('character').length + findMatches('fit').length"), 0);
  assert.equal(t.ev("currentRecord().id"), t.w.G);
  assert.deepEqual(t.errors, []);
});
test('Every record opens on the mind map from its page and its right-click menu (#38)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(mapBook);
  // Entries of a type that was switched off, or left out as unconnected, show again.
  t.ev("mapState().off = [...MENTION_KINDS]; mapState().lone = false; mapState().only = '" + t.w.Q + "'");
  const ids = t.ev("mentionEntries().map(x => x.id)"); assert.ok(ids.length >= 8);
  for (const id of ids) {
    t.ev(`goToRecord(records['${id}'])`);
    const b = t.q('.open-on-map'); assert.equal(b.length, 1); assert.equal(b[0].textContent, 'Open in Mind Map');
    b[0].click(); assert.equal(t.ev('view'), 'Mind map'); assert.equal(t.ev("uiState['Mind map']"), id);
    assert.equal(t.q('.map-node.selected')[0].dataset.id, id); assert.equal(t.w.document.activeElement.dataset.id, id);
  }
  t.ev("goView('Characters')");
  const menu = sel => { t.q(sel)[0].dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true })); return t.q('.ctx button, [role=menu] button').filter(b => /Open in Mind Map/.test(b.textContent)); };
  const row = menu(`main > nav [data-id="${t.w.N}"]`); assert.equal(row.length, 1); row[0].click(); assert.equal(t.ev("view + uiState['Mind map']"), 'Mind map' + t.w.N);
  assert.deepEqual(t.errors, []);
});

test('On the mind map two fingers or the wheel scroll, and a pinch or Ctrl and the wheel zoom (#38)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(mapBook + "goView('Mind map')");
  const canvas = t.q('.map-canvas')[0], at = () => t.ev('mapState().at && { ...mapState().at }'),
    fire = (type, props, to = canvas) => { const e = Object.assign(new t.w.Event(type, { bubbles: true, cancelable: true }), { deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, metaKey: false, shiftKey: false, clientX: 100, clientY: 100, ...props }); to.dispatchEvent(e); return e; };
  // Everything is in view, so there is nowhere to scroll to.
  fire('wheel', { deltaY: 80 }); assert.equal(at(), null);
  for (let i = 0; i < 6; i++) assert.ok(fire('wheel', { deltaY: -100, ctrlKey: true, clientX: 500, clientY: 350 }).defaultPrevented);
  const zoomed = at(); assert.ok(zoomed.s > 0);
  const moves = props => { const from = at(); fire('wheel', props); const to = at(); assert.equal(to.s, from.s); return [Math.sign(to.x - from.x), Math.sign(to.y - from.y)]; };
  assert.deepEqual([...moves({ deltaX: 10, deltaY: 10 })], [-1, -1]); assert.deepEqual([...moves({ deltaY: 5 })], [0, -1]); assert.deepEqual([...moves({ deltaY: -5 })], [0, 1]);
  assert.deepEqual([...moves({ deltaX: 5 })], [-1, 0]); assert.deepEqual([...moves({ deltaY: -5, shiftKey: true })], [1, 0]);
  // It stops at the edge.
  for (let i = 0; i < 200; i++) fire('wheel', { deltaY: 500 });
  const end = at(); fire('wheel', { deltaY: 500 }); assert.deepEqual({ ...at() }, { ...end });
  // A pinch on the Mac, which reports the zoom since it began.
  fire('gesturestart', { scale: 1 }); fire('gesturechange', { scale: 0.9 }); fire('gesturechange', { scale: 0.8 });
  assert.ok(Math.abs(at().s / end.s - 0.8) < 0.01);
  // Elsewhere a pinch does nothing to the window, and scrolling is left alone.
  assert.ok(fire('wheel', { deltaY: -5, ctrlKey: true }, t.w.document.body).defaultPrevented); assert.ok(!fire('wheel', { deltaY: 5 }, t.w.document.body).defaultPrevented);
  assert.deepEqual(t.errors, []);
});

test('The mind map can connect entries that share scenes (#38)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(mapBook + `window.C=createRecord('chapter',{name:'One'});
    createRecord('scene',{parent:C,name:'Pier',cast:[A],plots:[Q],loc:G,text:'**Lamp** oil burned.'}); createRecord('scene',{parent:C,name:'Tower',cast:[],pov:A,text:'The lamp oil ran out.'}); createRecord('scene',{parent:C,name:'Cliff',cast:[],text:'Nora was alone.'});
    goView('Mind map')`);
  const pairs = () => t.ev('mapLinks(mapState().lines)').filter(l => l.kind === 'scenes').map(l => [l.a, l.b].map(i => t.ev(`records['${i}'].name`)).sort().join(' + ')).sort(),
    lines = k => { t.ev("uiState.openToolbarMenu='map-lines'; render()"); t.q('.toolbar-menu[open] .menu-choice').find(b => b.textContent.endsWith(k)).click(); };
  assert.deepEqual(pairs(), []);
  lines('Both');
  // The plot inside The logbook is in the scene; The logbook itself is not.
  assert.deepEqual(pairs(), ['Gull Point + Lamp oil', 'Gull Point + Mrs. Abbot', 'Gull Point + The torn pages', 'Lamp oil + Mrs. Abbot', 'Lamp oil + The torn pages', 'Mrs. Abbot + The torn pages']);
  t.q(`.map-node[data-id="${t.w.A}"]`)[0].click();
  const group = t.q('.mention-group').find(g => g.getAttribute('aria-label') === 'In the same scenes');
  assert.deepEqual([...group.querySelectorAll('.mention-row')].map(r => r.textContent)[0], 'Lamp oilWorld Note \u00b7 2 scenesI.1 Pier, I.2 Tower');
  lines('Shared scenes');
  assert.equal(t.ev("mapLinks(mapState().lines).filter(l => l.kind === 'named').length"), 0); assert.equal(t.q('.map-line.inside').length, 1);
  assert.ok(!t.q('.mention-group').some(g => /^Ment/.test(g.getAttribute('aria-label'))));
  t.ev("setField(recordsOf('scene')[1].id,'text','Dark.'); render()"); assert.ok(pairs().includes('Lamp oil + Mrs. Abbot'));
  t.ev("setField(recordsOf('scene')[0].id,'text','Dark.'); render()"); assert.ok(!pairs().some(p => /Lamp oil/.test(p)));
  assert.deepEqual(t.errors, []);
});
test('Every name on the mind map shows, and none cover another', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev(`Object.values(records).forEach(x => { x.trashed = 1; });
    window.ids=Array.from({length:60},(_,i)=>createRecord(['char','plot','note','place'][i%4],{name:['The Lantern Keeper\u2019s Oath','Quay','Finding the Drowned Bell'][i%3]+' '+i,cast:[]}));
    ids.forEach((id,i)=>{if(i%3)records[id].text='Knows '+records[ids[(i*7)%60]].name+' and '+records[ids[i>>2]].name+'.'});
    // How many pairs touch at a zoom: circle and name together, as draw() sizes them.
    window.touching=s=>{const n=mentionEntries(),c=mapLinks('names'),half=measureNames(n),k=Math.min(1.6,s),f=Math.min(1.3,s);
      const box=n.map(x=>{const p=mapState().pos[x.id],r=mapRadius(c.filter(l=>l.a===x.id||l.b===x.id).length),w=Math.max(r*k,half.get(x.id)*f);return [p.x*s-w,p.y*s-r*k,p.x*s+w,p.y*s+r*k+19.5*f]});
      return box.flatMap((a,i)=>box.slice(i+1).filter(b=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3])).length};
    goView('Mind map')`);
  const clear = () => [0.1, 0.5, 0.748, 1, 1.5, 3].every(s => t.ev(`touching(${s})`) === 0), node = id => t.q(`.map-node[data-id="${id}"]`)[0],
    size = () => parseFloat(t.q('.map-canvas')[0].style.getPropertyValue('--name-size'));
  assert.ok(clear()); assert.equal(t.q('.map-name').length, 60); assert.equal(t.q('.unnamed').length, 0);
  // Names shrink with the map, and stop growing once they are easy to read.
  t.ev('mapState().at={s:0.4,x:0,y:0}; render()'); assert.ok(Math.abs(size() - 5.2) < 0.01); t.ev('mapState().at={s:3,x:0,y:0}; render()'); assert.ok(Math.abs(size() - 16.9) < 0.01);
  // A longer name makes room for itself.
  t.ev("rename(ids[1],'A much longer name than before'); render()"); assert.ok(clear());
  // In a saved layout, only an entry on top of another is drawn elsewhere, and the saved places stay as they are.
  t.ev("window.P={}; ids.forEach((id,i)=>P[id]=[(i%8)*220,Math.floor(i/8)*120]); P[ids[9]]=[...P[ids[8]]]; projectSettings().mapPlaces=P; window.was=JSON.stringify(P); render()");
  assert.ok(clear()); assert.equal(t.ev('JSON.stringify(projectSettings().mapPlaces)'), t.w.was);
  assert.equal(t.ev('ids.filter(id=>mapState().pos[id].x!==P[id][0]||mapState().pos[id].y!==P[id][1]).length'), 1);
  // Moved with the keys, an entry goes on past the one in its way.
  t.ev('mapState().editing=true; render()'); node(t.ev('ids[16]')).click();
  const x = () => t.ev('mapState().pos[ids[16]].x'), from = x();
  for (let i = 0; i < 30; i++) { t.w.document.activeElement.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true })); assert.ok(clear()); }
  assert.ok(x() > from + 220); assert.equal(t.ev('projectSettings().mapPlaces[ids[16]][0]'), Math.round(x()));
  assert.deepEqual(t.errors, []);
});
test('The mind map keeps the layout made with Edit layout, and Reset goes back (#38)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev(mapBook + "goView('Mind map')"); await t.wait(1500);
  const node = id => t.q(`.map-node[data-id="${id}"]`)[0], button = s => t.q('.view-toolbar button').find(b => b.textContent === s),
    press = (k, more = {}) => t.w.document.activeElement.dispatchEvent(new t.w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...more })),
    spots = () => t.ev('JSON.stringify(Object.entries(mapState().pos).map(([id,p])=>[id,Math.round(p.x),Math.round(p.y)]).sort())'),
    saved = () => t.ev('JSON.stringify(projectSettings().mapPlaces||null)'),
    onDisk = () => JSON.parse(files['/home/u/Book/skaldry.json']).items.project;
  const first = spots(), entries = t.ev("JSON.stringify(Object.values(records).filter(x=>x.id!=='project'))"), kept = JSON.stringify(onDisk());
  // Looking changes nothing: there is no Reset, and Shift with an arrow moves nothing.
  assert.ok(!button('Reset')); node(t.w.N).click(); press('ArrowUp', { shiftKey: true }); assert.equal(spots(), first); assert.equal(saved(), 'null');
  button('Edit layout').click(); assert.ok(button('Reset').disabled);
  node(t.w.N).click(); press('ArrowUp', { shiftKey: true }); press('ArrowUp', { shiftKey: true });
  const mine = saved(), places = JSON.parse(mine); assert.equal(Object.keys(places).length, 8); assert.ok(!button('Reset').disabled);
  const was = Object.fromEntries(JSON.parse(first).map(([id, x, y]) => [id, [x, y]]));
  for (const id of Object.keys(was)) if (id !== t.w.N) assert.deepEqual([...places[id]], was[id]);
  assert.ok(places[t.w.N][1] < was[t.w.N][1]);
  // Undo takes back both nudges at once.
  t.ev("undoRedo('undo')"); assert.equal(saved(), 'null'); assert.equal(spots(), first); t.ev("undoRedo('redo')"); assert.equal(saved(), mine);
  // Going to another screen ends the editing. The layout is on disk, beside everything that was there, and no entry changed.
  t.ev("goView('Board'); goView('Mind map')"); assert.ok(button('Edit layout')); await t.wait(1500);
  const { mapPlaces, rev, edited, ...rest } = onDisk(), { rev: r0, edited: e0, ...before } = JSON.parse(kept); assert.equal(JSON.stringify(mapPlaces), mine); assert.deepEqual(rest, before);
  assert.equal(t.ev("JSON.stringify(Object.values(records).filter(x=>x.id!=='project'))"), entries);
  const again = boot({ files, project: '/home/u/Book' }); await again.ready(); again.ev("goView('Mind map')");
  const held = w => w.ev('Object.entries(savedPlaces()).every(([id,[x,y]])=>!mapState().pos[id]||(mapState().pos[id].x===x&&mapState().pos[id].y===y))');
  assert.ok(held(again)); assert.equal(again.ev('Object.keys(mapState().pos).length'), 8);
  // A new entry and a new line move nothing else. An entry back from the Trash is where it was.
  const extra = again.ev(`createRecord('char',{name:'Ida Marsh',text:'Works at Gull Point.'})`); again.ev(`createRecord('note',{name:'Tides'}); setField('${t.w.L}','text','Nora Bell'); trashRecord('${t.w.E}'); render()`);
  assert.ok(held(again)); assert.equal(again.ev(`!!savedPlaces()['${extra}']`), false);
  const xy = again.ev('Object.values(mapState().pos).map(p=>Math.round(p.x)+","+Math.round(p.y))'); assert.equal(new Set(xy).size, xy.length);
  again.ev(`mapState().editing=true; render(); keepLayout(); records['${t.w.E}'].trashed=0; render()`); assert.deepEqual([...again.ev(`savedPlaces()['${t.w.E}']`)], [...places[t.w.E]]);
  // The new entry has taken that spot since, so the one from the Trash is drawn beside it and its saved place stays.
  assert.ok(again.ev(`Object.entries(savedPlaces()).every(([id,[x,y]])=>!mapState().pos[id]||(id==='${t.w.E}')===(mapState().pos[id].x!==x||mapState().pos[id].y!==y))`));
  // Reset, and Undo on its message.
  button('Edit layout').click(); button('Reset').click(); assert.equal(saved(), 'null'); assert.equal(spots(), first); t.q('.toast button')[0].click(); assert.equal(saved(), mine);
  button('Reset').click(); await t.wait(1500); assert.ok(!('mapPlaces' in onDisk()));
  // Damaged places are passed over.
  t.ev("projectSettings().mapPlaces={[N]:['a',1],[T]:null,[A]:[5,6],gone:[1,2]}; render()"); assert.deepEqual(t.ev('[mapState().pos[A].x,mapState().pos[A].y]').join(), '5,6'); assert.equal(t.q('.map-node').length, 8);
  t.ev("projectSettings().mapPlaces='x'; render()"); assert.equal(t.q('.map-node').length, 8);
  assert.deepEqual([...t.errors, ...again.errors], []);
});
test('The mind map adds and edits entries in its panel (#38)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(mapBook + "goView('Mind map')");
  const node = id => t.q(`.map-node[data-id="${id}"]`)[0], title = () => t.q('.map-panel textarea.title')[0], picked = () => t.ev("records[uiState['Mind map']]"),
    type = (el, text) => { el.focus(); if (el.value === undefined) el.innerHTML = '<p>' + text + '</p>'; else el.value = text; el.dispatchEvent(new t.w.Event('input', { bubbles: true })); },
    add = label => { t.ev('newHere()[1]()'); t.q('.toolbar-new .menu-choice').find(b => b.textContent === label).click(); };
  assert.deepEqual(t.ev('newHere()[0]'), 'New entry on the map\u2026');
  // Double-click: the details, on the same screen.
  node(t.w.A).dispatchEvent(new t.w.MouseEvent('dblclick', { bubbles: true })); assert.equal(t.ev('view'), 'Mind map'); assert.equal(title().value, 'Mrs. Abbot');
  assert.equal(t.w.document.activeElement, title()); assert.ok(t.q('.map-panel .nfields').length && t.q('.map-panel .chip.add').length);
  // The map catches up while the panel stays as it is.
  const box = t.q('.map-panel .prose')[0], lines = t.q('.map-line').length; type(box, 'She fears the storm.'); await t.wait(700);
  assert.equal(t.q('.map-line').length, lines + 1); assert.equal(t.q('.map-panel .prose')[0], box); assert.equal(t.ev('records[A].text'), 'She fears the storm.'); assert.equal(t.q('section.mind-map').length, 1); assert.equal(t.q('aside.map-panel').length, 1);
  type(title(), 'Mrs. Abbott'); assert.equal(node(t.w.A).querySelector('.map-name').textContent, 'Mrs. Abbott');
  title().dispatchEvent(new t.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); assert.ok(!title()); assert.equal(t.q('.map-panel h2')[0].textContent, 'Mrs. Abbott');
  // One click on another entry goes back to connections.
  t.q('.map-panel .seg button')[1].click(); assert.ok(title()); node(t.w.N).click(); assert.ok(!title());
  // New entries, also of a type the map was leaving out.
  t.ev("mapState().off=['place']; mapState().only=N; render()"); add('Location');
  assert.equal(picked().type, 'place'); assert.equal(t.w.document.activeElement, title()); assert.ok(node(picked().id)); assert.equal(t.q('.map-node').length, 9);
  add('Event'); assert.equal(picked().type, 'event'); assert.equal(picked().start, picked().end); assert.ok(t.q('.map-panel .event-when').length); assert.equal(t.ev('view'), 'Mind map');
  // An event opens in the Timeline with the same fields.
  t.q('.map-actions button')[0].click(); assert.equal(t.ev('view'), 'Timeline'); assert.equal(t.q('.timeline-event .event-when').length, 2);
  // On an empty map too.
  t.ev("Object.values(records).forEach(x => { x.trashed = 1; }); goView('Mind map')"); add('Character'); assert.equal(t.q('.map-node').length, 1); assert.ok(title());
  assert.deepEqual(t.errors, []);
});
// --- the idea board (#74) ---
const boardTools = t => {
  const press = (el, type, x, y, o = {}) => el.dispatchEvent(new t.w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, ...o })),
    note = name => t.q('.idea').find(x => x.textContent.includes(name) ),
    key = (k, o = {}) => (t.w.document.activeElement || t.w.document.body).dispatchEvent(new t.w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o })),
    write = (el, text) => { el.focus(); if ('value' in el) el.value = text; else el.innerHTML = t.ev('commentHtml')(text); el.dispatchEvent(new t.w.Event('input', { bubbles: true })); },
    drag = (el, from, to, o) => { press(el, 'pointerdown', ...from, o); press(t.w, 'pointermove', (from[0] + to[0]) / 2, (from[1] + to[1]) / 2, o); press(t.w, 'pointermove', ...to, o); press(t.w, 'pointerup', ...to, o); },
    tool = label => t.q('.idea-bar button').find(b => b.getAttribute('aria-label') === label),
    add = (x, y, title, text) => {
      press(t.q('.idea-sheet')[0], 'dblclick', x, y); write(t.q('.comment-text.idea-title')[0], title);
      if (text) { key('Enter'); write(t.q('.comment-text.idea-text')[0], text); }
      key('Escape'); return t.ev('ideaState().sel[0]');
    };
  return { press, note, key, write, drag, tool, add, box: id => t.ev(`ideaBox('${id}')`), lines: () => JSON.parse(t.ev('JSON.stringify(drawnLines().map(l=>[ideaName(records[l.from]),ideaName(records[l.j.to])]))')), names: () => [...t.ev('ideas().map(ideaName)')].sort() };
};
const openIdeas = async (opts = {}) => {
  const t = boot({ files: opts.files || project(), project: '/home/u/Book' }); await t.ready();
  Object.defineProperty(t.w.HTMLElement.prototype, 'isContentEditable', { configurable: true, get() { return !!this.closest('[contenteditable="true"]'); } });
  t.ev("goView('Idea board')"); return Object.assign(t, boardTools(t));
};
test('The idea board: notes go where you put them, are saved as files and come back (#74)', async () => {
  const files = project(), t = await openIdeas({ files });
  assert.ok(!t.q('.idea-hint')[0].hidden); const before = Object.keys(files).length;
  const a = t.add(400, 220, 'Three pages torn out', 'Who had the key?');
  assert.ok(t.q('.idea-hint')[0].hidden); assert.deepEqual([t.box(a).x, t.box(a).y], [300, 200]);
  assert.equal(t.note('Three pages').querySelector('.idea-title').textContent, 'Three pages torn out'); assert.equal(t.note('Three pages').querySelector('.idea-text').textContent, 'Who had the key?');
  // A note left empty is gone again, with nothing for Undo to take back.
  t.press(t.q('.idea-sheet')[0], 'dblclick', 800, 500); assert.equal(t.q('.idea').length, 2); t.key('Escape'); assert.equal(t.q('.idea').length, 1); assert.equal(t.ev('ideaState().undo.length'), 1);
  t.drag(t.note('Three pages'), [400, 220], [460, 300]); assert.deepEqual([t.box(a).x, t.box(a).y], [360, 280]);
  await t.wait(1600);
  const file = files['/home/u/Book/ideas/Three pages torn out.md']; assert.ok(/type: "idea"/.test(file) && /\nx: 360\n/.test(file) && /\nWho had the key\?\n$/.test(file), file);
  assert.equal(Object.keys(files).filter(f => /\/ideas\/.*\.md$/.test(f)).length, 1); assert.ok(Object.keys(files).length > before);
  // A file with no place, put there by hand, shows up without being changed.
  files['/home/u/Book/ideas/By hand.md'] = 'Words from another program.';
  const again = await openIdeas({ files }); assert.deepEqual(again.names(), ['By hand', 'Three pages torn out']); assert.deepEqual([again.box(a).x, again.box(a).y], [360, 280]); assert.equal(files['/home/u/Book/ideas/By hand.md'], 'Words from another program.');
  assert.deepEqual([...t.errors, ...again.errors], []);
});
test('The idea board: lines snap to notes, follow them and can be changed (#74)', async () => {
  const files = project(), t = await openIdeas({ files }), a = t.add(300, 200, 'The lamp'), b = t.add(800, 200, 'The coal boat'), c = t.add(800, 500, 'The storm');
  t.press(t.note('The lamp'), 'pointerdown', 300, 200); t.press(t.w, 'pointerup', 300, 200); assert.equal(t.q('.idea-dot').length, 4);
  const dot = side => t.q('.idea-dot').find(d => d.dataset.side === side);
  t.drag(dot('r'), [400, 202], [790, 205]); assert.deepEqual(t.lines(), [['The lamp', 'The coal boat']]);
  const line = () => t.ev('JSON.parse(JSON.stringify(findJoin(ideaState().line)))');
  assert.equal(line().a, 'r'); t.tool('Dashed line').click(); assert.equal(line().style, 'dashed'); t.tool('Blue').click(); assert.equal(line().color, '#45597e');
  t.tool('Arrows').click(); t.q('.ctx button').find(x => /at the end/.test(x.textContent)).click(); assert.equal(line().arrow, 'end'); assert.equal(t.q('.idea-arrow').length, 1);
  t.tool('Label').click(); t.write(t.q('input.idea-label')[0], 'causes'); t.key('Enter'); assert.equal(t.q('span.idea-label')[0].textContent, 'causes');
  const x1 = t.q('.idea-line')[0].getAttribute('x2'); t.drag(t.note('The coal boat'), [800, 200], [860, 260]); assert.equal(+t.q('.idea-line')[0].getAttribute('x2') - x1 > 50, true);
  // Its end moves to another note. Dropped on nothing, it stays.
  const pick = () => t.press(t.q('.idea-hit')[0], 'pointerdown', 600, 210); pick(); t.press(t.w, 'pointerup', 600, 210);
  const end = w => t.q('.idea-dot').find(d => d.dataset.end === w);
  t.drag(end('b'), [760, 260], [500, 640]); assert.deepEqual(t.lines(), [['The lamp', 'The coal boat']]);
  t.drag(end('b'), [760, 260], [800, 500]); assert.deepEqual(t.lines(), [['The lamp', 'The storm']]); assert.equal(line().label, 'causes');
  t.drag(end('a'), [400, 202], [860, 262]); assert.deepEqual(t.lines(), [['The coal boat', 'The storm']]); assert.equal(line().style, 'dashed');
  // A line let go on an empty spot makes a note there, already connected.
  t.press(t.note('The storm'), 'pointerdown', 800, 500); t.press(t.w, 'pointerup', 800, 500); t.drag(dot('l'), [700, 502], [400, 520]); t.write(t.q('.comment-text.idea-title')[0], 'Nine days'); t.key('Escape');
  assert.ok(t.lines().some(l => l.join() === 'The storm,Nine days')); assert.equal(t.lines().length, 2);
  // Ctrl+Enter does the same from the keyboard. Left empty, neither the note nor its line stays.
  t.key('Enter', { ctrlKey: true }); assert.equal(t.lines().length, 3); t.key('Escape'); assert.equal(t.lines().length, 2);
  await t.wait(1600); const again = await openIdeas({ files }); assert.deepEqual(again.lines(), t.lines());
  // A note in the Trash takes its lines along and brings them back.
  t.ev(`selectIdeas(['${c}'])`); t.key('Delete'); assert.equal(t.lines().length, 0); assert.ok(t.ev(`records['${c}'].trashed`)); t.ev(`restore(records['${c}'])`); assert.equal(t.lines().length, 2);
  assert.ok(a && b); assert.deepEqual([...t.errors, ...again.errors], []);
});
test('The idea board: every change can be undone and redone (#74)', async () => {
  const t = await openIdeas(), a = t.add(300, 200, 'The lamp', 'Broken?'), b = t.add(700, 200, 'The boat');
  const shot = () => t.ev("JSON.stringify(ideas().map(x=>{const {rev,edited,created,...r}=x;return Object.keys(r).sort().map(k=>[k,r[k]])}).sort((p,q)=>JSON.stringify(p)<JSON.stringify(q)?-1:1))"), shots = [shot()];
  const did = fn => { fn(); shots.push(shot()); assert.notEqual(shots[shots.length - 1], shots[shots.length - 2]); };
  did(() => t.drag(t.note('The lamp'), [300, 200], [340, 260]));
  did(() => t.tool('Red').click());
  did(() => { t.ev(`selectIdeas(['${a}','${b}'])`); t.tool('Teal').click(); });
  did(() => t.drag(t.note('The boat'), [700, 200], [740, 230]));
  did(() => { t.ev(`paintIdeas(addIdeaJoin('${a}',{to:'${b}'}))`); });
  did(() => { t.ev(`editIdea('${b}')`); t.write(t.q('.comment-text.idea-title')[0], 'The coal boat'); t.key('Escape'); });
  did(() => { t.ev(`selectIdeas(['${a}','${b}'])`); t.key('Delete'); });
  for (let i = shots.length - 2; i >= 0; i--) { t.ev("undoRedo('undo')"); assert.equal(shot(), shots[i], 'undo ' + i); }
  for (let i = 1; i < shots.length; i++) { t.ev("undoRedo('redo')"); assert.equal(shot(), shots[i], 'redo ' + i); }
  // Undoing the note itself puts it in the Trash. Its words are never thrown away.
  for (let i = 0; i < 20; i++) t.ev("undoRedo('undo')"); assert.equal(t.q('.idea').length, 0); assert.equal(t.ev(`records['${a}'].text`), 'Broken?'); assert.ok(t.ev(`!!records['${a}'].trashed`));
  // Holding an arrow key down is one step.
  t.ev("undoRedo('redo')"); t.ev(`selectIdeas(['${a}'],true)`); const x = t.box(a).x, steps = t.ev('ideaState().undo.length'); for (let i = 0; i < 5; i++) t.key('ArrowRight', { ctrlKey: true });
  assert.equal(t.box(a).x, x + 50); assert.equal(t.ev('ideaState().undo.length'), steps + 1); t.ev("undoRedo('undo')"); assert.equal(t.box(a).x, x);
  assert.deepEqual(t.errors, []);
});
test('The idea board: a note becomes any record and stays as its card (#74)', async () => {
  const t = await openIdeas(), words = t.ev('total()');
  for (const [type, label] of [['scene', 'Scene'], ['chapter', 'Chapter'], ['char', 'Character'], ['plot', 'Plot'], ['place', 'Location'], ['note', 'World Note'], ['fact', 'Fact'], ['event', 'Event'], ['task', 'Task']]) {
    const id = t.add(400, 200, 'Idea for ' + type, 'Say *why* it matters.'); t.tool('Turn into').click(); t.q('.ctx button').find(b => b.textContent === label).click();
    const made = t.ev(`records[records['${id}'].ref]`); assert.equal(made.type, type); assert.equal(made.name, 'Idea for ' + type); assert.equal(t.ev('view'), 'Idea board');
    if (type === 'scene' || type === 'chapter') assert.equal(made.synopsis, 'Say *why* it matters.');
    else assert.equal(t.ev(`plainText(records['${made.id}'].text).split('\\n')[0]`), 'Say *why* it matters.', type);
    assert.equal(t.note('Idea for ' + type).querySelector('.idea-kind').textContent, label); assert.equal(t.ev('namingId'), null);
    // Taking the card off the board leaves the record alone, and so does undoing that.
    t.key('Delete'); assert.ok(!t.ev(`records['${made.id}'].trashed`)); assert.equal(t.ev(`!!records['${id}']`), false); t.ev("undoRedo('undo')"); assert.equal(t.ev(`records['${id}'].ref`), made.id);
    t.ev("undoRedo('undo')"); assert.ok(t.ev(`records['${made.id}'].trashed`)); assert.equal(t.note('Idea for ' + type).querySelector('.idea-text').textContent, 'Say *why* it matters.');
    t.ev("undoRedo('redo')"); assert.ok(!t.ev(`records['${made.id}'].trashed`)); t.ev(`dropIdea('${id}'); paintIdeas()`);
  }
  assert.equal(t.ev('total()'), words, 'a new scene adds nothing to the manuscript'); assert.equal(t.ev("recordsOf('scene').find(s=>s.name==='Idea for scene').parent"), '');
  assert.deepEqual(t.errors, []);
});
test('The idea board: existing entries, areas, pictures and color names (#74)', async () => {
  const files = project(), t = await openIdeas({ files }); t.ev("window.N=createRecord('char',{name:'Nora Bell'}); window.S=createRecord('scene',{name:'Harbor',parent:'',cast:[],text:'The pier.'})");
  const entry = name => { t.q('.idea-add .menu-choice')[0].click(); t.q('.dialog .plist button').find(b => b.textContent.startsWith(name)).click(); };
  entry('Nora Bell'); entry('Harbor'); assert.deepEqual(t.names(), ['Harbor', 'Nora Bell']); entry('Nora Bell'); assert.equal(t.q('.idea').length, 2, 'an entry is on the board once');
  t.ev("setField(N,'name','Nora Bellamy'); paintIdeas()"); assert.ok(t.note('Nora Bellamy'));
  t.ev("records[N].trashed=1; paintIdeas()"); assert.ok(t.note('in the Trash')); t.ev("delete records[N].trashed; paintIdeas()");
  t.ev(`selectIdeas([ideas().find(x=>x.ref===S).id],true)`); t.key('Enter'); assert.equal(t.ev('view + uiState.Write'), 'Write' + t.w.S); t.ev("goView('Idea board')");
  // An area is put around what is selected and moves with it.
  t.ev("Object.values(records).forEach(x=>{if(x.type==='idea')deleteForever(x.id)}); render()");
  const a = t.add(300, 300, 'Clue one'), b = t.add(300, 420, 'Clue two'), c = t.add(900, 300, 'Elsewhere'); t.ev(`selectIdeas(['${a}','${b}'])`);
  t.press(t.note('Clue one'), 'contextmenu', 300, 300); t.q('.ctx button').find(x => /titled area/.test(x.textContent)).click(); t.write(t.q('.comment-text.idea-title')[0], 'Clues'); t.key('Enter');
  const area = t.ev('ideaState().sel[0]'); assert.equal(t.ev(`records['${area}'].kind`), 'area'); const at = id => [t.box(id).x, t.box(id).y], [pa, pb, pc] = [a, b, c].map(at);
  t.drag(t.note('Clues').querySelector('.idea-area-title'), [300, 270], [350, 300]); assert.deepEqual([at(a), at(b), at(c)], [[pa[0] + 50, pa[1] + 30], [pb[0] + 50, pb[1] + 30], pc]);
  t.ev(`selectIdeas(['${area}'],true)`); t.key('Delete'); assert.deepEqual(t.names(), ['Clue one', 'Clue two', 'Elsewhere'], 'deleting an area keeps its notes');
  // Box select, then one color for all.
  t.ev('selectIdeas([])'); t.drag(t.q('.idea-sheet')[0], [200, 200], [640, 640]); assert.deepEqual([...t.ev('ideaState().sel')].sort(), [a, b].sort()); t.tool('Plum').click(); assert.deepEqual([a, b, c].map(id => t.ev(`records['${id}'].color`) || ''), ['#74506f', '#74506f', '']);
  t.press(t.note('Elsewhere'), 'pointerdown', 900, 300, { shiftKey: true }); assert.equal(t.ev('ideaState().sel.length'), 3);
  // Colors have no names until you give them one.
  assert.ok(t.q('.idea-key')[0].hidden); const boxes = t.q('.idea-color-row input'); assert.equal(boxes.length, 6); assert.ok(boxes.every(i => !i.value)); assert.ok(t.q('.idea-swatch').filter(s => s.title).every(s => s.title === 'No color'));
  t.type(boxes[5], 'Clues'); assert.equal(t.q('.idea-key')[0].textContent, 'Clues'); t.ev('render()'); assert.equal(t.q('.idea-color-row input')[5].value, 'Clues'); await t.wait(700);
  assert.deepEqual(JSON.parse(files['/home/u/Book/skaldry.json']).items.project.ideaColors, { '#74506f': 'Clues' }); t.type(t.q('.idea-color-row input')[5], ''); assert.ok(t.q('.idea-key')[0].hidden); assert.ok(!t.ev("'ideaColors' in records.project"));
  // Pictures are copied into the project.
  t.ev("window.Image=function(){this.naturalWidth=800;this.naturalHeight=400;setTimeout(()=>this.onload())}"); await t.ev("addIdeaPicture({type:'image/png',arrayBuffer:async()=>new ArrayBuffer(4)})"); await t.wait(50);
  const pic = t.ev("ideas().find(x=>x.kind==='picture')"); assert.ok(pic); assert.deepEqual([pic.w, pic.h], [260, 130]); assert.ok(Object.keys(files).some(f => f.includes('/assets/' + pic.asset))); assert.ok(t.q('.idea.picture img').length);
  t.ev(`selectIdeas(['${pic.id}'],true)`); t.key('Delete'); assert.ok(t.ev(`!!records['${pic.id}'].trashed`)); assert.ok(Object.keys(files).some(f => f.includes('/assets/' + pic.asset)));
  assert.deepEqual(t.errors, []);
});
test('The idea board: Search, Find, Trash, keys and Send to idea board (#74)', async () => {
  const t = await openIdeas(); t.ev("window.S=createRecord('scene',{name:'Harbor',parent:'',cast:[],text:'Nora **walked** to the pier.\\nThe light at [[Gull Point]] was out.'}); window.N=createRecord('char',{name:'Nora Bell',text:''})");
  const a = t.add(300, 200, 'Tobacco tin'), b = t.add(700, 200, 'The boat', 'Tobacco again');
  t.ev("ideas(); changeIdeas(()=>newIdea({name:'Nora Bell',ref:N,x:500,y:500})); changeIdeas(()=>newIdea({kind:'area',x:0,y:0,w:900,h:600})); paintIdeas()");
  assert.deepEqual([...t.ev("quickSearch('tobacco').map(r=>r.x.name)")].sort(), ['The boat', 'Tobacco tin']); assert.deepEqual([...t.ev("quickSearch('nora bell').map(r=>r.x.type)")], ['char'], 'a card is not a second result');
  t.ev("uiState.q=''; view='Search'; render()"); assert.ok(t.q('.search-hit button').every(x => x.textContent)); t.ev("goView('Board')");
  t.ev(`goToRecord(records['${b}'])`); assert.equal(t.ev('view'), 'Idea board'); assert.equal(t.ev('ideaState().sel[0]'), b); assert.equal(t.ev("findMatches('tobacco').length"), 2); assert.equal(t.ev("findMatches('zoom').length + findMatches('character').length"), 0);
  // Arrow keys go to the nearest note, Ctrl+A takes everything, Ctrl+N makes a note.
  t.ev(`selectIdeas(['${b}'],true)`); t.key('ArrowLeft'); assert.equal(t.ev('ideaState().sel[0]'), a); t.key('a', { ctrlKey: true }); assert.equal(t.ev('ideaState().sel.length'), 4);
  assert.equal(t.ev('newHere()[0]'), 'New note on the board'); t.key('n', { ctrlKey: true }); assert.equal(t.q('.comment-text.idea-title').length, 1);
  // Leaving the screen ends the writing.
  t.write(t.q('.comment-text.idea-title')[0], 'Half a thought'); t.ev("goView('Board')"); assert.equal(t.ev('ideaState().editing'), null); assert.ok(t.names().includes('Half a thought')); assert.equal(t.ev('ideaStep'), null);
  // Selected words from a scene, without formatting. The scene stays as it was.
  const was = t.ev('records[S].text'); t.ev("openRecord(S); (()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('.prose[data-sid]'));getSelection().removeAllRanges();getSelection().addRange(r)})(); sendToIdeas()");
  const sent = t.ev('ideas().find(x=>x.src===S)'); assert.deepEqual([sent.name, sent.text], ['Nora walked to the pier.', 'The light at [[Gull Point]] was out.']); assert.equal(t.ev('records[S].text'), was); assert.equal(t.ev('view'), 'Write');
  t.q('.toast button')[0].click(); assert.equal(t.ev('view + ideaState().sel[0]'), 'Idea board' + sent.id); t.press(t.note('Nora walked'), 'contextmenu', 10, 10); t.q('.ctx button').find(x => x.textContent === 'Go to its scene').click(); assert.equal(t.ev('view + uiState.Write'), 'Write' + t.w.S);
  // A long passage has no title. Lists still have something to call it.
  t.ev(`window.L=newIdeaFrom(${JSON.stringify('The harbor master kept two books. '.repeat(8).trim())})`); assert.equal(t.ev('records[L].name'), ''); assert.ok(t.ev('nameOf(records[L])').startsWith('The harbor master')); t.ev("trashRecord(L); view='Trash'; render()"); assert.ok(t.q('.row strong').some(x => x.textContent.startsWith('The harbor master')));
  // Moving a note or drawing a line is no new version; changing its words is.
  assert.equal(t.ev(`recordContent({...records['${a}'],x:9,joins:[{id:'q',to:'z'}]})===recordContent(records['${a}'])`), true); assert.equal(t.ev(`recordContent({...records['${a}'],text:'x'})===recordContent(records['${a}'])`), false);
  assert.deepEqual(t.errors, []);
});
test('The idea board: @ links in notes open, follow a rename and count as mentions (#74)', async () => {
  const files = project(), t = await openIdeas({ files }); t.ev("window.opened=[]; store.openWindow=h=>opened.push(h); window.N=createRecord('char',{name:'Nora Bell',text:''}); window.G=createRecord('place',{name:'Gull Point',text:''})");
  const wait = () => t.wait(420), id = t.add(300, 200, 'Ask [[Nora Bell]] about the lamp', 'She was at [[Gull Point]].'), x = () => t.ev(`JSON.parse(JSON.stringify(records['${id}']))`);
  assert.deepEqual([x().name, x().title, x().text], ['Ask Nora Bell about the lamp', 'Ask [[Nora Bell]] about the lamp', 'She was at [[Gull Point]].']);
  assert.deepEqual(t.note('Nora Bell').querySelectorAll('.wl').length, 2); assert.equal(t.note('Nora Bell').querySelector('.idea-text').textContent, 'She was at Gull Point.');
  // The @ list in a note's title puts a link in, and offers a new entry like other editors do.
  t.ev(`selectIdeas(['${id}'],true); editIdea('${id}')`); const box = t.q('.comment-text.idea-title')[0]; box.append(t.w.document.createTextNode(' @Gull'));
  t.ev("(()=>{const n=document.querySelector('.comment-text.idea-title').lastChild;getSelection().collapse(n,n.data.length);mentionPicker={node:n,at:n.data.indexOf('@'),sel:0};paintMentionPicker()})()"); assert.ok(t.q('.mp button').some(o => o.textContent.startsWith('Gull Point')));
  t.ev('chooseMention(0)'); assert.equal(x().title, 'Ask [[Nora Bell]] about the lamp [[Gull Point]] '); t.key('Escape'); assert.equal(x().title, 'Ask [[Nora Bell]] about the lamp [[Gull Point]]'); assert.equal(x().name, 'Ask Nora Bell about the lamp Gull Point');
  // The first click selects the note. A click on a name after that opens it; a drag or a double-click doesn't.
  t.ev('selectIdeas([])'); const link = () => t.note('Nora Bell').querySelector('.wl'), click = () => { const l = link(); t.press(l, 'pointerdown', 300, 200); t.press(t.w, 'pointerup', 300, 200); t.press(l, 'click', 300, 200); };
  click(); await wait(); assert.equal(t.w.opened.length, 0); assert.equal(t.ev('ideaState().sel[0]'), id); click(); await wait(); assert.deepEqual([...t.w.opened], ['#' + t.w.N]);
  t.drag(link(), [300, 200], [360, 240]); await wait(); assert.equal(t.w.opened.length, 1); click(); click(); t.press(link(), 'dblclick', 300, 200); await wait(); assert.equal(t.w.opened.length, 1); assert.equal(t.ev('ideaState().editing'), id);
  t.press(t.q('.comment-text .wl')[0], 'click', 300, 200); assert.equal(t.w.opened.length, 2, 'while writing it opens as in other editors'); t.key('Escape');
  t.press(t.note('Nora Bell'), 'contextmenu', 10, 10); t.q('.ctx button').find(b => b.textContent === 'Open “Gull Point”').click(); assert.equal(t.w.opened.length, 3);
  // Nora's page lists the note, once for the note and never for a card.
  t.ev("changeIdeas(()=>newIdea({ref:N,x:900,y:500})); goToRecord(records[N])"); const by = t.q('.mention-group').find(g => /Mentioned by/.test(g.textContent)); assert.equal(by.querySelectorAll('.mention-row').length, 1); assert.ok(/Ask Nora Bell about the lamp/.test(by.textContent) && /Idea note/.test(by.textContent)); by.querySelector('.mention-name').click(); assert.equal(t.ev('view + ideaState().sel[0]'), 'Idea board' + id);
  // Renaming Nora changes the link in the note, on disk and in what Undo brings back.
  t.ev(`setIdeaAt=(x)=>changeIdeas(()=>setIdea('${id}',{text:x}))`); t.ev("setIdeaAt('Plain.')"); t.ev("records[N].name='Nora Bellamy'; relink('Nora Bell','Nora Bellamy'); records[G].name='Gull Rock'; relink('Gull Point','Gull Rock'); paintIdeas()");
  assert.equal(x().title, 'Ask [[Nora Bellamy]] about the lamp [[Gull Rock]]'); assert.equal(x().name, 'Ask Nora Bellamy about the lamp Gull Rock'); t.ev("undoRedo('undo')"); assert.equal(x().text, 'She was at [[Gull Rock]].'); assert.equal(t.note('Nora Bellamy').querySelectorAll('.wl.miss').length, 0);
  await t.wait(1600); const file = files['/home/u/Book/ideas/Ask Nora Bellamy about the lamp Gull Rock.md']; assert.ok(/title: "Ask \[\[Nora Bellamy\]\]/.test(file) && /\nShe was at \[\[Gull Rock\]\]\.\n$/.test(file), Object.keys(files).join());
  // As a record, the note keeps its links where the text can hold them and plain names where it can't.
  t.ev(`turnIdeaInto('${id}','task')`); assert.ok(t.ev(`records[records['${id}'].ref].text`).includes('[[Gull Rock]]')); t.ev("undoRedo('undo')"); t.ev(`turnIdeaInto('${id}','chapter')`); assert.deepEqual(JSON.parse(t.ev(`(()=>{const m=records[records['${id}'].ref];return JSON.stringify([m.name,m.synopsis])})()`)), ['Ask Nora Bellamy about the lamp Gull Rock', 'She was at Gull Rock.']);
  assert.deepEqual(t.errors, []);
});
test('The idea board: a note that becomes a scene can go straight into a chapter (#74)', async () => {
  const files = project(), t = await openIdeas({ files }), turn = id => { t.ev(`selectIdeas(['${id}'],true)`); t.tool('Turn into').click(); t.q('.ctx button').find(b => b.textContent === 'Scene').click(); }, made = id => t.ev(`JSON.parse(JSON.stringify(records[records['${id}'].ref]||null))`), key = k => t.q('.add-chapter-search')[0].dispatchEvent(new t.w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })), rows = () => t.q('.add-chapter-item').map(b => b.querySelector('.add-chapter-name').textContent);
  t.ev("recordsOf('scene').concat(recordsOf('chapter')).forEach(x=>deleteForever(x.id)); render()"); const first = t.add(300, 200, 'No chapters yet'); turn(first); assert.ok(!t.q('.dialog').length, 'with no chapters there is nothing to ask'); assert.equal(made(first).parent, '');
  t.ev("window.V=createRecord('char',{name:'Nora Bell'}); window.C1=createRecord('chapter',{name:'Arrival',order:1}); window.C2=createRecord('chapter',{name:'Departure',order:2,pov:V}); window.S1=createRecord('scene',{name:'Quay',parent:C2,cast:[],order:1}); render()");
  const a = t.add(600, 200, 'The storm', 'Nine days.'); turn(a); assert.deepEqual(rows(), ['Unassigned', '1.Arrival', '2.Departure']); assert.ok(t.q('.add-chapter-item')[0].classList.contains('on'));
  // Cancel leaves the note a note.
  t.q('.dialog button').find(b => b.textContent === 'Cancel').click(); assert.equal(made(a), null); assert.equal(t.ev('view'), 'Idea board');
  turn(a); key('ArrowDown'); key('ArrowDown'); key('Enter'); assert.ok(!t.q('.dialog').length); assert.equal(made(a).parent, t.w.C2); assert.equal(made(a).synopsis, 'Nine days.'); assert.equal(made(a).pov, t.w.V, 'it follows the chapter’s point of view'); assert.deepEqual(t.ev('chapterScenes(C2).map(s=>s.name).join()'), 'Quay,The storm'); assert.ok(/in Departure/.test(t.q('.toast')[0].textContent)); assert.equal(t.note('The storm').querySelector('.idea-kind').textContent, 'Scene');
  t.ev("undoRedo('undo')"); assert.ok(t.ev("chapterScenes(C2).length") === 1); t.ev("undoRedo('redo')"); assert.equal(t.ev('chapterScenes(C2).map(s=>s.name).join()'), 'Quay,The storm');
  // Searching or filtering leaves only chapters, and Enter alone keeps the scene unassigned.
  const b = t.add(600, 420, 'A letter'); turn(b); t.type(t.q('.add-chapter-search')[0], 'arr'); assert.deepEqual(rows(), ['1.Arrival']); t.type(t.q('.add-chapter-search')[0], ''); key('Enter'); assert.equal(made(b).parent, '');
  await t.wait(1600); assert.ok(Object.keys(files).some(f => /manuscript\/02 Departure\/02 The storm\.md$/.test(f)), Object.keys(files).join());
  assert.deepEqual(t.errors, []);
});
test('A menu near the edge of its page moves left to stay inside it', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready(); t.ev("goView('Board')");
  const menu = t.q('section details.pop')[0], panel = menu.lastElementChild, at = (el, right) => (el.getBoundingClientRect = () => ({ right })), open = () => { menu.open = true; menu.dispatchEvent(new t.w.Event('toggle')); };
  at(menu.closest('section'), 800); at(panel, 843); open(); assert.equal(panel.style.translate, '-51px');
  at(panel, 700); open(); assert.equal(panel.style.translate || '', '');
  assert.deepEqual(t.errors, []);
});
test('A name too long for the list is cut with an ellipsis and shows whole on hover (#75)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.N=createRecord('char',{name:'Nora Bell, keeper of the light at Gull Point',text:''}); if(view!=='Characters')goView('Characters'); render()");
  const name = () => t.q('main nav [data-id="' + t.w.N + '"] .item-name')[0], width = (all, seen) => { Object.defineProperty(name(), 'scrollWidth', { value: all, configurable: true }); Object.defineProperty(name(), 'clientWidth', { value: seen, configurable: true }); }, hover = () => name().dispatchEvent(new t.w.MouseEvent('mouseover', { bubbles: true }));
  width(300, 180); hover(); assert.equal(name().title, 'Nora Bell, keeper of the light at Gull Point');
  t.ev("rename(N,'Nora Bell of Gull Point, keeper')"); hover(); assert.equal(name().title, 'Nora Bell of Gull Point, keeper');
  // Once the list is wide enough there is nothing more to show.
  width(180, 180); hover(); assert.ok(!name().hasAttribute('title'));
  // Every row keeps to the list's width: in a group, a button left to size itself runs past the edge.
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'app.css'), 'utf8').replace(/\r/g, '');
  assert.ok(/nav\.binder \[data-id\] \{\n  width: calc\(100% - 12px\);/.test(css)); assert.ok(/\.item-name \{[^}]*text-overflow: ellipsis/.test(css));
  // The header's icons drop to a second line, and its menu and the chips stay as narrow as what holds them.
  assert.ok(/\.nav-header \{\n  position: relative;\n  flex-wrap: wrap;/.test(css)); assert.ok(/\.sort-menu > div \{[^}]*max-width: calc\(100% - 4px\)/.test(css)); assert.ok(/\.chip,\nselect\.chip\.add \{\n  max-width: 100%;/.test(css));
  assert.deepEqual(t.errors, []);
});
test('Text boxes in the side panels look like fields', async () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'app.css'), 'utf8').replace(/\r/g, '');
  const boxes = css.match(/\naside :is\(([^)]*)\) \{([^}]*)\}/);
  assert.match(boxes[2], /border: 1px solid var\(--ln\);/); assert.match(boxes[2], /background: var\(--ctl\);/);
  assert.match(css, /\naside :is\([^)]*\):focus \{\n  border-color: var\(--acc\);/);
  // Every box without a frame of its own is on that list: anything else you type in is a plain input or textarea.
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Arrival'});window.S=createRecord('scene',{parent:C,name:'Harbor',cast:[],text:'Fog.',comments:[{id:'c1',q:'Fog',text:'Colder?',t:1,done:false}]});window.N=createRecord('char',{name:'Nora Bell',text:''});prefs.rhide=false");
  const framed = where => { const all = t.q('main aside :is(textarea,[contenteditable="true"]):not(.title)'); assert.ok(all.length, where); for (const x of all) assert.ok(x.matches('aside :is(' + boxes[1] + '), label > textarea'), where + ': ' + x.className); };
  t.ev('openRecord(S)'); framed('scene'); assert.ok(t.q('main aside .comment-text').length); t.ev('openRecord(C)'); framed('chapter');
  t.ev("view='Outline';uiState.om='tree';uiState.osel=S;render()"); framed('Outline, scene'); t.ev('uiState.osel=N;render()'); framed('Outline, character');
  assert.deepEqual(t.errors, []);
});
// A project from before there were several boards: notes that name no board, with lines, a card, an area and one in the Trash.
const oldIdeas = () => {
  const at = n => '/home/u/Book/' + n, note = (id, name, more = '', text = '') => `---\nid: "${id}"\ntype: "idea"\ncreated: 1798340000000\nfmt2: 1\nfmt3: 1\nname: ${JSON.stringify(name)}\norder: 1798340000000\n${more}---\n${text}\n`;
  return {
    ...Object.fromEntries(['characters', 'ideas', 'trash'].map(d => [at(d), { dir: 1 }])),
    [at('characters/Nora Bell.md')]: '---\nid: "nora1"\ntype: "char"\nfmt2: 1\nfmt3: 1\nname: "Nora Bell"\norder: 1\n---\n\n',
    [at('ideas/The lamp.md')]: note('i1', 'The lamp', 'joins: [{"id":"j1","to":"i2","a":"r","b":"l","style":"dashed","label":"causes"},{"id":"j2","to":"i5"}]\nw: 200\nx: 100\ny: 120\n', 'Broken?'),
    [at('ideas/The boat.md')]: note('i2', 'The boat', 'color: "#45597e"\nw: 220\nx: 500\ny: 130\n', 'Seen by [[Nora Bell]].'),
    [at('ideas/Nora Bell.md')]: note('i3', 'Nora Bell', 'ref: "nora1"\nw: 176\nx: 500\ny: 400\n'),
    [at('ideas/Clues.md')]: note('i4', 'Clues', 'h: 260\nkind: "area"\nw: 700\nx: 60\ny: 60\n'),
    [at('trash/idea - Old thought (i5).md')]: note('i5', 'Old thought', 'trashed: 1798341000000\nw: 200\nx: 900\ny: 900\n')
  };
};
const ideaFiles = files => Object.fromEntries(Object.entries(files).filter(([f]) => /\/(ideas|trash)\//.test(f)));
test('Idea boards: the board a project had carries over as the first, with no note changed', async () => {
  const files = { ...project(), ...oldIdeas() }, was = ideaFiles(files), t = await openIdeas({ files });
  assert.deepEqual([...t.ev('ideaBoards().map(b=>b.name)')], ['Idea board']); assert.deepEqual(t.names(), ['Clues', 'Nora Bell', 'The boat', 'The lamp']);
  assert.deepEqual([t.box('i1').x, t.box('i1').y, t.box('i2').w, t.box('i4').h], [100, 120, 220, 260]); assert.deepEqual(t.lines(), [['The lamp', 'The boat']]); assert.equal(t.q('span.idea-label')[0].textContent, 'causes');
  await t.wait(1700); assert.deepEqual(ideaFiles(files), was, 'every note file is as it was');
  assert.ok(/id: "ideaboard-first"/.test(files['/home/u/Book/idea-boards/Idea board.md'])); assert.equal(Object.keys(files).filter(f => /idea-boards\/.*md$/.test(f)).length, 1);
  // Opened again, nothing is made twice. The one in the Trash comes back on that board, with its line.
  const again = await openIdeas({ files }); await again.wait(1700); assert.deepEqual(ideaFiles(files), was); assert.equal(again.ev('ideaBoards().length'), 1);
  again.ev("restore(records.i5)"); assert.deepEqual(again.lines(), [['The lamp', 'The boat'], ['The lamp', 'Old thought']]);
  // Changes to old notes, and undoing them, leave them on the board.
  again.ev("selectIdeas(['i2'],true)"); again.tool('Red').click(); again.key('ArrowRight', { ctrlKey: true }); assert.equal(again.box('i2').x, 510); again.ev("undoRedo('undo')"); again.ev("undoRedo('undo')"); assert.deepEqual([again.box('i2').x, again.ev('records.i2.color')], [500, '#45597e']); assert.equal(again.names().length, 5);
  // The board is made for its notes when the project opens, whichever screen that is on.
  const third = boot({ files: { ...project(), ...oldIdeas() }, project: '/home/u/Book' }); await third.ready(); assert.equal(third.ev('ideaBoards().length'), 1); assert.equal(third.ev('quickSearch("lamp").length'), 1);
  const none = boot({ files: project(), project: '/home/u/Book' }); await none.ready(); assert.equal(none.ev('ideaBoards().length'), 0, 'a project without notes gets one when the screen is opened');
  assert.deepEqual([...t.errors, ...again.errors, ...third.errors], []);
});
test('Idea boards: several in one project, each with its own notes, place and undo', async () => {
  const files = project(), t = await openIdeas({ files }), first = t.ev('openIdeaBoard'), nav = name => t.q('main > nav [data-id]').find(b => b.textContent === name), title = () => t.q('.idea-board-name textarea')[0], blank = () => t.q('.idea').length;
  const a = t.add(300, 200, 'The lamp'); t.q('main > nav .new-entry-button')[0].click();
  assert.equal(title().value, 'New idea board'); assert.equal(t.w.document.activeElement, title(), 'its name is ready to be typed'); assert.equal(blank(), 0);
  t.type(title(), 'Act two'); assert.ok(nav('Act two').classList.contains('on')); assert.ok(t.w.document.title.startsWith('Act two')); t.ev('document.activeElement.blur()');
  const second = t.ev('openIdeaBoard'), b = t.add(400, 300, 'The storm'); assert.notEqual(second, first); assert.equal(t.ev(`records['${b}'].board`), second); assert.deepEqual(t.names(), ['The storm']);
  // Undo stays on its own board.
  t.ev("undoRedo('undo')"); assert.equal(blank(), 0); t.ev("undoRedo('undo')"); nav('Idea board').click(); assert.deepEqual(t.names(), ['The lamp']); nav('Act two').click(); t.ev("undoRedo('redo')"); assert.deepEqual(t.names(), ['The storm']);
  // Going to another board ends the writing on this one.
  t.ev(`editIdea('${b}')`); t.write(t.q('.comment-text.idea-title')[0], 'The great storm'); nav('Idea board').click(); assert.equal(t.ev('ideaStep'), null); assert.equal(t.ev(`records['${b}'].name`), 'The great storm'); assert.equal(t.ev(`ideaStates()['${second}'].editing`), null);
  // Search and links lead to the board a note is on, and the screen comes back to the board it showed last.
  t.ev(`goView('Board'); goToRecord(records['${b}'])`); assert.equal(t.ev('openIdeaBoard'), second); assert.ok(t.note('The great storm')); t.ev("goView('Board'); goView('Idea board')"); assert.equal(t.ev('openIdeaBoard'), second);
  assert.deepEqual([...t.ev("quickSearch('act two').map(r=>r.x.type)")], ['ideaboard']); assert.equal(t.ev("currentRecord()"), null, 'Delete on the board never means the board');
  await t.wait(1700); assert.ok(/board: "/.test(files['/home/u/Book/ideas/The great storm.md'])); assert.ok(files['/home/u/Book/idea-boards/Act two.md']);
  const again = await openIdeas({ files }); assert.deepEqual([...again.ev('ideaBoards().map(b=>b.name)')], ['Idea board', 'Act two']); again.ev(`uiState['Idea board']='${second}'; render()`); assert.deepEqual(again.names(), ['The great storm']);
  // A name left blank gets one, and renaming a board leaves links alone.
  again.ev("setField(createRecord('char',{name:'Nora Bell',text:'Saw [[Act two]].'}),'order',1); render()"); again.ev("startRename(document.querySelector('nav [data-id].on'))"); again.q('.rename-input')[0].value = 'Act three'; again.q('.rename-input')[0].blur(); assert.equal(again.ev(`records['${second}'].name`), 'Act three'); assert.ok(again.ev("recordsOf('char').some(c=>c.text==='Saw [[Act two]].')"));
  const box = again.q('.idea-board-name textarea')[0]; box.focus(); again.type(box, ' '); box.blur(); assert.equal(again.ev(`records['${second}'].name`), 'Untitled board');
  assert.ok(a); assert.deepEqual([...t.errors, ...again.errors], []);
});
test('Idea boards: deleting one keeps its notes with it until it is restored or gone for good', async () => {
  const files = { ...project(), ...oldIdeas() }, t = await openIdeas({ files }), was = ideaFiles(files); t.ev("window.N=records.nora1; newIdeaBoard()"); t.ev("rename(openIdeaBoard,'Act two'); window.B2=openIdeaBoard; render()"); const b = t.add(300, 200, 'The storm');
  const by = () => t.ev('notesNaming(N).length'); assert.equal(by(), 1);
  // From the list, as for any entry.
  t.press(t.q('nav [data-id="ideaboard-first"]')[0], 'contextmenu', 200, 100); t.q('.ctx button').find(x => /^Delete/.test(x.textContent)).click(); assert.ok(/with 4 items on it/.test(t.q('.dialog')[0].textContent)); t.q('.dialog .danger-btn')[0].click();
  assert.deepEqual([...t.ev('ideaBoards().map(x=>x.name)')], ['Act two']); assert.deepEqual(t.names(), ['The storm'], 'its notes don’t turn up on another board'); assert.equal(by(), 0); assert.equal(t.ev("quickSearch('lamp').length"), 0); assert.ok(t.ev('!records.nora1.trashed'));
  await t.wait(1700); assert.deepEqual(Object.fromEntries(Object.entries(ideaFiles(files)).filter(([f]) => f in was)), was); assert.ok(Object.keys(files).some(f => /trash\/ideaboard - Idea board/.test(f)));
  // Undo on the message, then the Trash.
  t.q('.toast button')[0].click(); assert.equal(t.ev('ideaBoards().length'), 2); t.ev("trashRecord('ideaboard-first'); view='Trash'; render()"); const row = name => t.q('.row').find(r => r.querySelector('strong').textContent === name);
  assert.ok(/Idea board with 4 items/.test(row('Idea board').textContent)); row('Idea board').querySelector('button').click(); t.ev("uiState['Idea board']='ideaboard-first'; view='Idea board'; render()"); assert.deepEqual(t.names(), ['Clues', 'Nora Bell', 'The boat', 'The lamp']); assert.equal(t.lines().length, 1);
  // Restoring one note brings back the board it was on.
  t.ev("trashRecord('ideaboard-first'); restore(records.i5)"); assert.ok(t.ev("!records['ideaboard-first'].trashed && !records.i5.trashed")); t.ev("trashRecord('i5')");
  // For good: its notes go, the entry a card stood for and a note deleted earlier don't.
  t.ev("trashRecord('ideaboard-first'); view='Trash'; render()"); const gone = [...row('Idea board').querySelectorAll('button')].find(x => x.textContent === 'Delete forever'); gone.click(); assert.ok(t.ev("records['ideaboard-first']"), 'the first click only asks'); gone.click();
  assert.equal(t.ev("['ideaboard-first','i1','i2','i3','i4'].filter(i=>records[i]).length"), 0); assert.ok(t.ev('records.nora1 && records.i5 && records[B2]')); assert.ok(t.ev(`records['${b}']`));
  await t.wait(1700); assert.deepEqual(Object.keys(files).filter(f => /\/ideas\//.test(f)), ['/home/u/Book/ideas/The storm.md']); t.ev("restore(records.i5); uiState['Idea board']=B2; view='Idea board'; render()"); assert.deepEqual(t.names(), ['Old thought', 'The storm'], 'a note whose board is gone turns up on the first there is');
  // With every board deleted the screen offers a new one.
  t.ev("records['ideaboard-first']={id:'ideaboard-first',type:'ideaboard',name:'Idea board',order:0,trashed:1}; trashRecord(B2); render()"); assert.equal(t.q('main .empty button').length, 1); assert.equal(t.q('main .new-entry-button').length, 0); assert.equal(t.ev('newHere()[0]'), 'New idea board'); t.key('Delete'); t.key('a', { ctrlKey: true }); t.q('main .empty button')[0].click(); assert.equal(t.ev('ideaBoards().length'), 1); assert.equal(t.q('.idea-sheet').length, 1);
  assert.deepEqual(t.errors, []);
});
test('Idea boards: notes move to another board, together with what is in an area', async () => {
  const files = { ...project(), ...oldIdeas() }, t = await openIdeas({ files }), pick = name => { t.q('.ctx button').find(x => x.textContent.startsWith(name)).click(); };
  t.press(t.note('Clues'), 'contextmenu', 80, 80); pick('Move to another board'); assert.deepEqual(t.q('.ctx button').map(x => x.textContent), ['New idea board']); pick('New idea board');
  assert.deepEqual(t.names(), ['Nora Bell']); assert.equal(t.ev('ideaBoards().length'), 2); assert.equal(t.q('main > nav [data-id]').length, 2); const other = t.ev('ideaBoards()[1].id');
  t.ev(`uiState['Idea board']='${other}'; render()`); assert.deepEqual(t.names(), ['Clues', 'The boat', 'The lamp']); assert.deepEqual(t.lines(), [['The lamp', 'The boat']]); assert.deepEqual([t.box('i2').x - t.box('i1').x, t.box('i2').y - t.box('i1').y, t.box('i1').x - t.box('i4').x], [400, 10, 40]);
  // One note back: its line waits until both are together again.
  t.ev("selectIdeas(['i2'],true)"); t.press(t.note('The boat'), 'contextmenu', 80, 80); pick('Move to another board'); assert.deepEqual(t.q('.ctx button').map(x => x.textContent), ['Idea board', 'New idea board']); pick('Idea board'); assert.equal(t.lines().length, 0); assert.ok(/moved to “Idea board”/.test(t.q('.toast')[0].textContent));
  // A change made over there is not undone from here; the move itself is.
  t.ev("uiState['Idea board']='ideaboard-first'; render()"); t.ev("selectIdeas(['i2'],true)"); t.key('ArrowRight', { ctrlKey: true }); const x = t.box('i2').x; t.ev(`uiState['Idea board']='${other}'; render()`); t.ev("undoRedo('undo')"); assert.deepEqual(t.lines(), [['The lamp', 'The boat']]); const back = t.box('i2').x; assert.notEqual(back, x);
  t.ev("uiState['Idea board']='ideaboard-first'; render()"); t.ev("undoRedo('undo')"); assert.equal(t.ev('records.i2.x'), back, 'undo on the other board leaves a note that has moved on alone');
  assert.deepEqual(t.errors, []);
});
test('Idea boards: the panel adds entries one at a time, by ticks and by dragging', async () => {
  const files = project(), t = await openIdeas({ files }); t.ev("for(const n of ['Tomas Reed','Nora Bell'])createRecord('char',{name:n,text:'',aliases:n==='Nora Bell'?['The keeper']:[]}); window.C=createRecord('chapter',{name:'Arrival',order:1}); createRecord('scene',{name:'Harbor',parent:C,cast:[],text:''}); createRecord('scene',{name:'Loose end',parent:'',cast:[],text:''}); createRecord('task',{name:'Check tides'}); render()");
  const rows = () => t.q('.board-entry .item-name').map(x => x.textContent), row = name => t.q('.board-entry').find(x => x.querySelector('.item-name').textContent === name), search = () => t.q('.entries-head input')[0], add = () => t.q('.entries-foot button')[0];
  assert.ok(rows().indexOf('Nora Bell') < rows().indexOf('Tomas Reed')); assert.ok(['Arrival', 'Harbor', 'Loose end', 'Check tides'].every(n => rows().includes(n))); assert.ok(add().disabled);
  t.type(search(), 'keeper'); assert.deepEqual(rows(), ['Nora Bell'], 'other names count'); t.type(search(), 'zzz'); assert.deepEqual(rows(), []); t.type(search(), '');
  t.choose(t.q('.entries-head select')[0], 'scene'); assert.ok(rows().includes('Loose end') && !rows().includes('Nora Bell')); t.choose(t.q('.entries-head select')[0], '');
  // Ticks last through a search, and go on the board as one step.
  const tick = name => { const i = row(name).querySelector('input'); i.checked = !i.checked; i.dispatchEvent(new t.w.Event('change', { bubbles: true })); };
  tick('Tomas Reed'); t.type(search(), 'harb'); tick('Harbor'); assert.equal(add().textContent, 'Add 2 to the board'); t.type(search(), ''); assert.ok(row('Tomas Reed').querySelector('input').checked); add().click();
  assert.deepEqual(t.names(), ['Harbor', 'Tomas Reed']); assert.equal(t.ev('ideaState().undo.length'), 1); assert.equal(t.ev('ideaState().sel.length'), 2); assert.ok(add().disabled); const [p, q] = t.ev('JSON.parse(JSON.stringify(ideas().map(x=>[x.x,x.y])))'); assert.notDeepEqual(p, q);
  // What is there already says so, and a click finds it.
  assert.ok(/On this board/.test(row('Harbor').textContent)); t.ev('selectIdeas([])'); row('Harbor').click(); assert.equal(t.ev('ideaName(records[ideaState().sel[0]])'), 'Harbor');
  t.ev("undoRedo('undo')"); assert.equal(t.names().length, 0); assert.ok(row('Harbor').querySelector('input')); t.ev("undoRedo('redo')"); assert.ok(row('Harbor').classList.contains('there'));
  // Enter in the search box takes the first match that isn't there yet.
  search().focus(); t.type(search(), 'nora'); t.key('Enter'); assert.ok(t.names().includes('Nora Bell')); assert.equal(t.w.document.activeElement, search()); t.key('Enter'); assert.equal(t.names().length, 3); t.key('Escape'); assert.equal(search().value, '');
  // Dragged: a ticked one brings the others, and the card's middle is where it was let go.
  const drag = (name, x, y) => { const ev = (el, type) => { const e = new t.w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }); e.dataTransfer = { types: ['text/plain'], setData() {}, files: [] }; el.dispatchEvent(e); }, el = row(name), sheet = t.q('.idea-sheet')[0]; ev(el, 'dragstart'); ev(sheet, 'dragover'); const places = t.q('.entry-place').length; ev(sheet, 'drop'); ev(el, 'dragend'); return places; };
  assert.equal(drag('Check tides', 700, 500), 1); assert.equal(t.q('.entry-place').length, 0); const at = t.ev("JSON.parse(JSON.stringify(ideas().find(x=>x.name==='Check tides')))"), view = t.ev('ideaView()'); assert.deepEqual([at.x, at.y], [Math.round((700 - view.x) / view.s - 88), Math.round((500 - view.y) / view.s - 32)]);
  tick('Arrival'); tick('Loose end'); assert.equal(drag('Loose end', 300, 300), 2); assert.equal(t.names().length, 6); assert.equal(t.ev('entriesInHand'), null); assert.equal(t.ev('entriesShown().picked.length'), 0);
  // Another board starts without them, and the entries themselves were never touched.
  t.ev('newIdeaBoard()'); assert.equal(t.q('.board-entry.there').length, 0); assert.equal(t.ev("recordsOf('char').length"), 2); assert.equal(t.q('.idea-add .menu-choice')[0].textContent, 'Existing entry…');
  assert.deepEqual(t.errors, []);
});
test('Idea boards: Add to idea board on right-click, and sending text, ask which board only when there are several', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready(); Object.assign(t, boardTools(t)); t.ev("window.N=createRecord('char',{name:'Nora Bell',text:''}); window.S=createRecord('scene',{name:'Harbor',parent:'',cast:[],text:'The pier.'}); goToRecord(records[N])");
  const menu = id => { t.press(t.q(`nav [data-id="${id}"]`)[0], 'contextmenu', 100, 100); return t.q('.ctx button'); }, item = (id, label) => menu(id).find(b => b.textContent.startsWith(label)), on = b => t.ev(`JSON.stringify(ideasOn('${b}').map(ideaName))`), first = 'ideaboard-first';
  // With no board yet, the first one is made.
  assert.equal(t.ev('ideaBoards().length'), 0); item(t.w.N, 'Add to idea board').click(); assert.equal(on(first), '["Nora Bell"]'); assert.equal(t.ev('view'), 'Characters'); assert.ok(/Nora Bell.*Idea board/.test(t.q('.toast')[0].textContent));
  item(t.w.N, 'Show on idea board').click(); assert.equal(t.ev('view'), 'Idea board'); assert.equal(t.q('.idea.selected').length, 1); t.ev("undoRedo('undo')"); assert.equal(on(first), '[]'); t.ev("undoRedo('redo')");
  // Several: a list, the one used last on top, with a tick by those that have it.
  t.ev("newIdeaBoard(); rename(openIdeaBoard,'Act two'); window.B2=openIdeaBoard; openRecord(S)"); const list = () => t.q('.ctx button').map(b => b.textContent); item(t.w.S, 'Add to idea board…').click(); assert.deepEqual(list(), ['Act two', 'Idea board', 'New idea board']); t.q('.ctx button')[1].click(); assert.deepEqual([on(first), on(t.w.B2)], ['["Nora Bell","Harbor"]', '[]']); assert.equal(t.ev('view + openIdeaBoard'), 'Write' + t.w.B2);
  item(t.w.S, 'Add to idea board…').click(); assert.deepEqual(list(), ['Act two', 'Idea board✓', 'New idea board']); t.q('.ctx button')[1].click(); assert.equal(t.ev('view + openIdeaBoard'), 'Idea board' + first, 'already there: it is shown'); assert.equal(on(first), '["Nora Bell","Harbor"]');
  t.ev('openRecord(S)'); item(t.w.S, 'Add to idea board…').click(); t.q('.ctx button')[2].click(); assert.equal(t.ev('ideaBoards().length'), 3); assert.equal(on(t.ev('ideaBoards()[2].id')), '["Harbor"]');
  // Text goes the same way.
  t.ev("openRecord(S); (()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('.prose[data-sid]'));getSelection().removeAllRanges();getSelection().addRange(r)})(); sendToIdeas()"); assert.equal(list().length, 4); t.q('.ctx button').find(b => b.textContent === 'Act two').click(); assert.equal(on(t.w.B2), '["The pier."]'); assert.ok(/Sent to “Act two”/.test(t.q('.toast')[0].textContent)); t.q('.toast button')[0].click(); assert.equal(t.ev('openIdeaBoard'), t.w.B2);
  // Not for a board itself, nor for books and acts.
  assert.ok(!menu(t.w.B2).some(b => /idea board/.test(b.textContent)));
  assert.deepEqual(t.errors, []);
});
test('Idea boards: two windows on one project, each on its own board', async () => {
  const files = { ...project(), ...oldIdeas() }, app = newApp(), a = boot({ files, project: '/home/u/Book', app, label: 'main' }); await a.ready(); Object.assign(a, boardTools(a)); a.ev("goView('Idea board')"); await a.ev('finishSaving()');
  const b = boot({ files, project: '/home/u/Book', app, label: 'w2' }); await b.ready(); Object.assign(b, boardTools(b)); b.ev("goView('Idea board')"); assert.equal(b.ev('ideaBoards().length'), 1, 'the second window makes no board of its own');
  b.ev("newIdeaBoard(); rename(openIdeaBoard,'Act two'); window.B2=openIdeaBoard; render()"); const n = b.add(300, 200, 'The storm'); await b.ev('finishSaving()'); await a.wait(1200);
  assert.deepEqual([...a.ev('ideaBoards().map(x=>x.name)')], ['Idea board', 'Act two']); assert.equal(a.ev('openIdeaBoard'), 'ideaboard-first'); assert.equal(a.names().length, 4); assert.equal(a.q('main > nav [data-id]').length, 2);
  // A note moved in one window shows up in the other, and a board deleted there gives way to the next.
  a.ev(`moveIdeasTo(['i3'],'${b.w.B2}')`); await a.ev('finishSaving()'); await b.wait(1200); assert.deepEqual(b.names(), ['Nora Bell', 'The storm']);
  a.ev(`deleteRecord(records['${b.w.B2}'])`); await a.ev('finishSaving()'); await b.wait(1200); assert.equal(b.ev('openIdeaBoard'), 'ideaboard-first'); assert.deepEqual(b.names(), ['Clues', 'The boat', 'The lamp']);
  await a.wait(1000); assert.ok(files['/home/u/Book/ideas/The storm.md'], n); assert.deepEqual([...a.errors, ...b.errors], []);
});
test('Padding, margins and gaps use the spacing scale (#11)', () => {
  const read = (...p) => require('fs').readFileSync(require('path').join(__dirname, '..', ...p), 'utf8').replace(/\r/g, '');
  const css = read('src', 'app.css').replace(/\/\*[^]*?\*\//g, '');
  const scale = [...css.matchAll(/--space-(\d+): (\d+)px;/g)].map(m => [+m[1], +m[2]]);
  assert.deepEqual(scale.map(s => s[1]), [2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 32, 40]);
  // The guide lists the same steps.
  assert.deepEqual([...read('docs', 'DESIGN-TOKENS.md').matchAll(/`--space-(\d+)` \| (\d+)px/g)].map(m => [+m[1], +m[2]]), scale);
  const sizes = scale.map(s => s[1]), raw = [];
  for (const [, prop, value] of css.matchAll(/[\s;{]((?:padding|margin)[a-z-]*|(?:row-|column-)?gap):\s*([^;}]+)/g))
    if ([...value.matchAll(/(?<![\w.])(\d+)px/g)].some(m => sizes.includes(+m[1]))) raw.push(prop + ': ' + value.trim());
  assert.deepEqual(raw, [], 'use --space-* for these');
  for (const [, n] of css.matchAll(/var\(--space-(\d+)/g)) assert.ok(scale.some(s => s[0] === +n), '--space-' + n + ' is not a step');
});
test('A scene has a purpose under its summary, wherever the summary shows (#24)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Arrival',synopsis:'Nora lands.'});window.A=createRecord('scene',{parent:C,name:'Harbor',synopsis:'She steps off the boat.',cast:[],text:'Fog.'});window.B=createRecord('scene',{parent:C,name:'The stairs',cast:[],text:'Steps.'});openRecord(A)");
  const section = name => t.q('main aside .panel-section').find(s => s.querySelector('summary').textContent === name), box = () => section('Purpose').querySelector('textarea');
  // Write: a section of its own right after Synopsis, with the same kind of box, and only on scenes.
  assert.equal(section('Synopsis').nextElementSibling, section('Purpose')); const summary = section('Synopsis').querySelector('textarea');
  assert.equal(box().className, summary.className); assert.equal(box().parentElement.children.length, summary.parentElement.children.length);
  assert.equal(summary.placeholder, 'What happens in this scene?'); assert.equal(box().placeholder, 'What is the intent for this scene?');
  t.type(box(), 'Show that Nora & the town <do not> trust each other');
  const saved = t.ev('records[A].purpose'); assert.equal(saved, 'Show that Nora & the town <do not> trust each other', 'saved without the prefix');
  await t.wait(1500); assert.ok(Object.values(files).some(f => typeof f === 'string' && f.includes('\npurpose: ' + JSON.stringify(saved) + '\n')), 'on disk');
  t.ev('openRecord(C)'); assert.ok(section('Synopsis')); assert.ok(!section('Purpose'));
  // Board: on the card once there is one, and added from the card's menu before that.
  t.ev("view='Board';render()"); const card = n => t.q('.card').find(c => c.querySelector('[data-sid]').value === n), add = n => [...card(n).querySelectorAll('.more button')].find(b => b.textContent === 'Add purpose');
  assert.equal(card('Harbor').querySelector('.purpose textarea').value, saved); assert.equal(card('Harbor').querySelector('.purpose-prefix').textContent, 'Purpose:'); assert.ok(!card('Harbor').querySelector('.purpose').hidden); assert.ok(!add('Harbor'));
  assert.ok(card('The stairs').querySelector('.purpose').hidden); add('The stairs').click(); const fresh = card('The stairs').querySelector('.purpose'); assert.ok(!fresh.hidden); assert.equal(t.w.document.activeElement, fresh.querySelector('textarea'));
  t.type(fresh.querySelector('textarea'), 'Plant the number'); assert.equal(t.ev('records[B].purpose'), 'Plant the number');
  // Outline: under the summary in the table and the tree, and a box of its own in the panel.
  t.ev("view='Outline';uiState.om='table';render()"); assert.deepEqual([...t.q('.outline-gist')[0].children].map(x => x.textContent), ['She steps off the boat.', 'Purpose: ' + saved]);
  t.ev("uiState.om='tree';uiState.osel=A;render()"); assert.deepEqual([...t.q('.outline-row.sc .outline-about')[0].children].map(x => x.textContent), ['She steps off the boat.', 'Purpose: ' + saved]);
  const field = t.q('.outline-panel label').find(l => l.firstChild.textContent === 'Purpose').querySelector('textarea'); assert.equal(field.placeholder, 'What is the intent for this scene?'); assert.equal(field.value, saved); t.type(field, 'Set the town against her'); assert.equal(t.ev('records[A].purpose'), 'Set the town against her');
  assert.ok(t.ev('searchableText(records[A])').includes('Set the town against her'));
  // Exports leave it out until it is asked for.
  assert.ok(!/Set the town/.test(t.ev('outlineMarkdown()') + t.ev('markdown()')));
  t.ev("setExportOption('oPurpose',true);setExportOption('purpose',true)");
  assert.match(t.ev('outlineMarkdown()'), /She steps off the boat\.\n\n\*\*Purpose:\*\* Set the town against her\n/); assert.ok(t.ev('markdown()').includes('Purpose: Set the town against her'));
  t.ev("records[A].purpose=" + JSON.stringify(saved) + ";window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)};outlineDocx()");
  const doc = new t.w.DOMParser().parseFromString(t.ev("__cap['word/document.xml']"), 'application/xml'); assert.ok(!doc.querySelector('parsererror')); assert.ok(doc.documentElement.textContent.includes('Purpose: ' + saved));
  // Emptied, it leaves no line behind.
  t.ev("setField(A,'purpose','');view='Outline';uiState.om='table';render()"); assert.equal(t.q('.outline-gist')[0].children.length, 1);
  assert.deepEqual(t.errors, []);
});
test('A scene has a checklist of what it accomplishes, and the list can be changed (#26)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Arrival'});window.A=createRecord('scene',{parent:C,name:'Harbor',cast:[],text:'Fog.'});window.B=createRecord('scene',{parent:C,name:'The stairs',cast:[],text:'Steps.'});openRecord(A)");
  const section = name => t.q('main aside .panel-section').find(s => s.querySelector('summary').textContent === name), names = () => t.q('.checklist label').map(l => l.textContent);
  const tick = name => t.q('.checklist label').find(l => l.textContent === name).querySelector('input').click(), on = id => JSON.parse(t.ev('JSON.stringify(records[' + id + '].accomplishes||null)'));
  const press = (label, where = '.dialog button') => t.q(where).find(b => b.textContent === label || b.getAttribute('aria-label') === label).click(), rows = () => t.q('.list-editor input');
  // The four to start with, none ticked, in a section after Purpose. Looking writes nothing.
  assert.equal(section('Purpose').nextElementSibling, section('Accomplishments')); assert.deepEqual(names(), ['Advances the plot', 'Explores the world', 'Develops relationships', 'Builds the characters']);
  assert.equal(t.q('.checklist input:checked').length, 0); assert.equal(on('A'), null); assert.equal(t.ev('projectSettings().accomplishments'), undefined);
  // Several can be ticked, and they reach the scene's file.
  tick('Builds the characters'); tick('Advances the plot'); tick('Explores the world'); tick('Explores the world'); assert.deepEqual(on('A'), ['characters', 'plot']); assert.equal(on('B'), null);
  await t.wait(1500); assert.ok(Object.values(files).some(f => typeof f === 'string' && f.includes('\naccomplishes: ["characters","plot"]\n')), 'on disk');
  t.ev('openRecord(C)'); assert.ok(!section('Accomplishments'), 'scenes only');
  // Edit list: rename, refuse a blank or a name in use, add, reorder.
  t.ev('openRecord(A)'); press('Edit list\u2026', '.accomplishments button'); assert.equal(rows().length, 4);
  const settle = (i, v) => { t.type(rows()[i], v); rows()[i].dispatchEvent(new t.w.Event('change', { bubbles: true })); };
  settle(0, 'Moves the plot'); settle(1, ' '); settle(2, 'moves the PLOT'); assert.deepEqual(rows().map(x => x.value).slice(0, 2), ['Moves the plot', 'Explores the world']); assert.ok(!/moves the PLOT/.test(t.ev('JSON.stringify(accomplishments())')));
  press('Add item'); assert.equal(t.w.document.activeElement, rows()[4]); settle(4, 'Raises a question'); press('Move up: Raises a question');
  press('Done'); assert.deepEqual(names(), ['Moves the plot', 'Explores the world', 'Develops relationships', 'Raises a question', 'Builds the characters']);
  assert.deepEqual(t.q('.checklist input:checked').map(x => x.parentElement.textContent), ['Moves the plot', 'Builds the characters'], 'ticks follow a rename and a move');
  // Removing one in use asks first, leaves scene files alone, and Undo brings back its place and ticks.
  press('Edit list\u2026', '.accomplishments button'); press('Remove: Moves the plot'); assert.match(t.q('.dialog')[0].textContent, /Moves the plot.*1 scene has this ticked/); press('Cancel'); assert.equal(rows().length, 5);
  press('Remove: Moves the plot'); press('Remove'); assert.equal(rows().length, 4); assert.deepEqual(on('A'), ['characters', 'plot']); assert.deepEqual(names()[0], 'Explores the world');
  tick('Develops relationships'); assert.deepEqual(on('A'), ['characters', 'plot', 'relationships']);
  press('Undo', '.toast button'); assert.equal(rows()[0].value, 'Moves the plot'); press('Done'); assert.equal(t.q('.checklist input:checked').length, 3);
  // Outline: a column that starts off, even for someone who chose columns before it existed, and sorts empty scenes first.
  t.ev("prefs.ohide=['time'];view='Outline';uiState.om='table';uiState.og='none';render()"); const heads = () => t.q('.otab thead th').map(x => x.dataset.column); assert.ok(!heads().includes('accomplishments'));
  const column = () => t.q('.menu-choice').find(b => b.textContent.endsWith('Accomplishments')); column().click(); assert.ok(heads().includes('accomplishments')); assert.equal(t.ev('prefs.oacc'), true); assert.deepEqual(JSON.parse(t.ev('JSON.stringify(prefs.ohide)')), ['time']);
  assert.ok(t.q('.outline-table-row')[0].textContent.includes('Moves the plot, Develops relationships, Builds the characters')); t.q('th[data-column=accomplishments] .thb')[0].click(); assert.deepEqual(t.q('.outline-table-row').map(r => r.dataset.id), [t.ev('B'), t.ev('A')]);
  column().click(); assert.ok(!heads().includes('accomplishments'));
  // The Outline's panel has the same checklist, and exports say nothing of it.
  t.ev("uiState.om='tree';uiState.osel=B;render()"); assert.equal(t.q('.outline-panel .checklist').length, 1); tick('Raises a question'); assert.equal(on('B').length, 1);
  assert.ok(!/Raises a question|Moves the plot/.test(t.ev('outlineMarkdown()') + t.ev('markdown()')));
  // An emptied list stays empty and can be added to again.
  t.ev("setAccomplishments([]);openRecord(A)"); assert.equal(names().length, 0); press('Edit list\u2026', '.accomplishments button'); press('Add item'); assert.equal(rows().length, 1);
  // Reopened, the project keeps its list and its ticks.
  t.ev("setAccomplishments([{id:'plot',name:'Moves the plot'}])"); await t.wait(1500); const again = boot({ files, project: '/home/u/Book' }); await again.ready();
  assert.equal(again.ev("accomplished(recordsOf('scene').find(s=>s.name==='Harbor')).join()"), 'Moves the plot'); assert.deepEqual([...t.errors, ...again.errors], []);
});
test('Scenes take their status from a list the author names and orders, and start with the first (#36)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Arrival'});window.A=createRecord('scene',{parent:C,name:'Harbor',cast:[],text:'Fog.'});window.B=createRecord('scene',{parent:C,name:'The stairs',cast:[],text:'Steps.',status:'revised'});window.O=createRecord('scene',{parent:C,name:'The ring',cast:[],text:'Gold.',status:''});openRecord(A)");
  const press = (label, where = '.dialog button') => t.q(where).find(b => b.textContent === label || b.getAttribute('aria-label') === label).click(), rows = () => t.q('.list-editor input').map(x => x.value);
  const pick = () => t.q('main aside label').find(l => l.firstChild.textContent === 'Status').querySelector('select'), options = () => [...pick().options].map(o => o.textContent), status = id => t.ev('records[' + id + '].status'), dot = id => { const d = t.q('nav [data-id="' + t.ev(id) + '"] .status-dot')[0]; return d ? d.title : ''; };
  // A new scene is Not started, an older one keeps what it had, and one without a status stays without.
  assert.deepEqual(options(), ['No status', 'Not started', 'In draft', 'Draft completed', 'In revision', 'Final']); assert.equal(pick().selectedOptions[0].textContent, 'Not started');
  assert.deepEqual([dot('A'), dot('B'), dot('O')], ['Status: Not started', 'Status: In revision', '']); assert.equal(t.ev('projectSettings().statuses'), undefined, 'looking writes nothing');
  t.ev("newScene()"); assert.equal(t.ev('records[uiState.Write].status'), 'incomplete'); t.ev("importLines([['h1','Two'],['h2','Boat'],['p','Rows.']])"); assert.equal(t.ev("recordsOf('scene').find(s=>s.name==='Boat').status"), 'incomplete');
  // The mark fills along the list: empty, part full, solid.
  const mark = id => t.ev("(()=>{const s=statusDot(records[" + id + "]).querySelector('svg');return s.querySelector('circle').getAttribute('fill')+s.querySelectorAll('path').length})()"); assert.equal(mark('A'), 'none0'); assert.equal(mark('B'), 'none1'); t.ev("setField(B,'status','final')"); assert.equal(mark('B'), 'currentColor0'); t.ev("setField(B,'status','revised')");
  // Edit statuses: a new one goes last, ready to be named. A blank or a name in use isn't saved.
  t.ev('openRecord(A)'); press('Edit statuses\u2026', '.status-edit'); press('Add status'); assert.deepEqual(rows(), ['Not started', 'In draft', 'Draft completed', 'In revision', 'Final', 'New status']); assert.equal(t.w.document.activeElement.value, 'New status');
  const settle = (i, v) => { const x = t.q('.list-editor input')[i]; t.type(x, v); x.dispatchEvent(new t.w.Event('change', { bubbles: true })); };
  settle(1, 'Rough draft'); settle(2, ' '); settle(3, 'final'); assert.deepEqual(rows().slice(0, 4), ['Not started', 'Rough draft', 'Draft completed', 'In revision']);
  // Whatever is first is where new scenes start, and moving it changes no scene.
  press('Move up: Rough draft'); press('Done'); assert.equal(status('A'), 'incomplete'); assert.equal(t.ev("records[createRecord('scene',{parent:C,name:'Lamp oil',cast:[]})].status"), 'draft');
  // The Outline sorts and groups in the order of the list.
  t.ev("view='Outline';uiState.om='table';uiState.og='status';render()"); assert.deepEqual(t.q('.outline-group th').map(x => x.textContent), ['No status', 'Rough draft', 'Not started', 'In revision']);
  // Removing one that scenes use can give them another, and Undo puts both back.
  t.ev("openRecord(B)"); press('Edit statuses\u2026', '.status-edit'); press('Remove: In revision'); assert.match(t.q('.dialog')[0].textContent, /1 scene has this status/); press('Cancel'); assert.equal(rows().length, 6);
  press('Remove: In revision'); t.choose(t.q('.dialog select')[0], 'drafted'); press('Remove'); assert.equal(status('B'), 'drafted'); assert.ok(!rows().includes('In revision')); press('Undo', '.toast button'); assert.equal(status('B'), 'revised'); assert.equal(rows()[3], 'In revision');
  // Without another, the scene's file is left alone and it reads as having no status, on every screen.
  press('Remove: In revision'); press('Remove'); press('Done'); assert.equal(status('B'), 'revised'); assert.equal(pick().value, ''); assert.equal(dot('B'), '');
  for (const v of ['Board', 'Outline', 'Write']) { t.ev("view='" + v + "';render()"); assert.ok(!/null|undefined/.test(t.q('main')[0].textContent), v); }
  // An emptied list gives new scenes no status and can be added to again.
  t.ev('window.kept=sceneStatuses();setSceneStatuses([])'); assert.equal(t.ev("records[createRecord('scene',{parent:C,cast:[]})].status"), undefined); t.ev('openRecord(A)'); assert.deepEqual(options(), ['No status']); press('Edit statuses\u2026', '.status-edit'); press('Add status'); assert.deepEqual(rows(), ['New status']); press('Done');
  // On disk and back.
  t.ev('setSceneStatuses(kept)'); await t.wait(1500); assert.ok(Object.values(files).some(f => typeof f === 'string' && f.includes('\nstatus: "incomplete"\n')), 'on disk');
  const again = boot({ files, project: '/home/u/Book' }); await again.ready(); assert.equal(again.ev("statusName(recordsOf('scene').find(s=>s.name==='Lamp oil'))"), 'Rough draft'); assert.deepEqual([...t.errors, ...again.errors], []);
});
test('A chapter or the whole manuscript sets the status of its scenes, and the manuscript has a version (#36)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=createRecord('chapter',{name:'Arrival'});window.D=createRecord('chapter',{name:'Low Tide'});window.E=createRecord('chapter',{name:'Empty'});window.A=createRecord('scene',{parent:C,name:'Harbor',cast:[],text:'Fog.',status:'final'});window.B=createRecord('scene',{parent:C,name:'The stairs',cast:[],text:'Steps.',status:''});window.O=createRecord('scene',{parent:D,name:'The ring',cast:[],text:'Gold.'});window.U=createRecord('scene',{parent:'',name:'Loose',cast:[],text:'Adrift.'});openRecord(C)");
  const all = () => JSON.parse(t.ev('JSON.stringify([A,B,O,U].map(id=>records[id].status))')), field = where => t.q(where).find(l => l.firstChild.textContent === 'Status').querySelector('select'), press = (label, where) => t.q(where).find(b => b.textContent === label).click();
  // The chapter shows Mixed until its scenes agree, sets them all, and Undo gives each its own back.
  assert.equal(field('main aside label').selectedOptions[0].textContent, 'Mixed'); t.choose(field('main aside label'), 'drafted'); assert.deepEqual(all(), ['drafted', 'drafted', 'incomplete', 'incomplete']); assert.ok(!t.ev('records[C].status'));
  assert.deepEqual([...field('main aside label').options].map(o => o.textContent), ['No status', 'Not started', 'In draft', 'Draft completed', 'In revision', 'Final']); press('Undo', '.toast button'); assert.deepEqual(all(), ['final', '', 'incomplete', 'incomplete']);
  // Undo leaves a scene alone if its status has changed again.
  t.choose(field('main aside label'), 'revised'); t.ev("setField(B,'status','draft')"); press('Undo', '.toast button'); assert.deepEqual(all().slice(0, 2), ['final', 'draft']);
  t.ev('openRecord(E)'); assert.ok(field('main aside label').disabled); assert.equal(field('main aside label').textContent, 'No scenes yet');
  t.ev("view='Outline';uiState.om='tree';uiState.osel=C;render()"); assert.equal(field('.outline-panel label').selectedOptions[0].textContent, 'Mixed');
  // The manuscript: a version alone changes no scene, Cancel changes nothing, a status reaches every scene in a chapter.
  t.ev('openRecord(A)'); const button = () => t.q('nav .manuscript-button')[0]; assert.equal(button().textContent, 'Version and status\u2026'); const type = v => { button().click(); t.type(t.q('.dialog input')[0], v); }, before = all();
  type('2.1'); press('Cancel', '.dialog button'); assert.equal(t.ev('manuscriptVersion()'), ''); type(' 2.1 '); press('Save', '.dialog button'); assert.equal(button().textContent, 'Version 2.1 \u00b7 Mixed statuses'); assert.deepEqual(all(), before); assert.equal(t.q('.dialog').length, 0);
  button().click(); t.choose(field('.dialog label'), 'revised'); assert.deepEqual(all(), before, 'nothing until Save'); press('Save', '.dialog button'); assert.deepEqual(all(), ['revised', 'revised', 'revised', 'incomplete'], 'not the unassigned one'); assert.equal(button().textContent, 'Version 2.1 \u00b7 In revision'); press('Undo', '.toast button'); assert.deepEqual(all(), before);
  assert.ok(!t.ev("menus().File.find(x=>x[0].startsWith('Manuscript version'))[3]"));
  // In a series each book has its own, and the first keeps what the manuscript had.
  t.ev("enableSeries();window.B1=currentBook().id"); assert.equal(t.ev('manuscriptVersion()'), '2.1'); t.ev("addBook();const c=createRecord('chapter',{name:'Later'});window.N=createRecord('scene',{parent:c,name:'New town',cast:[]});openRecord(N);setManuscriptVersion('1')"); assert.equal(t.ev('manuscriptVersion()+records[B1].version'), '12.1');
  button().click(); assert.equal(t.q('.dialog h3')[0].textContent, 'Book 2'); t.choose(field('.dialog label'), 'final'); press('Save', '.dialog button'); assert.equal(t.ev('records[N].status'), 'final'); assert.deepEqual(all(), before, 'the other book is left alone');
  await t.wait(1500); const again = boot({ files, project: '/home/u/Book' }); await again.ready(); assert.equal(again.ev("recordsOf('book').map(b=>b.version).join()"), '2.1,1'); assert.deepEqual([...t.errors, ...again.errors], []);
});
// Two or more windows of one Skaldry on the same project.
async function openWindows(count, files = project(), seed = '') {
  const app = newApp(), all = [];
  for (let i = 0; i < count; i++) {
    const t = boot({ files, project: '/home/u/Book', app, label: 'w' + i }); await t.ready(); all.push(t);
    if (!i && seed) { t.ev(seed); await t.ev('finishSaving()'); }
  }
  return { app, files, all };
}
const HARBOR = "window.CH=createRecord('chapter',{name:'Arrival',order:1});window.S=createRecord('scene',{name:'Harbor',parent:CH,order:1,text:'Nora walked to the pier.'});window.S2=createRecord('scene',{name:'Dawn',parent:CH,order:2,text:'Gulls.'});openRecord(S)";
const fileOf = (files, name) => Object.keys(files).filter(f => f.endsWith(name + '.md') && !f.includes('/.skaldry/'));
test('windows on one project show each other\'s changes, and one window does all the writing', async () => {
  const { app, files, all: [a, b, c] } = await openWindows(3, project(), HARBOR), S = a.w.S;
  for (const t of [b, c]) t.ev("window.wrote=0;for(const k of ['writeTextFile','rename','remove']){const f=__TAURI__.fs[k];__TAURI__.fs[k]=(...x)=>{wrote++;return f(...x)}}");
  assert.equal(app.keepers['/home/u/Book'], 'w0');
  b.ev(`openRecord('${S}')`); assert.match(b.q('.prose')[0].textContent, /pier/);
  // A change in the window that does the writing, then one in each of the others.
  a.ev("setField(S,'text','Nora ran to the pier.')"); await a.wait(1700);
  assert.match(b.q('.prose')[0].textContent, /Nora ran/, 'the page on screen follows');
  b.ev(`setField('${S}','text','Nora ran home.')`); await a.wait(1700);
  assert.match(a.q('.prose')[0].textContent, /ran home/); assert.equal(c.ev(`records['${S}'].text`), 'Nora ran home.');
  c.ev(`setField('${S}','status','done')`); await a.wait(1200);
  assert.match(files[fileOf(files, 'Harbor')[0]], /status: "done"[\s\S]*Nora ran home\./, 'neither change undid the other');
  // New, renamed, moved and deleted records.
  const N = b.ev("createRecord('char',{name:'Nora Bell',text:''})"); b.ev(`setField('${a.w.CH}','name','The crossing')`); await a.wait(2000);
  c.ev(`setField('${S}','text','After the rename.')`); await a.wait(2000);
  assert.deepEqual(fileOf(files, 'Harbor'), ['/home/u/Book/manuscript/01 The crossing/01 Harbor.md'], 'one file, in the renamed folder');
  assert.ok(a.ev(`!!records['${N}']`) && c.ev(`!!records['${N}']`)); c.ev(`deleteForever('${N}')`); await a.wait(1200);
  assert.ok(!a.ev(`records['${N}']`) && !b.ev(`records['${N}']`)); assert.equal(fileOf(files, 'Nora Bell').length, 0);
  assert.equal(b.w.wrote + c.w.wrote, 0, 'the other windows never touch the files');
  // Words are counted once, and following along is not an edit.
  assert.equal(a.ev('hasUnsaved()') || b.ev('hasUnsaved()') || c.ev('hasUnsaved()'), false); assert.deepEqual([...a.errors, ...b.errors, ...c.errors], []);
});
test('a window that takes over saving goes on where the last one stopped', async () => {
  const { app, files, all: [a, b, c] } = await openWindows(3, project(), HARBOR), S = a.w.S;
  a.ev("setField(S,'text','Last words here.')"); b.ev(`setField('${a.w.S2}','text','Typed as the other closed.')`);
  assert.equal(await a.ev('__TAURI__.window.getCurrentWindow().close()'), true); await b.wait(1500);
  assert.notEqual(app.keepers['/home/u/Book'], 'w0'); assert.match(files[fileOf(files, 'Harbor')[0]], /Last words here/); assert.match(files[fileOf(files, 'Dawn')[0]], /as the other closed/);
  // One that vanishes without a word is replaced as well.
  const gone = app.keepers['/home/u/Book'] === 'w1' ? b : c, left = gone === b ? c : b; delete app.windows[app.keepers['/home/u/Book']];
  left.ev(`setField('${S}','text','Still saved.')`); await left.wait(2600);
  assert.match(files[fileOf(files, 'Harbor')[0]], /Still saved/); assert.equal(left.ev('hasUnsaved()'), false);
  // Closing them all at once, as Quit does on a Mac, loses nothing.
  const all = await openWindows(3, project(), HARBOR), id = all.all[0].w.S;
  all.all[1].ev(`setField('${id}','text','Second window.')`); all.all[2].ev(`setField('${all.all[0].w.S2}','text','Third window.')`); all.all[0].ev("setField(CH,'name','Landfall')");
  assert.deepEqual(await Promise.all(all.all.map(t => t.ev('__TAURI__.window.getCurrentWindow().close()'))), [true, true, true]);
  assert.match(all.files['/home/u/Book/manuscript/01 Landfall/01 Harbor.md'], /Second window/); assert.match(all.files['/home/u/Book/manuscript/01 Landfall/02 Dawn.md'], /Third window/);
});
test('a window that stops answering is replaced, and an unanswered save is tried again', async () => {
  const { app, files, all: [a, b] } = await openWindows(2, project(), HARBOR), S = a.w.S;
  b.ev('window.quick=setInterval;setInterval=(f,ms)=>quick(f,ms===1000?20:ms)'); const heard = app.windows.w0; app.windows.w0 = [];
  b.ev(`setField('${S}','text','Nobody answers.')`); await b.wait(1800);
  assert.equal(app.keepers['/home/u/Book'], 'w1'); assert.match(files[fileOf(files, 'Harbor')[0]], /Nobody answers/);
  // It wakes up, hears the news and saves through its replacement.
  app.windows.w0 = heard; a.ev('store.keeper=null'); a.ev("setField(S2,'text','Awake again.')"); await b.wait(1500);
  assert.equal(app.keepers['/home/u/Book'], 'w1'); assert.equal(b.ev(`records['${a.w.S2}'].text`), 'Awake again.');
});
test('when two windows change one scene at the same moment, the replaced text is kept as a version', async () => {
  const { files, all: [a, b] } = await openWindows(2, project(), HARBOR), S = a.w.S;
  b.ev(`setField('${S}','text','Written in the second window.')`); a.ev("setField(S,'text','Written in the first window.')"); await a.wait(2500);
  const text = files[fileOf(files, 'Harbor')[0]], kept = Object.keys(files).filter(f => f.includes('/versions/' + S + '/')).map(f => files[f]).filter(v => /another window/.test(v));
  assert.equal(kept.length, 1); const [now, was] = /first window/.test(text) ? ['first', 'second'] : ['second', 'first'];
  assert.match(text, new RegExp(now)); assert.match(kept[0], new RegExp(was)); assert.equal(a.ev('records[S].text'), b.ev(`records['${S}'].text`), 'both show the same afterwards');
});
test('New window and Open in new window', async () => {
  const { app, all: [t] } = await openWindows(1, project(), HARBOR), S = t.w.S, at = '&project=%2Fhome%2Fu%2FBook', last = () => app.opened[app.opened.length - 1];
  const menu = el => { el.dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 5, clientY: 5 })); return t.q('.ctx button'); };
  const apart = el => { const b = menu(el).find(x => x.textContent === 'Open in new window'); assert.ok(b, 'no menu on ' + el.outerHTML.slice(0, 80)); b.click(); return last(); };
  // File > New window opens where you are: the scene on Write, the screen elsewhere.
  t.key('o', { ctrlKey: true, shiftKey: true }); assert.equal(last(), 'index.html#' + S + at);
  t.ev("goView('Board')"); t.ev("menus().File.find(x=>x[0]==='New window')[2]()"); assert.equal(last(), 'index.html#view=Board' + at);
  t.ev("view='Help';render();newWindow()"); assert.equal(last(), 'index.html#view=Help' + at); t.ev("openRecord(S)");
  assert.equal(t.ev("Object.values(menus()).flat().filter(x=>/new window/i.test(x[0])).length"), 1, 'the menu bar has it once');
  // Every icon on the rail, the tabs, and the buttons that open a screen.
  for (const b of t.q('.rail-button:not(.rail-toggle), .wtab, .strip-button, footer .fgoal[data-view]')) assert.equal(apart(b), 'index.html#view=' + encodeURIComponent(b.dataset.view) + at);
  assert.equal(t.q('.rail-button:not(.rail-toggle)').length, t.ev('PLANNING_VIEWS.length + MEMORY_VIEWS.length + 3')); assert.equal(t.ev('view'), 'Write', 'nothing changed in this window');
  menu(t.q('.rail-button[data-view=Outline]')[0])[0].click(); assert.equal(t.ev('view'), 'Outline');
  // Records: rows, cards, and whatever else names one.
  t.ev("window.N=createRecord('char',{name:'Nora Bell',text:''});setField(S,'cast',[N]);setField(S,'text','[[Nora Bell]] walked.');window.E=createRecord('event',{name:'Storm',start:1,end:1,scenes:[S]});window.T=createRecord('task',{name:'Check tides',col:'todo',text:'See [[Nora Bell]]'});openRecord(S)");
  assert.equal(apart(t.q('nav [data-id="' + t.w.S2 + '"]')[0]), 'index.html#' + t.w.S2 + at); assert.equal(apart(t.q('.chip .cn')[0]), 'index.html#' + t.w.N + at);
  assert.equal(apart(t.q('.prose .wl')[0]), 'index.html#' + t.w.N + at, 'a link in the text'); assert.equal(apart(t.q('.breadcrumb')[0]), 'index.html#' + t.w.CH + at);
  t.ev("goToRecord(records[N])"); assert.equal(apart(t.q('.mention-name')[0]), 'index.html#' + S + at); t.ev("goView('Timeline')"); assert.equal(apart(t.q('.bar')[0]), 'index.html#' + t.w.E + at);
  t.ev("goView('Tasks')"); assert.equal(apart(t.q('.task-card')[0]), 'index.html#' + t.w.T + at); t.ev("goView('Board')"); assert.equal(apart(t.q('.card')[0]), 'index.html#' + S + at);
  // Boxes keep the system's own menu, and links lead to a window, not a tab.
  t.ev('openRecord(S)'); assert.ok(!menu(t.q('textarea.title')[0]).some(b => /new window/.test(b.textContent)), 'a title only has the text commands'); t.ev('closeContextMenu()'); assert.match(t.q('.prose .wl')[0].title, /in a new window$/); assert.deepEqual([...t.errors], []);
});
test('a new window opens the project and place in its address, and is named after it', async () => {
  const files = { ...project(), ...project('Other') }, app = newApp(), first = boot({ files, project: '/home/u/Book', app, label: 'main' }); await first.ready(); first.ev(HARBOR); await first.ev('finishSaving()');
  const open = async (hash, label) => { const t = boot({ files, project: '/home/u/Other', app, label, url: 'http://tauri.localhost/index.html#' + hash + '&project=%2Fhome%2Fu%2FBook' }); await t.ready(); return t; };
  const a = await open(first.w.S, 'w1'), b = await open('view=Idea%20board', 'w2'), c = await open('view=Trash', 'w3'), title = t => t.ev('__TAURI__.window.getCurrentWindow().title');
  assert.equal(a.ev('store.where()'), '/home/u/Book', 'not the project opened last'); assert.equal(a.ev('uiState.Write'), first.w.S); assert.equal(title(a), 'Harbor \u00b7 Book \u00b7 Skaldry');
  assert.equal(b.ev('view'), 'Idea board'); assert.equal(title(b), 'Idea board \u00b7 Book \u00b7 Skaldry'); assert.equal(c.ev('view'), 'Trash');
  a.ev(`rename('${first.w.S}','The harbor')`); assert.equal(title(a), 'The harbor \u00b7 Book \u00b7 Skaldry');
  // Changing project in one window leaves the others on theirs, and a reload there keeps the new one.
  a.w.console.error = () => {}; await a.ev("store.openPath('/home/u/Other').then(showProject)").catch(() => {}); assert.equal(a.w.location.hash, ''); assert.equal(a.w.localStorage.getItem('skaldry-project'), '/home/u/Other'); assert.equal(b.ev('store.where()'), '/home/u/Book');
});
test('a setting changed in one window keeps the ones changed in another', async () => {
  const { all: [t] } = await openWindows(1);
  t.ev("setPref('size',14);localStorage.setItem('skaldry-prefs',JSON.stringify({...prefs,font:'georgia',rcol:true}));setPref('width',72)");
  assert.deepEqual(JSON.parse(t.ev("(p=>JSON.stringify([p.size,p.font,p.width]))(JSON.parse(localStorage.getItem('skaldry-prefs')))")), [14, 'georgia', 72]);
  t.ev("setPref('rcol',false);localStorage.setItem('skaldry-prefs',JSON.stringify({...prefs,font:'garamond',rcol:true}));dispatchEvent(new StorageEvent('storage',{key:'skaldry-prefs',newValue:'x'}))");
  assert.equal(t.ev('prefs.font'), 'garamond'); assert.equal(t.ev('prefs.rcol'), false, 'each window keeps its own layout');
  t.ev("localStorage.setItem('skaldry-skin','dark');dispatchEvent(new StorageEvent('storage',{key:'skaldry-skin',newValue:'dark'}))"); assert.equal(t.w.document.documentElement.dataset.theme, 'dark');
});
// A scene per text, in one chapter.
const scenesOf = (t, ...texts) => t.ev(`window.CH=createRecord('chapter',{name:'Arrival'});createRecord('char',{name:'Nora Bell',text:''});createRecord('char',{name:'Tomas Reed',text:''});window.SC=${JSON.stringify(texts)}.map((text,i)=>createRecord('scene',{parent:CH,name:'Scene '+(i+1),order:i+1,text,cast:[]}))`);
test('Polish finds words repeated close together (#41)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  const found = (text, within = 20) => { scenesOf(t, text); return JSON.parse(t.ev(`JSON.stringify(repeatedWords([records[SC[0]]],${within}).map(p=>[p.word,p.times,p.marks.map(([a,n])=>p.passage.substr(a,n)).join('+')]))`)); };
  assert.deepEqual(found('She closed the door. The door was cold.'), [['door', 2, 'door+door']]);
  assert.deepEqual(found('He walks to the pier. Walking helped. The walk was long.'), [['walks', 3, 'walks+Walking+walk']], 'forms of one word');
  assert.deepEqual(found('Nora ran. Then Nora\u2019s boat left without her, and Nora knew.'), [], 'names and small words are left out');
  assert.deepEqual(found('He asked Marlow about it, and Marlow shrugged.'), [], 'so are names with no entry');
  const far = 'The lantern hung there. ' + 'It was and it is so to the one of us. '.repeat(3) + 'A lantern.';
  assert.deepEqual(found(far, 20), []); assert.equal(found(far, 50).length, 1);
  assert.deepEqual(found('A door. A door. ' + 'It was and it is so to the one of us. '.repeat(3) + 'A door. A door.').map(x => x[1]), [2, 2], 'two runs apart are two finds');
  assert.deepEqual(found('The *old* gate and the **old** wall.'), [['old', 2, 'old+old']], 'formatting is no part of the text');
  assert.deepEqual(found('Cafe\u0301 lights. The caf\u00e9 closed.'), [['caf\u00e9', 2, 'Caf\u00e9+caf\u00e9']]);
  assert.deepEqual(t.errors, []);
});
test('Polish finds phrases used across the book, and filler words (#41)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  const found = (least, ...texts) => { scenesOf(t, ...texts); return JSON.parse(t.ev(`JSON.stringify(repeatedPhrases(SC.map(id=>records[id]),${least}).map(p=>[p.phrase,p.places.length,new Set(p.places.map(x=>x.sid)).size]))`)); };
  assert.deepEqual(found(3, 'He shook his head. For a moment, rain.', 'She waited for a moment. Tomas shook his head.', 'For a moment it held. Nora shook his head for him.'), [['shook his head', 3, 3], ['for a moment', 3, 3]]);
  assert.deepEqual(found(3, 'In the room. In the room. In the room.'), [], 'plain directions are left out');
  assert.deepEqual(found(3, 'Nora Bell ran. Nora Bell sat. Nora Bell slept.'), [], 'names too');
  assert.deepEqual(found(3, 'It was just rain. He just left. Just go. She was sort of cold, sort of wet and sort of done.'), [['sort of', 3, 1], ['just', 3, 1]]);
  assert.deepEqual(found(2, 'The grey light came in. The grey light went out.').length, 1, 'a phrase inside a longer one is told once');
  assert.deepEqual(found(2, 'He looked at the. Old boat sank. He looked at the. Old boat sank.').some(x => /the old/.test(x[0])), false, 'nothing runs over the end of a sentence');
  assert.deepEqual(t.errors, []);
});
test('Polish checks dialogue tags in curly, straight and single quotes (#41)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  const look = text => { scenesOf(t, text); return JSON.parse(t.ev("(d=>JSON.stringify({tags:d.tags,plain:d.plain,...Object.fromEntries(['join','action','adverb','verb'].map(k=>[k,d[k].map(p=>p.marks.map(([a,n])=>p.passage.substr(a,n)).join('+'))]))}))(dialogueTags([records[SC[0]]]))")); };
  const kinds = text => { const d = look(text); return ['join', 'action', 'adverb', 'verb'].filter(k => d[k].length).join() + ' ' + d.tags + '/' + d.plain; };
  for (const [open, close] of ['\u201c\u201d', '""', '\u2018\u2019', "''"]) {
    const q = line => open + line + close;
    assert.equal(kinds(q('I know,') + ' she said.'), ' 1/1', 'nothing wrong: ' + q('I know,'));
    assert.equal(kinds(q('I know.') + ' she said.'), 'join 1/1'); assert.equal(kinds(q('I know,') + ' She said.'), 'join 1/1');
    assert.equal(kinds(q('I know?') + ' he asked.'), ' 1/1'); assert.equal(kinds(q('I know,') + ' said Nora softly.'), 'adverb 1/1');
    assert.equal(kinds(q('I know,') + ' Tomas smiled.'), 'action 0/0'); assert.equal(kinds(q('I know!') + ' Tomas shouted.'), 'verb 1/0');
  }
  assert.equal(kinds('\u201cI know\u201d she said.'), 'join 1/1', 'no comma at all');
  // Sentences that only look like tags.
  for (const line of ['\u201cI know.\u201d She said nothing.', '\u201cI know.\u201d Tomas smiled.', '\u201cI know.\u201d She called the harbor office.', 'The \u201cold keeper\u201d said it was late.', '\u201cI know!\u201d He looked away.', 'It was the Reeds\u2019 boat, he said.', '\u201cI know,\u201d'])
    assert.equal(kinds(line), ' 0/0', line);
  assert.equal(kinds('\u201cI know,\u201d Mr. Reed said.'), ' 1/1'); assert.equal(kinds('\u201cI know,\u201d the old man whispered.'), 'verb 1/0'); assert.equal(kinds('Nora said quietly, \u201cGo home.\u201d'), 'adverb 1/1');
  assert.deepEqual(look('\u201cGo,\u201d he quickly said. \u201cNow.\u201d').adverb, ['quickly said']);
  assert.deepEqual(t.errors, []);
});
test('the Polish screen opens finds in the scene, steps through them and remembers what is ignored (#41)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  scenesOf(t, 'She closed the door. The door was cold.\n\nA gull cried. Another gull answered.', 'The rope held. The rope creaked.\n\n\u201cPull,\u201d Tomas whispered.');
  const before = t.ev("JSON.stringify(SC.map(id=>records[id].text))"), press = (label, sel = 'button') => t.q(sel).find(b => b.textContent === label || b.title === label).click();
  const rows = () => t.q('.polish-place').map(b => [...b.querySelectorAll('strong')].map(x => x.textContent).join('+')), bar = () => t.q('.polish-bar').map(b => b.querySelector('.write-bar-text').textContent + ' ' + b.querySelector('small').textContent).join();
  t.ev('openRecord(SC[1])'); t.key('F7'); assert.equal(t.ev('view'), 'Polish');
  assert.deepEqual(rows(), ['door+door', 'gull+gull', 'rope+rope']); assert.equal(t.q('.strip-end')[0].textContent, '3 repeats'); assert.deepEqual(t.q('.polish-scene').map(x => x.firstChild.data), ['Scene 1', 'Scene 2']);
  // Up and Down move through them. A click opens one, with the cursor after it and nothing selected.
  t.key('ArrowDown'); t.key('ArrowDown'); assert.equal(t.w.document.activeElement, t.q('.polish-place')[1]);
  t.q('.polish-place')[0].click(); assert.equal(t.ev('view+uiState.Write'), 'Write' + t.ev('SC[0]')); assert.equal(bar(), 'door, twice in 3 words 1 of 3'); assert.ok(t.ev('getSelection().rangeCount && isWriting(document.activeElement)'));
  t.key('F3'); assert.equal(bar(), 'gull, twice in 4 words 2 of 3'); t.key('F3'); assert.equal(t.ev('uiState.Write'), t.ev('SC[1]')); t.key('F3', { shiftKey: true }); t.key('F3', { shiftKey: true }); assert.equal(bar(), 'door, twice in 3 words 1 of 3');
  // One that has been fixed is passed over.
  t.ev("setField(SC[0],'text',records[SC[0]].text.replace('Another gull','Another'));render()"); t.key('F3'); assert.equal(bar(), 'rope, twice in 4 words 3 of 3');
  press('\u2039 Polish'); assert.deepEqual(rows(), ['door+door', 'rope+rope']);
  // Ignored: here, everywhere, and back again.
  press('Ignore', '.polish-actions button'); assert.deepEqual(rows(), ['rope+rope']); press('Undo', '.toast button'); assert.equal(rows().length, 2);
  press('Ignore', '.polish-actions button'); press('Ignore all', '.polish-actions button'); assert.equal(rows().length, 0); assert.match(t.q('.polish-page')[0].textContent, /No word comes back within 20 words/);
  await t.ev('finishSaving()'); assert.equal(JSON.parse(files['/home/u/Book/skaldry.json']).items.project.polishIgnored.length, 2);
  const again = boot({ files, project: '/home/u/Book' }); await again.ready(); again.ev('openPolish()'); assert.equal(again.q('.polish-place').length, 0); assert.match(again.q('.polish-fold > summary')[0].textContent, /Ignored2/);
  t.q('.polish-fold')[0].open = true; t.q('.polish-fold')[0].dispatchEvent(new t.w.Event('toggle')); t.q('.polish-fold .polish-row button')[1].click(); assert.deepEqual(rows(), ['rope+rope']);
  // An ignored passage that is rewritten is checked again.
  t.ev("setField(SC[0],'text',records[SC[0]].text.replace('was cold','was very cold'));render()"); assert.deepEqual(rows(), ['door+door', 'rope+rope']);
  // The other tabs, and the bar's own Ignore.
  press('Dialogue tags', '.seg button'); assert.equal(t.q('.strip-end')[0].textContent, '1 tag, 0 with said or asked'); t.q('.polish-fold')[0].open = true; t.q('.polish-fold')[0].dispatchEvent(new t.w.Event('toggle')); t.q('.polish-place')[0].click(); assert.equal(bar(), 'whispered 1 of 1');
  press('Ignore', '.polish-bar button'); assert.equal(t.q('.polish-bar').length, 0); t.key('F7'); assert.match(t.q('.polish-page')[0].textContent, /Every tag is a plain/);
  press('Overused phrases', '.seg button'); assert.match(t.q('.polish-page')[0].textContent, /No phrase is used 5 times/); t.key('Escape'); assert.equal(t.ev('view'), 'Write');
  t.ev("setField(SC[0],'text','She closed the door. The door was cold.\\n\\nA gull cried. Another gull answered.')"); assert.equal(t.ev("JSON.stringify(SC.map(id=>records[id].text))"), before, 'the scenes are as they were written');
  assert.deepEqual([...t.errors, ...again.errors], []);
});
test('the Polish button in Write opens the chapter you are in (#41)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  scenesOf(t, 'The bell rang.');
  t.ev("window.C2=createRecord('chapter',{name:'Low tide',order:9});window.A=createRecord('scene',{name:'A',parent:C2,text:'The rope held. The rope creaked.'});window.L=createRecord('scene',{name:'Loose',text:'x'});openRecord(A)");
  const button = () => t.q('.tabstrip .polish-button'); assert.equal(button().length, 1); button()[0].click();
  assert.equal(t.ev("view+polishState().chapter"), 'Polish' + t.w.C2); assert.equal(t.q('.polish-place').length, 1);
  // The chapter's own page counts too. A scene with no chapter gives the whole book, and F7 keeps what was chosen.
  t.ev('openRecord(CH)'); button()[0].click(); assert.equal(t.ev('polishState().chapter'), t.w.CH); t.key('Escape'); t.key('F7'); assert.equal(t.ev('polishState().chapter'), t.w.CH);
  t.ev('openRecord(L)'); assert.match(button()[0].title, /whole book/); button()[0].click(); assert.equal(t.ev('polishState().chapter'), '');
  t.ev("goView('Free write')"); assert.equal(button().length, 0); assert.deepEqual([...t.errors], []);
});
test('Polish finds names and words spelled two ways (#41)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("createRecord('char',{name:'Tomas Reed'});createRecord('char',{name:'Mara Venn'});createRecord('char',{name:'Mary Oake'})");
  scenesOf(t, 'Then Thomas waved. Tomas saw Mara and Mary. The gray sea met the gray sky by lamplight. She travelled towards the harbour.\n\nHe asked Katrin, and Katrin asked Katrin.',
    'Thomas\u2019s coat was grey. They read by lamp-light and lamp light. She traveled toward the harbour. He filed it and filled it. It may be, maybe. Any one of them, anyone. He met Katrina and the Reeds. Read this. He sat in a caf\u00e9, a cafe. We will re-sign or resign.');
  const show = "JSON.stringify(Object.fromEntries(Object.entries(spelledTwoWays(SC.map(i=>records[i]))).map(([k,l])=>[k,l.map(x=>x.name.join('+')+' '+x.times+' > '+x.right+' '+x.rightTimes+(x.codex?' codex':''))])))";
  assert.deepEqual(JSON.parse(t.ev(show)), {
    names: ['Katrina 1 > Katrin 3', 'Thomas 2 > Tomas 1 codex'],
    words: ['caf\u00e9+cafe 1,1 > null 1', 'grey 1 > gray 2', 'towards+toward 1,1 > null 1', 'travelled+traveled 1,1 > null 1'],
    joined: ['lamplight+lamp-light+lamp light 1,1,1 > null 1']
  });
  // An alias says both are right. Ignore covers the pair, and a chapter lists its own while the book is compared.
  t.ev("setField(recordsOf('char').find(x=>x.name==='Tomas Reed').id,'aliases',['Thomas']);polishState().tab='spelling';openPolish()"); assert.equal(t.q('.strip-end')[0].textContent, '6 words to check');
  const names = () => t.q('.polish-fold > summary .polish-name').map(x => x.textContent); assert.ok(names().includes('\u201cgrey\u201d'));
  const fold = t.q('.polish-fold').find(f => /grey/.test(f.textContent)); assert.match(fold.textContent, /once \u00b7 \u201cgray\u201d twice/); fold.open = true; fold.dispatchEvent(new t.w.Event('toggle')); fold.querySelector('.polish-place').click();
  assert.equal(t.ev('uiState.Write'), t.ev('SC[1]')); assert.equal(t.q('.polish-bar .write-bar-text')[0].textContent, '\u201cgrey\u201d here, \u201cgray\u201d elsewhere'); t.key('F7');
  t.q('.polish-fold').find(f => /grey/.test(f.textContent)).querySelector('summary button').click(); assert.ok(!names().includes('\u201cgrey\u201d')); assert.deepEqual([...t.errors], []);
});
test('Polish finds loose ends (#41)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  scenesOf(t, '\u201cI know, she said.\n\nHe left. \u201cThis goes on.\n\n\u201cAnd on,\u201d he said.\n\nIt was late,\u201d she said. He was 6\'2" tall. TK the  name.  Then [describe the pier] and ?? too. What?? She said [sic] once.',
    '"Fine," he said. "Go. "Now," she said. \u201cIt\u2019s late.\u201d It\u2019s done. It\u2019s over.');
  t.ev("window.E=createRecord('scene',{name:'Unwritten',parent:records[SC[0]].parent,text:''});setField(SC[1],'comments',[{id:'c1',text:'x'},{id:'c2',text:'y',done:true}]);setField(SC[1],'revisit',[{id:'v1',note:''}]);window.F=looseEnds(bookScenes().filter(s=>SC.includes(s.id)))");
  const marked = k => JSON.parse(t.ev(`JSON.stringify(F.${k}.map(p=>p.marks.map(([a,l])=>p.passage.slice(a,a+l)).join('|')))`));
  assert.deepEqual(marked('quotes'), ['\u201cI', 'late,\u201d', '"Go.']); assert.deepEqual(marked('notes'), ['TK', '[describe the pier]', '??']);
  assert.equal(t.ev("F.spaces.map(g=>g.all+' '+g.places.length).join()"), 'spaces between 1,spaces after 1'); assert.equal(t.ev("F.mixed.map(g=>g.all).join()"), 'straightQuotes,straightApostrophes');
  t.ev("polishState().tab='loose';openPolish()"); const page = t.q('.polish-page')[0].textContent; assert.match(page, /Empty scenes/); assert.match(page, /1 comment, 1 flag/);
  t.q('.polish-place').find(b => b.dataset.open === t.w.E).click(); assert.equal(t.ev('view+uiState.Write'), 'Write' + t.w.E);
  // Text with nothing left over says so.
  t.ev("records[E].trashed=true;setField(SC[0],'text','\u201cYes,\u201d he said.');setField(SC[1],'text','The end.');setField(SC[1],'comments',[]);setField(SC[1],'revisit',[]);bookScenes().filter(s=>!SC.includes(s.id)).forEach(s=>setField(s.id,'text','Quiet.'));openPolish()");
  assert.match(t.q('.polish-page')[0].textContent, /No loose ends/); assert.deepEqual([...t.errors], []);
});
// Stands in for the computer's voices. `finish` ends the sentence being read.
const VOICE = `window.said=[];window.now=null;const V=(name,lang,localService,d)=>({name,lang,localService,default:!!d});
  window.SpeechSynthesisUtterance=function(text){this.text=text};window.VOICES=[V('Jenny Online (Natural)','en-US',false,true),V('Hedda','de-DE',true),V('Microsoft David - English (United States)','en-US',true),V(undefined,'en-US',true)];
  window.speechSynthesis={getVoices:()=>VOICES,addEventListener(n,f){setTimeout(f)},cancel(){const u=now;now=null;if(u&&u.onerror)u.onerror({error:'canceled'})},speak(u){now=u;said.push(u.text)}};window.finish=()=>{const u=now;now=null;u.onend({})}`;
async function speaking(files = project()) {
  const t = boot({ files, project: '/home/u/Book', before: w => w.eval(VOICE) }); await t.ready(); return t;
}
test('Read aloud reads from the cursor, sentence by sentence, on into the next scene (#41)', async () => {
  const t = await speaking(), L = () => t.key('l', { ctrlKey: true, shiftKey: true }), said = () => JSON.parse(t.ev('JSON.stringify(said)')), at = (line, from, to = from) => t.ev(`(ed=>{ed.focus();selectRange(...pointAt(ed,{line:${line},at:${from}}),...pointAt(ed,{line:${line},at:${to}}))})(document.querySelector('.prose[data-sid]'))`);
  scenesOf(t, 'One came in. Two sat down.\n\n\\* \\* \\*\n\nThree *left* early.', 'Four stayed.'); t.ev('openRecord(SC[0])'); at(0, 14);
  L(); await t.wait(20); assert.deepEqual(said(), ['Two sat down.']); assert.equal(t.ev('now.voice.name'), 'Microsoft David - English (United States)', 'never a voice that works over the internet');
  assert.deepEqual(t.q('.read-bar select')[1].textContent, 'David - English (United States)Hedda (de-DE)');
  t.ev('finish()'); assert.deepEqual(said().slice(1), ['Three left early.'], 'a scene break has nothing to say');
  t.ev('finish()'); assert.equal(t.ev('uiState.Write'), t.ev('SC[1]')); await t.wait(700); assert.equal(said().pop(), 'Four stayed.'); t.ev('finish()'); assert.equal(t.ev('reading.playing'), false); assert.match(t.q('.toast')[0].textContent, /last scene/);
  t.key('Escape'); assert.equal(t.q('.read-bar').length, 0); assert.equal(t.ev('reading'), null);
  // Only what is selected. The buttons, pausing, typing and going on from a new place.
  t.ev('said.length=0;openRecord(SC[0])'); at(0, 4, 17); L(); await t.wait(20); assert.deepEqual(said(), ['came in.']); t.ev('finish()'); assert.equal(said()[1], 'Two '); t.ev('finish()'); assert.equal(t.ev('reading.playing'), false); t.key('Escape');
  t.ev('said.length=0'); at(0, 0); L(); await t.wait(20); t.q('.read-bar [title="Next sentence"]')[0].click(); await t.wait(120); assert.equal(said().pop(), 'Two sat down.');
  t.q('.read-bar [title=Pause]')[0].click(); assert.equal(t.ev('now'), null); const n = said().length; t.q('.read-bar [title=Play]')[0].click(); assert.deepEqual(said().slice(n), ['Two sat down.'], 'the sentence starts again');
  t.ev("document.querySelector('.prose[data-sid]').dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:'x'}))"); assert.equal(t.ev('reading.playing'), false, 'typing pauses it');
  at(2, 3); L(); assert.equal(said().pop(), 'Three left early.', 'on from where the cursor went');
  // A new speed starts the sentence again, and both choices are kept.
  const [speed, voice] = t.q('.read-bar select'); speed.value = '1.5'; speed.onchange({ target: speed }); await t.wait(120); assert.equal(t.ev('now.rate'), 1.5); voice.value = 'Hedda|de-DE'; voice.onchange({ target: voice }); await t.wait(120); assert.equal(t.ev('now.voice.name'), 'Hedda'); assert.equal(t.ev("JSON.parse(localStorage.getItem('skaldry-prefs')).rav.name"), 'Hedda');
  // Leaving the page stops it.
  t.ev("goView('Board')"); assert.equal(t.ev('reading'), null); assert.equal(t.ev('now'), null);
  assert.equal(t.ev("JSON.stringify(SC.map(id=>records[id].text))"), JSON.stringify(['One came in. Two sat down.\n\n\\* \\* \\*\n\nThree *left* early.', 'Four stayed.'])); assert.deepEqual(t.errors, []);
});
test('Read aloud says so when there is no voice, and with the cursor at the end reads the scene from the top (#41)', async () => {
  const none = boot({ files: project(), project: '/home/u/Book' }); await none.ready(); scenesOf(none, 'One came in.'); none.ev('openRecord(SC[0]);readAloud()'); await none.wait(20); assert.match(none.q('.toast')[0].textContent, /available on this system/); assert.equal(none.q('.read-bar').length, 0);
  const t = await speaking(); scenesOf(t, 'One came in. Two sat down.'); t.ev("openRecord(SC[0]);(ed=>{ed.focus();selectRange(...pointAt(ed,{line:0,at:99}))})(document.querySelector('.prose[data-sid]'));readAloud()"); await t.wait(20); assert.equal(t.ev('said[0]'), 'One came in.'); t.key('Escape');
  t.ev("VOICES=[]"); t.ev('readAloud()'); await t.wait(20); assert.match(t.q('.toast')[0].textContent, /No voice found/); assert.deepEqual([...none.errors, ...t.errors], []);
});
test('a Codex screen opens on its last entry, or the first, and is empty only with no entries (#59)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  const open = (w = t) => w.ev('records[uiState[view]] && records[uiState[view]].name');
  // Nothing in it: plain words and a button that isn't filled.
  t.ev("view='Characters'; render()");
  assert.ok(/No characters yet/.test(t.q('main .empty')[0].textContent));
  assert.ok(!t.q('main .empty button.on').length, 'the button is outlined');
  t.ev(`for (const [type, v] of Object.entries(VIEWS)) for (const n of ['Alder', 'Birch', 'Cedar']) createRecord(type, { name: n });
    namingId = null; render()`);
  const views = t.ev('Object.values(VIEWS).join()').split(',');
  await t.wait(900);
  const saved = JSON.stringify(files);
  for (const v of views) {
    t.ev(`view='${v}'; uiState[view]=null; render()`);
    assert.equal(t.q('main .empty').length, 0, v);
    assert.equal(open(), 'Alder', v + ' starts with the first in its list');
    assert.equal(t.q('main nav button.on[data-id]').length, 1, v + ' marks it in the list');
    assert.ok(t.w.document.title.startsWith('Alder'), 'and the window is named after it');
    t.q('main nav [data-id]')[1].click();
    assert.equal(open(), 'Birch', v);
  }
  // Leaving and coming back, then closing and opening again.
  t.ev("view='Board'; render(); view='Characters'; render()");
  assert.equal(open(), 'Birch');
  await t.wait(900);
  assert.equal(JSON.stringify(files), saved, 'the project is never written to');
  const kept = t.w.localStorage.getItem('skaldry-last-entries');
  const again = boot({ files, project: '/home/u/Book', storage: { 'skaldry-last-entries': kept } }); await again.ready();
  for (const v of views) { again.ev(`view='${v}'; render()`); assert.equal(open(again), 'Birch', v + ' after a restart'); }
  // The next one down follows a deletion, the last one when there is none below, and Undo changes nothing else.
  again.ev("view='Plots'; render(); deleteRecord(records[uiState.Plots])");
  assert.equal(open(again), 'Cedar');
  again.ev('deleteRecord(records[uiState.Plots])');
  assert.equal(open(again), 'Alder');
  again.ev('deleteRecord(records[uiState.Plots])');
  assert.equal(again.q('main .empty').length, 1, 'empty once the last one is gone');
  // Another project has a memory of its own, and a remembered entry that is gone gives way to the first.
  const other = boot({ files: { ...files, ...project('Second') }, project: '/home/u/Second', storage: { 'skaldry-last-entries': kept } }); await other.ready();
  other.ev("createRecord('char',{name:'Dogwood'}); namingId=null; view='Characters'; uiState[view]=null; render()");
  assert.equal(open(other), 'Dogwood');
  assert.deepEqual(Object.keys(JSON.parse(other.w.localStorage.getItem('skaldry-last-entries'))), ['/home/u/Book', '/home/u/Second']);
  const stale = boot({ files, project: '/home/u/Book', storage: { 'skaldry-last-entries': JSON.stringify({ '/home/u/Book': { char: 'gone' } }) } }); await stale.ready();
  stale.ev("view='Characters'; render()");
  assert.equal(open(stale), 'Alder');
  const broken = boot({ files, project: '/home/u/Book', storage: { 'skaldry-last-entries': '{' } }); await broken.ready();
  broken.ev("view='Characters'; render()");
  assert.equal(open(broken), 'Alder');
  // The order on screen counts, and closed categories still open something.
  broken.ev("setSort('char','za'); uiState.Characters=null; uiState.entryPlace=null; localStorage.removeItem('skaldry-last-entries'); render()");
  assert.equal(open(broken), 'Cedar');
  broken.ev("for (const c of [...categoriesOf('char'), '']) uiState.gcol['char:' + c] = true; uiState.Characters=null; uiState.entryPlace=null; localStorage.removeItem('skaldry-last-entries'); render()");
  assert.equal(open(broken), 'Cedar');
});
test('entry pages label where the entry appears, and keep the details after the writing (#59)', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C=createRecord('chapter',{name:'Arrival',order:1}); window.N=createRecord('char',{name:'Nora Bell'}); window.T=createRecord('char',{name:'Tomas Reed'});
    window.P=createRecord('plot',{name:'The light'}); window.G=createRecord('place',{name:'Gull Point'}); window.W=createRecord('note',{name:'The lamp'}); window.F=createRecord('fact',{name:'The step'});
    window.S=createRecord('scene',{name:'Harbor',parent:C,order:1,cast:[N],plots:[P],loc:G,text:'Nora Bell saw The lamp. Nora Bell left.'});
    createRecord('scene',{name:'Stairs',parent:C,order:2,cast:[],text:'Rain.'}); namingId=null`);
  for (const id of ['N', 'P', 'G', 'W']) {
    t.ev(`goToRecord(records[${id}])`);
    assert.equal(t.q('.appears-in > h3')[0].textContent, 'Appears in', id);
    assert.deepEqual(t.q('.bar2').map(b => b.classList.contains('on')), [true, false], id);
    assert.equal(t.q('.bar2')[0].style.height, '64px', id);
  }
  t.ev('goToRecord(records[N])');
  assert.deepEqual(t.q('.bar2').map(b => b.title), ['Arrival: Harbor, 2 mentions', 'Arrival: Stairs, not present']);
  // In no scene yet: no row of dashes under a label that says otherwise.
  t.ev('goToRecord(records[T])');
  assert.equal(t.q('.appears-in').length, 0);
  t.ev("window.R=createRecord('research',{name:'Lens',kind:'link',url:'https://example.org'}); namingId=null");
  for (const id of ['N', 'P', 'G', 'W', 'F', 'R']) {
    t.ev(`goToRecord(records[${id}])`);
    const kids = [...t.q('.codex-page')[0].children], at = c => kids.findIndex(e => e.classList.contains(c));
    assert.ok(at('writing-sheet') >= 0 && at('writing-sheet') < at('entry-details'), id);
  }
});
test('a project has one story concept page, saved the first time it changes (#21)', async () => {
  const files = project(), t = boot({ files, project: '/home/u/Book' }); await t.ready();
  const saved = () => Object.keys(files).filter(f => f.startsWith('/home/u/Book/concept/')), ed = () => t.q('main .prose')[0];
  assert.deepEqual(t.q('.wtab').map(b => b.dataset.view), ['Write', 'Free write']);
  t.q('.rail-button[data-view="Story concept"]')[0].click();
  assert.equal(t.q('main .view-title')[0].textContent, 'Story concept');
  assert.deepEqual([...ed().querySelectorAll('h2, h3')].map(x => x.textContent), ['Premise', 'Themes', 'The pitch']);
  assert.ok(t.w.document.title.startsWith('Story concept'));
  await t.wait(900); assert.equal(saved().length, 0, 'opening the page saves nothing');
  t.ev(`{ const ed = document.querySelector('main .prose'), line = document.createElement('div');
    line.textContent = 'Nora Bell keeps a light nobody asked for.'; ed.querySelector('h2, h3').after(line);
    ed.dispatchEvent(new Event('input', { bubbles: true })); }`);
  await t.wait(1200);
  assert.deepEqual(saved(), ['/home/u/Book/concept/Story concept.md']);
  assert.ok(/## Premise\nNora Bell keeps a light nobody asked for\.\n/.test(files[saved()[0]]), files[saved()[0]]);
  // The page can't be deleted by the Delete key, and Edit > Version history opens its versions.
  t.ev('document.activeElement.blur()'); t.key('Delete'); assert.ok(!t.q('.scrim').length); assert.ok(t.ev('!records.concept.trashed'));
  assert.equal(t.ev('historyTarget().id'), 'concept');
  // Search and the entries it names lead back to it, and a rename reaches it.
  assert.equal(t.ev("quickSearch('nobody asked').map(r => r.x.id).join()"), 'concept');
  t.ev("records.concept.text += '[[Gull Point]]'; saveRecord('concept'); createRecord('place', { name: 'Gull Point' })");
  assert.ok(t.ev("mentionedBy(recordsOf('place').find(p => p.name === 'Gull Point')).some(r => r.x.id === 'concept')"));
  t.ev("{ const p = recordsOf('place').find(p => p.name === 'Gull Point'); rename(p.id, 'Gull Head'); relink('Gull Point', 'Gull Head') }");
  assert.ok(/\[\[Gull Head\]\]/.test(t.ev('records.concept.text')));
  t.ev("view='Board'; render(); goToRecord(records.concept)"); assert.equal(t.ev('view'), 'Story concept');
  // It opens beside a scene, from its own page and from the panel's list.
  t.ev("createRecord('scene', { name: 'Harbor', parent: createRecord('chapter', { name: 'Arrival' }) }); uiState.Write = scenes()[0].id");
  t.q('main .strip-end')[0].click();
  assert.equal(t.ev('view'), 'Write'); assert.ok(/nobody asked for/.test(t.q('aside.ref')[0].textContent));
  t.ev('refToggle()'); assert.equal(t.q('aside.ref').length, 0);
  t.ev('refToggle()'); assert.equal(t.q('.plist button')[0].textContent, 'Story conceptConcept');
  t.ev('closeDialog()');
  // Opened again, the project shows the same page.
  await t.wait(900);
  const again = boot({ files, project: '/home/u/Book' }); await again.ready();
  again.ev("goView('Story concept')");
  assert.ok(/nobody asked for/.test(again.q('main .prose')[0].textContent));
  assert.equal(again.ev("recordsOf('concept').length"), 1);
  // A window opened on the page shows it too.
  const apart = boot({ files, project: '/home/u/Book', url: 'http://tauri.localhost/index.html#view=Story%20concept' }); await apart.ready();
  assert.equal(apart.ev('view'), 'Story concept');
});
test('two windows opened on a blank story concept end up with one page (#21)', async () => {
  const files = project(), app = newApp(), a = boot({ files, project: '/home/u/Book', app, label: 'main' }); await a.ready();
  const b = boot({ files, project: '/home/u/Book', app, label: 'w2' }); await b.ready();
  const type = (w, words) => w.ev(`{ const ed = document.querySelector('main .prose'); ed.lastElementChild.after(Object.assign(document.createElement('div'), { textContent: '${words}' }));
    ed.dispatchEvent(new Event('input', { bubbles: true })); }`);
  for (const w of [a, b]) w.ev("goView('Story concept')");
  type(a, 'From the first window.'); await a.wait(1500);
  assert.ok(/From the first window/.test(b.q('main .prose')[0].textContent), 'the second window shows it');
  type(b, 'From the second.'); await b.wait(1500);
  const saved = Object.keys(files).filter(f => f.startsWith('/home/u/Book/concept/'));
  assert.equal(saved.length, 1);
  assert.ok(/From the first window[^]*From the second/.test(files[saved[0]]));
  assert.ok(/From the second/.test(a.q('main .prose')[0].textContent));
});
test('buttons look like buttons, and only names go without a frame', async () => {
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/app.css'), 'utf8').replace(/\r/g, '');
  const rule = css.match(/\nbutton\.small-button \{([^}]*)\}/)[1];
  assert.match(rule, /border-color: var\(--button-ln\)/);
  assert.match(rule, /background: var\(--ctl\)/);
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev(`window.C=createRecord('chapter',{name:'Arrival'}); window.N=createRecord('char',{name:'Nora Bell'});
    window.S=createRecord('scene',{name:'Harbor',parent:C,cast:[N],text:'Nora Bell came  in.',comments:[{id:'c',quote:'came',text:'When?',t:1,done:true}],
      revisit:[{id:'f',a:'',z:'',n:0,q:'',note:'Check',t:1}]});
    window.R=createRecord('research',{name:'Lens',kind:'link',url:'https://example.org'});
    records[createRecord('fact',{name:'Old'})].trashed=1; createRecord('task',{name:'Check tides',col:'todo',src:S}); namingId=null`);
  const framed = label => {
    const found = t.q('button').filter(b => b.textContent === label);
    assert.ok(found.length, label + ' is on the page');
    for (const b of found) assert.ok(b.classList.contains('small-button'), label);
  };
  const show = (v, id) => t.ev(`view=${JSON.stringify(v)}; ${id ? 'uiState[view]=' + id + ';' : ''} render()`);
  // A button without a frame is a name that opens what it names, a column heading or the \u00d7 beside a saved search.
  const names = new Set(['Harbor', 'Task', 'Status', 'Status \u25be', 'Priority', 'Due', '\u00d7']);
  const plain = where => t.q('.linkish').forEach(b => assert.ok(names.has(b.textContent), where + ': ' + b.textContent));
  for (const [v, id, labels] of [
    ['Mind map', 'N', ['Open page', 'Edit layout']], ['Write', 'S', ['Polish', 'Revisit (1)', 'Edit list\u2026', 'Show 1 resolved']],
    ['Write', 'C', ['Add a field\u2026']], ['Research', 'R', ['Open beside a scene']], ['Trash', '', ['\u2039 Back', 'Restore', 'Delete forever', 'Empty trash']],
    ['Revisit', '', ['Open in the scene']], ['Pages', '', ['Export settings\u2026']], ['Timeline', '', ['New event']], ['Idea board', '', ['New note']], ['Tasks', '', []], ['Polish', '', []]
  ]) {
    show(v, id);
    labels.forEach(framed);
    plain(v);
  }
  t.ev("prefs.taskView='table'"); show('Tasks'); plain('Tasks table');
  t.ev("uiState.om='tree'"); show('Outline'); ['Expand all', 'Collapse all'].forEach(framed);
  t.ev('openNameGenerator()'); ['Copy', 'Create character'].forEach(framed); plain('Name generator');
  t.ev("openSettings('Organize')"); ['Template\u2026', 'Delete'].forEach(framed); plain('Settings');
});
test('Tab indents in every editor and Shift+Tab takes it off', async () => {
  const { t } = await twoScenes('Rain fell.\nWind rose.\n- one\n\n[[Nora Bell]] ran.');
  t.ev("setPref('cap',false)");
  const ed = () => t.q('.prose')[0], text = () => t.ev('records[S].text');
  // Where the cursor goes, as [line, letter], counted in the line's first piece of text.
  const put = (a, z = a) => {
    const at = ([line, n]) => {
      const el = t.ev('linesIn')(ed())[line], node = el.firstChild;
      return node && node.nodeType === 3 ? [node, n] : [el, n];
    };
    ed().focus();
    t.ev('selectRange')(...at(a), ...at(z));
  };
  const press = (key, o = {}, el = ed()) => {
    const e = new t.w.KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true, ...o });
    el.dispatchEvent(e);
    return e.defaultPrevented;
  };
  const type = s => {
    const { anchorNode: n, anchorOffset: at } = t.w.getSelection();
    n.insertData(at, s);
  };
  put([1, 0]);
  assert.ok(press('Tab'), 'Tab stays in the text');
  assert.equal(t.w.document.activeElement, ed());
  type('A ');
  ed().dispatchEvent(new t.w.Event('input', { bubbles: true }));
  assert.equal(text().split('\n')[1], '\tA Wind rose.', 'the cursor follows the tab');
  t.ev("undoRedo('undo')"); t.ev("undoRedo('undo')");
  assert.equal(text().split('\n')[1], 'Wind rose.', 'undo takes the indent off');
  t.ev("undoRedo('redo')");
  assert.equal(text().split('\n')[1], '\tWind rose.');
  put([1, 6]);
  assert.ok(press('Tab', { shiftKey: true }));
  assert.equal(text().split('\n')[1], 'Wind rose.', 'from anywhere in the paragraph');
  const before = text();
  assert.ok(press('Tab', { shiftKey: true }), 'with nothing to take off, the cursor still stays');
  assert.equal(text(), before);
  // The Linux app's name for Shift+Tab.
  put([1, 0]); press('Tab');
  put([1, 1]); assert.ok(press('Unidentified', { code: 'Tab', shiftKey: true }));
  assert.equal(text(), before);
  put([1, 5]); press('Tab');
  assert.equal(text().split('\n')[1], 'Wind \trose.', 'further along the line, the tab goes at the cursor');
  t.ev("undoRedo('undo')");
  // Selected words are never lost.
  put([0, 2], [1, 4]);
  press('Tab');
  assert.equal(text(), '\tRain fell.\n\tWind rose.\n- one\n\n[[Nora Bell]] ran.');
  put([0, 1], [0, 5]);
  press('Tab');
  assert.equal(text().split('\n')[0], '\t\tRain fell.');
  press('Tab', { shiftKey: true });
  put([0, 0], [4, 1]);
  press('Tab');
  assert.equal(text(), '\t\tRain fell.\n\t\tWind rose.\n- \tone\n\n\t[[Nora Bell]] ran.', 'blank lines are left alone');
  for (let k = 0; k < 2; k++) press('Tab', { shiftKey: true });
  assert.equal(text(), before);
  // Pasted spaces come off too, and an emptied line keeps its height.
  t.ev("setField(S,'text','    Rain.\\n\\t');render()");
  put([0, 5]); press('Tab', { shiftKey: true });
  put([1, 1]); press('Tab', { shiftKey: true });
  assert.equal(text(), 'Rain.\n');
  assert.ok(ed().lastChild.querySelector('br'));
  // An indent is part of the text, so it is still there when the project is opened again.
  t.ev("setField(S,'text','\\tRain.\\n\\tWind.');render()");
  assert.equal(ed().children[0].textContent, '\tRain.');
  await t.ev('writeAllRecords()');
  assert.ok(Object.values(t.files).some(f => typeof f === 'string' && f.endsWith('\n---\n\tRain.\n\tWind.\n')));
  // Ctrl+Tab, Alt+Tab and an accent being typed are somebody else's.
  for (const o of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { isComposing: true }]) assert.equal(press('Tab', o), false);
  // The other editors.
  const inEditor = where => {
    const e = [...t.q('main .prose[contenteditable="true"]')].pop();
    assert.ok(e, where);
    e.innerHTML = '<div>Rain.</div>';
    e.focus();
    t.ev('selectRange')(e.firstChild.firstChild, 0);
    assert.ok(press('Tab', {}, e), where);
    assert.equal(e.textContent, '\tRain.', where);
  };
  t.ev('openRecord(C)'); inEditor('chapter');
  t.ev("goView('Free write')"); inEditor('Free write');
  t.ev("goToRecord(recordsOf('char')[0])"); inEditor('entry');
  t.ev("openBookPages('page-dedication')"); inEditor('front matter');
  t.ev("goView('Story concept')"); inEditor('story concept');
  assert.deepEqual(t.errors, []);
});
test('Tab leaves the drop cap line, titles and comments alone, and F6 leaves the text', async () => {
  const { t } = await twoScenes('Rain fell.\nWind rose.');
  const ed = t.q('.prose')[0];
  const press = (key, el, o = {}) => {
    const e = new t.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o });
    el.dispatchEvent(e);
    return e.defaultPrevented;
  };
  ed.focus();
  ed.firstChild.dataset.cap = 'R';
  t.ev('selectRange')(ed.firstChild.firstChild, 0);
  assert.ok(press('Tab', ed));
  assert.equal(t.ev('records[S].text'), 'Rain fell.\nWind rose.', 'no tab that would never show');
  assert.match(t.q('.toast')[0].textContent, /drop cap/);
  t.ev('selectRange')(ed.firstChild.firstChild, 0, ed.lastChild.firstChild, 4);
  press('Tab', ed);
  assert.equal(t.ev('records[S].text'), 'Rain fell.\n\tWind rose.');
  assert.equal(press('Tab', t.q('.page-head .title')[0]), false);
  t.ev("__box=commentBox('c1','',()=>{});document.body.append(__box)");
  assert.equal(press('Tab', t.w.__box), false);
  t.w.__box.remove();
  // jsdom draws nothing, so every element counts as being on the page.
  t.w.Element.prototype.getClientRects = () => [1];
  press('F6', ed);
  const after = t.w.document.activeElement;
  assert.ok(ed.compareDocumentPosition(after) & 4, 'F6 goes on to what follows the text');
  ed.focus();
  press('F6', ed, { shiftKey: true });
  assert.ok(ed.compareDocumentPosition(t.w.document.activeElement) & 2, 'and Shift+F6 to what comes before');
});
test('a new paragraph beside the drop cap is not indented twice, and indents written by the browser go', async () => {
  const { t } = await twoScenes('Rain.\n\tWind.\n\tSun.');
  const ed = () => t.q('.prose')[0],
    beside = () => [...ed().children].map(l => +l.hasAttribute('data-beside')).join(''),
    edited = () => ed().dispatchEvent(new t.w.Event('input', { bubbles: true }));
  // jsdom has no sizes, so the letter and the height of its line are given.
  const cap = height => {
    const line = ed().firstChild;
    line.dataset.cap = 'R';
    line.style.lineHeight = '20px';
    Object.defineProperty(line, 'offsetHeight', { value: height, configurable: true });
    t.ev("markFlushLines($('.prose'))");
  };
  for (const on of [false, true]) {
    t.ev("setPref('ind'," + on + ');render()');
    cap(20);
    assert.equal(beside(), '010', 'the tab beside the letter takes no room, first line indent ' + on);
    cap(40);
    assert.equal(beside(), '000', 'an opening of two lines leaves the next paragraph its tab');
  }
  cap(20);
  assert.equal(t.ev('records[S].text'), 'Rain.\n\tWind.\n\tSun.', 'the tab itself stays in the text');
  t.ev("replaceLines($('.prose'),markdownToHtml(records[S].text))");
  assert.equal(beside(), '000', 'the mark goes when lines are redrawn');
  // Chromium writes the indent a line had into the line when paragraphs are joined or split.
  t.ev("setField(S,'text','Rain.\\nWind.\\n<p align=\"center\">Sun.</p>');setPref('ind',false);render()");
  const [, wind, sun] = ed().children;
  wind.style.textIndent = '24px';
  wind.innerHTML = '<span style="text-indent: 1.5em; background-color: transparent;">Wind.</span>';
  sun.style.textIndent = '-10px';
  edited();
  assert.doesNotMatch(ed().innerHTML, /text-indent/);
  assert.equal(wind.hasAttribute('style'), false);
  assert.equal(sun.style.textAlign, 'center', 'alignment is left alone');
  assert.equal(t.ev('records[S].text'), 'Rain.\nWind.\n<p align="center">Sun.</p>');
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/app.css'), 'utf8');
  assert.match(css, /\.prose > \[data-beside\] \{\s*tab-size: 0;/);
  assert.deepEqual(t.errors, []);
});
test('a tab inside a line survives a Word export and import', async () => {
  const { t } = await twoScenes('\tRain\tfell.\nWind.');
  t.ev("window.__cap={};const _f=JSZip.prototype.file;JSZip.prototype.file=function(n,d){if(typeof d==='string')__cap[n]=d;return _f.apply(this,arguments)};docxPackage('ms')");
  const xml = t.ev("__cap['word/document.xml']");
  assert.match(xml, /<w:t xml:space="preserve">Rain<\/w:t><\/w:r><w:r><w:tab\/><\/w:r><w:r><w:t xml:space="preserve">fell\.<\/w:t>/, 'the indent itself is left to the manuscript style');
  t.w.__xml = xml;
  const back = await t.ev("JSZip.loadAsync=async()=>({file:()=>({async:async()=>__xml})});readDocx({arrayBuffer:async()=>0})");
  assert.ok([...back].some(l => l[1] === 'Rain\tfell.'));
});
test('each version shows the first words that changed since the one before it, with its date', async () => {
  const files = project(), dir = '/home/u/Book/.skaldry/versions/s1';
  ['manuscript', 'manuscript/01 One', '.skaldry', '.skaldry/versions', '.skaldry/versions/s1'].forEach(d => (files['/home/u/Book/' + d] = { dir: 1 }));
  files['/home/u/Book/manuscript/01 One/_chapter.md'] = '---\nid: "c1"\ntype: "chapter"\nname: "One"\norder: 1\n---\n';
  files['/home/u/Book/manuscript/01 One/01 S.md'] = '---\nid: "s1"\ntype: "scene"\nfmt2: 1\nfmt3: 1\nname: "The lamp"\norder: 1\nparent: "c1"\n---\nNora climbed the stairs and lit the old lamp before dark.\n';
  const version = (time, text) => (files[dir + '/' + time + '.md'] = `---\nfmt2: 1\nfmt3: 1\nlabel: ""\nt: ${time}\nw: 5\n---\n${text}\n`);
  version(1700000000000, 'Nora climbed the stairs and lit the lamp.');
  version(1710000000000, 'Nora climbed the stairs and lit the lamp before dark.');
  version(1720000000000, 'Nora climbed the *stairs* and lit the lamp before dark.');
  const t = boot({ files, project: '/home/u/Book' }); await t.ready();
  t.ev("openRecord('s1')");
  t.key('Y', { ctrlKey: true, shiftKey: true }); await t.wait(100);
  assert.equal(t.q('main .hist').length, 0, 'nothing is listed under the page');
  const rows = t.q('.dialog .hist .row');
  assert.deepEqual(rows.map(r => [...r.querySelectorAll('p:not(.version-date)')].map(p => p.textContent).join('|')), [
    '\u2026climbed the stairs and lit the old lamp before dark.',
    'The same words, with different formatting, paragraphs, footnotes or pictures.',
    '\u2026climbed the stairs and lit the lamp. lamp before dark.',
    'The earliest version kept. It begins: Nora climbed the stairs and lit the lamp.'
  ]);
  assert.equal(rows[0].querySelector('ins').textContent, 'old');
  [1720000000000, 1710000000000, 1700000000000].forEach((time, i) =>
    assert.ok(rows[i + 1].querySelector('.version-date').textContent.startsWith(new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }))));
  // Restoring the first one keeps the text it replaces.
  const restore = [...rows[3].querySelectorAll('button')].find(b => b.textContent === 'Restore');
  restore.click(); assert.match(t.ev('records.s1.text'), /old lamp/, 'the first click only asks'); restore.click(); await t.wait(300);
  assert.equal(t.ev('records.s1.text'), 'Nora climbed the stairs and lit the lamp.');
  assert.ok((await t.ev("loadVersions('s1')")).some(v => /old lamp/.test(v.text) && v.label === 'Before restore'));
  assert.equal(t.q('.dialog').length, 0); assert.deepEqual(t.errors, []);
});

test('Free write has its history in the same window', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("view='Free write';render();window.F=freeWriteRecord()||createRecord('freewrite',{name:'Free write'});setField(typeof F==='string'?F:F.id,'text','Gull Point at dusk.')");
  t.key('Y', { ctrlKey: true, shiftKey: true }); await t.wait(100);
  assert.match(t.q('.dialog h3')[0].textContent, /Version history/); assert.equal(t.q('.dialog .hist').length, 1); assert.deepEqual(t.errors, []);
});

test('one button folds and opens every chapter on Write and every category on a Codex screen', async () => {
  const t = boot({ files: project(), project: '/home/u/Book' }); await t.ready();
  t.ev("window.C=['One','Two'].map(n=>createRecord('chapter',{name:n}));C.forEach((c,i)=>createRecord('scene',{parent:c,name:'Scene '+i,cast:[]}));createRecord('scene',{name:'Loose',cast:[]});view='Write';namingId=null;render()");
  const button = () => t.q('main .fold-all'), shown = () => t.q('nav [data-id]').filter(x => !x.closest('[hidden]') && x.style.display !== 'none' && t.ev('!!records["' + x.dataset.id + '"]')).map(x => t.ev('records["' + x.dataset.id + '"].name'));
  assert.equal(button().length, 1); assert.equal(button()[0].getAttribute('aria-label') || button()[0].title, 'Collapse all');
  const before = shown(); assert.ok(before.includes('Scene 0') && before.includes('Scene 1') && before.includes('Loose'));
  button()[0].click();
  assert.deepEqual(shown(), ['One', 'Two']); assert.equal(button()[0].getAttribute('aria-label') || button()[0].title, 'Expand all');
  t.key('A', { ctrlKey: true, shiftKey: true }); assert.deepEqual(shown(), before, 'the shortcut opens them again');
  // With one open and one closed, everything closes first.
  t.ev('uiState.ncl={[C[0]]:true};render()'); button()[0].click(); assert.deepEqual(shown(), ['One', 'Two']);
  t.ev("view='Characters';render()"); assert.equal(button().length, 0, 'an empty list has nothing to fold');
  t.ev("createRecord('char',{name:'Nora Bell',cat:'Keepers'});createRecord('char',{name:'Tomas Reed',cat:'Village'});namingId=null;render()");
  assert.deepEqual(shown().sort(), ['Nora Bell', 'Tomas Reed']);
  button()[0].click(); assert.deepEqual(shown(), []); assert.equal(t.ev("recordsOf('char').length"), 2);
  t.ev("menus().View.find(m=>m[0]==='Expand all in list')[2]()"); assert.equal(shown().length, 2); assert.deepEqual(t.errors, []);
});

// Boots with the word list read straight in. The red lines themselves need a real browser.
const withSpelling = (o = {}) => boot({ project: '/home/u/Book', files: project(), ...o, before: w => {
  w.CSS = { ...(w.CSS || {}), highlights: new Map(), escape: x => x }; w.Highlight = class { constructor(...r) { this.ranges = r; } };
  w.Range.prototype.getBoundingClientRect = () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }); w.Range.prototype.getClientRects = () => [];
} });
const readWords = t => {
  t.w.eval(require('fs').readFileSync(require('path').join(__dirname, '../src/vendor/spelling-words.js'), 'utf8'));
  t.ev("spellWords=unpackWords(SPELLING_WORDS,'en-US');spellState='ready'");
};
test('misspelled words are found, and Ignore, Ignore all and the dictionary clear them', async () => {
  const files = project(), t = withSpelling({ files }); await t.ready(); readWords(t);
  t.ev("window.C=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:C,name:'A',cast:[],text:'She recieved the lettre from Quennby.\\nShe couldn\\u2019t re-enter; he was goin\\u2019 to www.exampel.com. Quennby\\u2019s lettre was gone.'});namingId=null;openRecord(A)");
  const ed = "document.querySelector('.prose[contenteditable=true]')", wrong = () => JSON.parse(t.ev(`JSON.stringify(misspellings(${ed}).map(f=>f.word))`));
  assert.deepEqual(wrong(), ['recieved', 'lettre', 'Quennby', "Quennby's", 'lettre']);
  assert.equal(t.ev(`${ed}.spellcheck`), false, 'the web view leaves it to Skaldry');
  assert.equal(t.ev("spellingSuggestions('recieved')[0]"), 'received'); assert.equal(t.ev("spellingSuggestions('dont')[0]"), "don't"); assert.ok(t.ev("spellingSuggestions('lettre').includes('letter')"));
  const text = t.ev('records[A].text');
  t.ev(`ignoreOnce(${ed},misspellings(${ed})[1])`); assert.deepEqual(wrong(), ['recieved', 'Quennby', "Quennby's", 'lettre'], 'Ignore is for one place');
  t.ev("ignoreAll('lettre')"); assert.deepEqual(wrong(), ['recieved', 'Quennby', "Quennby's"]);
  t.q('.toast button').slice(-1)[0].click(); assert.deepEqual(wrong(), ['recieved', 'Quennby', "Quennby's", 'lettre'], 'and can be undone');
  t.ev("ignoreAll('lettre');addToDictionary('Quennby')"); assert.deepEqual(wrong(), ['recieved']);
  assert.equal(t.ev('records[A].text'), text, 'the writing is never touched');
  await t.wait(900);
  assert.deepEqual(JSON.parse(files['/home/u/Book/skaldry.json']).items.project.spelling.words, ['lettre']);
  assert.deepEqual(JSON.parse(t.w.localStorage.getItem('skaldry-dictionary')), ['Quennby']);
  // Both lists can be read and emptied again.
  t.ev("menus().Edit.find(m=>m[0]==='Dictionary\\u2026')[2]()"); assert.deepEqual(t.q('.word-list li span').map(x => x.textContent), ['Quennby', 'lettre']);
  t.q('.word-list button')[0].click(); t.q('.word-list button')[0].click(); t.q('.dictionary p button')[0].click(); t.key('Escape');
  assert.deepEqual(wrong(), ['recieved', 'lettre', 'Quennby', "Quennby's", 'lettre']); assert.equal(t.ev("'spelling' in projectSettings()"), false);
  assert.deepEqual(t.errors, []);
});

test('the right-click menu on a misspelled word starts with suggestions, Ignore, Ignore all and Add to dictionary', async () => {
  const t = withSpelling(); await t.ready(); readWords(t);
  t.ev("window.C=createRecord('chapter',{name:'One'});window.A=createRecord('scene',{parent:C,name:'A',cast:[],text:'She recieved it.'});namingId=null;openRecord(A);Range.prototype.getClientRects=()=>[{left:10,right:60,top:10,bottom:30}]");
  const open = (x, y) => { t.q('.prose[contenteditable="true"]')[0].dispatchEvent(new t.w.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y })); return t.q('.ctx button').map(b => b.textContent.trim()); };
  const on = open(20, 20), at = on.indexOf('Ignore');
  assert.equal(on[0], 'received'); assert.deepEqual(on.slice(at, at + 3), ['Ignore', 'Ignore all', 'Add to dictionary']); assert.ok(on.some(x => /^Cut/.test(x)));
  t.key('Escape'); assert.ok(!open(400, 300).includes('Ignore all'), 'other words have the usual menu'); t.key('Escape');
  // With the computer's own check, its menu and its lines are left alone.
  t.ev("setPref('spell','system');render()"); assert.equal(t.ev("document.querySelector('.prose[contenteditable=true]').spellcheck"), true); assert.ok(!open(20, 20).includes('Ignore all'));
  t.ev("setPref('spell','off');render()"); assert.equal(t.ev("document.querySelector('.prose[contenteditable=true]').spellcheck"), false); assert.equal(t.ev('spellFlags.size'), 0); assert.deepEqual(t.errors, []);
});

(async () => {
  let failed = 0;
  for (const {
    name,
    fn
  } of tests) {
    try {
      await fn();
      console.log('  ok   ' + name);
    } catch (e) {
      failed++;
      console.log('  FAIL ' + name + '\n       ' + (e.message || e).split('\n')[0]);
    }
  }
  console.log('\n' + (tests.length - failed) + ' of ' + tests.length + ' passed');
  process.exit(failed ? 1 : 0);
})();
