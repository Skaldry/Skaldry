// Several windows on one project.
//
// If every window wrote files for itself, one could save old text over new, or write to a chapter folder
// another had just renamed. So one window, the keeper, does all the reading and writing for a project. The
// others hand their changes to it, and every change it saves is sent to all of them, which keeps each window
// showing the same book. The app itself (keepers.rs) remembers which window is the keeper, and when that
// window closes, the next one with something to save takes over.
'use strict';

const CHANGED = 'project-changed', // keeper to everyone: a record was saved or deleted
  ASKED = 'project-ask', // a window to the keeper: do this
  ANSWERED = 'project-answer', // the keeper to that window
  LEFT = 'project-left'; // the keeper to everyone: find another
// While waiting for an answer, looks this often whether the keeper is still there. After this many looks
// without an answer, its page must have stopped, and another window takes its place.
const LOOK_EVERY = 1000,
  LOOKS = 15;

class SharedStore extends FolderStore {
  constructor() {
    super();
    this.me = 'main';
    this.keeper = null;
    // True once this window has read the project as its keeper, so it knows where every file is.
    this.reading = null;
    this.leaving = false;
    this.asked = {};
    this.lastAsk = 0;
    this.outbox = Promise.resolve();
    this.turns = Promise.resolve();
    // How many times each record has been saved since the app started, as the keeper counts it (saves), and
    // up to which of those saves this window's own copy goes (heard). A change made to an older copy shows.
    this.saves = {};
    this.heard = {};
    // Set by main.js. onChange(id, item) puts a change from another window on the page and says whether it did.
    // onOverwrite(was, item) keeps a copy of `was` when a window that had not seen it is about to replace it.
    this.onChange = () => false;
    this.onOverwrite = async () => {};
  }
  async init() {
    if (!(await super.init())) return false;
    this.me = tauri.window.getCurrentWindow().label;
    const hear = (name, fn) =>
      tauri.event.listen(name, e => e.payload.root === this.root && fn(e.payload), { target: this.me });
    await Promise.all([
      hear(CHANGED, m => this.changed(m)),
      hear(ASKED, m => this.serve(m)),
      hear(ANSWERED, m => this.asked[m.n] && this.asked[m.n](m)),
      hear(LEFT, m => {
        if (this.keeper === m.from) this.keeper = null;
        if (m.from === this.me) this.reading = null;
        for (const answer of Object.values(this.asked)) answer(null);
      })
    ]);
    return true;
  }

  // --- who keeps the project ---
  // Asks the app, which names this window if no other one has the project. A window named in `silent` has
  // stopped answering and is replaced.
  async findKeeper(silent) {
    this.keeper = await tauri.core.invoke('keeper', { root: this.root, silent: silent || null });
    // Should the silent one wake up, this tells it that it has been replaced.
    if (silent && this.keeper === this.me) await tauri.event.emit(LEFT, { root: this.root, from: silent });
    return this.keeper;
  }
  // Runs one of the actions below in the keeper, wherever that is, and returns its answer.
  async ask(action, ...args) {
    let silent = null;
    for (;;) {
      const keeper = (!silent && this.keeper) || (await this.findKeeper(silent));
      silent = null;
      if (keeper === this.me) return this[action](this.me, ...args);
      const answer = await this.send(keeper, action, args);
      if (answer === 'silent') silent = keeper;
      else if (!answer) this.keeper = null;
      else if (answer.left) {
        // It is closing, and says so a moment before the app knows.
        this.keeper = null;
        await new Promise(done => setTimeout(done, 40));
      } else if (answer.error) throw new Error(answer.error);
      else return answer.value;
    }
  }
  // Resolves with the keeper's answer, null if there is another keeper now, or 'silent'.
  send(keeper, action, args) {
    const n = ++this.lastAsk;
    return new Promise(done => {
      let looks = 0;
      const look = setInterval(async () => {
          const now = await this.findKeeper().catch(() => keeper);
          if (now !== keeper) answer(null);
          else if (++looks >= LOOKS) answer('silent');
        }, LOOK_EVERY),
        answer = m => {
          clearInterval(look);
          delete this.asked[n];
          done(m);
        };
      this.asked[n] = answer;
      tauri.event.emitTo(keeper, ASKED, { root: this.root, from: this.me, n, action, args }).catch(() => {});
    });
  }
  // The keeper's side of ask().
  async serve({ from, n, action, args }) {
    const m = { root: this.root, n };
    if (this.leaving || this.keeper !== this.me) m.left = true;
    else
      try {
        m.value = await this[action](from, ...args);
      } catch (e) {
        m.error = String((e && e.message) || e);
      }
    this.post(() => tauri.event.emitTo(from, ANSWERED, m));
  }
  // Messages go out one at a time, so they arrive in the order things happened.
  post(send) {
    this.outbox = this.outbox.then(send).catch(() => {});
    return this.outbox;
  }

