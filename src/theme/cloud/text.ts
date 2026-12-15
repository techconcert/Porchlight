// Cloudrest words (#164): island names in an Alpine and Edwardian aero spirit (invented), the follow card, keepsake wording.
import type { ThemeText } from '../types';
import type { KeepsText } from '../keeps';
import { text as bayText } from '../bay/text';
import { keeps as bayKeeps } from '../bay/keeps';

export const text: ThemeText = {
  ...bayText,
  reset: { label: 'Clear the island', hint: 'Clear the town and start a new island' },
  generate: { label: 'Settle an island', hint: 'Fill the island with a random hill village around your builds; again for a new one (your builds stay)' },
  photo: {
    ...bayText.photo,
    islandNames: {
      first: ['Cirrus', 'Alta', 'Stratus', 'Zephyr', 'Nimbus', 'Hohen', 'Aerie', 'Skerry', 'Gale', 'Lofty', 'Mist', 'Brass', 'Windhover', 'Belvedere', 'Cumulus'],
      last: ['rest', 'perch', 'holm', 'fell', 'crest', 'moor', 'haven', 'ridge'],
    },
  },
  life: {
    ...bayText.life,
    names: ['Edmund', 'Clara', 'Alfie', 'Winifred', 'Otto', 'Greta', 'Percy', 'Matilda', 'Ludwig', 'Hattie', 'Silas', 'Ottilie', 'Arthur', 'Ingrid', 'Basil', 'Elsa', 'Hugo', 'Beatrix', 'Walter', 'Marta', 'Felix', 'Cora', 'Albert', 'Liesl', 'Rufus', 'Dora', 'Emil', 'Nell', 'Jasper', 'Freya', 'Cedric', 'Agnes', 'Leopold', 'Tilda', 'Oswin', 'Mabel', 'Gustav', 'Posy', 'Ned', 'Vera'],
    families: ['Windward', 'the Rigger', 'of the Mast', 'Sailmaker', 'Ropewalk', 'the Beekeeper', 'Weathervane', 'of the Loft', 'Mapmaker', 'Skyfarer', 'Cloudwright', 'Fogcatcher'],
    doing: { ...bayText.life.doing, 'work-drive': 'Flying to work', 'home-drive': 'Flying home' },
    home: 'Lives in a {n}-storey {place}', work: 'Works in a {n}-storey {place}', noWork: 'No workshop to work in yet', stop: 'Stop following',
  },
};

export const keeps: KeepsText = {
  ...bayKeeps,
  ideas: {
    ...bayKeeps.ideas,
    text: {
      grove: 'Plant a stand of pines: five close together.', bridge: 'Cross a stream with a walk.', sunset: 'Watch the sunset from a chalet balcony.',
      pier: 'Build a dock for the airship to moor at.', name: 'Name a house (Paint, then the tag).', paint: 'Give a house a colour of its own.',
      hill: 'Raise a crag and build on top.', follow: 'Tap someone and follow them through their day.', photo: 'Take a postcard of your favourite walk.',
    },
  },
  book: {
    ...bayKeeps.book, title: 'A week on {island}', movedIn: 'Moved to the island', nobody: 'No new neighbours this week.', built: 'Raised',
    counts: {
      homes: ['{n} chalet storey', '{n} chalet storeys'], shops: ['{n} workshop storey', '{n} workshop storeys'], roads: ['{n} stretch of walk', '{n} stretches of walk'],
      rivers: ['{n} stretch of stream', '{n} stretches of stream'], piers: ['{n} length of dock', '{n} lengths of dock'], trees: ['{n} planted pine', '{n} planted pines'], hills: ['{n} step of new crag', '{n} steps of new crag'],
    },
  },
  tags: {
    ...bayKeeps.tags,
    title: 'Names and signs', name: 'House name', placeholder: 'e.g. Windward Lodge', nothing: 'Tap a house or a shop',
    story: {
      ...bayKeeps.tags.story,
      'work-drive': '{who} is flying to work', 'home-drive': '{who} is flying home',
      fognet: '{who} is emptying a fog-net trough', mooring: '{who} is hauling a mooring line', wind: '{who} is reading the wind', bees: '{who} is tending the bees', canvas: '{who} is sewing canvas', coil: '{who} is carrying a rope coil',
    },
  },
};
