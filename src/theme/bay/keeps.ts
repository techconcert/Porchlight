import type { KeepsText } from '../keeps';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const keeps: KeepsText = {
  ideas: {
    on: 'Ideas: on', off: 'Ideas: off', heading: 'Idea', skip: 'Skip', never: 'No more ideas', done: 'Lovely.',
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
  menu: { label: 'Island menu', icon: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'), close: 'Close', sound: { on: 'Sound: on', off: 'Sound: off' }, music: { on: 'Music: on', off: 'Music: off' }, volume: { sound: 'Sound volume', music: 'Music volume' }, icons: {
      weather: svg('<path d="M8 17.5h9a3.7 3.7 0 0 0 .3-7.4A5.4 5.4 0 0 0 7 9.8 3.9 3.9 0 0 0 8 17.5z"/><path d="M9 20l-.6 1.5M13 20l-.6 1.5M17 20l-.6 1.5"/>'),
      generate: svg('<path d="M12 4l1.8 4.7L18.5 10.5l-4.7 1.8L12 17l-1.8-4.7L5.5 10.5l4.7-1.8z"/><path d="M18.5 15.5v4M16.5 17.5h4"/>'),
      reset: svg('<path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M5 4.5v4h4"/>'),
      soundOn: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4h-3z"/><path d="M15.5 9.5a4 4 0 0 1 0 5M18 7a7.5 7.5 0 0 1 0 10"/>'),
      soundOff: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4h-3z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
      musicOn: svg('<path d="M9 17.5V6l9-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="15.5" cy="15.5" r="2.5"/>'),
      musicOff: svg('<path d="M9 17.5V6l9-2v11.5"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="15.5" cy="15.5" r="2.5"/><path d="M3.5 3.5l17 17"/>'),
      book: svg('<path d="M5 5.5A2 2 0 0 1 7 4h12v14H7a2 2 0 0 0-2 2z"/><path d="M5 5.5V20M9 8h6"/>'),
      share: svg('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v7h14v-7"/>'),
      load: svg('<path d="M12 4v11M8 11l4 4 4-4"/><path d="M5 12v7h14v-7"/>'),
      towns: svg('<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M9 16.5V13l3-2.2 3 2.2v3.500z"/>'),
      ideas: svg('<path d="M9 17.5h6M10 20.5h4"/><path d="M12 3.5a5.5 5.5 0 0 0-3 10.1c.6.5 1 1.1 1 1.9h4c0-.8.4-1.4 1-1.9a5.5 5.5 0 0 0-3-10.1z"/>'),
    } },
  share: {
    item: 'Share this island', loadItem: 'Load an island', hint: 'Anyone with this link gets a copy of your island as it is now.',
    copyLink: 'Copy link', copyCode: 'Copy code', copied: 'Copied', making: 'Packing the island...',
    paste: 'Paste a link or code', load: 'Load island', loadHint: 'This replaces the town you have now.', bad: 'That code does not open an island.',
  },
  towns: {
    item: 'My towns', save: 'Save this town', update: 'Update', saveNew: 'Save as new', empty: 'No saved towns yet. Save this one and it will wait for you here.',
    load: 'Load', rename: 'Rename', del: 'Delete', unreadable: 'A save that cannot be read', placeholder: 'Name it, if you like', nameLabel: 'Name for {what}', label: '{action}: {what}',
    saved: 'Saved.', updated: 'Updated.', full: 'That could not be saved: the browser has no room left or is not allowing storage. Your other saves are untouched.',
    failed: 'That town could not be loaded. Nothing has changed.', lost: 'Your unsaved town in {world} will be lost.',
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
