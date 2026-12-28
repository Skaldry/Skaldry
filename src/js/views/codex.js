// Pages for characters, plots, locations, facts and the Trash.
'use strict';

// Where an entry appears: a bar for every scene in reading order, tall for a scene with a lot of it and a
// faint dash for one without it. An entry that is in no scene yet has nothing to show.
function appearsIn(bars) {
  if (!bars.some(b => b.on)) return null;
  const most = Math.max(1, ...bars.map(b => (b.on ? b.size : 0)));
  return h(
    'div',
    { className: 'appears-in' },
    h('h3', { className: 'sec' }, 'Appears in'),
    h(
      'div',
      { className: 'bars' },
      bars.map(({ scene, on, size, note }) => {
        const bar = h('button', {
          className: 'bar2' + (on ? ' on' : ''),
          title: chapterNameOf(scene) + ': ' + scene.name + ', ' + note,
          ariaLabel: 'Open ' + scene.name,
          'data-open': scene.id,
          onclick: () => openRecord(scene.id)
        });
        bar.style.height = on ? Math.max(6, Math.round((size / most) * 64)) + 'px' : '3px';
        return bar;
      })
    ),
    h(
      'div',
      { className: 'axis' },
      h('small', {}, chapterNameOf(bars[0].scene)),
      h('small', {}, chapterNameOf(bars[bars.length - 1].scene))
    )
  );
}

// The line under an entry's name. With no scenes there is nothing to count, so it only says that.
function sceneStats(found, one, many, last) {
  if (!found.length) return [h('span', {}, 'Not in any scene yet')];
  return [
    statItem(formatNumber(found.length), found.length === 1 ? one : many),
    h('span', {}, 'First seen ', h('strong', {}, chapterNameOf(found[0]))),
    last
  ].filter(Boolean);
}
function characterHeader(record, name) {
  const ap = mentionsByScene(record),
    on = ap.filter(a => a.on),
    tot = ap.reduce((n, a) => n + a.m, 0);
  const chips = h('div', { className: 'chips' }, aliasChips(record));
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
      sceneStats(
        on.map(a => a.s),
        'scene',
        'scenes',
        statItem(formatNumber(tot), tot === 1 ? 'mention' : 'mentions')
      )
    ),
    appearsIn(
      ap.map(a => ({
        scene: a.s,
        on: a.on,
        size: a.m,
        note: a.on
          ? a.m + ' mention' + (a.m === 1 ? '' : 's') + (a.pov ? ', point of view' : '')
          : 'not present'
      }))
    )
  );
}
// For plots and locations, a bar's height is the length of the scene.
const sceneBars = has =>
  appearsIn(
    scenes().map(scene => {
      const on = has(scene),
        size = words(scene.text);
      return { scene, on, size, note: on ? formatNumber(size) + ' words' : 'not included' };
    })
  );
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
// An entry's name. Leaving it carries the new name into the links to it.
const entryTitle = record =>
  titleField({
    className: 'title',
    value: record.name,
    rid: record.id,
    ariaLabel: 'Name',
    onfocus: () => (uiState.old = record.name),
    oninput: e => rename(record.id, e.target.value),
    onchange: e => {
      relink(uiState.old, e.target.value);
      uiState.old = e.target.value;
      followName(record.id);
    }
  });
