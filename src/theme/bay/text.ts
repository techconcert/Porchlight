import type { ThemeText, Tool } from '../types';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/** Simple line icons (24 px grid, drawn in the button's ink colour). */
const icons: Record<Tool, string> = {
  house: svg('<path d="M4 11.5 12 5l8 6.5V19H4z"/><path d="M10 19v-5h4v5"/>'),
  shop: svg('<path d="M4 10 5.5 5h13L20 10c0 1.2-1 2-2 2s-2-.8-2-2c0 1.2-1 2-2 2s-2-.8-2-2c0 1.2-1 2-2 2s-2-.8-2-2c0 1.2-1 2-2 2s-2-.8-2-2z"/><path d="M5.5 12v7h13v-7"/><path d="M10 19v-4h4v4"/>'),
  road: svg('<path d="M8 20 10 4M16 20 14 4"/><path d="M12 18v-2M12 13v-2M12 8V6"/>'),
  pier: svg('<path d="M3 9h18M3 13h18"/><path d="M6 13v7M12 13v7M18 13v7"/><path d="M4 17.5c1.2-1 2.4 1 3.6 0"/>'),
  river: svg('<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>'),
  tree: svg('<circle cx="12" cy="10" r="6"/><path d="M12 16v5"/>'),
  raise: svg('<path d="M4 19h16M12 15V5M8 9l4-4 4 4"/>'),
  lower: svg('<path d="M4 19h16M12 5v10M8 11l4 4 4-4"/>'),
  paint: svg('<path d="M12 3c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z"/>'),
  demolish: svg('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>'),
};

const labels: Record<Tool, string> = { house: 'House', shop: 'Shop', road: 'Road', pier: 'Pier', river: 'River', tree: 'Tree', raise: 'Raise', lower: 'Lower', paint: 'Paint', demolish: 'Demolish' };

export const text: ThemeText = {
  title: 'Porchlight',
  tools: Object.fromEntries((Object.keys(icons) as Tool[]).map((t) => [t, { label: labels[t], icon: icons[t] }])) as ThemeText['tools'],
  reset: { label: 'Reset map', hint: 'Clear the town and start a new map' },
  generate: { label: 'Generate', hint: 'Fill the island with a random town around your builds; again for a new one (your builds stay)' },
  sound: { on: 'Sound on: tap to mute', off: 'Sound off: tap to listen' },
  confirm: 'Sure? Tap again',
  photo: {
    button: { label: 'Photo', hint: 'Photo mode (P): hide the controls, focus, grade and save a picture', icon: svg('<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>') },
    grades: { none: 'None', golden: 'Golden', soft: 'Soft', dusk: 'Dusk' },
    time: 'Time of day', orbit: 'Orbit', frame: 'Postcard', save: 'Save', done: 'Done',
    captionLabel: 'Caption', captionPlaceholder: 'Write a few words',
    islandNames: {
      first: ['Marigold', 'Lantern', 'Willow', 'Honey', 'Clover', 'Saffron', 'Pebble', 'Bramble', 'Meadow', 'Cinder', 'Juniper', 'Teacup'],
      last: ['Isle', 'Cove', 'Haven', 'Rest', 'Reach', 'Landing'],
    },
  },
  life: {
    names: ['Odette', 'Bram', 'Marigold', 'Tobias', 'Wren', 'Hollis', 'Junie', 'Pim', 'Clover', 'Fenn', 'Ines', 'Alder', 'Tamsin', 'Rufus', 'Posy', 'Ludo', 'Maeve', 'Otis', 'Saffron', 'Basil', 'Elsie', 'Corin', 'Dilly', 'Quill', 'Nell', 'Barnaby', 'Tilda', 'Jory', 'Hazel', 'Ambrose', 'Sorrel', 'Perry', 'Lottie', 'Gus', 'Fern', 'Arlo', 'Winnie', 'Cass', 'Ottoline', 'Dov'],
    families: ['Applewick', 'Thistledown', 'Marlow', 'Pennyfeather', 'Larkspur', 'Hobday', 'Brambleby', 'Wetherby', 'Tuppence', 'Fairweather', 'Mossop', 'Dunmore', 'Puddifoot', 'Windlass', 'Honeybourne', 'Ashdown', 'Gooseberry', 'Dapple', 'Yarrow', 'Kettleby', 'Rookwood', 'Peabody', 'Sparrowby', 'Tumble'],
    doing: {
      'work-walk': 'Heading to work', 'home-walk': 'Heading home', 'work-drive': 'Driving to work', 'home-drive': 'Driving home', 'at-work': 'At work', 'at-home': 'At home',
      water: 'Watering the pots', read: 'Reading outside', tend: 'Tending the garden', stroll: 'Out for an evening stroll', 'stroll-home': 'Strolling home', chat: 'Stopping to chat with a neighbour',
    },
    home: 'Lives in a {n}-storey house', work: 'Works in a {n}-storey shop', noWork: 'No shop to work in yet', stop: 'Stop following',
  },
};
