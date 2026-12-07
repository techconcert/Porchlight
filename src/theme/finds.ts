// Beach finds and rare sightings (R7 #81): the ids are the engine's, the shapes, colours and words are the theme's.
import type { Builder } from './geo';

export type FindKind = 'shell' | 'driftwood' | 'bottle';
export type SightKind = 'heron' | 'whale';
export type KeepKind = FindKind | SightKind;
export const FIND_KINDS: readonly FindKind[] = ['shell', 'driftwood', 'bottle'];
export const KEEP_KINDS: readonly KeepKind[] = ['shell', 'driftwood', 'bottle', 'heron', 'whale'];

export interface FindKit {
  /** A find lying on the sand at y = 0, centred. */
  build(b: Builder, kind: FindKind): void;
  /** The rare bird, standing at y = 0 and facing +x. */
  heron(b: Builder): void;
  /** The ring that marks a find (hex). */
  glint: number;
  text: {
    /** Top-right button (inline svg on a 24 px grid). */
    button: { hint: string; icon: string };
    title: string; close: string; notYet: string; hint: string; seen: string;
    names: Record<KeepKind, string>;
    /** The note shown on picking something up or seeing it for the first time. */
    found: Record<KeepKind, string>;
  };
}
