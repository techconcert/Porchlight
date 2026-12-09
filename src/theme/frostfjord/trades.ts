// Frostfjord trades (R10 #159): smokehouse, sauna, knitting shop, ski maker, cardamom bakery, net mender. The names and awning colours are data; the signs and stands reuse the Bay's builders
// (`look` says which Bay trade each one borrows its icon and stand from: fish, a steaming cup, blooms for wool, planks for skis, loaves, crates for floats).
import type { TradeDef } from '../trades';
import { tradeKitFor } from '../bay/trades';

const trades: readonly TradeDef[] = [
  { id: 'smokehouse', name: 'Smokehouse', awning: 0x8a4a32, weight: 0.8, near: { water: 6 } },
  { id: 'sauna', name: 'Sauna', awning: 0x6f8aa0, weight: 0.7, near: { water: 3, green: 0.4 } },
  { id: 'knitting', name: 'Knitting shop', awning: 0xb8403a, weight: 0.9, near: { corner: 0.4 } },
  { id: 'skis', name: 'Ski maker', awning: 0x2e5240, weight: 0.7, near: { green: 1.2 } },
  { id: 'bakery', name: 'Cardamom bakery', awning: 0xd29a3a, weight: 1, near: { corner: 0.8 } },
  { id: 'netmender', name: 'Net mender', awning: 0x35607a, weight: 0.05, near: { water: 45 } },
];

export const tradeKit = tradeKitFor(trades, { smokehouse: 'fishmonger', sauna: 'cafe', knitting: 'florist', skis: 'bookshop', bakery: 'bakery', netmender: 'grocer' });
