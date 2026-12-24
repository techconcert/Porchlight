// The Bay's five story props (R15 #222), in the order of the island codes: picnic blanket, ice cream cart, busker corner, sandcastle, kite spot.
import type { StoryKit } from '../stories';
import { icecream } from './storyfood';
import { picnic } from './storypicnic';
import { busker } from './storyfun';
import { thinned } from '../storylod';
import { kitespot } from './storyplay';
import { sandcastle } from './storysand';

export const bayStories: StoryKit = { props: [picnic, icecream, busker, sandcastle, kitespot].map(thinned) };
