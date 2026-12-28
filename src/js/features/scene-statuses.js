// Scene statuses: one list for the project, in the order a scene moves through them. A scene keeps the id of
// its status, so renaming or reordering the list changes no scene file.
'use strict';

const STARTING_STATUSES = [
  { id: 'incomplete', name: 'Not started' },
  { id: 'draft', name: 'In draft' },
  { id: 'drafted', name: 'Draft completed' },
  { id: 'revised', name: 'In revision' },
  { id: 'final', name: 'Final' }
];
const sceneStatuses = () => projectSettings().statuses || STARTING_STATUSES;
const setSceneStatuses = list => setProjectSetting('statuses', list);
// New scenes start with the first status on the list.
const firstStatus = () => (sceneStatuses()[0] || { id: '' }).id;
// The place of a scene's status on the list, or -1 for none. An id that has left the list counts as none.
const statusPlace = scene => sceneStatuses().findIndex(x => x.id === scene.status);
const statusName = scene => (sceneStatuses()[statusPlace(scene)] || { name: '' }).name;

// The mark is a circle that fills as the list goes on: empty for the first status, solid for the last. Read
// by shape, it works in any theme, for color-blind writers and in print.
function statusCircle(place) {
  const NS = 'http://www.w3.org/2000/svg',
    draw = (tag, attributes) => {
      const el = document.createElementNS(NS, tag);
      for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
      return el;
    },
    full = place / Math.max(1, sceneStatuses().length - 1),
    svg = draw('svg', { class: 'status-circle', viewBox: '0 0 12 12', 'aria-hidden': 'true' });
  svg.append(draw('circle', { cx: 6, cy: 6, r: 5, fill: full === 1 ? 'currentColor' : 'none', stroke: 'currentColor' }));
  if (full > 0 && full < 1) {
    const turn = full * 2 * Math.PI,
      x = 6 + 3.5 * Math.sin(turn),
      y = 6 - 3.5 * Math.cos(turn);
    svg.append(
      draw('path', {
        d: `M6 6V2.5A3.5 3.5 0 ${full > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z`,
        fill: 'currentColor'
      })
    );
  }
  return svg;
}
// The mark alone, for lists of scenes. Null for a scene without a status.
function statusDot(scene) {
  const place = scene ? statusPlace(scene) : -1,
    label = place < 0 ? '' : 'Status: ' + statusName(scene);
  return label
    ? h('span', { className: 'status-dot', title: label, role: 'img', 'aria-label': label }, statusCircle(place))
    : null;
}
// The mark followed by its name, for the Outline's Status column and the Board's cards.
function statusMark(scene) {
  const place = scene ? statusPlace(scene) : -1,
    name = scene ? statusName(scene) : '';
  return place < 0
    ? null
    : h(
        'span',
        { className: 'status-mark' + (place === sceneStatuses().length - 1 ? ' last' : ''), title: name },
        statusCircle(place),
        name
      );
}
const statusChoices = () => [['', 'No status'], ...sceneStatuses().map(x => [x.id, x.name])];
const sceneStatusPick = scene => [
  selectField('Status', statusId(scene), statusChoices(), v => {
    setField(scene.id, 'status', v);
    render();
  }),
  makeButton('Edit statuses\u2026', () => openListEditor(STATUS_LIST), 'small-button status-edit')
];

// One status for many scenes. A chapter or a manuscript keeps none of its own: it shows the one its scenes
// share, or Mixed.
const MIXED = '\u0000mixed';
const statusId = scene => (statusPlace(scene) < 0 ? '' : scene.status);
const statusLabel = id => (statusChoices().find(([x]) => x === id) || [])[1];
function sharedStatus(list) {
  const ids = new Set(list.map(statusId));
  return ids.size === 1 ? [...ids][0] : MIXED;
}
// Undo gives each scene back the status it had, unless that has changed again since.
function setStatuses(list, status) {
  const changed = list.filter(s => statusId(s) !== status).map(s => [s.id, s.status]);
  if (!changed.length) return;
  changed.forEach(([id]) => setField(id, 'status', status));
  toast(
    formatNumber(changed.length) + (changed.length === 1 ? ' scene' : ' scenes') + ' set to ' + statusLabel(status),
    'Undo',
    () => {
      changed.forEach(([id, before]) => {
        if (records[id] && records[id].status === status) setField(id, 'status', before || '');
      });
      render();
    }
  );
}
function manyStatusField(list, choose = () => {}) {
  const shared = sharedStatus(list),
    field = selectField(
      'Status',
      list.length ? shared : '',
      list.length ? [...(shared === MIXED ? [[MIXED, 'Mixed']] : []), ...statusChoices()] : [['', 'No scenes yet']],
      choose
    );
  field.querySelector('select').disabled = !list.length;
  return field;
}
// In a chapter's side panel: the status of all its scenes.
function chapterStatusPick(chapter) {
  const list = chapterScenes(chapter.id);
  return manyStatusField(list, v => {
    if (v !== MIXED) setStatuses(list, v);
    render();
  });
}

const STATUS_LIST = {
  title: 'Scene statuses',
  intro: 'The stages a scene goes through, in order. New scenes start with the first one.',
  label: 'Status',
  items: sceneStatuses,
  save: setSceneStatuses,
  scenes: id => recordsOf('scene').filter(s => s.status === id).length,
  mark: item => statusCircle(sceneStatuses().indexOf(item)),
  addLabel: 'Add status',
  add: addStatus,
  remove: removeStatus
};
function addStatus() {
  const id = 's' + Date.now().toString(36);
  setSceneStatuses([...sceneStatuses(), { id, name: freeName(STATUS_LIST, 'New status') }]);
  return id;
}
// Scenes with a status that is removed can take another one. Left without, they keep the old id, which
// counts as no status until Undo brings it back.
function removeStatus(id) {
  const count = STATUS_LIST.scenes(id),
    remove = to => {
      const moved = to ? Object.values(records).filter(x => x.type === 'scene' && x.status === id) : [];
      moved.forEach(s => setField(s.id, 'status', to));
      takeOffList(STATUS_LIST, id, () =>
        moved.forEach(({ id: scene }) => {
          if (records[scene] && records[scene].status === to) setField(scene, 'status', id);
        })
      );
    };
  if (!count) {
    remove('');
    openListEditor(STATUS_LIST);
    render();
    return;
  }
  const pick = selectField(
    count === 1 ? 'Change its status to' : 'Change their status to',
    '',
    statusChoices().filter(([x]) => x !== id),
    () => {}
  );
  confirmRemoval(
    STATUS_LIST,
    id,
    count + (count === 1 ? ' scene has' : ' scenes have') + ' this status.',
    () => remove(pick.querySelector('select').value),
    pick
  );
}
