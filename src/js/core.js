// Shared state and small helpers used everywhere.
'use strict';

// Shorthand for document.querySelector.
const $ = selector => document.querySelector(selector);

// Every record in the open project, by id: chapters, scenes, characters, plots, locations,
// world notes, facts, timeline events, and a few single settings records such as templates.
const records = {};
// Saving, all by record id: which records have unsaved changes, which are being written now, their
// pending save timers, the timers that notice a pause in typing, the changes version history has not
// looked at yet, how many times each was changed, and the chain of writes that keeps them in order.
const dirty = {},
  writing = {},
  timers = {},
  pauses = {},
  unversioned = {},
  edits = {},
  chains = {};
// What the interface is showing: the open record per view, collapsed groups, the current
// search, and so on. Kept for this session only.
const uiState = {};
let view = 'Write',
  // the view on screen, named as in the rail
  group = 'Chapters',
  // how the Board groups its columns
  canDownload = null,
  // whether this build can save files for export
  ready = false,
  // true once the project has loaded
  status = 'Loading'; // the save status shown in the footer

// Appending null, undefined or false to an element adds nothing, as with h() below.
// Without this, the browser would insert the text "null".
for (const method of ['append', 'prepend', 'replaceChildren', 'after', 'before']) {
  const native = Element.prototype[method];
  Element.prototype[method] = function (...items) {
    return native.apply(
      this,
      items.filter(x => x != null && x !== false)
    );
  };
}

// Changes the words of an element in place. Taking the old text off the page, as textContent does, ends the
// browser's undo step, so Ctrl+Z in a title would go back one letter at a time (#85).
function setWords(el, words) {
  const n = el.firstChild;
  if (n && n.nodeType === 3 && !n.nextSibling) {
    if (n.data !== words) n.data = words;
  } else el.textContent = words;
}

// Creates an element: h('button', { className: 'on', onclick: fn }, 'Save').
// Properties starting with "on" become event handlers, known properties are set directly,
// and anything else becomes an attribute. Children can be nested arrays; empty ones are skipped.
// The name follows the common "hyperscript" convention used by Preact, Vue and others.
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props || {})) {
    if (name.startsWith('on')) el[name] = value;
    else if (KEY_PROPS.includes(name)) el.setAttribute(name, keyText(value));
    else if (name in el) el[name] = value;
    else el.setAttribute(name, value);
  }
  el.append(...children.flat(Infinity).filter(x => x != null && x !== false).map(keyText));
  return el;
}

// Shortcut names follow the system: "Ctrl+Shift+N" on Windows and Linux, the Shift and Command symbols on
// a Mac, where Command does what Ctrl does (modKey).
const KEY_PROPS = ['title', 'placeholder', 'aria-label'];
const isMac = () => /Mac/i.test(navigator.platform || '');
// The key for commands: Command on a Mac, Ctrl elsewhere. A Mac keeps Ctrl for moving and deleting in text
// (Ctrl+E goes to the end of the line), and Ctrl+Command for the system.
const modKey = e => (isMac() ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey);
const MAC_MODS = { Alt: '\u2325', Shift: '\u21e7', Ctrl: '\u2318' };
// Skaldry's own writing commands (comment, revisit, footnote and Free write's scene keys) use Ctrl+Shift
// and a letter. They used Ctrl+Alt, which many keyboards treat as AltGr to type a character
// (Ctrl+Alt+E is the euro sign on a German keyboard).
const appKey = (e, k) => modKey(e) && e.shiftKey && !e.altKey && e.key.toLowerCase() === k;
function keyText(s) {
  if (typeof s !== 'string' || !isMac() || !/(Ctrl|Alt|Shift)\+|\bF11\b/.test(s)) return s;
  // Redo is Shift+Command+Z on a Mac. Command+Y works too. Command+H hides the app there, so find and
  // replace is Option+Command+F. Option+Left moves by a word, so Back is Control+Command+Left.
  // Option with a number types a character, so those screens take Command as well. F11 belongs to the desktop.
  return s.replace(/\bAlt\+\u2190/g, '\u2303\u2318\u2190').replace(/\bAlt\+(\d)/g, 'Ctrl+Alt+$1').replace(/\bF11\b/g, 'Ctrl+Shift+Enter').replace(/\bCtrl\+Y\b/g, 'Ctrl+Shift+Z').replace(/\bCtrl\+H\b/g, 'Ctrl+Alt+F').replace(/\b((?:(?:Ctrl|Alt|Shift)\+)+)([A-Za-z0-9]+|[^\sA-Za-z0-9])/g, (m, mods, key) => {
    const has = mods.split('+');
    return ['Alt', 'Shift', 'Ctrl'].filter(k => has.includes(k)).map(k => MAC_MODS[k]).join('') + key;
  });
}

