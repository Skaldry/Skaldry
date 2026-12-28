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
    makeButton('Edit list\u2026', () => openListEditor(ACCOMPLISHMENT_LIST), 'small-button')
  );
}

const ACCOMPLISHMENT_LIST = {
  title: 'Accomplishments',
  intro: 'What a scene can do for your book. Every scene in the project has this checklist.',
  label: 'Accomplishment',
  items: accomplishments,
  save: setAccomplishments,
  scenes: id => recordsOf('scene').filter(s => ticked(s).includes(id)).length,
  addLabel: 'Add item',
  add: addAccomplishment,
  remove: removeAccomplishment
};
function addAccomplishment() {
  const id = 'a' + Date.now().toString(36);
  setAccomplishments([...accomplishments(), { id, name: freeName(ACCOMPLISHMENT_LIST, 'New accomplishment') }]);
  return id;
}
// Scenes keep the id of an item that leaves the list, so Undo brings every tick back with it.
function removeAccomplishment(id) {
  const count = ACCOMPLISHMENT_LIST.scenes(id),
    remove = () => takeOffList(ACCOMPLISHMENT_LIST, id);
  if (count)
    return confirmRemoval(
      ACCOMPLISHMENT_LIST,
      id,
      count + (count === 1 ? ' scene has' : ' scenes have') + ' this ticked. It comes off the checklist in every scene.',
      remove
    );
  remove();
  openListEditor(ACCOMPLISHMENT_LIST);
  render();
}
