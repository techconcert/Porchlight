import type { KeepsText } from '../keeps';
import { keeps as bay } from '../bay/keeps';

export const keeps: KeepsText = {
  ...bay,
  ideas: {
    ...bay.ideas,
    text: {
      grove: 'Plant a small orchard: five oaks close together.', bridge: 'Build a bridge: a lane across a mill race.', sunset: 'Watch the sunset from a quay.',
      pier: 'Run a timber quay out into the sea.', name: 'Name a cottage (Paint, then the tag).', paint: 'Give a cottage a colour of its own.',
      hill: 'Raise a hill for a castle.', follow: 'Tap someone and follow them through their day.', photo: 'Take a postcard of your favourite lane.',
    },
  },
  book: {
    ...bay.book, title: 'A week in {island}', movedIn: 'Came to town', nobody: 'No new neighbours this week.', built: 'Raised',
    counts: {
      homes: ['{n} cottage storey', '{n} cottage storeys'], shops: ['{n} workshop storey', '{n} workshop storeys'], roads: ['{n} stretch of lane', '{n} stretches of lane'],
      rivers: ['{n} stretch of mill race', '{n} stretches of mill race'], piers: ['{n} length of quay', '{n} lengths of quay'], trees: ['{n} planted oak', '{n} planted oaks'], hills: ['{n} step of new hillside', '{n} steps of new hillside'],
    },
  },
  tags: {
    ...bay.tags,
    title: 'Names and signs', name: 'Cottage name', placeholder: 'e.g. Hawthorn Cottage', nothing: 'Tap a cottage or a workshop',
    story: {
      ...bay.tags.story,
      'work-drive': '{who} is riding to work', 'home-drive': '{who} is riding home',
      draw: '{who} is drawing water at the well', bake: '{who} is baking bread', herd: '{who} is herding the geese', chop: '{who} is chopping wood', hoe: '{who} is hoeing the strip fields', bell: '{who} is ringing the curfew bell',
    },
  },
};
