// Menu screens (Templates, Export, Trash, Search, Page view, Help) open in a large modal over the
// work you were doing. Back returns to the previous screen, or to Settings if you came from there;
// Close (or Esc) returns to your work.
'use strict';

const SHEET_TITLES = {
  Templates: 'Templates',
  Build: 'Export',
  Trash: 'Trash',
  Search: 'Search',
  Pages: 'Page view',
  Help: 'Help',
  Themes: 'Themes',
  Stats: 'Writing statistics'
};

// Remembers how you got to the current menu screen.
function noteSheetHistory(from, to) {
  if (!MENU_SCREENS.has(to)) {
    uiState.sheetStack = [];
    uiState.sheetFromSettings = null;
    return;
  }
  if (uiState.sheetGoingBack) {
    uiState.sheetGoingBack = false;
    return;
  }
  if (MENU_SCREENS.has(from) && from !== to) (uiState.sheetStack = uiState.sheetStack || []).push(from);
  else if (!MENU_SCREENS.has(from)) uiState.sheetStack = [];
}
function closeSheet() {
  uiState.sheetStack = [];
  uiState.sheetFromSettings = null;
  view = backTo && !MENU_SCREENS.has(backTo) ? backTo : 'Write';
  render();
}
function sheetBack() {
  const stack = uiState.sheetStack || [];
  if (stack.length) {
    uiState.sheetGoingBack = true;
    view = stack.pop();
    render();
  } else if (uiState.sheetFromSettings) {
    const tab = uiState.sheetFromSettings;
    closeSheet();
    openSettings(tab);
  } else closeSheet();
}

// Draws the menu screen into a modal. The work view underneath is drawn first by render().
function drawSheet(drawScreen) {
  const body = h('div', {
      className: 'sheet-body'
    }),
    hasBack = (uiState.sheetStack || []).length || uiState.sheetFromSettings,
    sheet = h(
      'div',
      {
        className: 'sheet',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': SHEET_TITLES[view] || view
      },
      h(
        'div',
        {
          className: 'sheet-head'
        },
        hasBack ? makeButton('\u2039 Back', sheetBack, 'linkish sheet-back') : h('span'),
        h(
          'h2',
          {
            className: 'sheet-title'
          },
          SHEET_TITLES[view] || view
        ),
        h(
          'button',
          {
            className: 'sheet-close',
            title: 'Close (Esc)',
            'aria-label': 'Close',
            onclick: closeSheet
          },
          '\u00d7'
        )
      ),
      body
    ),
    scrim = h(
      'div',
      {
        className: 'sheet-scrim',
        // A handler that returns false cancels the click, which broke every menu, checkbox and link
        // inside the sheet. Only close on a click on the scrim itself.
        onclick: e => {
          if (e.target === scrim) closeSheet();
        }
      },
      sheet
    );
  document.querySelectorAll('.sheet-scrim').forEach(s => s.remove());
  document.body.append(scrim);
  drawScreen(body);
  // The modal's header already names the screen; drop the screen's own copy of that name.
  const title = SHEET_TITLES[view] || view;
  body.querySelectorAll('.record-header h3, .record-header .kind').forEach(el => {
    if (el.textContent.trim() === title) el.remove();
  });
}
const sheetOpen = () => !!document.querySelector('.sheet-scrim');
