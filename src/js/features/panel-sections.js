// Collapsible sections for side panels. Each remembers whether it was left open.
'use strict';

function panelSection(key, title, content, openByDefault = true) {
  const items = [content].flat(Infinity).filter(Boolean);
  if (!items.length) return null;
  const saved = (prefs.panelOpen || {})[key],
    open = saved === undefined ? openByDefault : saved,
    section = h(
      'details',
      {
        className: 'panel-section',
        open
      },
      h('summary', {}, title),
      h(
        'div',
        {
          className: 'panel-body'
        },
        items
      )
    );
  section.addEventListener('toggle', () =>
    setPref('panelOpen', {
      ...(prefs.panelOpen || {}),
      [key]: section.open
    })
  );
  return section;
}

// Word targets live in the ⋯ menu; the panel shows progress only once one is set.
function wordTargetDialog(record) {
  const input = h('input', {
    type: 'number',
    min: '0',
    step: '100',
    value: record.target || '',
    placeholder: 'None',
    ariaLabel: 'Word target'
  });
  const apply = value => {
    setField(record.id, 'target', Math.max(0, Math.round(+value || 0)));
    closeDialog();
    render();
  };
  input.onkeydown = e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      apply(input.value);
    }
  };
  openDialog('Word target for \u201c' + record.name + '\u201d', [
    h('label', {}, 'Words', input),
    h(
      'div',
      {
        className: 'dact'
      },
      record.target ? makeButton('Remove target', () => apply(0)) : null,
      makeButton('Cancel', () => {
        closeDialog();
        render();
      }),
      makeButton('Set target', () => apply(input.value), 'on')
    )
  ]);
  requestAnimationFrame(() => input.focus());
}
