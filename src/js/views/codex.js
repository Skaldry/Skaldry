// Pages for characters, plots, locations, facts and the Trash.
'use strict';

function mentionsByScene(c) {
  const rx = mentionPattern(c);
  return scenes().map(s => {
    const main = rx ? ((s.text || '').match(rx) || []).length : 0,
      pov = s.pov === c.id;
    return {
      s,
      m: main,
      pov,
      on: main > 0 || pov || sceneHas(s, 'char', c.id)
    };
  });
}
function characterHeader(record, name) {
  const ap = mentionsByScene(record),
    on = ap.filter(a => a.on),
    tot = ap.reduce((n, a) => n + a.m, 0),
    mx = Math.max(1, ...ap.map(a => a.m)),
    scene = scenes();
  const chips = h(
    'div',
    {
      className: 'chips'
    },
    (record.aliases || []).map((a, k) =>
      h(
        'span',
        {
          className: 'chip'
        },
        a,
        h(
          'button',
          {
            ariaLabel: 'Remove ' + a,
            onclick: () => {
              setField(
                record.id,
                'aliases',
                (records[record.id].aliases || []).filter((_, j) => j !== k)
              );
              render();
            }
          },
          '\u00d7'
        )
      )
    ),
    h('input', {
      className: 'chip add',
      placeholder: '+ Alias',
      ariaLabel: 'Add an alias',
      onkeydown: e => {
        const v = e.target.value.trim();
        if (e.key === 'Enter' && v) {
          setField(record.id, 'aliases', [...(records[record.id].aliases || []), v]);
          uiState.aliasFocus = 1;
          render();
        }
      }
    })
  );
  const bars = h(
    'div',
    {
      className: 'bars'
    },
    ap.map(a => {
      const b = h('button', {
        className: 'bar2' + (a.on ? ' on' : ''),
        title:
          records[a.s.parent].name +
          ': ' +
          a.s.name +
          (a.on
            ? ', ' + a.m + ' mention' + (a.m === 1 ? '' : 's') + (a.pov ? ', point of view' : '')
            : ', not present'),
        ariaLabel: 'Open ' + a.s.name,
        onclick: () => openRecord(a.s.id)
      });
      b.style.height = a.on ? Math.max(6, Math.round((a.m / mx) * 64)) + 'px' : '3px';
      return b;
    })
  );
  requestAnimationFrame(() => {
    if (uiState.aliasFocus) {
      uiState.aliasFocus = 0;
      const i = document.querySelector('input.chip.add');
      if (i) i.focus();
    }
  });
  return h(
    'div',
    {
      className: 'record-header'
    },
    h(
      'div',
      {
        className: 'avatar'
      },
      (record.name || '?').trim().charAt(0).toUpperCase()
    ),
    h('p', { className: 'entry-kind' }, 'Character'),
    name,
    h(
      'small',
      {
        className: 'kind'
      },
      'Aliases'
    ),
    chips,
    h(
      'div',
      {
        className: 'stats'
      },
      h('span', {}, h('strong', {}, formatNumber(on.length)), on.length === 1 ? ' scene' : ' scenes'),
      h('span', {}, 'First seen ', h('strong', {}, on[0] ? records[on[0].s.parent].name : 'not yet')),
      h('span', {}, h('strong', {}, formatNumber(tot)), tot === 1 ? ' mention' : ' mentions')
    ),
    scene.length
      ? [
          bars,
          h(
            'div',
            {
              className: 'axis'
            },
            h('small', {}, records[scene[0].parent].name),
            h('small', {}, records[scene[scene.length - 1].parent].name)
          )
        ]
      : null
  );
}
function sceneBars(on, val) {
  const scene = scenes();
  if (!scene.length) return null;
  const mx = Math.max(1, ...scene.map(s => (on(s) ? val(s) : 0)));
  return [
    h(
      'div',
      {
        className: 'bars'
      },
      scene.map(s => {
        const o = on(s),
          b = h('button', {
            className: 'bar2' + (o ? ' on' : ''),
            title:
              records[s.parent].name +
              ': ' +
              s.name +
              (o ? ', ' + formatNumber(val(s)) + ' words' : ', not included'),
            ariaLabel: 'Open ' + s.name,
            onclick: () => openRecord(s.id)
          });
        b.style.height = o ? Math.max(6, Math.round((val(s) / mx) * 64)) + 'px' : '3px';
        return b;
      })
    ),
    h(
      'div',
      {
        className: 'axis'
      },
      h('small', {}, records[scene[0].parent].name),
      h('small', {}, records[scene[scene.length - 1].parent].name)
    )
  ];
}
function recordHeader(record, name, o) {
  name.className = 'title';
  return h(
    'div',
    {
      className: 'record-header'
    },
    o.more,
    o.label ? h('p', { className: 'entry-kind' }, o.label) : null,
    name,
    o.sub || null,
    o.chips || null,
    o.stats
      ? h(
          'div',
          {
            className: 'stats'
          },
          o.stats
        )
      : null,
    o.bars || null
  );
}
function recordView(main) {
  // The record type this view shows, from the one list of Codex views in core.js.
  const type = Object.keys(VIEWS).find(t => VIEWS[t] === view),
    it0 = records[uiState[view]],
    record = it0 && !it0.trashed ? it0 : null,
    lab = LABEL[type];
  const list = type === 'place' ? locationTree() : recordsOf(type).map(x => [x, 0]),
    choose = id => {
      uiState[view] = id;
      render();
    };
  const nav = h('nav', {}, sidebarHeader(type, choose), sectionNav(type, record, choose));
  gatherHeaderButtons(nav);
  const page = h('div', {
    className: 'page'
  });
  main.append(nav, h('section', {}, page));
  if (!record) {
    page.append(
      list.length
        ? emptyState(
            'Pick a ' + lab.toLowerCase(),
            'New ' + lab.toLowerCase(),
            null,
            'Choose one from the list, or click + to create one.',
            () => choose(createRecord(type))
          )
        : type === 'research'
          ? emptyState(
              'No research yet',
              'Add files\u2026',
              () => addResearchFiles(choose),
              'Keep PDFs, images, audio, video and web links with your book, each with its own notes.'
            )
          : emptyState('No ' + VIEWS[type].toLowerCase() + ' yet', 'New ' + lab.toLowerCase(), () =>
              choose(createRecord(type))
            )
    );
    return;
  }
  const name = titleField({
    className: 'title',
    value: record.name,
    rid: record.id,
    ariaLabel: 'Name',
    onfocus: () => (uiState.old = record.name),
    oninput: e => rename(record.id, e.target.value),
    onchange: e => {
      relink(uiState.old, e.target.value);
      uiState.old = e.target.value;
    }
  });
  const del = () => {
    if (type === 'place') {
      recordsOf('place')
        .filter(p => p.parent === record.id)
        .forEach(p => setField(p.id, 'parent', record.parent || ''));
      scenes()
        .filter(s => s.loc === record.id)
        .forEach(s => setField(s.id, 'loc', record.parent || ''));
    }
    uiState[view] = null;
    trashRecord(record.id);
    render();
  };
  const more = moreMenu([
      ...(type === 'char'
        ? [
            [
              record.photo ? 'Change photo\u2026' : 'Add photo\u2026',
              () => pickFile(f => setPhoto(record, f))
            ],
            ...(record.photo
              ? [
                  [
                    'Remove photo',
                    () => {
                      setField(record.id, 'photo', '');
                      render();
                    }
                  ]
                ]
              : [])
          ]
        : []),
      ['Delete ' + lab.toLowerCase() + '\u2026', () => confirmDelete(record)]
    ]),
    scene = scenes();
  let head;
  if (type === 'char') {
    head = characterHeader(record, name);
    head.prepend(more);
    wirePhoto(head, record);
  } else {
    const o = {
      label: lab,
      more
    };
    if (type === 'plot') {
      // A plot's graph and counts include its sub-plots' scenes.
      const ids = [record.id, ...descOf(record.id)],
        on = s => ids.some(id => sceneHas(s, 'plot', id)),
        inn = scene.filter(on),
        par = parentOf(record);
      o.sub = subtitleSummary(record);
      o.chips = h(
        'div',
        {
          className: 'chips'
        },
        par
          ? h(
              'button',
              {
                className: 'chip link',
                onclick: () => choose(par.id)
              },
              'Part of ' + par.name
            )
          : null,
        recordsOf('plot')
          .filter(p => p.parent === record.id)
          .map(p =>
            h(
              'button',
              {
                className: 'chip link',
                onclick: () => choose(p.id)
              },
              p.name
            )
          ),
        h(
          'button',
          {
            className: 'chip add',
            onclick: () =>
              choose(
                createRecord('plot', {
                  parent: record.id
                })
              )
          },
          '+ Sub-plot'
        )
      );
      o.stats = [
        statItem(formatNumber(inn.length), inn.length === 1 ? 'scene' : 'scenes'),
        h('span', {}, 'First seen ', h('strong', {}, inn[0] ? records[inn[0].parent].name : 'not yet')),
        countsOn() ? statItem(formatNumber(inn.reduce((n, s) => n + words(s.text), 0)), 'words') : null
      ].filter(Boolean);
      o.bars = sceneBars(on, s => words(s.text));
    }
    if (type === 'place') {
      const ids = [record.id, ...childLocations(record.id)],
        on = s => ids.includes(s.loc),
        inn = scene.filter(on),
        par = records[record.parent];
      o.chips = h(
        'div',
        {
          className: 'chips'
        },
        par && !par.trashed
          ? h(
              'button',
              {
                className: 'chip link',
                onclick: () => choose(par.id)
              },
              'In ' + par.name
            )
          : null,
        recordsOf('place')
          .filter(p => p.parent === record.id)
          .map(p =>
            h(
              'button',
              {
                className: 'chip link',
                onclick: () => choose(p.id)
              },
              p.name
            )
          ),
        h(
          'button',
          {
            className: 'chip add',
            onclick: () =>
              choose(
                createRecord('place', {
                  parent: record.id
                })
              )
          },
          '+ Child location'
        )
      );
      o.stats = [
        statItem(formatNumber(inn.length), inn.length === 1 ? 'scene set here' : 'scenes set here'),
        h('span', {}, 'First seen ', h('strong', {}, inn[0] ? records[inn[0].parent].name : 'not yet'))
      ];
      o.bars = sceneBars(on, s => words(s.text));
    }
    if (type === 'note') {
      const out = new Set(linksIn(record)).size,
        back = entries().filter(
          x => x.id !== record.id && linksIn(x).some(n => n.toLowerCase() === record.name.toLowerCase())
        ).length;
      Object.assign(
        o,
        noteHeader(record, choose, [
          statItem(out, out === 1 ? 'link out' : 'links out'),
          statItem(back, back === 1 ? 'link in' : 'links in')
        ])
      );
    }
    if (type === 'fact') {
      const kn = recordsOf('char').filter(c => (record.known || {})[c.id]);
      o.chips = kn.length
        ? h(
            'div',
            {
              className: 'chips'
            },
            kn.map(c =>
              h(
                'button',
                {
                  className: 'chip link',
                  onclick: () => goToRecord(c)
                },
                c.name
              )
            )
          )
        : null;
      o.stats = [statItem(kn.length + ' of ' + recordsOf('char').length, 'characters know this')];
    }
    head = recordHeader(record, name, o);
  }
  // Every entry shares the character page's layout: kind and name at the top, a Details column at the
  // right with its fields, color, keywords and custom fields, and the writing sheet below the name.
  page.classList.add('codex-page', 'entry-' + type);
  page.append(head);
  if (type === 'research') page.append(researchPreview(record));
  page.append(
    h(
      'div',
      { className: 'entry-details' },
      h('h3', { className: 'sec' }, 'Details'),
      recordFields(record, choose),
      type === 'plot' ? plotColorPicker(record) : null,
      h('div', { className: 'record-keywords' }, h('h3', { className: 'sec' }, 'Keywords'), keywordField(record)),
      customFieldsSection(record)
    )
  );
  {
    const fb = formatToolbar(),
      d = editor(record.id, record.text, 'Start writing', null);
    d.classList.add('doc');
    d.dataset.images = '1';
    fb.append(
      h(
        'button',
        {
          className: 'format-button',
          title: 'Insert an image',
          onmousedown: e => e.preventDefault(),
          onclick: () => pickFile(f => placeImage(f, d))
        },
        'Image'
      )
    );
    page.append(writingSheet(fb, d));
  }
  const box = h('div');
  page.append(box);
  linksBox(record, box);
  page.oninput = () => linksBox(records[record.id], box);
  const taskBox = taskMentions(record);
  if (taskBox) page.append(taskBox);
  if (type === 'fact')
    page.append(
      h(
        'h3',
        {
          className: 'sec'
        },
        'Who knows this, and since when'
      ),
      ...recordsOf('char').map(c =>
        selectField(
          c.name,
          (record.known || {})[c.id],
          [
            ['', 'Does not know'],
            ['start', 'Before the story'],
            ...scene.map(s => [s.id, 'Learns in ' + records[s.parent].name + ': ' + s.name])
          ],
          v => {
            setField(record.id, 'known', {
              ...records[record.id].known,
              [c.id]: v
            });
            render();
          }
        )
      )
    );
  if (type === 'char' && scene.length) {
    const sid = records[uiState.asOf] ? uiState.asOf : scene[scene.length - 1].id;
    page.append(
      h(
        'h3',
        {
          className: 'sec'
        },
        'Knowledge'
      ),
      (() => {
        const i0 = Math.max(
            0,
            scene.findIndex(s => s.id === sid)
          ),
          cap = s => 'As of ' + records[s.parent].name + ': ' + s.name,
          lbl = h('small', {}, cap(scene[i0])),
          box = h('div', {}, knowledge(record.id, sid));
        return h(
          'div',
          {
            className: 'slider'
          },
          h('input', {
            type: 'range',
            min: 0,
            max: scene.length - 1,
            value: i0,
            ariaLabel: 'Show knowledge as of a scene',
            oninput: e => {
              const x = scene[+e.target.value];
              uiState.asOf = x.id;
              lbl.textContent = cap(x);
              box.replaceChildren(knowledge(record.id, x.id));
            }
          }),
          lbl,
          box
        );
      })(),
      h(
        'div',
        {},
        makeButton('New fact they know', () =>
          goToRecord(
            records[
              createRecord('fact', {
                known: {
                  [record.id]: 'start'
                }
              })
            ]
          )
        )
      )
    );
  }
  if (type === 'char' || type === 'plot')
    page.append(
      h(
        'details',
        {
          className: 'tagged'
        },
        h('summary', {}, 'Tagged scenes'),
        h(
          'h3',
          {},
          'In ' + scene.filter(s => sceneHas(s, type, record.id)).length + ' of ' + scene.length + ' scenes'
        ),
        ...scene.map(s =>
          h(
            'div',
            {
              className: 'row'
            },
            h('input', {
              type: 'checkbox',
              ariaLabel: 'Include ' + s.name,
              checked: sceneHas(s, type, record.id),
              onchange: e => {
                linkRecords(s.id, type, record.id, e.target.checked);
                render();
              }
            }),
            makeButton(s.name, () => openRecord(s.id)),
            h('small', {}, records[s.parent].name)
          )
        )
      )
    );
  if (type === 'place') {
    const ids = [record.id, ...childLocations(record.id)],
      used = scene.filter(s => ids.includes(s.loc));
    if (used.length)
      page.append(
        h(
          'h3',
          {
            className: 'sec'
          },
          'Scenes set here'
        ),
        ...used.map(s =>
          h(
            'div',
            {},
            makeButton(s.name, () => openRecord(s.id))
          )
        )
      );
  }
  requestAnimationFrame(() => main.querySelectorAll('textarea.sum').forEach(autoGrow));
}
function trashView(main) {
  const list = Object.values(records)
      .filter(x => x.trashed && LABEL[x.type])
      .sort((a, b) => b.trashed - a.trashed),
    page = h('div', {
      className: 'page'
    });
  main.append(h('section', {}, page));
  page.append(
    h(
      'div',
      {
        className: 'record-header compact'
      },
      h(
        'small',
        {
          className: 'kind'
        },
        'Trash'
      ),
      h('h3', {}, list.length ? list.length + (list.length === 1 ? ' item' : ' items') : 'Trash is empty'),
      list.length
        ? danger('Empty trash', () => {
            list.forEach(x => deleteForever(x.id));
            render();
          })
        : null
    )
  );
  if (!list.length) {
    page.append(
      h(
        'p',
        {
          className: 'muted'
        },
        'Deleted items wait here until you remove them for good.'
      )
    );
    return;
  }
  page.append(
    ...list.map(x =>
      h(
        'div',
        {
          className: 'row'
        },
        h(
          'div',
          {},
          h('strong', {}, x.name),
          h('br'),
          h(
            'small',
            {},
            LABEL[x.type] +
              (x.type === 'scene' && records[x.parent] ? ' in ' + records[x.parent].name : '') +
              ', deleted ' +
              new Date(x.trashed).toLocaleDateString()
          )
        ),
        makeButton('Restore', () => restore(x)),
        danger('Delete forever', () => {
          deleteForever(x.id);
          render();
        })
      )
    )
  );
}
function knowledge(c, sid) {
  const list = factsKnownBy(c, sid);
  return h(
    'div',
    {
      className: 'know'
    },
    h('h3', {}, records[c].name + ' knows by the end of this scene'),
    list.length
      ? h(
          'div',
          {
            className: 'chips left'
          },
          list.map(f =>
            h(
              'button',
              {
                className: 'chip link',
                title: 'Open this fact',
                onclick: () => goToRecord(f)
              },
              f.name,
              h(
                'small',
                {
                  className: 'learn'
                },
                f.known[c] === 'start'
                  ? 'before the story'
                  : f.known[c] === sid
                    ? 'learned here'
                    : 'learned in ' + records[f.known[c]].name
              )
            )
          )
        )
      : h('p', {}, h('small', {}, 'Nothing recorded yet.'))
  );
}
async function setPhoto(record, f) {
  const id = await uploadImage(f);
  if (id) {
    setField(record.id, 'photo', id);
    render();
  }
}
function wirePhoto(head, record) {
  const av = head.querySelector('.avatar');
  if (!av) return;
  if (record.photo) {
    av.textContent = '';
    av.append(
      h('img', {
        src: assetUrl(record.photo),
        alt: record.name
      })
    );
    av.classList.add('photo');
  }
  Object.assign(av, {
    title: record.photo ? 'Click to change the photo' : 'Click to add a photo',
    tabIndex: 0,
    onclick: () => pickFile(f => setPhoto(record, f)),
    onkeydown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pickFile(f => setPhoto(record, f));
      }
    },
    ondragover: e => e.preventDefault(),
    ondrop: e => {
      e.preventDefault();
      e.stopPropagation();
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) setPhoto(record, f);
    }
  });
  av.setAttribute('role', 'button');
  av.classList.add('pick');
}
function sceneOrder() {
  const scene = scenes();
  if (!prefs.kStory) return scene;
  let last = -Infinity;
  const ev = recordsOf('event');
  return scene
    .map((s, i) => {
      const e = ev.filter(x => (x.scenes || []).includes(s.id)).sort((a, b) => a.start - b.start)[0];
      if (e) last = e.start;
      return {
        s,
        i,
        t: last
      };
    })
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .map(x => x.s);
}
function factsKnownBy(c, sid) {
  const ids = sceneOrder().map(s => s.id),
    end = ids.indexOf(sid);
  return recordsOf('fact').filter(f => {
    const v = (f.known || {})[c],
      i = ids.indexOf(v);
    return v === 'start' || (i >= 0 && i <= end);
  });
}
function mentionPattern(c) {
  const n = [c.name, ...(c.aliases || [])]
    .map(x => (x || '').trim())
    .filter(x => x.length > 1)
    .sort((a, b) => b.length - a.length);
  return n.length
    ? new RegExp(
        '(?<![\\p{L}\\p{N}_])(?:' + n.map(escapeRegex).join('|') + ')(?![\\p{L}\\p{N}_])',
        'gu' + (prefs.mci ? 'i' : '')
      )
    : null;
}
