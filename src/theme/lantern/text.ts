// Lantern Valley words: island names, residents' names (a mix of Chinese and Japanese flavour, nothing tied to a real place), the follow card.
import type { ThemeText } from '../types';
import { text as bay } from '../bay/text';

export const text: ThemeText = {
  ...bay,
  reset: { label: 'Clear the valley', hint: 'Clear the town and start a new map' },
  generate: { label: 'Found a village', hint: 'Fill the island with a random village around your builds; again for a new one (your builds stay)' },
  photo: {
    ...bay.photo,
    islandNames: {
      first: ['Willow', 'Jade', 'Moon', 'Silk', 'Mist', 'Plum', 'Crane', 'Bamboo', 'Lotus', 'Cedar', 'Sparrow', 'Tea', 'Pearl', 'Dawn', 'Ember'],
      last: ['Pond', 'Bridge', 'Terrace', 'Gate', 'Hollow', 'Bend', 'Lantern', 'Ford'],
    },
  },
  life: {
    ...bay.life,
    names: ['Mei', 'Haru', 'Lian', 'Sora', 'Wen', 'Aoi', 'Jun', 'Yuki', 'Hana', 'Ming', 'Ren', 'Suzu', 'Bo', 'Kaede', 'Xiu', 'Taro', 'Yan', 'Momo', 'Shan', 'Riku', 'Ling', 'Nao', 'Fang', 'Emi', 'Kai', 'Yue', 'Sen', 'Chiyo', 'Tao', 'Rin', 'Dai', 'Ayame', 'Qing', 'Hiro', 'Mizu', 'Lu'],
    families: ['Lin', 'Takeda', 'Wen', 'Mori', 'Chen', 'Hayashi', 'Zhou', 'Kuroda', 'Shen', 'Aoki', 'Tang', 'Fujita', 'Yu', 'Sato', 'Gu', 'Nakamura', 'Xu', 'Ishii', 'Pan', 'Tsuji', 'Song', 'Ono', 'Wei', 'Hoshino'],
    doing: { ...bay.life.doing, 'work-drive': 'Carried to work', 'home-drive': 'Carried home' },
    home: 'Lives in a {n}-storey {place}', work: 'Works in a {n}-storey {place}', noWork: 'No shop to work in yet', stop: 'Stop following',
  },
};
