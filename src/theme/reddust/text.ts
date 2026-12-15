// Red Dust words (R12 #133): mission-style names and callsigns (invented), the follow card and the keepsake wording. The engine's act sentences stay the Bay's except for driving.
import type { ThemeText } from '../types';
import type { KeepsText } from '../keeps';
import { text as bayText } from '../bay/text';
import { keeps as bayKeeps } from '../bay/keeps';

export const text: ThemeText = {
  ...bayText,
  reset: { label: 'Clear the site', hint: 'Clear the outpost and start a new map' },
  generate: { label: 'Survey a site', hint: 'Fill the plain with a random outpost around your builds; again for a new one (your builds stay)' },
  photo: {
    ...bayText.photo,
    islandNames: {
      first: ['Olympus', 'Arcadia', 'Ares', 'Hesper', 'Tharsis', 'Utopia', 'Cydonia', 'Noctis', 'Elysium', 'Syrtis', 'Argyre', 'Isidis', 'Aeolis', 'Meridiani', 'Hellas'],
      last: ['Base', 'Station', 'Camp', 'Landing', 'Outpost', 'Basin'],
    },
  },
  life: {
    ...bayText.life,
    names: ['Imani', 'Lars', 'Priya', 'Tomas', 'Yuki', 'Amara', 'Dmitri', 'Chen', 'Fatou', 'Rafael', 'Ingrid', 'Kofi', 'Mei', 'Oskar', 'Zara', 'Nikhil', 'Elena', 'Sam', 'Anya', 'Joon', 'Mateo', 'Leila', 'Viktor', 'Aisha', 'Hana', 'Pavel', 'Nia', 'Tariq', 'Sofia', 'Kenji', 'Ruth', 'Omar', 'Greta', 'Diego', 'Noor', 'Axel', 'Mara', 'Ravi', 'Ola', 'Beth'],
    families: ['Flight Engineer', 'Geologist', 'Botanist', 'Medic', 'Mission Specialist', 'Rover Tech', 'Comms Officer', 'Chemist', 'Pilot', 'Ice Miner', 'Printer Tech', 'Meteorologist'],
    doing: { ...bayText.life.doing, 'work-drive': 'Driving a rover to work', 'home-drive': 'Driving a rover home' },
    home: 'Lives in a {n}-deck {place}', work: 'Works in a {n}-deck {place}', noWork: 'No lab to work in yet', stop: 'Stop following',
  },
};

export const keeps: KeepsText = {
  ...bayKeeps,
  ideas: {
    ...bayKeeps.ideas,
    text: {
      grove: 'Set five greenhouse pods close together.', bridge: 'Cross a pipeline with a track.', sunset: 'Watch the blue sunset from a habitat roof.',
      pier: 'Run a pipeline to a new habitat.', name: 'Name a habitat (Paint, then the tag).', paint: 'Give a habitat a colour of its own.',
      hill: 'Raise a mesa for the comms mast.', follow: 'Tap someone and follow them through their sol.', photo: 'Take a postcard of the blue sunset.',
    },
  },
  book: {
    ...bayKeeps.book, title: 'A week at {island}', movedIn: 'Joined the crew', nobody: 'No new crew this week.', built: 'Built',
    counts: {
      homes: ['{n} habitat deck', '{n} habitat decks'], shops: ['{n} lab deck', '{n} lab decks'], roads: ['{n} stretch of track', '{n} stretches of track'],
      rivers: ['{n} stretch of pipeline', '{n} stretches of pipeline'], piers: ['{n} landing pad', '{n} landing pads'], trees: ['{n} greenhouse or array', '{n} greenhouses and arrays'], hills: ['{n} step of new mesa', '{n} steps of new mesa'],
    },
  },
  tags: {
    ...bayKeeps.tags,
    title: 'Names and signs', name: 'Habitat name', placeholder: 'e.g. Hab Two', nothing: 'Tap a habitat or a lab',
    story: {
      ...bayKeeps.tags.story,
      'work-drive': '{who} is driving a rover to work', 'home-drive': '{who} is driving a rover home',
      dust: '{who} is blowing the dust off the panels', geo: '{who} is out on EVA, hammering a rock sample', ice: '{who} is hauling a block of ice', tablet: '{who} is reading the weather mast',
    },
  },
};
