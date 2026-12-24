// The contract of story props (R15 #220, docs/specs/story-props.md): what a world supplies, and the `Stage` verbs its scenes are written in.
// A stage is the prop's own local frame: origin on the ground, +z to the front, x to the side. Angles are yaw about y, 0 faces +z.
import type { Season } from '../town/season';
import type { Creature } from './creatures';
import type { Builder } from './geo';
import type { Character } from './people';

export type Point = [x: number, z: number];
export type Point3 = [x: number, y: number, z: number];
export type PoseName = 'sit' | 'crouch' | 'reach' | 'cheer' | 'sleep' | 'eat' | 'point' | 'fall' | 'swim' | 'backswing' | 'followthrough';
export type PuffKind = 'smoke' | 'splash' | 'dust' | 'spark' | 'heart' | 'alarm' | 'wisp' | 'steam' | 'sand';
/** What `say` shows: the game's own mood bubbles. */
export type SayMood = 'alarm' | 'heart' | 'happy' | 'question' | 'angry' | 'music' | 'sleep';
/** The small shared set of scene sounds (audio/engine.ts). */
export type StorySound = 'growl' | 'bark' | 'pop' | 'splash' | 'whoosh' | 'squeak' | 'cheer' | 'gasp' | 'music' | 'thud' | 'bleat' | 'honk' | 'burp' | 'buzz' | 'hoot' | 'chatter' | 'bonk';
export type StoryWeather = 'clear' | 'windy' | 'rain' | 'snow';

/** A person (a member of the world's cast by number, or its own `Character`), an animal (theme/creatures.ts) or a thing. */
export type Actor =
  | { person: number | Character; coat?: number }
  | { beast: () => Creature; scale?: number }
  | { thing: (b: Builder, o: { lod: 0 | 1 }) => void };

export interface ActorVerbs {
  /** Stand at a point from time t0 (default: from the start). */
  at(x: number, z: number, yaw?: number, t0?: number): ActorVerbs;
  /** Walk the path between t0 and t1 (from where the actor stands, if it is placed). Starting or ending on the rim grows the actor in or out. */
  walk(t0: number, t1: number, path: Point[]): ActorVerbs;
  /** n small jumps from t0. */
  hop(t0: number, n?: number): ActorVerbs;
  /** Out of sight (inside something) between t0 and t1. */
  hide(t0: number, t1: number): ActorVerbs;
  /** `seat`: for 'sit', the height of the seat's top above the ground (stage units); without it they sit on the ground. */
  pose(name: PoseName, t0: number, t1: number, seat?: number): ActorVerbs;
  /** Turn to a point from t0. */
  look(x: number, z: number, t0?: number): ActorVerbs;
  /** Go to height y above the ground or water between t0 and t1, and stay (climb, fly; below 0 dives). */
  lift(t0: number, t1: number, y: number): ActorVerbs;
  /** Turn on the spot by this many turns between t0 and t1 (adds to walk and look). */
  spin(t0: number, t1: number, turns: number): ActorVerbs;
  /** Sit on a moving part or another actor between t0 and t1: `at` is a point where the part is built, or in the actor's frame. Pose with `pose('sit', ...)`. */
  ride(on: string, t0: number, t1: number, at?: Point3): ActorVerbs;
  /** Carry a thing (in the right hand, or the mouth) between t0 and t1. */
  hold(thing: string, t0?: number, t1?: number): ActorVerbs;
  /** A mood bubble over the actor from t0 (a puff kind that is not a mood puffs there instead). */
  say(mood: SayMood | PuffKind, t0: number): ActorVerbs;
}
export interface PartVerbs {
  /** Turn by these angles about the part's foot between t0 and t1, and stay. */
  turn(t0: number, t1: number, rx: number, ry?: number, rz?: number): PartVerbs;
  move(t0: number, t1: number, x: number, y: number, z: number): PartVerbs;
  scale(t0: number, t1: number, k: number): PartVerbs;
  hide(t0: number, t1: number): PartVerbs;
  /** The part goes with an actor between t0 and t1: its foot sits at `at` in the actor's frame. */
  follow(actor: string, t0?: number, t1?: number, at?: Point3): PartVerbs;
}
export interface Stage {
  /** Radius of the stage: actors enter from the rim and leave over it. */
  readonly rim: number;
  /** A point in the clear entry direction, d from the middle, `side` to the right of that line. */
  entry(d?: number, side?: number): Point;
  /** A stable number in [0, 1) for this run of the scene. */
  rnd(k: number): number;
  actor(name: string): ActorVerbs;
  part(name: string): PartVerbs;
  /** `size`: a share of the kind's own size (1). */
  puff(x: number, y: number, z: number, t0: number, kind: PuffKind, size?: number): void;
  /** Played once at t0, at the prop's place; respects mute and volume. */
  sound(name: StorySound, t0: number): void;
}

export interface StoryProp {
  id: string; label: string; icon: string;
  cells: 1 | 2;
  where: 'land' | 'grass' | 'beach' | 'water' | 'stream' | 'edge' | 'slope';
  near?: 'walk' | 'tree' | 'home' | 'rock';
  /** `'away'`: the front turns from what the prop is near, not to it (a cave with its back to the rock). */
  face?: 'away';
  /** For the scene to start by itself; a tap ignores hours and weather. */
  hours?: [number, number][]; seasons?: Season[]; weather?: StoryWeather[];
  /** A raised way of the prop's own (a log, a plank): where (x, z) is on it, its height above the stage origin, used for actors in place of the ground. */
  deck?(x: number, z: number): number | undefined;
  /** Seconds between scenes, random in the range. */
  rest: [number, number];
  build(b: Builder, o: { lod: 0 | 1 | 2; season: Season; variant: number }): void;
  /** Parts that move (lids, sails, flames), built in the stage frame. */
  moving?: Record<string, (b: Builder, o: { lod: 0 | 1 }) => void>;
  /** Small life of the moving parts (flame, flag) while resting and in scenes: `s.part` and `s.puff` only, no cast; t runs for ever. Cheap. */
  idle?(s: Stage, t: number): void;
  cast: Record<string, Actor>;
  /** Where the prop's camp fire burns (theme/fire.ts): the renderer lights the ground and what is near by night. */
  fire?: Point3;
  /** A night scene's own light (a glowing ring): 0..1, how much the cast shines by itself. */
  lit?: number;
  /** Seconds. */
  length: number;
  play(s: Stage, t: number): void;
}
export interface StoryKit { props: readonly StoryProp[] }
