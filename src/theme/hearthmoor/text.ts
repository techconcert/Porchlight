import type { ThemeText } from '../types';
import { text as bay } from '../bay/text';

export const text: ThemeText = {
  ...bay,
  reset: { label: 'Clear the moor', hint: 'Clear the town and start a new map' },
  generate: { label: 'Found a town', hint: 'Fill the island with a random town around your builds; again for a new one (your builds stay)' },
  photo: {
    ...bay.photo,
    islandNames: {
      first: ['Ash', 'Brook', 'Thorn', 'Wether', 'Elder', 'Marl', 'Holm', 'Fen', 'Rook', 'Stan', 'Wyn', 'Hob', 'Alder', 'Cress', 'Dun'],
      last: ['moor', 'ford', 'by', 'stead', 'wick', 'holt', 'mere', 'thorpe'],
    },
  },
  life: {
    ...bay.life,
    names: ['Aldric', 'Edda', 'Wulf', 'Maud', 'Godric', 'Hilda', 'Osric', 'Ysolde', 'Tobyn', 'Agnes', 'Piers', 'Cecily', 'Hob', 'Mabel', 'Gawen', 'Joan', 'Alaric', 'Isolde', 'Bertram', 'Ebba', 'Rolf', 'Wynne', 'Kit', 'Avice', 'Hugh', 'Elfrida', 'Garrick', 'Tilda', 'Dunstan', 'Petronel', 'Cuthbert', 'Margery', 'Oswin', 'Ada', 'Leofric', 'Sibyl', 'Walter', 'Nan', 'Roger', 'Beatrix'],
    families: ['Thatcher', 'Fletcher', 'Miller', 'Cooper', 'Ashby', 'Marlow', 'Brewster', 'Tanner', 'Wainwright', 'Hollis', 'Fenwick', 'Sheperd', 'Dyer', 'Cartwright', 'Hartley', 'Goodwin', 'Barley', 'Rook', 'Thornton', 'Wetherby', 'Chandler', 'Heathcote', 'Mossop', 'Piper'],
    doing: { ...bay.life.doing, 'work-drive': 'Riding to work', 'home-drive': 'Riding home' },
    home: 'Lives in a {n}-storey {place}', work: 'Works in a {n}-storey {place}', noWork: 'No workshop to work in yet', stop: 'Stop following',
  },
};
