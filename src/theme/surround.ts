// What the surround means for code that assumed water (R9-TS-04, R9-TS-06): read these instead of branching on the kind.
import { theme } from '.';

/** Is there water beyond the land? False for a `plain` or `cloudSea` surround: no sea, surf, finds, boats or ferry, and the sound side drops the sea layers. */
export const hasWater = (): boolean => theme().surround.kind === 'sea';
/** Does the scene build this part of the open sea and its life? Needs water and the theme's say. */
export const hasOpenSea = (part: 'islets' | 'cottages' | 'lighthouse' | 'boats' | 'seaLife' | 'wildlife' | 'ferry'): boolean => hasWater() && theme().openSea[part];
