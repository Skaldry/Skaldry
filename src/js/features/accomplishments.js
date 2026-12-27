// Accomplishments: a checklist on every scene of what the scene does for the book. The project has one list,
// which the author can change; a scene keeps the ids it has ticked.
'use strict';

const STARTING_ACCOMPLISHMENTS = [
  { id: 'plot', name: 'Advances the plot' },
  { id: 'world', name: 'Explores the world' },
  { id: 'relationships', name: 'Develops relationships' },
  { id: 'characters', name: 'Builds the characters' }
];
const ACCOMPLISHMENTS_HINT = 'What does this scene accomplish?';
const accomplishments = () => projectSettings().accomplishments || STARTING_ACCOMPLISHMENTS;
const setAccomplishments = list => setProjectSetting('accomplishments', list);
const ticked = scene => scene.accomplishes || [];
// The names a scene has ticked, in the list's order.
const accomplished = scene =>
  accomplishments()
    .filter(a => ticked(scene).includes(a.id))
    .map(a => a.name);

function tickAccomplishment(sceneId, id, on) {
  const others = ticked(records[sceneId]).filter(x => x !== id);
  setField(sceneId, 'accomplishes', on ? [...others, id] : others);
}

// The checklist in a side panel, with a way to change what is on it.
function accomplishmentsField(scene) {
  return h(
    'div',
    { className: 'accomplishments' },
    h(
      'div',
      { className: 'checklist', role: 'group', 'aria-label': 'Accomplishments of ' + scene.name },
      h('small', { className: 'checklist-hint' }, ACCOMPLISHMENTS_HINT),
      accomplishments().map(a =>
        h(
          'label',
          { className: 'ck' },
          h('input', {
            type: 'checkbox',
            checked: ticked(scene).includes(a.id),
            onchange: e => tickAccomplishment(scene.id, a.id, e.target.checked)
          }),
          a.name
        )
      )
    ),
    makeButton('Edit list\u2026', () => openAccomplishmentsDialog(), 'small-button')
  );
}

const scenesTicking = id => recordsOf('scene').filter(s => ticked(s).includes(id)).length;
const nameTaken = (name, id) =>
  accomplishments().some(a => a.id !== id && a.name.toLowerCase() === name.toLowerCase());
const nameAccomplishment = (id, name) =>
  setAccomplishments(accomplishments().map(a => (a.id === id ? { ...a, name } : a)));
function addAccomplishment() {
  const id = 'a' + Date.now().toString(36);
  let name = 'New accomplishment';
  for (let n = 2; nameTaken(name); n++) name = 'New accomplishment ' + n;
  setAccomplishments([...accomplishments(), { id, name }]);
  return id;
}
function moveAccomplishment(id, by) {
  const list = [...accomplishments()],
    from = list.findIndex(a => a.id === id);
  list.splice(from + by, 0, ...list.splice(from, 1));
  setAccomplishments(list);
}
// Scenes keep the id of an item that leaves the list, so Undo brings every tick back with it.
function removeAccomplishment(id) {
  const before = accomplishments(),
    at = before.findIndex(a => a.id === id),
    item = before[at];
  setAccomplishments(before.filter(a => a.id !== id));
  toast('Removed \u201c' + item.name + '\u201d', 'Undo', () => {
    const list = [...accomplishments()];
    list.splice(at, 0, item);
    setAccomplishments(list);
    if (document.querySelector('.accomplishment-list')) openAccomplishmentsDialog();
    render();
  });
}

// Add, rename, reorder and remove what scenes can tick.
function openAccomplishmentsDialog(focusId) {
  const again = id => {
      openAccomplishmentsDialog(id);
      render();
    },
    list = accomplishments();
  openDialog('Accomplishments', [
    h('p', { className: 'muted' }, 'What a scene can do for your book. Every scene in the project has this checklist.'),
    h(
      'ul',
      { className: 'timeline-list accomplishment-list' },
      list.map((a, i) => {
        const count = scenesTicking(a.id),
          nameNow = () => accomplishments().find(x => x.id === a.id).name,
          action = (title, sign, fn, disabled = false) =>
            h('button', { className: 'icon-btn', title, disabled, onclick: fn }, sign),
          actions = [
            action('Move up', '\u2191', () => (moveAccomplishment(a.id, -1), again(a.id)), i === 0),
            action('Move down', '\u2193', () => (moveAccomplishment(a.id, 1), again(a.id)), i === list.length - 1),
            action('Remove', '\u00d7', () =>
              count ? confirmAccomplishmentRemoval(a.id, count) : (removeAccomplishment(a.id), again())
            )
          ],
          // Read aloud, each button says which item it acts on.
          labelActions = () => actions.forEach(b => b.setAttribute('aria-label', b.title + ': ' + nameNow()));
        labelActions();
        return h(
          'li',
          { 'data-item': a.id },
          h('input', {
            value: a.name,
            'aria-label': 'Accomplishment',
            oninput: e => {
              const name = e.target.value.trim();
              if (name && !nameTaken(name, a.id)) nameAccomplishment(a.id, name);
            },
            // A blank name, or one already on the list, was never saved.
            onchange: e => {
              e.target.value = nameNow();
              labelActions();
            }
          }),
          h('small', { className: 'muted' }, count + (count === 1 ? ' scene' : ' scenes')),
          actions
        );
      })
    ),
    h(
      'div',
      { className: 'dact' },
      makeButton('Add item', () => again(addAccomplishment())),
      ' ',
      makeButton('Done', () => (closeDialog(), render()), 'on')
    )
  ]);
  const name = focusId && document.querySelector('.accomplishment-list li[data-item="' + focusId + '"] input');
  if (name) {
    name.focus();
    name.select();
  }
}
function confirmAccomplishmentRemoval(id, count) {
  const { name } = accomplishments().find(a => a.id === id);
  openDialog('Remove \u201c' + name + '\u201d?', [
    h(
      'p',
      {},
      count + (count === 1 ? ' scene has' : ' scenes have') + ' this ticked. It comes off the checklist in every scene.'
    ),
    h(
      'div',
      { className: 'dact' },
      makeButton('Cancel', () => openAccomplishmentsDialog()),
      ' ',
      h(
        'button',
        {
          className: 'danger-btn',
          onclick: () => {
            removeAccomplishment(id);
            openAccomplishmentsDialog();
            render();
          }
        },
        'Remove'
      )
    )
  ]);
}
