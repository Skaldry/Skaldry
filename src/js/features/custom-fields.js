// Custom fields: defined per record type in Settings > Organize, stored with the project, and shown
// on each record in a Fields section only once a field exists for that type.
'use strict';

const FIELD_TYPES = [
  ['scene', 'Scenes'],
  ['chapter', 'Chapters'],
  ['char', 'Characters'],
  ['plot', 'Plots'],
  ['place', 'Locations'],
  ['note', 'World Notes'],
  ['fact', 'Knowledge'],
  ['event', 'Timeline events']
];
const FIELD_KINDS = [
  ['text', 'Text'],
  ['number', 'Number'],
  ['check', 'Yes or no'],
  ['choice', 'Choice from a list']
];
const fieldsFor = type => (projectSettings().fields || {})[type] || [];
function saveFieldDefs(type, list) {
  const p = projectSettings();
  p.fields = {
    ...(p.fields || {}),
    [type]: list
  };
  saveRecord('project');
}
function setFieldValue(record, fieldId, value) {
  setField(record.id, 'fields', {
    ...(records[record.id].fields || {}),
    [fieldId]: value
  });
}

// The Fields section on a record's page or panel; nothing when no fields are defined.
function customFieldsSection(record) {
  const defs = fieldsFor(record.type);
  if (!defs.length) return null;
  const values = record.fields || {};
  return h(
    'div',
    {
      className: 'custom-fields'
    },
    h(
      'h3',
      {
        className: 'sec'
      },
      'Fields'
    ),
    defs.map(f => {
      const v = values[f.id];
      if (f.kind === 'check')
        return h(
          'label',
          {
            className: 'ck'
          },
          h('input', {
            type: 'checkbox',
            checked: !!v,
            onchange: e => setFieldValue(record, f.id, e.target.checked)
          }),
          f.name
        );
      if (f.kind === 'choice')
        return selectField(f.name, v || '', [['', 'None'], ...(f.options || []).map(o => [o, o])], val =>
          setFieldValue(record, f.id, val)
        );
      return h(
        'label',
        {},
        f.name,
        h('input', {
          type: f.kind === 'number' ? 'number' : 'text',
          value: v == null ? '' : v,
          oninput: e =>
            setFieldValue(
              record,
              f.id,
              f.kind === 'number' && e.target.value !== '' ? +e.target.value : e.target.value
            )
        })
      );
    })
  );
}

// Shown where a record's fields would go when its type has none yet: a pointer to where to add them.
function noFieldsYet(type) {
  return h(
    'div',
    { className: 'no-fields' },
    h('small', { className: 'muted' }, 'No custom fields for ' + FIELD_TYPES.find(t => t[0] === type)[1].toLowerCase() + ' yet.'),
    makeButton(
      'Add a field\u2026',
      () => {
        uiState.fieldType = type;
        openSettings('Organize');
      },
      'small-button'
    )
  );
}

// Settings > Organize > Custom fields
function fieldsTab(paint) {
  uiState.fieldType = uiState.fieldType || 'scene';
  const type = uiState.fieldType,
    defs = fieldsFor(type);
  const update = (i, patch) => {
    saveFieldDefs(
      type,
      defs.map((f, k) =>
        k === i
          ? {
              ...f,
              ...patch
            }
          : f
      )
    );
    paint();
  };
  return [
    h(
      'p',
      {},
      'Your own fields, such as Goal or Conflict, shown on every record of the chosen kind.'
    ),
    selectField('Fields for', type, FIELD_TYPES, v => {
      uiState.fieldType = v;
      paint();
    }),
    defs.length
      ? h(
          'div',
          {
            className: 'field-defs'
          },
          defs.map((f, i) =>
            h(
              'div',
              {
                className: 'field-def'
              },
              h('input', {
                value: f.name,
                ariaLabel: 'Field name',
                onchange: e =>
                  update(i, {
                    name: e.target.value.trim() || f.name
                  })
              }),
              (() => {
                const kind = h(
                  'select',
                  {
                    ariaLabel: 'Kind of field',
                    onchange: e =>
                      update(i, {
                        kind: e.target.value
                      })
                  },
                  FIELD_KINDS.map(([k, n]) =>
                    h(
                      'option',
                      {
                        value: k
                      },
                      n
                    )
                  )
                );
                kind.value = f.kind;
                return kind;
              })(),
              f.kind === 'choice'
                ? h('input', {
                    className: 'field-options',
                    value: (f.options || []).join(', '),
                    placeholder: 'Choices, separated by commas',
                    ariaLabel: 'Choices',
                    onchange: e =>
                      update(i, {
                        options: e.target.value
                          .split(',')
                          .map(x => x.trim())
                          .filter(Boolean)
                      })
                  })
                : null,
              h(
                'button',
                {
                  className: 'small-button',
                  'aria-label': 'Remove ' + f.name,
                  onclick: () => {
                    saveFieldDefs(
                      type,
                      defs.filter((_, k) => k !== i)
                    );
                    paint();
                  }
                },
                'Remove'
              )
            )
          )
        )
      : h(
          'small',
          {
            className: 'muted'
          },
          'No fields yet.'
        ),
    h(
      'div',
      {},
      makeButton('Add a field', () => {
        saveFieldDefs(type, [
          ...defs,
          {
            id: 'f' + Date.now().toString(36),
            name: 'New field',
            kind: 'text'
          }
        ]);
        paint();
      })
    ),
    h('small', {}, 'Removing a field hides it. Values already entered stay in your files.')
  ];
}
