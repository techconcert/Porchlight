// Frostfjord words (R10 #159): Nordic-flavoured, invented names; the follow card and the engine's acts keep the Bay's sentences.
import type { ThemeText } from '../types';
import type { KeepsText } from '../keeps';
import { bayTheme } from '../bay';

const bt = bayTheme.text, bk = bayTheme.keeps;

export const text: ThemeText = {
  ...bt,
  photo: {
    ...bt.photo,
    islandNames: {
      first: ['Fros', 'Ulla', 'Skär', 'Bjørk', 'Halla', 'Nyvik', 'Rimma', 'Sölvi', 'Tind', 'Eira', 'Vinter', 'Aska'],
      last: ['fjord', 'vik', 'nes', 'heim', 'holm', 'ström'],
    },
  },
  life: {
    ...bt.life,
    names: ['Astrid', 'Bjorn', 'Elin', 'Torvald', 'Sigrun', 'Leif', 'Maja', 'Anders', 'Freya', 'Henrik', 'Ingrid', 'Olav', 'Solveig', 'Nils', 'Tove', 'Gunnar', 'Liv', 'Emil', 'Runa', 'Kjell', 'Saga', 'Erik', 'Hedda', 'Stig', 'Ylva', 'Arne', 'Britta', 'Jonas', 'Signe', 'Tor', 'Embla', 'Lars', 'Klara', 'Odd', 'Vilde', 'Sten', 'Ronja', 'Mats', 'Idun', 'Per'],
    families: ['Fjellstad', 'Nordvik', 'Skarsgard', 'Holmgren', 'Isaksen', 'Rimstad', 'Vinterbo', 'Strandli', 'Bergheim', 'Lundqvist', 'Aasmund', 'Frostad', 'Ravnholt', 'Soleng', 'Kvist', 'Eikeland', 'Tindvik', 'Ullmark', 'Havstein', 'Birkeland', 'Granli', 'Nesheim', 'Dalen', 'Skogli'],
  },
};

const story: Record<string, string> = {
  icefish: '{who} is out fishing for the evening meal',
  dry: '{who} is hanging fish to dry',
  shovel: '{who} is shovelling snow',
  wood: '{who} is stacking firewood',
  sauna: '{who} is off to the sauna',
  reindeer: '{who} is tending the reindeer',
};

export const keeps: KeepsText = {
  ...bk,
  ideas: {
    ...bk.ideas,
    text: {
      ...bk.ideas.text,
      grove: 'Plant a little fir grove: five trees close together.', pier: 'Build a timber jetty out over the shallows.', sunset: 'Watch the low gold light from the end of a jetty.',
      hill: 'Raise a steep little ridge.', photo: 'Take a postcard of your favourite snowy corner.',
    },
  },
  book: {
    ...bk.book,
    counts: {
      ...bk.book.counts,
      roads: ['{n} stretch of lane', '{n} stretches of lane'], rivers: ['{n} stretch of stream', '{n} stretches of stream'], piers: ['{n} length of jetty', '{n} lengths of jetty'],
      trees: ['{n} planted fir', '{n} planted firs'], hills: ['{n} step of new ridge', '{n} steps of new ridge'],
    },
  },
  tags: { ...bk.tags, story: { ...bk.tags.story, ...story } },
};
