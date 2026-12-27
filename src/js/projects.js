// Opening, creating and switching projects.
'use strict';

// Shows the project just chosen, in this window. The address may still name the one before.
async function showProject() {
  if (ready && (await finishSaving().catch(() => false))) await leaveProject();
  history.replaceState(null, '', location.pathname);
  location.reload();
}
async function openProject() {
  closeDialog();
  try {
    if (await store.pickProject(newProjectItems())) await showProject();
  } catch (e) {
    toast('Could not open that folder: ' + (e.message || e));
  }
}
function newProject() {
  const inp = h('input', {
    placeholder: 'My novel',
    ariaLabel: 'Project name'
  });
  openDialog('New project', [
    h('label', {}, 'Project name', inp),
    h(
      'small',
      {},
      'Skaldry makes a folder with this name. Next you choose where it goes.' +
        (Object.keys(savedTemplates()).length ? ' It starts with the templates you chose for new projects.' : '')
    ),
    h(
      'div',
      {
        className: 'dact'
      },
      makeButton('Cancel', () => {
        closeDialog();
        render();
      }),
      ' ',
      makeButton(
        'Choose location\u2026',
        async () => {
          const n = inp.value.trim();
          if (!n) return inp.focus();
          closeDialog();
          try {
            if (await store.createProject(n, newProjectItems())) await showProject();
          } catch (e) {
            toast('Could not create the project: ' + (e.message || e));
          }
        },
        'on'
      )
    )
  ]);
  inp.focus();
}
function switchProject() {
  if (store.projects === false) return;
  const rec = store.recent ? store.recent() : [],
    curP = store.where && store.where();
  openDialog('Switch project', [
    rec.length
      ? h(
          'div',
          {
            className: 'plist'
          },
          rec.map(r =>
            h(
              'button',
              {
                className: r.path === curP ? 'on2' : '',
                onclick: async () => {
                  if (r.path === curP) {
                    closeDialog();
                    return;
                  }
                  closeDialog();
                  if (await store.openPath(r.path)) await showProject();
                  else toast('That folder is no longer a Skaldry project');
                }
              },
              h('span', {}, r.name),
              h('small', {}, r.path === curP ? 'Open now' : r.path)
            )
          )
        )
      : h(
          'p',
          {
            className: 'muted'
          },
          'No recent projects yet.'
        ),
    h(
      'div',
      {
        className: 'dact'
      },
      makeButton('Cancel', closeDialog),
      ' ',
      makeButton('Open another folder\u2026', openProject),
      ' ',
      makeButton('New project\u2026', newProject, 'on')
    )
  ]);
}
// When a recent book was last opened, in words: Today, Yesterday, 3 December, or March 2025.
function openedLabel(t) {
  if (!t) return '';
  const d = new Date(t),
    now = new Date(),
    day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(),
    ago = Math.round((day(now) - day(d)) / 864e5);
  if (ago <= 0) return 'Today';
  if (ago === 1) return 'Yesterday';
  return d.toLocaleDateString(
    undefined,
    d.getFullYear() === now.getFullYear() ? { day: 'numeric', month: 'long' } : { month: 'long', year: 'numeric' }
  );
}
// The start screen: the mark, New project and Open a folder on the left, recent books on the right.
function showStart(msg) {
  const rec = store.recent ? store.recent() : [],
    open = async r => {
      if (await store.openPath(r.path)) await showProject();
      else toast('That folder is no longer a Skaldry project');
    },
    version = h('p', { className: 'start-version num' });
  $('main').replaceChildren(
    h(
      'section',
      { className: 'start-screen' },
      h(
        'div',
        { className: 'start-grid' },
        h(
          'div',
          { className: 'start-side' },
          h('img', { className: 'startlogo', src: 'img/logo.png', alt: '' }),
          h('h1', { className: 'start-title' }, 'Skaldry'),
          version,
          h(
            'div',
            { className: 'start-actions' },
            makeButton('New project\u2026', newProject, 'on'),
            makeButton('Open a folder\u2026', openProject)
          )
        ),
        h(
          'div',
          { className: 'start-main' },
          h('h3', { className: 'sec' }, rec.length ? 'Recent books' : 'Welcome to Skaldry'),
          h(
            'p',
            { className: 'muted start-note' },
            msg ||
              'Your book lives in a project folder on this computer: one Markdown file per scene, character and note.'
          ),
          rec.length
            ? h(
                'table',
                { className: 'start-recent' },
                h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Book'), h('th', { scope: 'col' }, 'Opened'))),
                h(
                  'tbody',
                  {},
                  rec.map(r =>
                    h(
                      'tr',
                      {
                        tabIndex: 0,
                        onclick: () => open(r),
                        onkeydown: e => {
                          if (e.key === 'Enter') open(r);
                        }
                      },
                      h('th', { scope: 'row' }, h('span', { className: 'start-book' }, r.name), h('small', {}, r.path)),
                      h('td', { className: 'num' }, openedLabel(r.t))
                    )
                  )
                )
              )
            : null
        )
      )
    )
  );
  const app = window.__TAURI__ && window.__TAURI__.app;
  if (app && app.getVersion)
    app
      .getVersion()
      .then(v => v && (version.textContent = 'Version ' + v))
      .catch(() => {});
  setStatus('No project open');
}
