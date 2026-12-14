// Palm Oasis words (#154 phase 1): names in the spirit of Saharan and Amazigh and Arabic oasis towns (invented, no real places), the follow card, keepsake wording.
import type { ThemeText } from '../types';
import type { KeepsText } from '../keeps';
import { text as bayText } from '../bay/text';
import { keeps as bayKeeps } from '../bay/keeps';

export const text: ThemeText = {
  ...bayText,
  reset: { label: 'Clear the sands', hint: 'Clear the town and start a new map' },
  generate: { label: 'Found an oasis', hint: 'Fill the island with a random ksar around your builds; again for a new one (your builds stay)' },
  photo: {
    ...bayText.photo,
    islandNames: {
      first: ['Tamar', 'Ait', 'Tizi', 'Imi', 'Ghar', 'Taf', 'Sidi', 'Tin', 'Ouled', 'Tagh', 'Ain', 'Zar', 'Tala', 'Amen', 'Tasi'],
      last: ['ghert', 'mellal', 'zirt', 'oumen', 'dar', 'nakhl', 'ouine', 'haga'],
    },
  },
  life: {
    ...bayText.life,
    names: ['Amina', 'Yusuf', 'Tanit', 'Idir', 'Fatima', 'Musa', 'Dihya', 'Karim', 'Taos', 'Omar', 'Zahra', 'Amastan', 'Leila', 'Hamza', 'Tiziri', 'Bilal', 'Meriem', 'Saïd', 'Tafsut', 'Rachid', 'Nour', 'Ayyoub', 'Kenza', 'Anir', 'Selma', 'Mahdi', 'Tilelli', 'Ibrahim', 'Yasmin', 'Tarik', 'Siham', 'Massin', 'Aicha', 'Younes', 'Thara', 'Djamel', 'Lalla', 'Brahim', 'Imane', 'Hakim'],
    families: ['of the Palms', 'of the Well', 'Water-Bearer', 'the Potter', 'the Weaver', 'of the Gate', 'the Date-Seller', 'of the Seguia', 'Lamp-Maker', 'the Caravaneer', 'of the Granary', 'Spice-Merchant'],
    doing: { ...bayText.life.doing, 'work-drive': 'Riding to work', 'home-drive': 'Riding home' },
    home: 'Lives in a {n}-storey {place}', work: 'Works in a {n}-storey {place}', noWork: 'No stall to work in yet', stop: 'Stop following',
  },
};

export const keeps: KeepsText = {
  ...bayKeeps,
  ideas: {
    ...bayKeeps.ideas,
    text: {
      grove: 'Plant a palm grove: five palms close together.', bridge: 'Cross a channel with a lane.', sunset: 'Watch the sunset from a roof terrace.',
      pier: 'Dig a foggara channel to a new garden.', name: 'Name a house (Paint, then the tag).', paint: 'Give a house a colour of its own.',
      hill: 'Raise a dune for a granary on top.', follow: 'Tap someone and follow them through their day.', photo: 'Take a postcard of your favourite lane.',
    },
  },
  book: {
    ...bayKeeps.book, title: 'A week in {island}', movedIn: 'Came to the oasis', nobody: 'No new neighbours this week.', built: 'Raised',
    counts: {
      homes: ['{n} house storey', '{n} house storeys'], shops: ['{n} stall storey', '{n} stall storeys'], roads: ['{n} stretch of lane', '{n} stretches of lane'],
      rivers: ['{n} stretch of foggara', '{n} stretches of foggara'], piers: ['{n} length of causeway', '{n} lengths of causeway'], trees: ['{n} planted palm', '{n} planted palms'], hills: ['{n} step of new dune', '{n} steps of new dune'],
    },
  },
  tags: {
    ...bayKeeps.tags,
    title: 'Names and signs', name: 'House name', placeholder: 'e.g. House of the Blue Door', nothing: 'Tap a house or a stall',
    story: {
      ...bayKeeps.tags.story,
      'work-drive': '{who} is riding to work', 'home-drive': '{who} is riding home',
      jar: '{who} is carrying a water jar', haggle: '{who} is haggling at the souk', weave: '{who} is weaving palm fronds', dates: '{who} is drying dates on a mat', gate: '{who} is opening a channel gate', nap: '{who} is napping in the shade',
    },
  },
};
