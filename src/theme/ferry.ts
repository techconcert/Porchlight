// The ferry to the islets (R7 #82): its shape, the islet jetty and the note are the theme's; the route is the engine's.
import type { Builder } from './geo';

export interface FerryKit {
  /** The ferry, double-ended along x (about FERRY_LENGTH long), waterline at y = 0. */
  boat(b: Builder): void;
  /** A jetty from x = 0 (on the beach) to x = `length` (over the water), deck top at y = 0, posts reaching `depth` below. */
  jetty(b: Builder, length: number, depth: number): void;
  note: string;
}
export const FERRY_LENGTH = 3.6;
