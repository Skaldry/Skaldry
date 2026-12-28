// Back: one button in the header and one shortcut, on every screen. It returns to the page or screen you were on
// before this one, with its scroll and the cursor as you left them. Each window keeps its own way back, until the
// project closes. Nothing about it is saved.
'use strict';

const PLACES_KEPT = 100;
let placesBefore = [],
  placeNow = null,
  // The place Back is on its way to, while render() draws it.
  returning = null,
  // Where the cursor last was in a page's text, for when a click on a button takes it away before you leave.
  leftCursor = null;

// A place is a screen, with the record it has open if it opens one as its page.
const placeOnScreen = () => ({ view, id: (pageRecord() || {}).id || '' });
const samePlace = (a, b) => a.view === b.view && a.id === b.id;
// Records in the Trash are passed over, and so is an empty Write page once a scene has been opened there.
function canReturnTo(place) {
  if (samePlace(place, placeNow)) return false;
  if (place.id) return !!records[place.id] && !records[place.id].trashed;
  return place.view !== 'Write' || !uiState.Write;
}
const placeBefore = () => [...placesBefore].reverse().find(canReturnTo);

// render() calls this once it knows what it is about to draw, while the page before is still up.
function notePlaces(scroll) {
  const from = placeNow,
    held = heldCursor && (heldCursor.c.key || heldCursor.c.title) ? heldCursor.c : null,
    cursor = held || (leftCursor && leftCursor.page === pageDrawn ? leftCursor.c : null);
  placeNow = placeOnScreen();
  if (from && samePlace(from, placeNow)) return;
  leftCursor = null;
  if (!from || (returning && !returning.onward)) return;
  placesBefore.push({ ...from, scroll, cursor });
  // Going on to a menu screen you already passed through, as between Page view and Export, is not a longer way back.
  if (MENU_SCREENS.has(view)) {
    let i = placesBefore.length;
    while (i && MENU_SCREENS.has(placesBefore[i - 1].view)) if (placesBefore[--i].view === view) placesBefore.length = i;
  }
  if (placesBefore.length > PLACES_KEPT) placesBefore.shift();
}
document.addEventListener('focusout', e => {
  const el = e.target;
  if (isWriting(el) && el.closest('main'))
    leftCursor = { page: pageDrawn, c: { el, key: el.historyKey, spots: cursorIn(el) } };
});

// A menu screen can always be left, for your work.
const canGoBack = () => ready && !!placeNow && (!!placeBefore() || MENU_SCREENS.has(view));
function goBack() {
  if (!canGoBack()) return;
  const place = placeBefore(),
    // A category's template opened from Settings goes back to Settings.
    toSettings = view === 'Templates' && uiState.templateFromSettings;
  uiState.templateFromSettings = false;
  placesBefore.length = place ? placesBefore.indexOf(place) : 0;
  view = place ? place.view : workScreen();
  if (place && place.id) uiState[view] = place.id;
  returning = place || {};
  try {
    render();
  } finally {
    returning = null;
  }
  if (toSettings) openSettings('Organize');
}

// Goes to an earlier place as you left it, the way Back does, but as a step onward: Back then returns here.
function returnTo(place) {
  view = place.view;
  if (place.id) uiState[view] = place.id;
  returning = { ...place, onward: true };
  try {
    render();
  } finally {
    returning = null;
  }
}

function goBackButton() {
  if (!ready) return null;
  const place = placeNow && placeBefore(),
    to = place && (place.id ? records[place.id].name : screenName(place.view)),
    // For Open in new window on the right-click menu.
    leadsTo = place && (place.id ? { 'data-open': place.id } : { 'data-view': place.view });
  return h(
    'button',
    {
      className: 'small-button go-back',
      disabled: !canGoBack(),
      title: (to ? 'Back to ' + to : 'Back') + ' (Alt+\u2190)',
      onmousedown: e => e.preventDefault(),
      onclick: goBack,
      ...leadsTo
    },
    '\u2039 Back'
  );
}

// Alt+Left, as in Windows and Ubuntu. On a Mac, Option+Left moves by a word, so it is Control+Command+Left there.
document.addEventListener(
  'keydown',
  e => {
    const keys = isMac() ? e.ctrlKey && e.metaKey && !e.altKey : e.altKey && !e.ctrlKey && !e.metaKey;
    if (e.key !== 'ArrowLeft' || !keys || e.shiftKey) return;
    e.preventDefault();
    if (e.repeat || openMenu || onMenuBar() || windowOpen()) return;
    e.stopPropagation();
    closeContextMenu();
    goBack();
  },
  true
);
