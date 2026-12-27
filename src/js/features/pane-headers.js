// Keeps toolbars out of the way of the text. The page tools (formatting toolbar and panel buttons)
// and the Find, Polish and Read aloud bars are moved out of the scrolling area into a row above it, so
// text scrolls beneath them without ever passing under a bar. Runs after every redraw, and again when
// one of those bars opens.
'use strict';

const PANE_BARS =
  ':scope > .page > .page-tools, :scope > .page > .findbar, :scope > .findbar, :scope > .write-bar';

function liftPaneHeaders(main) {
  main.querySelectorAll('section').forEach(section => {
    const bars = [...section.querySelectorAll(PANE_BARS)];
    if (!bars.length) return;
    let pane = section.parentElement.classList.contains('text-pane') ? section.parentElement : null;
    if (!pane) {
      pane = h('div', {
        className: 'text-pane' + (section.classList.contains('split') ? ' split-pane' : '')
      });
      section.before(pane);
      pane.append(section);
    }
    // The Find bar goes below the page tools, as it did inside the page.
    for (const bar of bars)
      section.before(
        h(
          'div',
          { className: 'pane-header' + (bar.classList.contains('findbar') ? ' find-header' : '') },
          bar
        )
      );
  });
}

// Removes a bar together with the header row it was moved into.
function removePaneBar(bar) {
  const header = bar.parentElement;
  bar.remove();
  if (header && header.classList.contains('pane-header') && !header.children.length) header.remove();
}
