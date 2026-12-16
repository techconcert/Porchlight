// Wildwood words (R13 #169): the animals' names, dens and feeding spots; the follow card and the keepsakes in the forest's voice.
import type { ThemeText } from '../types';
import type { KeepsText } from '../keeps';
import { text as bayText } from '../bay/text';
import { keeps as bayKeeps } from '../bay/keeps';

export const text: ThemeText = {
  ...bayText,
  reset: { label: 'Clear the wood', hint: 'Clear the forest and start a new map' },
  generate: { label: 'Grow a wood', hint: 'Fill the island with a random forest around your builds; again for a new one (your builds stay)' },
  photo: {
    ...bayText.photo,
    islandNames: {
      first: ['Bramble', 'Hazel', 'Alder', 'Rowan', 'Fern', 'Moss', 'Acorn', 'Willow', 'Thistle', 'Birch', 'Heron', 'Foxglove', 'Mist', 'Elder', 'Holly'],
      last: ['Hollow', 'Wood', 'Glade', 'Copse', 'Dell', 'Thicket'],
    },
  },
  life: {
    ...bayText.life,
    names: ['Bramble', 'Hazel', 'Rusty', 'Pip', 'Nettle', 'Clover', 'Acorn', 'Thistle', 'Burr', 'Sorrel', 'Tansy', 'Fennel', 'Mossy', 'Sedge', 'Wren', 'Juniper', 'Bracken', 'Dapple', 'Russet', 'Snuffle', 'Tumble', 'Quill', 'Marigold', 'Cobnut', 'Teasel', 'Furze', 'Hob', 'Flint', 'Sprig', 'Dew'],
    families: ['Fox', 'Rabbit', 'Badger', 'Hedgehog', 'Red Squirrel', 'Beaver', 'Roe Deer'],
    doing: { ...bayText.life.doing, 'work-drive': 'Trotting along the herd trail', 'home-drive': 'Trotting home' },
    home: 'Lives in a {n}-level {place}', work: 'Feeds at a {place}', noWork: 'No feeding spot to go to yet', stop: 'Stop following',
  },
};

export const keeps: KeepsText = {
  ...bayKeeps,
  ideas: {
    ...bayKeeps.ideas,
    text: {
      grove: 'Plant five trees close together for a thicket.', bridge: 'Cross a stream with a trail.', sunset: 'Watch the amber dusk from a hill.',
      pier: 'Dam the shallows for a beaver pond.', name: 'Name a den (Paint, then the tag).', paint: 'Give a den its own earth.',
      hill: 'Raise a ridge for a badger sett.', follow: 'Tap an animal and follow it through its night.', photo: 'Take a postcard of the fireflies.',
    },
  },
  book: {
    ...bayKeeps.book, title: 'A season in {island}', movedIn: 'Settled in', nobody: 'No new families this season.', built: 'Made',
    counts: {
      homes: ['{n} den', '{n} dens'], shops: ['{n} feeding spot', '{n} feeding spots'], roads: ['{n} stretch of trail', '{n} stretches of trail'],
      rivers: ['{n} stretch of stream', '{n} stretches of stream'], piers: ['{n} dam', '{n} dams'], trees: ['{n} tree', '{n} trees'], hills: ['{n} step of new ridge', '{n} steps of new ridge'],
    },
  },
  tags: { ...bayKeeps.tags, title: 'Names and marks', name: 'Den name', placeholder: 'e.g. Bramble Burrow', nothing: 'Tap a den or a feeding spot' },
};
