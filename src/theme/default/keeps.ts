import type { KeepsText } from '../keeps';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const keeps: KeepsText = {
  ideas: {
    on: 'Ideas: on', off: 'Ideas: off', heading: 'An idea, if you like', skip: 'Skip', never: 'No more ideas', done: 'Lovely.',
    text: {
      grove: 'Plant a little grove: five trees close together.', bridge: 'Build a bridge: a road across a river.', sunset: 'Watch the sunset from a pier.',
      pier: 'Run a pier out into the sea.', name: 'Name a house (Paint, then the tag).', paint: 'Give a house a colour of its own.',
      hill: 'Raise a small hill.', follow: 'Tap someone and follow them for a while.', photo: 'Take a postcard of your favourite corner.',
    },
  },
  book: {
    item: 'Memory book', title: 'Week {n} on {island}', soFar: 'This week so far', empty: 'The first page fills as you build.', older: 'Older', newer: 'Newer',
    movedIn: 'Moved in', nobody: 'No new neighbours this week.', more: 'and {n} more', built: 'Built', quiet: 'A quiet week.', named: 'Newly named',
    counts: {
      homes: ['{n} house storey', '{n} house storeys'], shops: ['{n} shop storey', '{n} shop storeys'], roads: ['{n} stretch of road', '{n} stretches of road'],
      rivers: ['{n} stretch of river', '{n} stretches of river'], piers: ['{n} length of pier', '{n} lengths of pier'], trees: ['{n} planted tree', '{n} planted trees'], hills: ['{n} step of new hillside', '{n} steps of new hillside'],
    },
  },
  menu: { label: 'Island menu', icon: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), close: 'Close' },
  share: {
    item: 'Share this island', loadItem: 'Load an island', hint: 'Anyone with this link gets a copy of your island as it is now.',
    copyLink: 'Copy link', copyCode: 'Copy code', copied: 'Copied', making: 'Packing the island...',
    paste: 'Paste a link or code', load: 'Load island', loadHint: 'This replaces the town you have now.', bad: 'That code does not open an island.',
  },
  tags: {
    button: { hint: 'Names and signs: tap a house to name it, a shop to pick its sign', icon: svg('<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.4"/>') },
    title: 'Names and signs', sign: 'Shop sign', auto: 'Auto', name: 'House name', placeholder: 'e.g. Honeysuckle', save: 'Save', nothing: 'Tap a house or a shop',
    nobody: 'Nobody has moved in yet',
    story: {
      early: '{who} leaves for work around {out}',
      idle: '{who} has the whole day to potter about',
      'at-home': '{who} is home for the evening',
      'at-work': '{who} is at work until about {back}',
      'work-walk': '{who} is walking to work', 'home-walk': '{who} is walking home', 'work-drive': '{who} is driving to work', 'home-drive': '{who} is driving home',
      water: '{who} is watering the pots', read: '{who} is reading outside', tend: '{who} is tending the garden',
      stroll: '{who} is out for an evening stroll', 'stroll-home': '{who} is strolling home', chat: '{who} has stopped to chat with a neighbour',
    },
  },
};
