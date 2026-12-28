// The window that edits one of the project's own lists, such as scene statuses or the Accomplishments
// checklist: add, rename, reorder and remove. Each list says what it holds and what removing an item means.
//
//   title, intro   the window's heading and its first line
//   label          what one item is called
//   items()        the list, as {id, name}
//   save(items)    keeps a changed list
//   scenes(id)     how many scenes use an item
//   addLabel       the button that adds one
//   add()          adds one and returns its id
//   remove(id)     takes one off, or asks first
//   mark(item)     a sign shown in front of the name (optional)
'use strict';

const nameTaken = (list, name, id) =>
  list.items().some(x => x.id !== id && x.name.toLowerCase() === name.toLowerCase());
// "New item", or "New item 2" when that is on the list already.
function freeName(list, name) {
  let free = name;
  for (let n = 2; nameTaken(list, free); n++) free = name + ' ' + n;
  return free;
}
const renameInList = (list, id, name) => list.save(list.items().map(x => (x.id === id ? { ...x, name } : x)));
function moveItem(list, id, by) {
  const items = [...list.items()],
    from = items.findIndex(x => x.id === id);
  items.splice(from + by, 0, ...items.splice(from, 1));
  list.save(items);
}
// Undo puts the item back in its place. `undo` puts back anything else that went with it.
function takeOffList(list, id, undo) {
  const before = list.items(),
    at = before.findIndex(x => x.id === id),
    item = before[at];
  list.save(before.filter(x => x.id !== id));
  toast('Removed \u201c' + item.name + '\u201d', 'Undo', () => {
    const items = [...list.items()];
    items.splice(at, 0, item);
    list.save(items);
    if (undo) undo();
    if (document.querySelector('.list-editor')) openListEditor(list);
    render();
  });
}

function openListEditor(list, focusId) {
  const again = id => {
      openListEditor(list, id);
      render();
    },
    items = list.items();
  openDialog(list.title, [
    h('p', { className: 'muted' }, list.intro),
    h(
      'ul',
      { className: 'timeline-list list-editor' },
      items.map((item, i) => {
        const count = list.scenes(item.id),
          nameNow = () => list.items().find(x => x.id === item.id).name,
          action = (title, sign, fn, disabled = false) =>
            h('button', { className: 'icon-btn', title, disabled, onclick: fn }, sign),
          actions = [
            action('Move up', '\u2191', () => (moveItem(list, item.id, -1), again(item.id)), i === 0),
            action('Move down', '\u2193', () => (moveItem(list, item.id, 1), again(item.id)), i === items.length - 1),
            action('Remove', '\u00d7', () => list.remove(item.id))
          ],
          // Read aloud, each button says which item it acts on.
          labelActions = () => actions.forEach(b => b.setAttribute('aria-label', b.title + ': ' + nameNow()));
        labelActions();
        return h(
          'li',
          { 'data-item': item.id },
          list.mark ? list.mark(item) : null,
          h('input', {
            value: item.name,
            'aria-label': list.label,
            oninput: e => {
              const name = e.target.value.trim();
              if (name && !nameTaken(list, name, item.id)) renameInList(list, item.id, name);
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
    h('div', { className: 'dact' }, makeButton(list.addLabel, () => again(list.add())), ' ', doneBtn().firstChild)
  ]);
  const name = focusId && document.querySelector('.list-editor li[data-item="' + focusId + '"] input');
  if (name) {
    name.focus();
    name.select();
  }
}

// Asks before an item that scenes use comes off its list. `extra` goes between the question and the buttons.
function confirmRemoval(list, id, message, remove, extra) {
  const { name } = list.items().find(x => x.id === id);
  openDialog('Remove \u201c' + name + '\u201d?', [
    h('p', {}, message),
    extra,
    h(
      'div',
      { className: 'dact' },
      makeButton('Cancel', () => openListEditor(list)),
      ' ',
      h(
        'button',
        {
          className: 'danger-btn',
          onclick: () => {
            remove();
            openListEditor(list);
            render();
          }
        },
        'Remove'
      )
    )
  ]);
}