  // --- what the keeper does, for itself and for other windows ---
  // Reads the project when this window has only just become its keeper.
  ready() {
    if (!this.reading) {
      this.reading = super.load();
      this.reading.catch(() => (this.reading = null));
    }
    return this.reading;
  }
  async keepLoad() {
    const first = !this.reading;
    const items = await (first ? this.ready() : super.load());
    const { project, assets, saves } = this;
    return { items, project, assets, saves };
  }
  // Changes are made one at a time, so each is compared with what the one before it saved.
  inTurn(fn) {
    const done = this.turns.then(fn);
    this.turns = done.catch(() => {});
    return done;
  }
  keepPut(from, item, heard) {
    return this.inTurn(async () => {
      await this.ready();
      const id = item.id,
        was = this.items[id];
      if (was && heard < (this.saves[id] || 0)) await this.onOverwrite(was, item);
      await super.put(item);
      return this.saved(from, id, item);
    });
  }
  keepDel(from, id) {
    return this.inTurn(async () => {
      await this.ready();
      await super.del(id);
      return this.saved(from, id, null);
    });
  }
  async keepVersion(from, id, v) {
    await super.addVersion(id, v);
  }
  saved(from, id, item) {
    const n = (this.saves[id] = (this.saves[id] || 0) + 1);
    this.post(() => tauri.event.emit(CHANGED, { root: this.root, from, id, item, n }));
    return n;
  }

  // --- the store as the rest of the app sees it ---
  async load() {
    const { items, project, assets, saves } = await this.ask('keepLoad');
    if (this.keeper !== this.me) Object.assign(this, { project, assets, loaded: true });
    if (!this.joined) {
      this.joined = true;
      this.heard = { ...saves };
      this.saves = { ...saves };
    }
    return items;
  }
  async put(item) {
    const it = JSON.parse(JSON.stringify(item));
    this.heard[it.id] = await this.ask('keepPut', it, this.heard[it.id] || 0);
  }
  async del(id) {
    this.heard[id] = await this.ask('keepDel', id);
  }
  addVersion(id, v) {
    return this.ask('keepVersion', id, v);
  }
  // Pictures and research files get a name nothing else has, so any window can write one.
  async putAsset(file, keep) {
    const made = await super.putAsset(file, keep);
    this.post(() =>
      tauri.event.emit(CHANGED, { root: this.root, from: this.me, asset: [made.id, this.assets[made.id]] })
    );
    return made;
  }
  changed({ from, id, item, n, asset }) {
    if (asset) return (this.assets[asset[0]] = asset[1]);
    this.saves[id] = Math.max(this.saves[id] || 0, n);
    if (from === this.me || !this.joined || n <= (this.heard[id] || 0)) return;
    if (this.onChange(id, item)) this.heard[id] = n;
  }
  // Lets another window become the keeper, once everything here is on disk.
  async leave() {
    this.leaving = true;
    try {
      await this.turns;
      await this.finish();
      await this.outbox;
      if (this.root) await tauri.core.invoke('step_down');
      if (this.keeper === this.me) await tauri.event.emit(LEFT, { root: this.root, from: this.me });
    } finally {
      this.leaving = false;
      this.keeper = this.reading = null;
    }
  }
}
