// Skaldry storage. Two backends share one interface:
//   FolderStore  - the desktop app (Tauri): a project is a folder of Markdown files. SharedStore, in
//                  shared-store.js, builds on it so that several windows can work on one project.
//   BrowserStore - development in a plain browser: everything in localStorage.
// Interface: init() load() put(item) del(id) addVersion(id,v) listVersions(id)
//            putAsset(file) assetUrl(id) readAsset(id) saveFile(name,data) openWindow(hash) leave()
//            reveal() title() where() pickProject(items) createProject(name, items)
//            items: settings records a new project starts with, such as templates
'use strict';

const tauri = window.__TAURI__;
const SINGLETONS = ['build', 'timeline', 'templates', 'project'];
const FOLDER = {
  char: 'characters',
  plot: 'plots',
  place: 'locations',
  note: 'notes',
  fact: 'facts',
  event: 'timeline',
  book: 'books',
  act: 'acts',
  research: 'research',
  freewrite: 'freewrite',
  concept: 'concept',
  bookpage: 'book-pages',
  task: 'tasks',
  idea: 'ideas',
  ideaboard: 'idea-boards'
};
const TYPE_OF = Object.fromEntries(Object.entries(FOLDER).map(([k, v]) => [v, k]));
const VERSIONS_KEPT = 30; // versions kept per scene or record

// The app was called Quire before. Carry its saved settings over once.
try {
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (/^quire(-|$)/.test(k)) {
      const nk = k.replace(/^quire/, 'skaldry');
      if (localStorage.getItem(nk) == null) localStorage.setItem(nk, localStorage.getItem(k));
    }
  }
} catch (e) {
  /* storage unavailable */
}

