// Story concept: one page per project for the premise, the themes and the pitch. It is a single record of type
// "concept", saved as concept/Story concept.md the first time something is typed. Every window makes it with
// the same id, so two of them can't start a page each.
'use strict';

const CONCEPT_VIEW = 'Story concept';
const CONCEPT_ID = 'concept';
// The headings the page opens with. They are ordinary text, to rename, add to or delete.
const CONCEPT_START = '## Premise\n\n## Themes\n\n## The pitch\n';

const storyConcept = () => recordsOf('concept')[0] || null;
function ensureStoryConcept() {
  if (!storyConcept()) {
    records[CONCEPT_ID] = {
      id: CONCEPT_ID,
      type: 'concept',
      created: Date.now(),
      name: 'Story concept',
      order: 1,
      text: CONCEPT_START,
      fmt2: 1,
      fmt3: 1
    };
    saveRecord(CONCEPT_ID);
  }
  return storyConcept();
}

function storyConceptView(main) {
  const concept = storyConcept(),
    ed = editor(concept ? concept.id : CONCEPT_ID, concept ? concept.text : CONCEPT_START, 'Start writing'),
    save = ed.oninput;
  ed.classList.add('doc');
  ed.dataset.images = '1';
  ed.setAttribute('aria-label', 'Story concept');
  // Opening the page saves nothing. The record is made by the first change.
  ed.oninput = () => {
    ensureStoryConcept();
    save();
  };
  drawScreen(
    main,
    screenBar(
      makeButton('Open beside a scene', () => openBeside(ensureStoryConcept()), 'small-button strip-end')
    ),
    h('div', { className: 'page' }, writingSheet(documentToolbar(ed), ed))
  );
}
