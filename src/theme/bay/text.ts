import type { ThemeText } from '../types';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const text: ThemeText = {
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
      'stroll-home': 'Strolling home',
    },
    home: 'Lives in a {n}-storey {place}', work: 'Works in a {n}-storey {place}', noWork: 'No shop to work in yet', stop: 'Stop following',
  },
};