// The formatting toolbar of a page that takes pictures.
function documentToolbar(ed) {
  const bar = formatToolbar();
  bar.append(
    h(
      'button',
      {
        className: 'format-button',
        title: 'Insert an image',
        onmousedown: e => e.preventDefault(),
        onclick: () => pickFile(f => placeImage(f, ed))
      },
      'Image'
    )
  );
  return bar;
}
function recordView(main) {
  // The record type this view shows, from the one list of Codex views in core.js.
  const type = Object.keys(VIEWS).find(t => VIEWS[t] === view),
    it0 = records[uiState[view]],
    record = it0 && !it0.trashed ? it0 : null,
    lab = LABEL[type];
  const choose = id => {
    uiState[view] = id;
    render();
  };
  const nav = h('nav', {}, sidebarHeader(type, choose, !recordsOf(type).length), sectionNav(type, record, choose));
  gatherHeaderButtons(nav);
  notePlace(type, nav);
  const page = h('div', {
    className: 'page'
  });
  main.append(nav, h('section', {}, page));
  if (!record) {
    page.append(
      type === 'research'
        ? emptyState(
            'No research yet',
            '',
            null,
            'Use the buttons above the list to start a blank document, add files such as PDFs, images, audio and video, or save a web link.'
          )
        : emptyState('No ' + VIEWS[type].toLowerCase() + ' yet', 'New ' + lab.toLowerCase(), () =>
            choose(createRecord(type))
          )
    );
    return;
  }
  const name = entryTitle(record);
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
        inn = [...scene, ...unassignedScenes()].filter(on),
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
      o.stats = sceneStats(
        inn,
        'scene',
        'scenes',
        countsOn() ? statItem(formatNumber(inn.reduce((n, s) => n + words(s.text), 0)), 'words') : null
      );
      o.bars = sceneBars(on);
    }
    if (type === 'place') {
      const ids = [record.id, ...childLocations(record.id)],
        on = s => ids.includes(s.loc),
        inn = [...scene, ...unassignedScenes()].filter(on),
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
      o.stats = sceneStats(inn, 'scene set here', 'scenes set here');
      o.bars = sceneBars(on);
    }
    if (type === 'note') {
      Object.assign(o, noteHeader(record, choose));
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
                  'data-open': c.id,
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
  // A research document has no file to show beside it, so it is laid out like any other entry.
  const file = type === 'research' && !isDocument(record);
  page.classList.add('codex-page', type === 'research' && !file ? 'entry-document' : 'entry-' + type);
  // Under the counts, above the graph.
  const counts = head.querySelector('.stats');
  if (counts) counts.after(mapButton(record));
  else if (type === 'research' && !file)
    head.append(h('div', { className: 'entry-buttons' }, mapButton(record), besideButton(record)));
  else head.append(mapButton(record));
  page.append(head);
  if (file) page.append(researchPreview(record));
  {
    const d = editor(record.id, record.text, 'Start writing', null);
    d.classList.add('doc');
    d.dataset.images = '1';
    page.append(writingSheet(documentToolbar(d), d));
  }
  // After the writing, which is where the details go when the window has no room for a second column.
  page.append(
    h(
      'div',
      { className: 'entry-details' },
      h('h3', { className: 'sec' }, 'Details'),
      recordFields(record, choose),
      type === 'plot' ? plotColorPicker(record) : null,
      h('div', { className: 'record-keywords' }, h('h3', { className: 'sec' }, 'Keywords'), keywordField(record)),
      customFieldsSection(record),
      type === 'research' && !file ? commentsPanel(record) : null
    )
  );
  page.append(mentionsSection(record, page));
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
            opensRecord(s.id, makeButton(s.name, () => openRecord(s.id))),
            h('small', {}, records[s.parent].name)
          )
        )
      )
    );
  requestAnimationFrame(() => main.querySelectorAll('textarea.sum').forEach(autoGrow));
}
function trashView(main) {
  const list = Object.values(records)
      .filter(x => x.trashed && LABEL[x.type])
      .sort((a, b) => b.trashed - a.trashed),
    page = h('div', {
      className: 'page'
    });
  const bar = screenBar();
  if (list.length) {
    const empty = danger('Empty trash', () => {
      list.forEach(x => deleteForever(x.id));
      render();
    }, 'small-button toolbar-new');
    bar.append(h('small', {}, list.length + (list.length === 1 ? ' item' : ' items')), empty);
  }
  drawScreen(main, bar, page);
  if (!list.length) {
    page.append(
      h(
        'p',
        {
          className: 'muted'
        },
        'The Trash is empty. Deleted items wait here until you remove them for good.'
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
          h('strong', {}, nameOf(x)),
          h('br'),
          h(
            'small',
            {},
            LABEL[x.type] +
              (x.type === 'scene' && records[x.parent] ? ' in ' + records[x.parent].name : '') +
              (x.type === 'idea' && ideaBoards().length > 1 && records[boardOfIdea(x)]
                ? ' on ' + records[boardOfIdea(x)].name
                : '') +
              (x.type === 'ideaboard' && ideasOn(x.id).length ? ' with ' + countOf(ideasOn(x.id).length, 'item') : '') +
              ', deleted ' +
              new Date(x.trashed).toLocaleDateString()
          )
        ),
        makeButton('Restore', () => restore(x), 'small-button'),
        danger('Delete forever', () => {
          deleteForever(x.id);
          render();
        }, 'small-button')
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
                'data-open': f.id,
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