// A project made while the app was called Quire has quire.json and .quire/. Rename them in place.
async function adoptOldProject(dir) {
  const sep = dir.includes('\\') ? '\\' : '/',
    j = n => dir + sep + n;
  if (await tauri.fs.exists(j('skaldry.json')).catch(() => false)) return true;
  if (!(await tauri.fs.exists(j('quire.json')).catch(() => false))) return false;
  await tauri.fs.rename(j('quire.json'), j('skaldry.json'));
  if (await tauri.fs.exists(j('.quire')).catch(() => false)) await tauri.fs.rename(j('.quire'), j('.skaldry')).catch(() => {});
  return true;
}
// A window opened from another one is told in its address which project to show, since the project opened last
// may be a different one by then: index.html#<what to open>&project=<folder>.
const projectInAddress = () => new URLSearchParams(location.hash.slice(1)).get('project');
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
const clean = s => String(s || '').replace(/[\\/:*?"<>|#\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Untitled';
const padNumber = n => String(n).padStart(2, '0');

// Front matter: one "key: <JSON>" per line. JSON values are valid YAML, so tools like Obsidian can read it.
function toFile(item) {
  const head = Object.keys(item).filter(k => k !== 'text' && k !== 'rev').sort((a, b) => a === 'id' ? -1 : b === 'id' ? 1 : a === 'type' ? -1 : b === 'type' ? 1 : a.localeCompare(b)).map(k => k + ': ' + JSON.stringify(item[k])).join('\n');
  return '---\n' + head + '\n---\n' + (item.text || '') + '\n';
}
function fromFile(src) {
  const out = {};
  let body = src.replace(/\r\n/g, '\n');
  const m = body.match(/^---\n([\s\S]*?)\n---\n?/);
  if (m) {
    for (const line of m[1].split('\n')) {
      const i = line.indexOf(':');
      if (i < 1) continue;
      const k = line.slice(0, i).trim(),
        v = line.slice(i + 1).trim();
      try {
        out[k] = JSON.parse(v);
      } catch (e) {
        out[k] = v.replace(/^["']|["']$/g, '');
      }
    }
    body = body.slice(m[0].length);
  }
  out.text = body.replace(/\n$/, '');
  return out;
}
class FolderStore {
  constructor() {
    this.kind = 'folder';
    this.projects = true;
    this.canAssets = true;
    this.root = null;
    this.sep = '/';
    this.paths = {};
    this.assets = {};
    this.project = {
      format: 1,
      name: '',
      items: {}
    };
    this.items = {};
    this.timer = null;
    this.queue = Promise.resolve();
  }
  j(...p) {
    return [this.root, ...p].join(this.sep);
  }
  async init() {
    this.root = projectInAddress() || localStorage.getItem('skaldry-project');
    if (!this.root) return false;
    this.sep = this.root.includes('\\') ? '\\' : '/';
    return adoptOldProject(this.root).catch(() => false);
  }
  // Recent projects, newest first, kept on this computer.
  recent() {
    try {
      return JSON.parse(localStorage.getItem('skaldry-recent')) || [];
    } catch (e) {
      return [];
    }
  }
  remember(path, name) {
    const list = this.recent().filter(r => r.path !== path);
    list.unshift({
      path,
      name: name || this.project && this.project.name || path.split(/[\\/]/).pop(),
      t: Date.now()
    });
    localStorage.setItem('skaldry-recent', JSON.stringify(list.slice(0, 8)));
  }
  async openPath(path) {
    const sep = path.includes('\\') ? '\\' : '/';
    if (!(await adoptOldProject(path).catch(() => false))) {
      localStorage.setItem('skaldry-recent', JSON.stringify(this.recent().filter(r => r.path !== path)));
      return false;
    }
    localStorage.setItem('skaldry-project', path);
    return true;
  }
  title() {
    return this.project.name || this.root.split(/[\\/]/).pop();
  }
  where() {
    return this.root;
  }
  async readMd(rel) {
    return fromFile(await tauri.fs.readTextFile(this.j(...rel.split('/'))));
  }
  async dir(rel) {
    try {
      return await tauri.fs.readDir(this.j(...rel.split('/')));
    } catch (e) {
      return [];
    }
  }
  adopt(it, rel, type, fileName) {
    // accept files made outside Skaldry
    if (!it.id) {
      it.id = (type || 'n')[0] + randomId().slice(0, 12);
      it.type = type;
      it.name = fileName.replace(/\.md$/i, '').replace(/^\d+\s+/, '');
      it.fmt2 = 1;
    }
    if (!it.type) it.type = type;
    this.items[it.id] = it;
    this.paths[it.id] = rel;
  }
  // Waits its turn behind writes, so it never reads a file that is about to change. If reading fails
  // part way, what was known before stays in place, and later saves still go to the right files.
  load() {
    return this.serial(async () => {
      const { items, paths, assets, project } = this;
      try {
        return await this.readAll();
      } catch (e) {
        Object.assign(this, { items, paths, assets, project });
        throw e;
      }
    });
  }
  async readAll() {
    this.items = {};
    this.paths = {};
    this.assets = {};
    try {
      this.project = JSON.parse(await tauri.fs.readTextFile(this.j('skaldry.json')));
    } catch (e) {
      // Once a project is open, not finding it means the drive is away. Stop here, so the book on screen
      // stays and the next save goes to the files it came from.
      if (this.loaded) throw e;
      this.project = {
        format: 1,
        name: '',
        items: {}
      };
    }
    for (const k of SINGLETONS) if (this.project.items && this.project.items[k]) this.items[k] = this.project.items[k];
    this.remember(this.root, this.project.name);
    for (const d of await this.dir('manuscript')) {
      if (!d.isDirectory) continue;
      const base = 'manuscript/' + d.name;
      let ch = null;
      try {
        ch = await this.readMd(base + '/_chapter.md');
      } catch (e) {
        ch = {};
      }
      // "00 Unfiled" is where Skaldry keeps scenes that are in no chapter (see want()). It is not a
      // chapter, so its scenes load with no chapter instead of being gathered into a new one.
      const unfiled = !ch.id && /^00 unfiled$/i.test(d.name);
      if (!ch.id) {
        ch.name = d.name.replace(/^\d+\s+/, '');
      }
      if (!unfiled) this.adopt(ch, base, 'chapter', d.name);
      for (const f of await this.dir(base)) {
        if (f.isDirectory || f.name === '_chapter.md' || !/\.md$/i.test(f.name)) continue;
        const sc = await this.readMd(base + '/' + f.name);
        if (!sc.parent) sc.parent = unfiled ? '' : ch.id;
        this.adopt(sc, base + '/' + f.name, 'scene', f.name);
        if (!sc.cast) sc.cast = [];
      }
    }
    for (const [type, folder] of Object.entries(FOLDER)) for (const f of await this.dir(folder)) {
      if (f.isDirectory || !/\.md$/i.test(f.name)) continue;
      this.adopt(await this.readMd(folder + '/' + f.name), folder + '/' + f.name, type, f.name);
    }
    for (const f of await this.dir('trash')) {
      if (f.isDirectory || !/\.md$/i.test(f.name)) continue;
      const it = await this.readMd('trash/' + f.name);
      if (it.id) this.adopt(it, 'trash/' + f.name, it.type, f.name);
    }
    for (const f of await this.dir('assets')) if (!f.isDirectory) this.assets[f.name.split('.')[0]] = f.name;
    for (const it of Object.values(this.items)) {
      if (it.type === 'chapter') delete it.text;
    } // chapters keep no body
    this.loaded = true;
    return JSON.parse(JSON.stringify(this.items));
  }
  // Where an item belongs, given everything currently known.
  want(it, used) {
    const all = Object.values(this.items);
    let rel;
    if (it.trashed) rel = 'trash/' + clean((it.type || 'item') + ' - ' + it.name) + ' (' + it.id.slice(-5) + ').md';else if (it.type === 'chapter') {
      const list = all.filter(x => x.type === 'chapter' && !x.trashed).sort((a, b) => a.order - b.order);
      rel = 'manuscript/' + padNumber(list.findIndex(x => x.id === it.id) + 1) + ' ' + clean(it.name);
    } else if (it.type === 'scene') {
      const ch = this.items[it.parent];
      const dir = ch && !ch.trashed ? used && used[ch.id] || this.want(ch) : 'manuscript/00 Unfiled';
      const sibs = all.filter(x => x.type === 'scene' && !x.trashed && x.parent === it.parent).sort((a, b) => a.order - b.order);
      rel = dir + '/' + padNumber(sibs.findIndex(x => x.id === it.id) + 1) + ' ' + clean(it.name) + '.md';
    } else rel = (FOLDER[it.type] || 'other') + '/' + clean(it.name) + '.md';
    if (used) {
      // keep names unique
      const taken = new Set(Object.entries(used).filter(([k]) => k !== it.id).map(([, v]) => v.toLowerCase()));
      if (taken.has(rel.toLowerCase())) rel = rel.replace(/(\.md)?$/, ' (' + it.id.slice(-5) + ')$1');
      used[it.id] = rel;
    }
    return rel;
  }
  fileFor(id) {
    const it = this.items[id],
      rel = this.paths[id];
    return it && it.type === 'chapter' && !rel.endsWith('.md') ? rel + '/_chapter.md' : rel;
  }
  async ensureDir(rel) {
    const parts = rel.split('/');
    parts.pop();
    if (parts.length) await tauri.fs.mkdir(this.j(...parts), {
      recursive: true
    }).catch(() => {});
  }
  // Writes to a temporary file, then swaps it in, so a file is always either the old version or the new
  // one, never half of each. If another program blocks the swap, writes to the file directly.
  async writeSafely(path, text) {
    const tmp = path + '.' + randomId().slice(0, 6) + '.tmp';
    try {
      await tauri.fs.writeTextFile(tmp, text);
      await tauri.fs.rename(tmp, path);
    } catch (e) {
      await tauri.fs.remove(tmp).catch(() => {});
      await tauri.fs.writeTextFile(path, text);
    }
  }
  serial(fn) {
    this.queue = this.queue.then(fn, fn);
    return this.queue;
  }
  put(item) {
    return this.serial(async () => {
      const it = JSON.parse(JSON.stringify(item));
      if (SINGLETONS.includes(it.id)) {
        this.items[it.id] = it;
        this.project.items = this.project.items || {};
        this.project.items[it.id] = it;
        return this.saveProject();
      }
      this.items[it.id] = it;
      if (!this.paths[it.id]) this.paths[it.id] = this.want(it, {
        ...this.paths
      });
      const file = this.fileFor(it.id);
      await this.ensureDir(file);
      const out = {
        ...it
      };
      if (it.type === 'chapter') delete out.text;
      await this.writeSafely(this.j(...file.split('/')), toFile(out));
      this.soon();
    });
  }
  del(id) {
    return this.serial(async () => {
      const rel = this.paths[id];
      delete this.items[id];
      delete this.paths[id];
      if (rel) await tauri.fs.remove(this.j(...rel.split('/')), {
        recursive: !rel.endsWith('.md')
      }).catch(() => {});
      await tauri.fs.remove(this.j('.skaldry', 'versions', id), {
        recursive: true
      }).catch(() => {});
      this.soon();
    });
  }
  soon() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.tidy(), 800);
  }
  tidy() {
    this.timer = null;
    return this.serial(() => this.reconcile());
  }
  // Waits for every queued write, and does any renaming that was still to come.
  finish() {
    return (this.timer ? (clearTimeout(this.timer), this.tidy()) : this.queue).catch(() => {});
  }
  // Finishes with this project, before another is opened or the window closes.
  leave() {
    return this.finish();
  }
  // Rename and move files so names, numbering and folders match the book. Runs after edits settle.
  // Everything that moves first steps aside to a temporary name, then lands, so swaps never collide.
  async reconcile() {
    const used = {},
      items = Object.values(this.items).filter(x => !SINGLETONS.includes(x.id) && this.paths[x.id]);
    const chs = items.filter(x => x.type === 'chapter'),
      rest = items.filter(x => x.type !== 'chapter');
    for (const it of Object.values(this.items).filter(x => x.type === 'chapter')) this.want(it, used);
    for (const it of Object.values(this.items).filter(x => !SINGLETONS.includes(x.id) && x.type !== 'chapter')) this.want(it, used);
    const abs = rel => this.j(...rel.split('/')),
      isDir = rel => !rel.endsWith('.md');
    const shift = (a, b) => {
      for (const [k, v] of Object.entries(this.paths)) if (v.startsWith(a + '/')) this.paths[k] = b + v.slice(a.length);
    };
    for (const group of [chs, rest]) {
      const mv = group.filter(it => this.paths[it.id] !== used[it.id]);
      for (const it of mv) {
        // step aside
        const from = this.paths[it.id],
          tmp = from.replace(/(\.md)?$/, '.~' + randomId().slice(0, 6) + '$1');
        await tauri.fs.rename(abs(from), abs(tmp));
        if (it.type === 'chapter' && isDir(from)) shift(from, tmp);
        this.paths[it.id] = tmp;
      }
      for (const it of mv) {
        // land
        const from = this.paths[it.id],
          to = used[it.id],
          fd = it.type === 'chapter' && isDir(from),
          td = it.type === 'chapter' && isDir(to);
        await this.ensureDir(to);
        if (fd && td) {
          await tauri.fs.rename(abs(from), abs(to));
          shift(from, to);
        } else if (fd) {
          await tauri.fs.rename(abs(from + '/_chapter.md'), abs(to));
          await tauri.fs.remove(abs(from)).catch(() => {});
        } else if (td) {
          await tauri.fs.mkdir(abs(to), {
            recursive: true
          });
          await tauri.fs.rename(abs(from), abs(to + '/_chapter.md'));
        } else await tauri.fs.rename(abs(from), abs(to));
        this.paths[it.id] = to;
      }
    }
  }
  async saveProject() {
    await this.writeSafely(this.j('skaldry.json'), JSON.stringify(this.project, null, 2));
  }
  addVersion(id, v) {
    return this.serial(() => this.writeVersion(id, v));
  }
  async writeVersion(id, v) {
    const dir = this.j('.skaldry', 'versions', id);
    await tauri.fs.mkdir(dir, {
      recursive: true
    }).catch(() => {});
    const {
      text,
      ...meta
    } = v;
    await tauri.fs.writeTextFile(dir + this.sep + v.t + '.md', toFile({
      ...meta,
      text
    }));
  }
  async listVersions(id) {
    const files = (await this.dir('.skaldry/versions/' + id)).filter(f => /\.md$/.test(f.name)).map(f => f.name).sort((a, b) => parseInt(b) - parseInt(a));
    for (const f of files.slice(VERSIONS_KEPT)) await tauri.fs.remove(this.j('.skaldry', 'versions', id, f)).catch(() => {});
    const out = [];
    for (const f of files.slice(0, VERSIONS_KEPT)) {
      const v = await this.readMd('.skaldry/versions/' + id + '/' + f);
      v.k = f;
      out.push(v);
    }
    return out;
  }
  async putAsset(file, keep) {
    const id = /^[0-9a-f]{32}$/.test(keep || '') ? keep : randomId(),
      ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg').replace(/[^a-z0-9]/g, '') || 'png';
    await tauri.fs.mkdir(this.j('assets'), {
      recursive: true
    }).catch(() => {});
    await tauri.fs.writeFile(this.j('assets', id + '.' + ext), new Uint8Array(await file.arrayBuffer()));
    this.assets[id] = id + '.' + ext;
    return {
      id
    };
  }
  assetUrl(id) {
    return this.assets[id] ? tauri.core.convertFileSrc(this.j('assets', this.assets[id])) : '';
  }
  readAsset(id) {
    return tauri.fs.readFile(this.assetPath(id));
  }
  // The file's location on disk, for revealing it in the file manager.
  assetPath(id) {
    return this.assets[id] ? this.j('assets', this.assets[id]) : '';
  }
  async saveFile(name, data) {
    const path = await tauri.dialog.save({
      defaultPath: name
    });
    if (!path) return false;
    if (typeof data === 'string') await tauri.fs.writeTextFile(path, data);else await tauri.fs.writeFile(path, new Uint8Array(await data.arrayBuffer()));
    return true;
  }
  openWindow(hash) {
    try {
      new tauri.webviewWindow.WebviewWindow('w' + Date.now(), {
        url: 'index.html' + hash + '&project=' + encodeURIComponent(this.root),
        title: 'Skaldry',
        width: 1100,
        height: 800,
        minWidth: 720,
        minHeight: 480,
        dragDropEnabled: false,
        browserAcceleratorKeys: false,
        // As for the main window, in lib.rs.
        zoomHotkeysEnabled: /Windows/.test(navigator.userAgent)
      });
      return true;
    } catch (e) {
      return false;
    }
  }
  reveal() {
    return tauri.opener.revealItemInDir(this.j('skaldry.json')).catch(() => {});
  }
  async pickProject(items = {}) {
    const p = await tauri.dialog.open({
      directory: true,
      recursive: true,
      title: 'Open a Skaldry project folder'
    });
    if (!p) return null;
    const sep = p.includes('\\') ? '\\' : '/';
    if (!(await adoptOldProject(p).catch(() => false))) {
      const ok = await tauri.dialog.ask('This folder is not a Skaldry project yet. Make it one?', {
        title: 'Skaldry',
        kind: 'info'
      });
      if (!ok) return null;
      await tauri.fs.writeTextFile(p + sep + 'skaldry.json', JSON.stringify({
        format: 1,
        name: p.split(/[\\/]/).pop(),
        items
      }, null, 2));
    }
    localStorage.setItem('skaldry-project', p);
    this.remember(p);
    return p;
  }
  async createProject(name, items = {}) {
    const parent = await tauri.dialog.open({
      directory: true,
      recursive: true,
      title: 'Choose where to create “' + name + '”'
    });
    if (!parent) return null;
    const sep = parent.includes('\\') ? '\\' : '/',
      p = parent + sep + clean(name);
    await tauri.fs.mkdir(p, {
      recursive: true
    });
    if (!(await tauri.fs.exists(p + sep + 'skaldry.json').catch(() => false))) await tauri.fs.writeTextFile(p + sep + 'skaldry.json', JSON.stringify({
      format: 1,
      name,
      items
    }, null, 2));
    localStorage.setItem('skaldry-project', p);
    this.remember(p, name);
    return p;
  }
}
class BrowserStore {
  // for development in a plain browser only
  constructor() {
    this.kind = 'browser';
    this.projects = false;
    this.canAssets = true;
    this.versions = {};
    this.blobs = {};
  }
  async init() {
    return true;
  }
  title() {
    return 'Browser preview';
  }
  where() {
    return 'this browser';
  }
  async load() {
    try {
      return JSON.parse(localStorage.getItem('skaldry')) || {};
    } catch (e) {
      return {};
    }
  }
  write(fn) {
    const all = JSON.parse(localStorage.getItem('skaldry') || '{}');
    fn(all);
    localStorage.setItem('skaldry', JSON.stringify(all));
  }
  async put(item) {
    this.write(a => {
      a[item.id] = item;
    });
  }
  async del(id) {
    this.write(a => {
      delete a[id];
    });
  }
  async addVersion(id, v) {
    (this.versions[id] = this.versions[id] || []).unshift({
      ...v,
      k: String(v.t)
    });
  }
  async listVersions(id) {
    return (this.versions[id] || []).slice(0, VERSIONS_KEPT);
  }
  async putAsset(file) {
    const id = randomId();
    this.blobs[id] = URL.createObjectURL(file);
    return {
      id
    };
  }
  assetUrl(id) {
    return this.blobs[id] || '';
  }
  async readAsset(id) {
    return (await fetch(this.blobs[id])).arrayBuffer();
  }
  async saveFile(name, data) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(typeof data === 'string' ? new Blob([data]) : data);
    a.download = name;
    a.click();
    return true;
  }
  openWindow(hash) {
    return !!window.open(location.pathname + hash, '_blank');
  }
  reveal() {}
  async finish() {}
  async leave() {}
  async pickProject() {
    return null;
  }
  async createProject() {
    return null;
  }
}
window.SkaldryStore = {
  create: () => tauri && tauri.fs ? new SharedStore() : new BrowserStore(),
  toFile,
  fromFile
};