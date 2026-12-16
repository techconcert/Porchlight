// Kelp Hollow words (R13 #138): dive-base names and callsigns (invented), the follow card and the keepsake wording.
import type { ThemeText } from '../types';
import type { KeepsText } from '../keeps';
import { text as bayText } from '../bay/text';
import { keeps as bayKeeps } from '../bay/keeps';

export const text: ThemeText = {
  ...bayText,
  reset: { label: 'Clear the reef', hint: 'Clear the village and start a new reef' },
  generate: { label: 'Survey a reef', hint: 'Fill the sand flats with a random village around your builds; again for a new one (your builds stay)' },
  photo: {
    ...bayText.photo,
    islandNames: {
      first: ['Coral', 'Amber', 'Pearl', 'Teal', 'Anemone', 'Halcyon', 'Mussel', 'Sunken', 'Lantern', 'Tidal', 'Brine', 'Fathom', 'Azure', 'Kelpie', 'Shoal'],
      last: ['Hollow', 'Reef', 'Station', 'Shelf', 'Base', 'Garden'],
    },
  },
  life: {
    ...bayText.life,
    names: ['Marlo', 'Coral', 'Finn', 'Nerea', 'Tide', 'Wren', 'Kai', 'Isla', 'Brine', 'Pearl', 'Orla', 'Dov', 'Sable', 'Marina', 'Cass', 'Rey', 'Lior', 'Nami', 'Ondine', 'Piet', 'Ru', 'Saskia', 'Tobias', 'Una', 'Vesper', 'Ximena', 'Yara', 'Zeke', 'Bo', 'Delphine', 'Eero', 'Fern', 'Gil', 'Hana', 'Ines', 'Joss', 'Kell', 'Lena', 'Moss', 'Nils'],
    families: ['Kelpwright', 'Divemaster', 'Pearl Farmer', 'Reef Surveyor', 'Lamplighter', 'Cartographer', 'Mussel Tender', 'Hull Scrubber', 'Tank Tech', 'Coral Gardener', 'Pilot', 'Cook'],
    doing: { ...bayText.life.doing, 'work-drive': 'Piloting a sub to work', 'home-drive': 'Piloting a sub home' },
    home: 'Lives in a {n}-deck {place}', work: 'Works in a {n}-deck {place}', noWork: 'No workshop to work in yet', stop: 'Stop following',
  },
};

export const keeps: KeepsText = {
  ...bayKeeps,
  ideas: {
    ...bayKeeps.ideas,
    text: {
      grove: 'Plant five kelp stalks close together.', bridge: 'Run a tube across a vent line.', sunset: 'Look up at the surface from a habitat roof at dusk.',
      pier: 'Dig a moon pool by a new habitat.', name: 'Name a habitat (Paint, then the tag).', paint: 'Give a habitat a colour of its own.',
      hill: 'Raise a reef shelf for a coral garden.', follow: 'Tap a diver and follow them through their shift.', photo: 'Take a postcard of the night plankton.',
    },
  },
  book: {
    ...bayKeeps.book, title: 'A week at {island}', movedIn: 'Moved in', nobody: 'Nobody new this week.', built: 'Built',
    counts: {
      homes: ['{n} habitat deck', '{n} habitat decks'], shops: ['{n} workshop deck', '{n} workshop decks'], roads: ['{n} stretch of tube', '{n} stretches of tube'],
      rivers: ['{n} stretch of vent line', '{n} stretches of vent line'], piers: ['{n} moon pool', '{n} moon pools'], trees: ['{n} kelp stalk or coral head', '{n} kelp stalks and coral heads'], hills: ['{n} step of new shelf', '{n} steps of new shelf'],
    },
  },
  tags: {
    ...bayKeeps.tags,
    title: 'Names and signs', name: 'Habitat name', placeholder: 'e.g. Pearl House', nothing: 'Tap a habitat or a workshop',
    story: {
      ...bayKeeps.tags.story,
      'work-drive': '{who} is piloting a sub to work', 'home-drive': '{who} is piloting a sub home',
      scrub: '{who} is scrubbing a viewport', bag: '{who} is carrying a mesh bag of mussels', slate: '{who} is writing up the reef survey',
    },
  },
};
