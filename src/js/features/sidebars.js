// Left and right sidebars on every view: drag the edge to resize, double-click it to reset,
// and collapse either side to a slim strip. Widths and collapsed states are remembered.
'use strict';

const PANE_LIMITS = {
  l: [160, 520],
  r: [240, 640],
  f: [240, 640]
};
function togglePane(side) {
  if (side === 'r') return setSide(!sideOpen());
  setPref(side + 'hide', !prefs[side + 'hide']);
  render();
}
const chevron = left => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 20 20');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = left ? '<path d="M12 5 7 10l5 5"/>' : '<path d="M8 5l5 5-5 5"/>';
  return s;
};

// Write and Free write have a button for the right panel above the page, so its edge has no second one (#80).
const panelButton = () => view === 'Write' || view === 'Free write';

// side: 'l' (left sidebar), 'r' (right panel) or 'f' (reference panel, resizable only).
function setupPane(el, side) {
  const w = prefs[side + 'w'],
    [min, max] = PANE_LIMITS[side],
    left = side === 'l';
  if (w) el.style.width = Math.max(min, Math.min(max, w)) + 'px';
  if (side === 'r' ? !sideOpen() : side === 'l' && prefs.lhide) {
    el.classList.add('hide');
    // Clicking the screen's icon in the rail brings it back. On Write and Free write, the panel button does.
    if (left || panelButton()) return;
    // The reopen control matches the collapse tab: same outlined tab, same place on the edge.
    const strip = h(
      'div',
      { className: 'collapsed-strip ' + (left ? 'on-left' : 'on-right') },
      h(
        'button',
        {
          className: 'collapse-tab',
          title: left ? 'Show sidebar (Ctrl+[)' : 'Show panel (Ctrl+])',
          'aria-label': left ? 'Show sidebar' : 'Show panel',
          onclick: () => togglePane(side)
        },
        chevron(!left)
      )
    );
    left ? el.after(strip) : el.before(strip);
    return;
  }
  const handle = h(
    'div',
    {
      className: 'resize-handle ' + (left ? 'on-left' : 'on-right'),
      role: 'separator',
      'aria-orientation': 'vertical',
      'aria-label': 'Resize',
      title: 'Drag to resize. Double-click to reset.'
    },
    // The left list hides from its icon in the rail (or View > Sidebar list).
    side !== 'r' || panelButton()
      ? null
      : h(
          'button',
          {
            className: 'collapse-tab',
            title: left ? 'Hide sidebar (Ctrl+[)' : 'Hide panel (Ctrl+])',
            'aria-label': left ? 'Hide sidebar' : 'Hide panel',
            onpointerdown: e => e.stopPropagation(),
            onclick: () => togglePane(side)
          },
          chevron(left)
        )
  );
  handle.onpointerdown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    handle.classList.add('drag');
    document.body.classList.add('resizing');
    const box = el.getBoundingClientRect();
    handle.onpointermove = ev => {
      const nw = left ? ev.clientX - box.left : box.right - ev.clientX;
      el.style.width = Math.max(min, Math.min(max, Math.round(nw))) + 'px';
    };
    handle.onpointerup = () => {
      handle.onpointermove = handle.onpointerup = null;
      handle.classList.remove('drag');
      document.body.classList.remove('resizing');
      setPref(side + 'w', parseInt(el.style.width, 10));
    };
  };
  handle.ondblclick = () => {
    setPref(side + 'w', 0);
    el.style.width = '';
  };
  left ? el.after(handle) : el.before(handle);
}
function decoratePanes() {
  const main = $('main');
  if (!main || main.querySelector(':scope > .resize-handle, :scope > .collapsed-strip')) return;
  const nav = main.querySelector(':scope > nav'),
    asides = [...main.querySelectorAll(':scope > aside')],
    ref = asides.find(a => a.classList.contains('ref')),
    side = asides.find(a => !a.classList.contains('ref'));
  if (nav) setupPane(nav, 'l');
  // Write keeps the panel off when no scene is open; only offer it where it has content.
  const hasPanel =
    side &&
    !(
      view === 'Write' &&
      !(records[uiState.Write] && ['scene', 'chapter'].includes(records[uiState.Write].type))
    );
  if (hasPanel) setupPane(side, 'r');
  if (ref) setupPane(ref, 'f');
}
