// Tasks: a to-do list for the work around the writing, on a board or in a table. Each task is a record
// of type "task", saved as tasks/<title>.md, with its notes as the text (so @ links work, and follow a
// rename like any other mention). The columns live in the project settings (taskCols); a task's "col"
// names its column, and a task whose column is gone shows in the first one. Deleting a column never
// deletes tasks: they move to a column you choose first.
'use strict';

const TASK_COLS_DEFAULT = [
  { id: 'todo', name: 'To do' },
  { id: 'doing', name: 'In progress' },
  { id: 'done', name: 'Done' }
];
const TASK_PRIORITIES = [
  ['high', 'High'],
  ['', 'Normal'],
  ['low', 'Low']
];
const taskCols = () => {
  const c = projectSettings().taskCols;
  return Array.isArray(c) && c.length ? c : TASK_COLS_DEFAULT;
};
const setTaskCols = list => setProjectSetting('taskCols', list.map(c => ({ id: c.id, name: c.name })));
const taskColOf = t => (taskCols().some(c => c.id === t.col) ? t.col : taskCols()[0].id);
const tasksIn = colId => recordsOf('task').filter(t => taskColOf(t) === colId);
const taskColName = t => (taskCols().find(c => c.id === taskColOf(t)) || {}).name || '';

function newTask(colId, extra = {}) {
  const col = colId || taskCols()[0].id,
    list = tasksIn(col),
    id = createRecord('task', {
      name: 'New task',
      col,
      text: '',
      order: list.length ? Math.max(...list.map(t => +t.order || 0)) + 1 : 1,
      ...extra
    });
  uiState.taskNew = id;
  openTask(id);
  return id;
}
function openTask(id) {
  view = 'Tasks';
  uiState.task = id;
  render();
}
function closeTask() {
  uiState.task = null;
  uiState.taskNew = null;
  render();
}
// Puts a task in a column, before another task or at the end, and numbers that column 1, 2, 3.
function moveTask(id, colId, beforeId) {
  const t = records[id];
  if (!t) return;
  if (t.col !== colId) setField(id, 'col', colId);
  const list = tasksIn(colId).filter(x => x.id !== id),
    at = beforeId ? list.findIndex(x => x.id === beforeId) : -1;
  list.splice(at < 0 ? list.length : at, 0, t);
  list.forEach((x, i) => {
    if (x.order !== i + 1) setField(x.id, 'order', i + 1);
  });
}
const dueLabel = d => {
  if (!d) return '';
  const date = new Date(d + 'T12:00:00');
  return isNaN(date) ? d : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
};
const taskOverdue = t => t.due && t.due < today() && taskColOf(t) !== taskCols()[taskCols().length - 1].id;

// --- columns ---
function nameDialog(title, value, label, done) {
  const input = h('input', { value, ariaLabel: label });
  const ok = () => {
    const v = input.value.trim();
    if (!v) return;
    closeDialog();
    done(v);
    render();
  };
  input.onkeydown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      ok();
    }
  };
  openDialog(title, [
    h('label', {}, label, input),
    h('div', { className: 'dact' }, makeButton('Cancel', closeDialog), makeButton('Save', ok, 'on'))
  ]);
  requestAnimationFrame(() => {
    input.focus();
    input.select();
  });
}
function addTaskColumn() {
  nameDialog('Add a column', 'New column', 'Column name', name =>
    setTaskCols([...taskCols(), { id: 'c' + Date.now().toString(36), name }])
  );
}
function renameTaskColumn(id) {
  const c = taskCols().find(x => x.id === id);
  nameDialog('Rename column', c.name, 'Column name', name =>
    setTaskCols(taskCols().map(x => (x.id === id ? { ...x, name } : x)))
  );
}
function moveTaskColumn(id, step) {
  const list = taskCols().slice(),
    i = list.findIndex(x => x.id === id),
    j = i + step;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  setTaskCols(list);
  render();
}
// A column with tasks in it asks where they go first. Tasks are only ever moved, never deleted.
function deleteTaskColumn(id) {
  const cols = taskCols(),
    c = cols.find(x => x.id === id),
    inside = tasksIn(id),
    others = cols.filter(x => x.id !== id);
  if (!others.length) return toast('A board needs at least one column.');
  const pick = inside.length ? h('select', { ariaLabel: 'Move the tasks to' }, others.map(o => h('option', { value: o.id }, o.name))) : null;
  const go = () => {
    // Move the tasks out before the column goes, so none is ever left without one.
    if (pick) inside.forEach(t => moveTask(t.id, pick.value, null));
    setTaskCols(others);
    closeDialog();
    render();
    toast('Column \u201c' + c.name + '\u201d deleted' + (inside.length ? '. Its tasks moved to \u201c' + others.find(o => o.id === pick.value).name + '\u201d.' : '.'));
  };
  openDialog('Delete column \u201c' + c.name + '\u201d?', [
    inside.length
      ? [
          h('p', {}, (inside.length === 1 ? '1 task is' : inside.length + ' tasks are') + ' in this column. No task is deleted; choose where they go.'),
          h('label', {}, 'Move the tasks to', pick)
        ]
      : h('p', {}, 'The column is empty.'),
    h('div', { className: 'dact' }, makeButton('Cancel', closeDialog), makeButton(inside.length ? 'Move tasks and delete column' : 'Delete column', go, 'on'))
  ]);
}