// All live (not trashed) records of one type, in their saved order.
const recordsOf = t =>
  Object.values(records)
    .filter(x => x.type === t && !x.trashed)
    .sort((a, b) => a.order - b.order);
// Every scene in reading order, across all books of a series.
const scenes = () => allChapters().flatMap(c => recordsOf('scene').filter(s => s.parent === c.id));
// Scenes of the book on screen (the whole project when it is not a series).
const bookScenes = () => bookChapters().flatMap(c => recordsOf('scene').filter(s => s.parent === c.id));
const words = t => (t || '').trim().split(/\s+/).filter(Boolean).length;
const childLocations = id =>
  recordsOf('place')
    .filter(p => p.parent === id)
    .flatMap(p => [p.id, ...childLocations(p.id)]);
function locationTree(parent = '', depth = 0) {
  return recordsOf('place')
    .filter(p => (records[p.parent] ? p.parent : '') === parent)
    .flatMap(p => [[p, depth], ...locationTree(p.id, depth + 1)]);
}
const placeOpts = () => [
  ['', 'None'],
  ...locationTree().map(([p, d]) => [p.id, '\u00a0\u00a0'.repeat(d) + p.name])
];
const linkField = t => (t === 'char' ? 'cast' : 'plots');
const sceneHas = (s, t, id) => (s[linkField(t)] || []).includes(id);
const VIEWS = {
  char: 'Characters',
  plot: 'Plots',
  place: 'Locations',
  note: 'World Notes',
  fact: 'Knowledge',
  research: 'Research'
};
const LABEL = {
  char: 'Character',
  plot: 'Plot',
  place: 'Location',
  note: 'World Note',
  fact: 'Fact',
  event: 'Event',
  scene: 'Scene',
  chapter: 'Chapter',
  book: 'Book',
  act: 'Act',
  research: 'Research item',
  task: 'Task',
  concept: 'Concept',
  bookpage: 'Book page',
  idea: 'Idea note',
  ideaboard: 'Idea board'
};
// What a New button for a type makes, in words. Research starts from a blank document; its files and links
// have buttons of their own.
const newLabel = type => (type === 'research' ? 'document' : LABEL[type].toLowerCase());
const entries = () => Object.keys(VIEWS).flatMap(t => recordsOf(t));
const total = () => scenes().reduce((n, s) => n + words(s.text), 0),
  today = () => new Date().toLocaleDateString('en-CA');
const formatNumber = n => Number(n).toLocaleString(),
  chapterWords = id =>
    recordsOf('scene')
      .filter(s => s.parent === id)
      .reduce((n, s) => n + words(s.text), 0);
const escapeHtml = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const typing = () => {
  const a = document.activeElement;
  return !!a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable);
};
const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const names = ids =>
  (ids || [])
    .map(i => records[i] && records[i].name)
    .filter(Boolean)
    .join(', ');
const lines = t =>
  String(t || '')
    .split('\n')
    .map(x => x.trim())
    .filter(Boolean);
const wordsOf = x => (x.type === 'chapter' ? chapterWords(x.id) : words(x.text));

// Records that can sit inside another record of the same type.
const NESTED = {
  place: 1,
  plot: 1,
  note: 1
};
// Record types filed into categories in their sidebar. Locations and plots organize by nesting instead.
// Record types that can be filed into categories (folders) in their sidebar.
const SECTION_TYPES = new Set(['char', 'plot', 'place', 'note', 'fact', 'research']);
// Record types that can be dragged in their sidebar: to a category, or into another record.
const DRAG_TYPES = new Set(['char', 'plot', 'place', 'note', 'fact', 'research', 'ideaboard']);
function parentOf(x) {
  const p = records[x.parent];
  return p && !p.trashed && p.type === x.type ? p : null;
}

// [record, depth] pairs for one type, children directly under their parent.
function treeOf(type, parent = '', depth = 0) {
  return recordsOf(type)
    .filter(x => (parentOf(x) ? x.parent : '') === parent)
    .flatMap(x => [[x, depth], ...treeOf(type, x.id, depth + 1)]);
}
const descOf = id =>
  recordsOf(records[id] ? records[id].type : '')
    .filter(x => x.parent === id)
    .flatMap(x => [x.id, ...descOf(x.id)]);
