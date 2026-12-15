// Red Dust trades (R12 #134 data): lab, canteen, greenhouse, ISRU oxygen plant, rover garage, clinic. Names and awning colours are data (the awning is the colour band over the door); the signs and stands borrow the Bay's
// builders for now (`look` says which Bay trade each borrows: the bookshop's shelf for the lab, a steaming cup for the canteen, blooms for the greenhouse, crates for the plant and garage). Own props follow with the habitats.
import type { TradeDef } from '../trades';
import { tradeKitFor } from '../bay/trades';

const trades: readonly TradeDef[] = [
  { id: 'lab', name: 'Lab', awning: 0x5a8aa8, weight: 1.2, near: { corner: 0.4 } },
  { id: 'canteen', name: 'Canteen', awning: 0xc0583a, weight: 1, near: { corner: 1.4 } },
  { id: 'greenhouse', name: 'Greenhouse', awning: 0x6aa07a, weight: 0.8, near: { green: 1.6 } },
  { id: 'isru', name: 'Oxygen plant', awning: 0xc9ced3, weight: 0.7, near: {} },
  { id: 'garage', name: 'Rover garage', awning: 0xd8a050, weight: 0.8, near: { corner: 0.6 } },
  { id: 'clinic', name: 'Clinic', awning: 0xedebe6, weight: 0.7, near: {} },
];

export const tradeKit = tradeKitFor(trades, { lab: 'bookshop', canteen: 'cafe', greenhouse: 'florist', isru: 'grocer', garage: 'grocer', clinic: 'bakery' });
