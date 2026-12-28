// Loads the app into a simulated browser (jsdom) with a fake Tauri file system.
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom'), fake = require('./fakefs.js');
const SRC = path.join(__dirname, '..', 'src');
function page() {
  return fs.readFileSync(path.join(SRC, 'index.html'), 'utf8')
    .replace(/<link[^>]*>/g, '')
    .replace(/<script src="([^"]+)"><\/script>/g, (m, f) => '<script>' + fs.readFileSync(path.join(SRC, f), 'utf8').replace(/<\/script>/g, '<\\/script>') + '</script>');
}
// app and label: windows given the same app (newApp) are windows of one running Skaldry. files: { '/path': {dir:1} | 'text' }. project: folder to open, or null for the welcome screen.
function boot({ files = {}, project = null, dark = false, recent, storage = {}, url = 'http://tauri.localhost/', app, label, before } = {}) {
  const errors = [];
  const dom = new JSDOM(page(), {
    runScripts: 'dangerously', url,
    beforeParse(w) {
      w.__TAURI__ = fake(files, app, label);
      if (project) w.localStorage.setItem('skaldry-project', project);
      for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v);
      if (recent) w.localStorage.setItem('skaldry-recent', JSON.stringify(recent));
      w.matchMedia = q => ({ matches: dark && /dark/.test(q) });
      w.requestAnimationFrame = f => setTimeout(f, 0);
      w.crypto.getRandomValues = a => require('crypto').randomFillSync(a);
      w.document.execCommand = () => true;
      // The simulated browser can't measure text and says so at length.
      w.HTMLCanvasElement.prototype.getContext = () => null;
      w.addEventListener('error', e => errors.push(e.message));
      if (before) before(w);
    }
  });
  const w = dom.window;
  return {
    w, errors, files,
    ev: c => w.eval(c),
    q: s => [...w.document.querySelectorAll(s)],
    key: (k, o = {}) => w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o })),
    choose: (el, v) => { el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); },
    type: (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); },
    ready: () => new Promise(r => setTimeout(r, 300)),
    wait: ms => new Promise(r => setTimeout(r, ms))
  };
}
const project = (name = 'Book') => ({ '/home': { dir: 1 }, '/home/u': { dir: 1 }, ['/home/u/' + name]: { dir: 1 },
  ['/home/u/' + name + '/skaldry.json']: JSON.stringify({ format: 1, name, items: {} }) });
module.exports = { boot, project, newApp: fake.newApp };
