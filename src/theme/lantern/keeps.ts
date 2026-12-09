import type { KeepsText } from '../keeps';
import { keeps as bay } from '../bay/keeps';

export const keeps: KeepsText = {
  ...bay,
  ideas: {
    ...bay.ideas,
    text: {
      grove: 'Plant a small pine grove: five pines close together.', bridge: 'Build a bridge: a lane across a canal.', sunset: 'Watch the sunset from a jetty.',
      pier: 'Run a wooden jetty out into the sea.', name: 'Name a house (Paint, then the tag).', paint: 'Give a house a colour of its own.',
      hill: 'Raise a hill for terraces.', follow: 'Tap someone and follow them through their day.', photo: 'Take a postcard of your favourite lane.',
    },
  },
  book: {
    ...bay.book, title: 'A week in {island}', movedIn: 'Came to the valley', nobody: 'No new neighbours this week.', built: 'Raised',
    counts: {
      homes: ['{n} house storey', '{n} house storeys'], shops: ['{n} stall storey', '{n} stall storeys'], roads: ['{n} stretch of lane', '{n} stretches of lane'],
      rivers: ['{n} stretch of canal', '{n} stretches of canal'], piers: ['{n} length of jetty', '{n} lengths of jetty'], trees: ['{n} planted pine', '{n} planted pines'], hills: ['{n} step of new hillside', '{n} steps of new hillside'],
    },
  },
  tags: {
    ...bay.tags,
    title: 'Names and signs', name: 'House name', placeholder: 'e.g. Plum Blossom House', nothing: 'Tap a house or a shop',
    story: {
      ...bay.tags.story,
      'work-drive': '{who} is being carried to work', 'home-drive': '{who} is being carried home',
      sweep: '{who} is sweeping the courtyard', lantern: '{who} is hanging the lanterns', pole: '{who} is carrying a load on a shoulder pole',
      wash: '{who} is washing cloth at the stream steps', tea: '{who} is picking tea', silk: '{who} is feeding the silkworms',
    },
  },
};