// --- the board ---
// A card can be dragged anywhere in a column, the empty space below the cards too. While it moves, the
// column is shaded and a line shows where it will land: before the first card whose middle is below the
// pointer, or at the end. The same moves work without the mouse: right-click a card, or Ctrl+arrow keys.
let taskDrag = null;
const taskDropLine = h('div', { className: 'task-drop-line', 'aria-hidden': 'true' });
function clearTaskDrop() {
  taskDropLine.remove();
  document.querySelectorAll('.task-board .drop-target').forEach(el => el.classList.remove('drop-target'));
}
function taskDropBefore(col, e) {
  return (
    [...col.querySelectorAll('.task-card')]
      .filter(c => c.dataset.task !== taskDrag)
      .find(c => {
        const r = c.getBoundingClientRect();
        return e.clientY < r.top + r.height / 2;
      }) || null
  );
}
// The scene a task is about: the first scene its notes link to. Tasks with none are for the whole book.
function taskScene(t) {
  const names = linksIn(t).map(n => n.toLowerCase());
  return recordsOf('scene').find(s => names.includes((s.name || '').toLowerCase())) || null;
}
function taskMeta(t) {
  const bits = [],
    scene = taskScene(t);
  bits.push(
    scene
      ? h('button', { className: 'linkish task-scene', onclick: () => openRecord(scene.id) }, scene.name)
      : h('span', { className: 'task-scene' }, 'Whole book')
  );
  if (t.pri === 'high') bits.push(h('span', { className: 'task-pri high' }, 'High'));
  if (t.pri === 'low') bits.push(h('span', { className: 'task-pri low' }, 'Low'));
  if (t.due) bits.push(h('span', { className: 'task-due' + (taskOverdue(t) ? ' late' : ''), title: taskOverdue(t) ? 'Past due' : 'Due' }, 'Due ' + dueLabel(t.due)));
  const n = new Set(linksIn(t)).size;
  if (n) bits.push(h('span', { className: 'task-links', title: [...new Set(linksIn(t))].join(', ') }, n === 1 ? '1 link' : n + ' links'));
  return h('div', { className: 'task-meta' }, bits);
}
// A box to tick a task done: it moves the task to the last column, and unticking moves it back to the first.
function taskDoneBox(t) {
  const cols = taskCols(),
    last = cols[cols.length - 1].id,
    done = taskColOf(t) === last;
  return h('input', {
    type: 'checkbox',
    className: 'task-done',
    checked: done,
    title: done ? 'Mark not done' : 'Mark done',
    'aria-label': (done ? 'Mark not done: ' : 'Mark done: ') + (t.name || 'Untitled task'),
    onchange: e => {
      moveTask(t.id, e.target.checked ? last : cols[0].id, null);
      render();
    }
  });
}
// Moves a task one place up or down in its column. Returns false at the top or bottom.
function nudgeTask(id, step) {
  const t = records[id],
    list = tasksIn(taskColOf(t)),
    i = list.findIndex(x => x.id === id),
    j = i + step;
  if (i < 0 || j < 0 || j >= list.length) return false;
  moveTask(id, taskColOf(t), step < 0 ? list[j].id : (list[j + 1] || {}).id || null);
  return true;
}
// Moves a task to the end of the column beside it. Returns false at the first or last column.
function shiftTask(id, step) {
  const cols = taskCols(),
    i = cols.findIndex(c => c.id === taskColOf(records[id])),
    c = cols[i + step];
  if (!c) return false;
  moveTask(id, c.id, null);
  return true;
}
// After a move from the keyboard or the menu, keep focus on the card that moved.
function focusTaskCard(id) {
  const b = document.querySelector('.task-card[data-task="' + id + '"] .task-title');
  if (b) {
    b.focus();
    if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
function moveTaskBy(id, how, step) {
  if (how(id, step)) {
    render();
    focusTaskCard(id);
  }
}
function taskCardMenu(t, e) {
  const cols = taskCols(),
    ci = cols.findIndex(c => c.id === taskColOf(t)),
    list = tasksIn(taskColOf(t)),
    i = list.findIndex(x => x.id === t.id),
    to = colId => () => {
      moveTask(t.id, colId, null);
      render();
      focusTaskCard(t.id);
    };
  textMenu(e, [
    ['Open', () => openTask(t.id)],
    '-',
    ['Move up', () => moveTaskBy(t.id, nudgeTask, -1), 'Ctrl+\u2191', i <= 0],
    ['Move down', () => moveTaskBy(t.id, nudgeTask, 1), 'Ctrl+\u2193', i >= list.length - 1],
    '-',
    ...cols.map((c, j) => [
      'Move to ' + c.name,
      to(c.id),
      j === ci - 1 ? 'Ctrl+\u2190' : j === ci + 1 ? 'Ctrl+\u2192' : '',
      j === ci
    ])
  ]);
  const first = contextMenu && contextMenu.querySelector('button:not(:disabled)');
  if (first) first.focus();
}
const TASK_KEYS = {
  ArrowUp: [nudgeTask, -1],
  ArrowDown: [nudgeTask, 1],
  ArrowLeft: [shiftTask, -1],
  ArrowRight: [shiftTask, 1]
};
function taskCard(t) {
  const card = h(
    'div',
    { className: 'card task-card', draggable: 'true', 'data-task': t.id },
    taskDoneBox(t),
    h(
      'div',
      { className: 'task-card-body' },
      h('button', { className: 'task-title', title: 'Open, or drag to move', onclick: () => openTask(t.id) }, t.name || 'Untitled task'),
      taskMeta(t)
    )
  );
  card.ondragstart = e => {
    taskDrag = t.id;
    // Hidden a moment later, as on the Board: hiding it during dragstart would cancel the drag.
    setTimeout(() => taskDrag === t.id && card.classList.add('dragging'));
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', t.name || '');
    }
  };
  card.ondragend = () => {
    taskDrag = null;
    card.classList.remove('dragging');
    clearTaskDrop();
  };
  card.oncontextmenu = e => {
    e.preventDefault();
    let at = e;
    // The menu key (or Shift+F10) gives no pointer position; open the menu at the card instead.
    if (!e.clientX && !e.clientY) {
      const r = card.getBoundingClientRect();
      at = { clientX: r.left + 24, clientY: r.top + r.height / 2 };
    }
    taskCardMenu(t, at);
  };
  card.onkeydown = e => {
    const move = TASK_KEYS[e.key];
    if (!move || !modKey(e) || e.altKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    moveTaskBy(t.id, move[0], move[1]);
  };
  return card;
}
function taskBoard() {
  const cols = taskCols();
  return h(
    'div',
    { className: 'board task-board' },
    cols.map((c, i) => {
      const list = tasksIn(c.id),
        newBtn = makeButton('New task', () => newTask(c.id), 'task-new'),
        col = h(
          'div',
          { className: 'col task-col', 'data-col': c.id },
          h(
            'div',
            { className: 'task-col-head' },
            h('h3', {}, c.name, h('small', { className: 'cnt num' }, ' ' + list.length)),
            moreMenu(
              [
                ['Rename\u2026', () => renameTaskColumn(c.id)],
                i > 0 ? ['Move left', () => moveTaskColumn(c.id, -1)] : null,
                i < cols.length - 1 ? ['Move right', () => moveTaskColumn(c.id, 1)] : null,
                cols.length > 1 ? ['Delete column\u2026', () => deleteTaskColumn(c.id)] : null
              ].filter(Boolean)
            )
          ),
          list.map(taskCard),
          newBtn
        );
      col.ondragover = e => {
        if (!taskDrag) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        if (!col.classList.contains('drop-target')) {
          clearTaskDrop();
          col.classList.add('drop-target');
        }
        const before = taskDropBefore(col, e) || newBtn;
        if (taskDropLine.nextSibling !== before || taskDropLine.parentNode !== col) col.insertBefore(taskDropLine, before);
      };
      col.ondragleave = e => {
        if (col.contains(e.relatedTarget)) return;
        col.classList.remove('drop-target');
        if (taskDropLine.parentNode === col) taskDropLine.remove();
      };
      col.ondrop = e => {
        if (!taskDrag) return;
        e.preventDefault();
        const before = taskDropBefore(col, e),
          id = taskDrag;
        taskDrag = null;
        clearTaskDrop();
        moveTask(id, c.id, before ? before.dataset.task : null);
        render();
      };
      return col;
    }),
    h('button', { className: 'task-add-col', onclick: addTaskColumn }, 'Add column')
  );
}

// --- the table ---
function taskTable() {
  const cols = taskCols(),
    sort = uiState.taskSort || 'status',
    rank = t => cols.findIndex(c => c.id === taskColOf(t)),
    pr = t => (t.pri === 'high' ? 0 : t.pri === 'low' ? 2 : 1),
    by = {
      title: (a, b) => (a.name || '').localeCompare(b.name || ''),
      status: (a, b) => rank(a) - rank(b) || (+a.order || 0) - (+b.order || 0),
      priority: (a, b) => pr(a) - pr(b) || rank(a) - rank(b),
      due: (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || rank(a) - rank(b)
    },
    list = recordsOf('task').slice().sort(by[sort]);
  const head = (key, label) =>
    h(
      'th',
      { 'aria-sort': sort === key ? 'ascending' : null },
      h('button', { className: 'linkish', onclick: () => ((uiState.taskSort = key), render()) }, label + (sort === key ? ' \u25be' : ''))
    );
  return h(
    'table',
    { className: 'task-table' },
    h('thead', {}, h('tr', {}, head('title', 'Task'), head('status', 'Status'), head('priority', 'Priority'), head('due', 'Due'), h('th', {}, 'Links'))),
    h(
      'tbody',
      {},
      list.map(t =>
        h(
          'tr',
          { 'data-task': t.id },
          h('td', {}, h('button', { className: 'task-title', onclick: () => openTask(t.id) }, t.name || 'Untitled task')),
          h('td', {}, selectField('', taskColOf(t), cols.map(c => [c.id, c.name]), v => (moveTask(t.id, v, null), render()))),
          h('td', {}, selectField('', t.pri || '', TASK_PRIORITIES, v => (setField(t.id, 'pri', v), render()))),
          h('td', { className: 'task-due' + (taskOverdue(t) ? ' late' : '') }, dueLabel(t.due)),
          h('td', { className: 'muted' }, [...new Set(linksIn(t))].join(', '))
        )
      )
    )
  );
}

// --- the task window ---
function taskSheet(t) {
  const name = titleField({
      className: 'title task-name',
      value: t.name,
      ariaLabel: 'Task title',
      oninput: e => rename(t.id, e.target.value)
    }),
    status = selectField('Status', taskColOf(t), taskCols().map(c => [c.id, c.name]), v => moveTask(t.id, v, null)),
    pri = selectField('Priority', t.pri || '', TASK_PRIORITIES, v => setField(t.id, 'pri', v)),
    due = h('input', { type: 'date', value: t.due || '', ariaLabel: 'Due date' }),
    notes = editor(t.id, t.text, 'Notes, steps and links. Type @ to link an entry.', () => drawLinks()),
    links = h('div', { className: 'task-linked' }),
    src = records[t.src];
  due.onchange = () => setField(t.id, 'due', due.value);
  notes.classList.add('doc', 'task-notes');
  notes.onkeydown = formatShortcuts;
  const drawLinks = () => {
    const names = [...new Set(linksIn(records[t.id]))];
    links.replaceChildren(
      ...(names.length
        ? [
            h('small', { className: 'muted' }, 'Links to '),
            ...names.map(n => {
              const x = entries().find(e => e.name.toLowerCase() === n.toLowerCase());
              return x ? makeButton(x.name, () => ((uiState.task = null), goToRecord(x))) : h('span', { className: 'muted' }, n);
            })
          ]
        : [])
    );
  };
  drawLinks();
  const sheet = h(
    'div',
    { className: 'sheet task-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Task' },
    h(
      'div',
      { className: 'sheet-head' },
      h('span'),
      h('h2', { className: 'sheet-title' }, 'Task'),
      h('button', { className: 'sheet-close', title: 'Close (Esc)', 'aria-label': 'Close', onclick: closeTask }, '\u00d7')
    ),
    h(
      'div',
      { className: 'sheet-body' },
      h(
        'section',
        {},
        h(
          'div',
          { className: 'task-page' },
          name,
          h('div', { className: 'task-fields' }, status, pri, h('label', {}, 'Due', due)),
          src && !src.trashed
            ? h(
                'div',
                { className: 'task-src' },
                makeButton('Go to \u201c' + src.name + '\u201d', () => {
                  uiState.task = null;
                  if (t.flag) uiState.jumpFlag = t.flag;
                  openRecord(src.id);
                }, 'linkish')
              )
            : null,
          writingSheet(formatToolbar(), notes),
          links,
          h(
            'div',
            { className: 'task-foot' },
            makeButton('Version history', () => openRecordHistory(t.id)),
            makeButton('Move to Trash', () => {
              uiState.task = null;
              trashRecord(t.id);
              render();
            })
          )
        )
      )
    )
  );
  const scrim = h('div', { className: 'sheet-scrim task-scrim', onclick: e => e.target === scrim && closeTask() }, sheet);
  document.body.append(scrim);
  requestAnimationFrame(() => {
    autoGrow(name);
    if (uiState.taskNew === t.id) {
      uiState.taskNew = null;
      name.focus();
      name.select();
    }
  });
}
document.addEventListener(
  'keydown',
  e => {
    if (e.key !== 'Escape' || !uiState.task || !document.querySelector('.task-scrim')) return;
    if (document.querySelector('.scrim') || (typeof mentionPicker !== 'undefined' && mentionPicker) || openMenu) return;
    e.preventDefault();
    e.stopPropagation();
    closeTask();
  },
  true
);

// --- the view ---
function tasksView(main) {
  const mode = prefs.taskView === 'table' ? 'table' : 'board',
    all = recordsOf('task'),
    last = taskCols()[taskCols().length - 1].id,
    open = all.filter(t => taskColOf(t) !== last).length;
  main.append(
    h(
      'section',
      {},
      h(
        'div',
        { className: 'page tasks-page' },
        h(
          'div',
          { className: 'record-header compact page-strip' },
          h('h1', { className: 'title view-title' }, 'Tasks'),
          h(
            'div',
            { className: 'stats' },
            h('span', {}, h('strong', {}, String(all.length)), all.length === 1 ? ' task' : ' tasks', all.length ? ', ' + open + ' not in ' + taskCols()[taskCols().length - 1].name : ''),
            h(
              'div',
              { className: 'seg compact' },
              [
                ['board', 'Board'],
                ['table', 'Table']
              ].map(([k, n]) => makeButton(n, () => (setPref('taskView', k), render()), mode === k ? 'on' : ''))
            ),
            // On the board each column has its own.
            mode === 'table' ? makeButton('New task', () => newTask(), 'on') : null
          )
        ),
        mode === 'table'
          ? all.length
            ? taskTable()
            : h('p', { className: 'muted task-empty' }, 'No tasks yet. Click New task to add one.')
          : taskBoard()
      )
    )
  );
  const t = records[uiState.task];
  if (t && !t.trashed && t.type === 'task') taskSheet(t);
  else uiState.task = null;
}

// --- tasks that mention a record, on its page ---
function taskMentions(record) {
  const n = (record.name || '').toLowerCase(),
    list = n ? recordsOf('task').filter(t => linksIn(t).some(x => x.toLowerCase() === n)) : [];
  if (!list.length) return null;
  return h(
    'div',
    { className: 'task-mentions' },
    h('small', {}, 'Tasks '),
    list.map(t => makeButton(t.name + ' \u00b7 ' + taskColName(t), () => openTask(t.id)))
  );
}

// --- a task from a revisit flag ---
function taskFromFlag(x, f) {
  const what = f.a ? '\u201c' + f.q + '\u201d' : x.type === 'chapter' ? 'the whole chapter' : 'the whole scene';
  const lines = [(x.type === 'chapter' ? 'Chapter' : 'Scene') + ' \u201c' + x.name + '\u201d: ' + what];
  if (f.note) lines.unshift(f.note, '');
  newTask(null, {
    name: 'Revisit ' + (x.name || (x.type === 'chapter' ? 'chapter' : 'scene')),
    text: lines.join('\n'),
    src: x.id,
    ...(f.a ? { flag: f.id } : {})
  });
}
