// Opening, creating and switching projects.
'use strict';

async function openProject() {
  closeDialog();
  try {
    if (await store.pickProject()) location.reload();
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
    h('small', {}, 'Skaldry makes a folder with this name. Next you choose where it goes.'),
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
            if (await store.createProject(n)) location.reload();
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
                  if (await store.openPath(r.path)) location.reload();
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
      makeButton('Open another folder\u2026', openProject),
      ' ',
      makeButton('New project\u2026', newProject, 'on')
    )
  ]);
}
function showStart(msg) {
  const rec = store.recent ? store.recent() : [];
  $('main').replaceChildren(
    h(
      'section',
      {},
      h(
        'div',
        {
          className: 'empty'
        },
        h('img', {
          className: 'startlogo',
          src: 'img/logo.png',
          alt: ''
        }),
        h('h3', {}, 'Welcome to Skaldry'),
        h(
          'p',
          {},
          msg ||
            'Your book lives in a project folder on this computer: one Markdown file per scene, character and note.'
        ),
        rec.length
          ? h(
              'div',
              {
                className: 'plist start'
              },
              rec.map(r =>
                h(
                  'button',
                  {
                    onclick: async () => {
                      if (await store.openPath(r.path)) location.reload();
                      else toast('That folder is no longer a Skaldry project');
                    }
                  },
                  h('span', {}, r.name),
                  h('small', {}, r.path)
                )
              )
            )
          : null,
        h(
          'div',
          {
            className: 'dact'
          },
          makeButton('Open a project\u2026', openProject),
          ' ',
          makeButton('New project\u2026', newProject, 'on')
        )
      )
    )
  );
  setStatus('No project open');
}
