// Screenshot check: renders every main screen in a light and a dark theme with a real Chromium,
// and compares them pixel for pixel with a baseline saved on this computer.
//
//   CHROME_PATH=/path/to/chrome npm run test:visual -- --save   saves the baseline
//   CHROME_PATH=/path/to/chrome npm run test:visual             compares against it
//
// Fonts differ between computers, so the baseline is kept locally (tests/screenshots/ is ignored by Git).
// Use it around changes that should not change how anything looks, such as refactors.
const puppeteer = require('puppeteer-core'), fs = require('fs'), path = require('path');
const chrome = process.env.CHROME_PATH, saving = process.argv.includes('--save');
const dir = path.join(__dirname, 'screenshots');
if (!chrome) {
  console.error('Set CHROME_PATH to a Chrome or Chromium executable.');
  process.exit(2);
}
const seed = `localStorage.clear();
 var C1=createRecord('chapter',{name:'The Harbor',synopsis:'Nora returns.',created:1}),C2=createRecord('chapter',{name:'The Lamp Room',created:2});
 var E=createRecord('char',{name:'Nora',cat:'Main cast',aliases:['Nora Bell'],created:3}),M=createRecord('char',{name:'Tomas',cat:'Main cast',created:4});
 var P1=createRecord('plot',{name:'The missing logbook',created:5}),P2=createRecord('plot',{name:'The torn pages',parent:P1,created:6});
 var L1=createRecord('place',{name:'Gull Point',created:7}),L2=createRecord('place',{name:'The Harbor',parent:L1,created:8});
 var S1=createRecord('scene',{parent:C1,name:'The supply boat',synopsis:'Nora arrives by boat at dawn.',pov:E,cast:[E,M],plots:[P2],loc:L2,status:'revised',target:100,created:9});
 records[S1].text='Nora pressed her palm to the wet rail and watched the harbor rise out of the fog.\\n*Nobody stays past January*, Tomas had said.';
 records[S1].comments=[{id:'c1',q:'wet rail',text:'Sharper image?',t:1,done:false}];
 createRecord('scene',{parent:C1,name:'Village gossip',status:'draft',created:10});createRecord('scene',{parent:C2,name:'Climbing the tower',status:'final',created:11});
 var N1=createRecord('note',{name:'Lighthouse service',cat:'Government',created:12});createRecord('fact',{name:'The logbook was stolen',known:{[E]:'start'},created:13});
 createRecord('event',{name:'Nora returns',start:12,end:12,scenes:[S1],created:14});
 window.__={C1,E,P1,L2,S1,N1};`;
const shots = [['write', "openRecord(__.S1)"], ['chapter', "openRecord(__.C1)"], ['board', "view='Board';group='Chapters';render()"], ['boardplots', "view='Board';group='Plots';render()"], ['outline', "view='Outline';uiState.om='tree';uiState.osx={[__.S1]:1};uiState.osel=__.S1;render()"], ['timeline', "view='Timeline';render()"], ['char', "view='Characters';uiState.Characters=__.E;render()"], ['plot', "view='Plots';uiState.Plots=__.P1;render()"], ['place', "view='Locations';uiState.Locations=__.L2;render()"], ['note', "view='World Notes';uiState['World Notes']=__.N1;render()"], ['search', "view='Search';uiState.q='era';render()"], ['export', "view='Build';render()"], ['templates', "view='Templates';render()"], ['help', "view='Help';render()"], ['settings', "view='Write';openRecord(__.S1);openSettings('Appearance')"], ['theme-editor', "document.querySelector('.new-theme').click()"], ['menu', "closeDialog();render();document.querySelectorAll('.menubar>.menu-item>button')[0].click()"], ["rail-open", "document.body.click();setPref('rail',true);openRecord(__.S1)"], ['collapsed', "setPref('rail',false);setPref('lhide',true);setPref('rhide',true);render()"], ['pages', "setPref('lhide',false);setPref('rhide',false);view='Pages';render()"]];
(async () => {
  const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--allow-file-access-from-files', '--font-render-hinting=none', ...(process.getuid && process.getuid() === 0 ? ['--no-sandbox'] : [])] });
  const page = await browser.newPage(), errors = [], changed = [];
  await page.setViewport({ width: 1280, height: 800 });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + path.join(__dirname, '..', 'src', 'index.html'));
  await new Promise(r => setTimeout(r, 800));
  // A blinking text cursor would make identical screens differ.
  await page.addStyleTag({ content: '* { caret-color: transparent !important; }' });
  fs.mkdirSync(dir, { recursive: true });
  for (const theme of ['paper', 'espresso']) {
    await page.evaluate(s => eval(s), seed);
    await page.evaluate(t => {
      themeId = t;
      applyTheme();
    }, theme);
    for (const [name, code] of shots) {
      await page.evaluate(code);
      await new Promise(r => setTimeout(r, name === 'pages' ? 1500 : 350));
      await page.mouse.move(5, 795);
      const file = path.join(dir, theme + "-" + name + ".png"), shot = Buffer.from(await page.screenshot());
      if (saving) fs.writeFileSync(file, shot);
      else if (!fs.existsSync(file) || !shot.equals(fs.readFileSync(file))) changed.push(theme + '-' + name);
    }
  }
  await browser.close();
  if (errors.length) console.log('page errors:', errors);
  if (saving) console.log('baseline saved:', shots.length * 2, 'screens');
  else console.log(changed.length ? 'changed: ' + changed.join(', ') : 'all ' + shots.length * 2 + ' screens match');
  process.exit(changed.length || errors.length ? 1 : 0);
})();
