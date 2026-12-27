// World Notes: categories, templates per category, sub-notes, aliases and mentions.
'use strict';

const NOTE_CATEGORIES = [
  'Lore',
  'Culture',
  'Religion',
  'Government',
  'History',
  'Technology',
  'Magic',
  'Species',
  'Organizations',
  'Languages',
  'Objects'
];
const NOTE_TEMPLATES = {
  Lore: '## The story\n\n## Who tells it\n\n## What is true\n',
  Culture: '## Customs\n\n## Values\n\n## Food and dress\n\n## Festivals\n',
  Religion: '## Beliefs\n\n## Practices\n\n## Clergy\n\n## Holy places\n',
  Government: '## Structure\n\n## Leaders\n\n## Laws\n\n## History\n',
  History: '## What happened\n\n## Causes\n\n## Consequences\n',
  Technology: '## How it works\n\n## Limits and costs\n\n## Who controls it\n',
  Magic: '## How it works\n\n## Limits and costs\n\n## Who can use it\n',
  Species: '## Appearance\n\n## Society\n\n## Abilities\n',
  Organizations: '## Purpose\n\n## Members\n\n## Structure\n\n## Allies and rivals\n',
  Languages: '## Speakers\n\n## Sound and script\n\n## Common phrases\n',
  Objects: '## Description\n\n## Origin\n\n## Who has it\n'
};
const noteCats = () => [
  ...new Set([
    ...NOTE_CATEGORIES,
    ...recordsOf('note')
      .map(n => n.cat)
      .filter(Boolean)
  ])
];
const noteParent = n => {
  const p = records[n.parent];
  return p && !p.trashed && p.type === 'note' ? p : null;
};
function noteHeader(record, choose) {
  const ap = mentionsByScene(record),
    on = ap.filter(a => a.m > 0),
    tot = ap.reduce((n, a) => n + a.m, 0),
    mx = Math.max(1, ...ap.map(a => a.m)),
    par = noteParent(record),
    kids = recordsOf('note').filter(n => n.parent === record.id),
    scene = ap.map(a => a.s);
  const chips = h(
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
    kids.map(k =>
      h(
        'button',
        {
          className: 'chip link',
          onclick: () => choose(k.id)
        },
        k.name
      )
    ),
    h(
      'button',
      {
        className: 'chip add',
        onclick: () =>
          choose(
            createRecord('note', {
              parent: record.id,
              cat: record.cat || '',
              text: categoryTemplate('note', record.cat || '')
            })
          )
      },
      '+ Sub-note'
    ),
    aliasChips(record)
  );
  const bars =
    scene.length && tot
      ? [
          h(
            'div',
            {
              className: 'bars'
            },
            ap.map(a => {
              const b = h('button', {
                className: 'bar2' + (a.m ? ' on' : ''),
                title:
                  chapterNameOf(a.s) +
                  ': ' +
                  a.s.name +
                  (a.m ? ', ' + a.m + (a.m === 1 ? ' mention' : ' mentions') : ', not mentioned'),
                ariaLabel: 'Open ' + a.s.name,
                'data-open': a.s.id,
                onclick: () => openRecord(a.s.id)
              });
              b.style.height = a.m ? Math.max(6, Math.round((a.m / mx) * 64)) + 'px' : '3px';
              return b;
            })
          ),
          h(
            'div',
            {
              className: 'axis'
            },
            h('small', {}, chapterNameOf(scene[0])),
            h('small', {}, chapterNameOf(scene[scene.length - 1]))
          )
        ]
      : null;
  return {
    chips,
    stats: [
      statItem(
        formatNumber(tot),
        (tot === 1 ? 'mention' : 'mentions') + ' in ' + on.length + (on.length === 1 ? ' scene' : ' scenes')
      )
    ],
    bars
  };
}
